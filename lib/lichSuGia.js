// Lich su gia OHLCV cho bieu do ky thuat.
//   Nguon CHINH: DNSE (services.entrade.com.vn - API cong khai dung boi app EntradeX cua DNSE,
//   khong can dang nhap). Da doi chieu 2026-09-22: gia da la gia DA DIEU CHINH co tuc/thuong CP
//   (vd HHP truoc ngay chot quyen 2026-08-18: DNSE tra 15.4/15.49/14.41... khop CHINH XAC voi
//   adClose cua VNDirect, khac han gia tho 16.4/16.5/15.35...) - khop voi du lieu AmiBroker xuat
//   len web (cung la gia dieu chinh) nen Kijun/duong can bang dai han tinh o web se dung.
//   1 API duy nhat cho ca co phieu (/stock) va chi so (/index), khong phan biet san HOSE/HNX/UPCOM.
//   Nguon DU PHONG: VNDirect (finfo + dchart, nhu truoc) - dung khi DNSE loi/khong nhan dien duoc
//   ma (vd VNMIDCAP/VNSMALLCAP la chi so tu tinh, DNSE khong co).
// Gia don vi nghin dong, giong AmiBroker/web. Du lieu do ben thu ba nen phai chiu loi (goi ham nay trong try/catch).

import { fetchThuLai } from "./fetchThuLai.js";
import { CHI_SO_CHINH_THUC, CHI_SO_DNSE_CO, CHI_SO_NGANH, laChiSoNganh, ghepChiSo, TRAN_TRONG_SO, CHI_SO_TRU, laChiSoTru, ghepChiSoTru } from "./chiSoNhom.js";
import { FREE_FLOAT } from "./freeFloat.js";
import { SO_CP_LUU_HANH } from "./soCoPhieuLuuHanh.js";
import { dieuChinhChiaQuyen, layHeSoChiaQuyen, apHeSo } from "./dieuChinhChiaQuyen.js";

const DNSE_STOCK = "https://services.entrade.com.vn/chart-api/v2/ohlcs/stock";
const DNSE_INDEX = "https://services.entrade.com.vn/chart-api/v2/ohlcs/index";
const FINFO = "https://api-finfo.vndirect.com.vn/v4/stock_prices";
const DCHART = "https://dchart-api.vndirect.com.vn/dchart/history";
const RATIOS = "https://api-finfo.vndirect.com.vn/v4/ratios";
// Ten chi so tren DNSE khac VNDirect o vai ma (vd HNXINDEX -> HNX) - anh xa rieng cho nhanh DNSE;
// nhanh du phong VNDirect van dung dung ten goc (khoa cua map).
const CHI_SO_DNSE = { VNINDEX: "VNINDEX", VN30: "VN30", VN100: "VN100", HNXINDEX: "HNX", HNX30: "HNX30", UPCOMINDEX: "UPCOM" };
const CHI_SO = new Set(["VNINDEX", "VN30", "HNXINDEX", "HNX30", "UPCOMINDEX", ...Object.keys(CHI_SO_CHINH_THUC)]);
// Chi so CHI co ben VNDirect dchart (nhom von hoa / nganh HOSE, 17/11/2026) - di thang VNDirect, khong thu DNSE (tra 400 "invalid symbol").
const chiVND = (ma) => CHI_SO.has(ma) && !CHI_SO_DNSE_CO.has(ma);
const DCHART_RES = { H: "60", M30: "30", M15: "15", M5: "5", M1: "1" };

export const MA_HOP_LE = /^[A-Z0-9]{2,12}$/;
export const SO_NEN_TOI_DA = 1000;
// Khung THANG can lich su dai (3000 phien ~ 12 nam = ~140 nen thang) de Ichimoku du nen; mac dinh moi noi khac van 1000.
export const SO_NEN_TOI_DA_DAI = 3000;

export function laChiSo(ma) {
  return CHI_SO.has(ma) || laChiSoNganh(ma) || laChiSoTru(ma);
}
// Von hoa tung ngay cua 1 ma (hoac ca san voi ma VNINDEX) -> { "yyyy-mm-dd": dong }
async function layVonHoaNgay(ma, tuNgay) {
  const j = await layJson(`${RATIOS}?q=code:${ma}~ratioCode:MARKETCAP~reportDate:gte:${tuNgay}&sort=reportDate:asc&size=5000`, 3600);
  return Object.fromEntries((j.data || []).map((x) => [x.reportDate, Number(x.value)]));
}
// Chi so "tru" (lib/chiSoNhom.js ghepChiSoTru): nen ngay da gom ca nen dang chay cua chi so goc va cac ma bi loai.
async function chiSoTru(ma, soNen) {
  const { goc, bo, ngayMoc, tuNgay } = CHI_SO_TRU[ma];
  const [nenGoc, dsNen, vonGoc, dsVon] = await Promise.all([
    layLichSuGia(goc, SO_NEN_TOI_DA_DAI),
    Promise.all(bo.map((m) => layLichSuGia(m, SO_NEN_TOI_DA_DAI))),
    layVonHoaNgay(goc, tuNgay),
    Promise.all(bo.map((m) => layVonHoaNgay(m, tuNgay))),
  ]);
  const nen = ghepChiSoTru(nenGoc, dsNen, vonGoc, dsVon, ngayMoc);
  if (nen.length === 0) throw new Error("Chưa tính được chỉ số này.");
  return nen.slice(-soNen);
}
// So co phieu TINH chi so (VN30 la von hoa tu do): so cp luu hanh x free float DNSE (ma chua co free float -> 50%, mac dinh trung tinh).
const soCpTinh = (m) => (FREE_FLOAT[m]?.[1] ?? SO_CP_LUU_HANH[m] ?? 0) * ((FREE_FLOAT[m]?.[0] ?? 50) / 100);
// Lay nen cua tung ma trong nganh (song song, ma loi thi bo qua) roi ghep thanh chi so theo von hoa tu do, tran 15%/ma (lib/chiSoNhom.js) - cach tinh nhu VN30.
async function chiSoNganh(ma, layMotMa) {
  const ds = CHI_SO_NGANH[ma].ds;
  const kq = await Promise.all(ds.map((m) => layMotMa(m).catch(() => null)));
  const nen = ghepChiSo(kq, ds.map(soCpTinh), TRAN_TRONG_SO);
  if (nen.length === 0) throw new Error("Chưa có dữ liệu cho chỉ số ngành này.");
  return nen;
}
// Nen trong ngay tu VNDirect dchart (chi so khong co ben DNSE); thoi gian CONG 7 GIO nhu nhanh DNSE.
async function noiNgayVND(ma, khung, soNgay) {
  const den = Math.ceil(Date.now() / 1000 / 20) * 20;
  const tu = Math.floor((den - 86400 * soNgay) / 86400) * 86400;
  const j = await layJson(`${DCHART}?symbol=${ma}&resolution=${DCHART_RES[khung]}&from=${tu}&to=${den}`, 20);
  if (j.s !== "ok" || !Array.isArray(j.t) || j.t.length === 0) return [];
  return j.t.map((t, i) => ({ t: t + 7 * 3600, o: j.o[i], h: j.h[i], l: j.l[i], c: j.c[i], v: j.v?.[i] ?? 0 })).filter(nenHopLe);
}

// Hop dong tuong lai VN30 (VN30F1M / VN30F2M / VN30F1Q / VN30F2Q / VN30Fyymm) - DNSE co nhanh rieng /derivative (14/11/2026: bieu do ky thuat nhieu khung cho trang /phai-sinh).
export function laPhaiSinh(ma) {
  return /^VN30F[0-9A-Z]{2,4}$/.test(ma);
}
const DNSE_PHAI_SINH = "https://services.entrade.com.vn/chart-api/v2/ohlcs/derivative";
// Duong dan + ten ma ben DNSE cho 1 ma bat ky (co phieu / chi so / phai sinh).
function nguonDNSE(ma) {
  if (laPhaiSinh(ma)) return { duong: DNSE_PHAI_SINH, maDNSE: ma };
  return { duong: laChiSo(ma) ? DNSE_INDEX : DNSE_STOCK, maDNSE: CHI_SO_DNSE[ma] ?? ma };
}

async function layJson(url, hanCacheGiay = 120) {
  // Khong gui header Accept: dchart-api (VNDirect) tra 406 neu Accept la application/json.
  const res = await fetchThuLai(url, { next: { revalidate: hanCacheGiay } });
  if (!res.ok) throw new Error(`Nguồn giá trả về lỗi (HTTP ${res.status}).`);
  try {
    return await res.json();
  } catch {
    // Vai chi so tu tinh (vd VNMIDCAP/VNSMALLCAP) khong duoc nguon nao theo doi -> body rong, khong phai JSON.
    throw new Error("Nguồn giá trả về dữ liệu không hợp lệ.");
  }
}

const ngayIso = (giay) => new Date(giay * 1000).toISOString().slice(0, 10);
const nenHopLe = (b) => [b.o, b.h, b.l, b.c].every((x) => Number.isFinite(x) && x > 0) && b.h >= b.l;

// lightweight-charts (thu vien ve bieu do) bat buoc du lieu tang dan NGHIEM NGAT theo thoi gian,
// khong duoc trung - nguon DNSE thinh thoang tra ve 2 dong TRUNG NGAY (da doi chieu truc tiep, vd
// VGI 2022-12-27) hoac khong dung thu tu, neu de nguyen se lam vo ca bieu do (setData nem loi).
// Sap lai + gop cac ngay trung (nhu gopNenTuan) de an toan truoc kieu loi nguon nay.
function chuanHoaTangDan(nen) {
  const sap = [...nen].sort((a, b) => (a.t < b.t ? -1 : a.t > b.t ? 1 : 0));
  const kq = [];
  for (const b of sap) {
    const cuoi = kq[kq.length - 1];
    if (cuoi && cuoi.t === b.t) {
      cuoi.h = Math.max(cuoi.h, b.h);
      cuoi.l = Math.min(cuoi.l, b.l);
      cuoi.c = b.c;
      cuoi.v += b.v;
    } else kq.push({ ...b });
  }
  return kq;
}

async function tuDNSE(ma, n, { hanCacheGiay, lamTronGiay } = {}) {
  const { duong, maDNSE } = nguonDNSE(ma);
  // lamTronGiay: moc cuoi tron theo khoang de URL khong doi moi giay (goi hang loat moi dung lai duoc bo nho dem)
  const den = lamTronGiay ? Math.ceil(Date.now() / 1000 / lamTronGiay) * lamTronGiay : Math.floor(Date.now() / 1000);
  const tu = den - 86400 * Math.ceil(n * 1.6);
  const j = await layJson(`${duong}?symbol=${maDNSE}&resolution=1D&from=${tu}&to=${den}`, hanCacheGiay);
  if (!Array.isArray(j.t) || j.t.length === 0) throw new Error("DNSE không có dữ liệu.");
  return j.t.map((t, i) => ({ t: ngayIso(t), o: j.o[i], h: j.h[i], l: j.l[i], c: j.c[i], v: j.v?.[i] ?? 0 }));
}

// Mang nen PHUT (resolution=1) THO cua hom nay, sap tang dan theo t - dung chung cho ca viec ghep
// nen ngay dang chay (gop lai thanh 1 nen, ben duoi) lan bieu do thanh khoan trong phien (dashboard,
// xem app/api/thanh-khoan/route.js) can tung nen phut de ve duong tich luy khoi luong ca phien.
export async function layNenPhutHomNay(ma) {
  const { duong, maDNSE } = nguonDNSE(ma);
  const den = Math.floor(Date.now() / 1000);
  const tu = den - 3600 * 20; // du trum phien sang (9h-11h30) de khong lo nen dau tien khi vua mo cua.
  // Han cache ngan (20s): nen hom nay dang chay, khong duoc cu 2 phut nhu lich su ngay.
  const j = await layJson(`${duong}?symbol=${maDNSE}&resolution=1&from=${tu}&to=${den}`, 20);
  if (!Array.isArray(j.t) || j.t.length === 0) return [];
  const homNay = ngayIso(den);
  return j.t
    .map((t, i) => ({ t, o: j.o[i], h: j.h[i], l: j.l[i], c: j.c[i], v: j.v?.[i] ?? 0 }))
    .filter((b) => nenHopLe(b) && ngayIso(b.t) === homNay)
    .sort((a, b) => a.t - b.t);
}

// KHUNG NHO trong ngay cho bieu do ky thuat (DNSE chart-api): "H" = 1 gio (~13 thang+), "M30" / "M15" / "M5" = 30 / 15 / 5 phut (nguon chi giu ~3 thang), "M1" = 1 phut (5 ngay gan nhat). Thoi gian tra ve la giay Unix CONG 7 GIO
// (de bieu do - hien gio theo UTC - hien dung GIO VIET NAM). Tra ve [{ t, o, h, l, c, v }] tang dan; mang rong neu nguon khong co du lieu.
export const KHUNG_NOI_NGAY = { H: { res: "1H", ngay: 420 }, M30: { res: "30", ngay: 110 }, M15: { res: "15", ngay: 110 }, M5: { res: "5", ngay: 100 }, M1: { res: "1", ngay: 5 } };

// NEN LOI CUA DNSE (phat hien 26/11/2026): voi CHI SO, nen 1H va 30 phut luc 9:00 bi PHANG (o=h=l=c = gia cuoi khung, khoi luong ~0) - mat ca dinh / day cua gio dau (279 / 286 phien);
// voi CO PHIEU, nen 30 phut buoi SANG cung bi phang. Nen 15 phut (va 1 phut) thi dung -> cac truong hop nay lay nen 15 phut roi tu gop. Co phieu khung 1 gio va phai sinh khong bi loi.
export function canGopTu15Phut(ma, khung) {
  if (laPhaiSinh(ma)) return false;
  return khung === "M30" || (khung === "H" && laChiSo(ma));
}
// nen: [{ t (giay), o, h, l, c, v }] tang dan -> gop theo khung buocGiay (moc thoi gian = dau khung; do lech mui gio la so gio chan nen moc khung van dung gio Viet Nam)
export function gopNenTheoBuoc(nen, buocGiay) {
  const kq = [];
  for (const b of nen) {
    const t = Math.floor(b.t / buocGiay) * buocGiay;
    const cuoi = kq[kq.length - 1];
    if (cuoi && cuoi.t === t) {
      cuoi.h = Math.max(cuoi.h, b.h);
      cuoi.l = Math.min(cuoi.l, b.l);
      cuoi.c = b.c;
      cuoi.v += b.v;
    } else kq.push({ ...b, t });
  }
  return kq;
}

export async function layNenNoiNgay(ma, khung) {
  if (!MA_HOP_LE.test(ma)) throw new Error("Mã không hợp lệ.");
  const cfg = KHUNG_NOI_NGAY[khung];
  if (!cfg) throw new Error("Khung thời gian không hợp lệ.");
  if (laChiSoTru(ma)) throw new Error("Chỉ số này chỉ có khung ngày, tuần và tháng.");
  if (laChiSoNganh(ma)) {
    // Chi so nganh tu tinh noi chuoi tu 100 o dau MOI chuoi -> doi muc nen trong ngay cho khop chi so NGAY (cung ngay, gia dong cua) de doi khung khong bi nhay so.
    const [nen, ngay] = await Promise.all([chiSoNganh(ma, (m) => layNenNoiNgay(m, khung)), layLichSuGia(ma).catch(() => [])]);
    const dongNgay = new Map(ngay.map((b) => [b.t, b.c]));
    for (let i = nen.length - 1; i >= 0; i--) {
      const d = ngayIso(nen[i].t), c = dongNgay.get(d);
      if (c == null || (i + 1 < nen.length && ngayIso(nen[i + 1].t) === d)) continue; // nen CUOI cua 1 ngay co trong chuoi ngay
      const k = c / nen[i].c;
      const lam = (x) => Math.round(x * k * 100) / 100;
      return nen.map((b) => ({ ...b, o: lam(b.o), h: lam(b.h), l: lam(b.l), c: lam(b.c) }));
    }
    return nen;
  }
  if (chiVND(ma)) return chuanHoaTangDan(await noiNgayVND(ma, khung, cfg.ngay));
  const { duong, maDNSE } = nguonDNSE(ma);
  const den = Math.ceil(Date.now() / 1000 / 20) * 20;
  const tu = Math.floor((den - 86400 * cfg.ngay) / 86400) * 86400;
  const layKhung = async (res) => {
    const j = await layJson(`${duong}?symbol=${maDNSE}&resolution=${res}&from=${tu}&to=${den}`, 20);
    if (!Array.isArray(j.t) || j.t.length === 0) return [];
    return chuanHoaTangDan(j.t.map((t, i) => ({ t: t + 7 * 3600, o: j.o[i], h: j.h[i], l: j.l[i], c: j.c[i], v: j.v?.[i] ?? 0 })).filter(nenHopLe));
  };
  const layNen = async () => {
    if (canGopTu15Phut(ma, khung)) {
      const nho = await layKhung("15").catch(() => []);
      if (nho.length) return gopNenTheoBuoc(nho, khung === "H" ? 3600 : 1800);
    }
    return layKhung(cfg.res);
  };
  const nen = await layNen();
  // Nen trong ngay cung cua DNSE nen cung chua tru co tuc tien (1H khop nen ngay 43/43 phien, kiem 17/12/2026): tru theo he so tung NGAY tinh tu nen ngay. Thoi gian da cong 7 gio -> ngay UTC la ngay Viet Nam.
  if (nen.length && !laChiSo(ma) && !laPhaiSinh(ma)) {
    const he = await layHeSoChiaQuyen(ma, async () => (await tuDNSE(ma, 120)).filter(nenHopLe), { layJson });
    if (he) return apHeSo(nen, he, (b) => ngayIso(b.t));
  }
  return nen;
}

// Nen PHUT cua 1 NGAY BAT KY (yyyy-mm-dd, gio Viet Nam) - dung ve duong thanh khoan tich luy cua PHIEN TRUOC de so voi hom nay
// (dashboard). Ngay da qua khong doi nen cache dai (1 ngay); ngay hom nay cache ngan nhu layNenPhutHomNay. Mang rong neu ngay do khong co du lieu.
export async function layNenPhutNgay(ma, ngayISO) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(ngayISO)) return [];
  const { duong, maDNSE } = nguonDNSE(ma);
  const tu = Math.floor(Date.parse(`${ngayISO}T00:00:00+07:00`) / 1000);
  const bayGio = Math.floor(Date.now() / 1000);
  const den = Math.min(tu + 86399, bayGio);
  if (!(tu < den)) return [];
  const laHomNay = bayGio < tu + 86400;
  const j = await layJson(`${duong}?symbol=${maDNSE}&resolution=1&from=${tu}&to=${den}`, laHomNay ? 20 : 86400);
  if (!Array.isArray(j.t) || j.t.length === 0) return [];
  return j.t
    .map((t, i) => ({ t, o: j.o[i], h: j.h[i], l: j.l[i], c: j.c[i], v: j.v?.[i] ?? 0 }))
    .filter((b) => nenHopLe(b) && b.t >= tu && b.t <= tu + 86399)
    .sort((a, b) => a.t - b.t);
}

// Nen 1 GIO (DNSE, co tu khoang 10/2023) - dung de dung Volume Profile tren bieu do sat hon so voi chia khoi luong theo nen ngay (lib/volumeProfile.js).
// Tra ve mang gon [[t (giay Unix), o, h, l, c, v], ...] tang dan theo thoi gian; mang rong neu nguon khong co du lieu (bieu do khi do tu dung nen ngay).
// Moc thoi gian duoc lam tron (10 phut / 1 ngay) de dia chi goi nguon on dinh -> bo nho dem cua fetch co tac dung.
export async function layNenGio(ma) {
  if (!MA_HOP_LE.test(ma)) throw new Error("Mã không hợp lệ.");
  if (laChiSoTru(ma)) return []; // khong co nen 1 gio: Volume Profile tu dung nen ngay
  if (laChiSoNganh(ma) || chiVND(ma)) {
    // chi so nhom / nganh: dung lai nhanh khung 1 gio (nen da cong 7 gio -> tru lai cho dung quy uoc giay Unix cua ham nay)
    const nen = await layNenNoiNgay(ma, "H");
    return nen.map((b) => [b.t - 7 * 3600, b.o, b.h, b.l, b.c, b.v]).filter((r) => r[5] > 0);
  }
  const { duong, maDNSE } = nguonDNSE(ma);
  const den = Math.ceil(Date.now() / 1000 / 600) * 600;
  const tu = Math.floor((den - 86400 * 365 * 4) / 86400) * 86400;
  const lam = (x) => Math.round(x * 1000) / 1000;
  const layKhung = async (res) => {
    const j = await layJson(`${duong}?symbol=${maDNSE}&resolution=${res}&from=${tu}&to=${den}`, 600);
    if (!Array.isArray(j.t) || j.t.length === 0) return [];
    return j.t
      .map((t, i) => ({ t, o: lam(j.o[i]), h: lam(j.h[i]), l: lam(j.l[i]), c: lam(j.c[i]), v: j.v?.[i] ?? 0 }))
      .filter((b) => nenHopLe(b) && b.v > 0)
      .sort((x, y) => x.t - y.t);
  };
  // Chi so: nen 1H cua DNSE mat gio dau phien (xem canGopTu15Phut) -> gop tu nen 15 phut (nguon giu du lich su cho chi so).
  let nen = [];
  if (canGopTu15Phut(ma, "H")) nen = gopNenTheoBuoc(await layKhung("15").catch(() => []), 3600);
  if (!nen.length) nen = await layKhung("1H");
  return nen.map((b) => [b.t, b.o, b.h, b.l, b.c, b.v]);
}

// Nen 1 PHUT cua hop dong tuong lai VN30F1M (DNSE chart-api, co tu 08/2018) cho cong cu tin hieu pha vo trong ngay (lib/phaVoPhaiSinh.js, trang /phai-sinh).
// Tra ve [[t (giay Unix), o, h, l, c, v], ...] tang dan. denGiay bo trong = den hien tai (lam tron 15 giay de bo nho dem cua fetch co tac dung, han cache 10 giay).
export async function layNenPhutPhaiSinh({ soNgay = 6, denGiay = null, ma = "VN30F1M" } = {}) {
  if (!/^[A-Z0-9]{4,12}$/.test(ma)) throw new Error("Mã hợp đồng không hợp lệ.");
  const hienTai = denGiay == null;
  const den = hienTai ? Math.ceil(Date.now() / 1000 / 15) * 15 : Math.floor(denGiay);
  const tu = Math.floor((den - 86400 * Math.min(Math.max(soNgay, 1), 60)) / 86400) * 86400;
  const j = await layJson(`${DNSE_PHAI_SINH}?symbol=${ma}&resolution=1&from=${tu}&to=${den}`, hienTai ? 10 : 3600);
  if (!Array.isArray(j.t) || j.t.length === 0) return [];
  return j.t
    .map((t, i) => [t, j.o[i], j.h[i], j.l[i], j.c[i], j.v?.[i] ?? 0])
    .filter((r) => r.slice(1, 5).every((x) => Number.isFinite(x) && x > 0) && r[2] >= r[3])
    .sort((x, y) => x[0] - y[0]);
}

// Nen "hom nay" dang chay, ghep tu du lieu PHUT (resolution=1) - nguon NGAY (1D) o tren chi tra ve
// cac phien DA CHOT, khong co nen dang giao dich (da doi chieu truc tiep 2026-09-24: goi 1D luc
// giua phien van chi thay den het hom qua). Tra ve null neu chua co giao dich nao hom nay (vd truoc
// gio mo cua) hoac nguon loi - khi do chart van hien binh thuong voi du lieu da chot, chi thieu nen
// hom nay cho toi lan lam moi ke tiep.
async function tuNenHomNayDangChay(ma) {
  const nenPhut = await layNenPhutHomNay(ma);
  if (nenPhut.length === 0) return null;
  const homNay = ngayIso(Math.floor(Date.now() / 1000));
  return {
    t: homNay,
    o: nenPhut[0].o,
    h: Math.max(...nenPhut.map((b) => b.h)),
    l: Math.min(...nenPhut.map((b) => b.l)),
    c: nenPhut[nenPhut.length - 1].c,
    v: nenPhut.reduce((tong, b) => tong + b.v, 0),
  };
}

async function tuVNDirect(ma, n) {
  if (laChiSo(ma)) {
    const den = Math.floor(Date.now() / 1000);
    const j = await layJson(`${DCHART}?symbol=${ma}&resolution=D&from=${den - 86400 * Math.ceil(n * 1.6)}&to=${den}`);
    if (j.s !== "ok" || !Array.isArray(j.t)) throw new Error("Chưa có dữ liệu cho chỉ số này.");
    return j.t.map((t, i) => ({ t: ngayIso(t), o: j.o[i], h: j.h[i], l: j.l[i], c: j.c[i], v: j.v?.[i] ?? 0 }));
  }
  const j = await layJson(`${FINFO}?sort=date:desc&q=code:${ma}&size=${n}&fields=date,open,high,low,close,adOpen,adHigh,adLow,adClose,nmVolume`);
  if (!Array.isArray(j.data) || j.data.length === 0) throw new Error("Chưa có dữ liệu giá cho mã này.");
  return j.data
    .map((d) => ({ t: d.date, o: d.adOpen ?? d.open, h: d.adHigh ?? d.high, l: d.adLow ?? d.low, c: d.adClose ?? d.close, v: d.nmVolume ?? 0 }))
    .reverse();
}

// Tra ve mang nen tang dan theo ngay: [{ t: "YYYY-MM-DD", o, h, l, c, v }]
export async function layLichSuGia(ma, soNen = SO_NEN_TOI_DA) {
  if (!MA_HOP_LE.test(ma)) throw new Error("Mã không hợp lệ.");
  const n = Math.min(Math.max(Number(soNen) || SO_NEN_TOI_DA, 50), SO_NEN_TOI_DA_DAI);
  if (laChiSoNganh(ma)) return chiSoNganh(ma, (m) => layLichSuGia(m, n));
  if (laChiSoTru(ma)) return chiSoTru(ma, n);
  let nen;
  let tuDnse = false;
  try {
    if (chiVND(ma)) throw new Error("Chỉ số chỉ có ở VNDirect.");
    nen = await tuDNSE(ma, n);
    tuDnse = true;
  } catch {
    nen = await tuVNDirect(ma, n); // DNSE loi hoac khong nhan dien ma (vd VNMIDCAP/VNSMALLCAP) -> du phong VNDirect.
  }
  nen = nen.filter(nenHopLe);
  // Co tuc TIEN MAT: DNSE chua tru (17/12/2026 VNM / VNR / MSR / NLG...) -> tru theo gia dieu chinh VNDirect, xem lib/dieuChinhChiaQuyen.js. Nen VNDirect (du phong) da dieu chinh san.
  if (tuDnse && !laChiSo(ma) && !laPhaiSinh(ma)) nen = await dieuChinhChiaQuyen(ma, nen, { layJson });
  // Ghep nen hom nay dang chay (neu co) - xem tuNenHomNayDangChay(). Loi/khong co du lieu o day KHONG
  // duoc de vo ca ham nay - chart van hien binh thuong voi cac phien da chot, chi thieu nen hom nay.
  try {
    const homNay = chiVND(ma) ? null : await tuNenHomNayDangChay(ma); // dchart da co nen hom nay dang chay
    if (homNay) {
      const cuoi = nen[nen.length - 1];
      if (cuoi && cuoi.t === homNay.t) nen[nen.length - 1] = homNay;
      else if (!cuoi || homNay.t > cuoi.t) nen.push(homNay);
    }
  } catch {
    // bo qua, giu nguyen nen da chot.
  }
  return chuanHoaTangDan(nen);
}

// Lich su NGAY (khong ghep nen dang chay tu du lieu phut) cho bo loc ky thuat (/api/nen-gon): goi hang chuc ma 1 luc nen cache lau hon;
// gia hien tai duoc trinh duyet ghep them tu bang tin hieu (lib/locKyThuat.js ghepGiaHienTai).
export async function layLichSuNgayTho(ma, soNen, hanCacheGiay = 1800) {
  if (!MA_HOP_LE.test(ma)) throw new Error("Mã không hợp lệ.");
  const n = Math.min(Math.max(Number(soNen) || SO_NEN_TOI_DA, 50), SO_NEN_TOI_DA_DAI);
  let nen;
  let tuDnse = false;
  try {
    nen = await tuDNSE(ma, n, { hanCacheGiay, lamTronGiay: hanCacheGiay });
    tuDnse = true;
  } catch {
    nen = await tuVNDirect(ma, n);
  }
  nen = nen.filter(nenHopLe);
  if (tuDnse && !laChiSo(ma) && !laPhaiSinh(ma)) nen = await dieuChinhChiaQuyen(ma, nen, { layJson });
  return chuanHoaTangDan(nen);
}

// LICH PHIEN GIAO DICH (cac ngay co nen cua VNINDEX, tang dan, dang "yyyy-mm-dd") - de dem so phien giu cua cac lenh khong co san so phien (lenh mua moi, xem lib/soPhienGiu.js).
// Loi nguon gia thi tra mang rong (khi do so phien hien "—", khong doan bua) - khong duoc lam hong trang goi no.
export async function layLichPhien(soNen = 400) {
  try {
    const nen = await layLichSuGia("VNINDEX", soNen);
    return nen.map((b) => b.t);
  } catch {
    return [];
  }
}

// Gop nen ngay thanh nen THANG (Hieu 17/11/2026). Nhan thoi gian = ngay giao dich DAU TIEN cua thang.
export function gopNenThang(nen) {
  const kq = [];
  let khoaCu = null;
  for (const b of nen) {
    const thang = b.t.slice(0, 7);
    if (thang !== khoaCu) {
      kq.push({ ...b });
      khoaCu = thang;
    } else {
      const cuoi = kq[kq.length - 1];
      cuoi.h = Math.max(cuoi.h, b.h);
      cuoi.l = Math.min(cuoi.l, b.l);
      cuoi.c = b.c;
      cuoi.v += b.v;
    }
  }
  return kq;
}

// Gop nen ngay thanh nen tuan (tuan bat dau thu Hai). Nhan thoi gian = ngay giao dich DAU TIEN cua tuan.
export function gopNenTuan(nen) {
  const kq = [];
  let khoaCu = null;
  for (const b of nen) {
    const d = new Date(`${b.t}T00:00:00Z`);
    const thu = (d.getUTCDay() + 6) % 7; // 0 = thu Hai
    const dauTuan = new Date(d.getTime() - thu * 86400e3).toISOString().slice(0, 10);
    if (dauTuan !== khoaCu) {
      kq.push({ ...b });
      khoaCu = dauTuan;
    } else {
      const cuoi = kq[kq.length - 1];
      cuoi.h = Math.max(cuoi.h, b.h);
      cuoi.l = Math.min(cuoi.l, b.l);
      cuoi.c = b.c;
      cuoi.v += b.v;
    }
  }
  return kq;
}

// DICH VU DONG TIEN THOI GIAN THUC (Hieu 2026-10-25): ket noi WebSocket DNSE OpenAPI, nhan tung lenh khop co CHIEU (tick_extra), khoi ngoai (foreign), do rong chi so (market_index),
// gom bang engine/loi/dongTienChuDong.js va DAY LEN WEB moi vai chuc giay (POST /api/upload-dong-tien, noi dung JSON nen gzip).
// Chay chung tien trinh voi chayEngineRealTime.mjs (khoiDongDongTien) hoac rieng bang chayDongTienRealTime.mjs. CHI DOC du lieu thi truong - khong co lenh dat lenh nao.
//
// Ket noi: gioi han tier tai khoan = 200 stream / ket noi, toi da 10 ket noi / tai khoan (xem chu thich chayEngineRealTime.mjs). Moi ket noi toi da 196 ma: tick_extra 2 + foreign 2 + chi so 1 = 5 ket noi
// (engine cu: ohlc 2 + top_price 2 = 4) -> 9 / 10.
import { gzipSync } from "node:zlib";
import { ketNoiWebSocketDNSE } from "../dnse/wsClient.js";
import { BoGopDongTien, tongHopThiTruong, phanTichThoiGian } from "../loi/dongTienChuDong.js";
import { chiaNhoMang } from "../loi/quetToanBo.js";
import { VN30 } from "../danh-sach/vonHoa.js";
import { nganhCuaMa } from "../danh-sach/nganh.js";

export const CHU_KY_TOM_TAT_MS = 60_000; // tom tat tung ma + thi truong
export const CHU_KY_CHI_TIET_MS = 180_000; // + chuoi theo phut va volume profile cua tung ma (nang hon)
export const CHI_SO_THEO_DOI = ["VNINDEX", "VN30", "VN100", "HNX", "HNX30", "UPCOM"]; // ten hop le cua DNSE (da thu REST market-index)

// gio VN: thu 2-6, 08:55-15:10
export function trongGioDongTien(d = new Date()) {
  const v = new Date(d.getTime() + 7 * 3600e3);
  const thu = v.getUTCDay(), phut = v.getUTCHours() * 60 + v.getUTCMinutes();
  return thu >= 1 && thu <= 5 && phut >= 8 * 60 + 55 && phut <= 15 * 60 + 10;
}

// ====== BU DU LIEU TU REST (Hieu 02/12/2026: "dong tien trong phien hay bi loi, hay bi mat du lieu") ======
// Bo gop (BoGopDongTien) nam TRONG BO NHO va chi nhan tick moi qua WebSocket. Engine khoi dong lai giua phien (bi loi / mat mang / het o dia -> CHAY_REALTIME_UPLOAD.bat tu bat lai sau 5 giay) hoac ket noi tick
// bi rot roi noi lai thi MAT toan bo phan da khop truoc do, ma goi upload sau lai GHI DE len web (dong_tien_ma) -> web chi con so tu luc khoi dong. Cach sua: bu lai tu REST /price/{ma}/trades (cung nguon, cung don vi
// voi tick WebSocket - xem chayThuDnseReplayNhieuMa.mjs), trong khi cac ban tin WebSocket moi duoc xep hang cho roi khop vao theo moc gio (khong tinh trung).
export const BO_SUNG_SONG_SONG = 3;
export const DONG_BO_LAI_TOI_THIEU_MS = 5 * 60_000;
const DONG_BO_TOI_DA_MS = 12 * 60_000;
const HANG_CHO_TOI_DA = 400_000;
const LOI_LIEN_TIEP_TOI_DA = 15;

// gio VN: { ngay "yyyy-mm-dd", thu (0 = Chu nhat), phut (tu 00:00) }
export function ngayGioVN(d = new Date()) {
  const v = new Date(d.getTime() + 7 * 3600e3);
  return { ngay: v.toISOString().slice(0, 10), thu: v.getUTCDay(), phut: v.getUTCHours() * 60 + v.getUTCMinutes() };
}
// ngay lam viec, tu 08:56 (co the da co khop) den 15:40 (sau goi chot cuoi ngay thi khong con gi de bu)
export function trongKhungBuDuLieu(d = new Date()) {
  const { thu, phut } = ngayGioVN(d);
  return thu >= 1 && thu <= 5 && phut >= 8 * 60 + 56 && phut <= 15 * 60 + 40;
}

const ngu = (ms) => new Promise((r) => setTimeout(r, ms));
const tsGiay = (iso) => Math.floor(new Date(iso).getTime() / 1000);

// goi REST, thu lai khi loi mang / 429 / 5xx (loi 4xx khac thi thu lai vo ich)
async function goiREST(fn, { thuLai = 3, cho = 1500 } = {}) {
  let r = { status: 0 };
  for (let i = 0; i < thuLai; i++) {
    try {
      r = await fn();
    } catch (e) {
      r = { status: 0, loi: e.message };
    }
    if (r.status === 200) return r;
    if (r.status >= 400 && r.status < 500 && r.status !== 429) return r;
    if (i < thuLai - 1) await ngu(cho * (i + 1));
  }
  return r;
}

// TOAN BO tick khop lien tuc (G1) cua 1 ma tu 08:55 den gio, sap theo thu tu khop. REST toi da 1000 ban ghi / lan, moi nhat truoc, trang tiep theo di lui bang `to` (xem tai lieu o dau chayThuDnseReplayNhieuMa.mjs).
// ok = false neu 1 trang that bai -> ds chi la phan moi nhat.
export async function layTickPhienREST(md, ma, ngay, { tuGio = "08:55:00", denTs = Math.floor(Date.now() / 1000) + 120, toiDaGoi = 400, thuLai = 3, cho = 1500 } = {}) {
  const tu = tsGiay(`${ngay}T${tuGio}+07:00`);
  let den = denTs;
  const duy = new Map();
  let khong = 0;
  let ok = true;
  for (let goi = 0; den > tu && goi < toiDaGoi; goi++) {
    const r = await goiREST(() => md.trades(ma, tu, den, { limit: 1000 }), { thuLai, cho });
    if (r.status !== 200) {
      ok = false;
      break;
    }
    const ds = r.json?.trades ?? [];
    if (!ds.length) break;
    const truoc = duy.size;
    for (const x of ds) duy.set(`${x.time}|${x.matchPrice}|${x.matchQtty}|${x.totalVolumeTraded}`, x);
    const tp = phanTichThoiGian(ds[ds.length - 1].time);
    if (!tp) break;
    const giay = tsGiay(`${tp.ngay}T${tp.gio}+07:00`);
    if (duy.size === truoc) {
      if (++khong > 3) break;
      den = giay - 1;
      continue;
    }
    khong = 0;
    den = giay === den ? giay - 1 : giay;
  }
  const ds = [...duy.values()].sort((a, b) => (a.totalVolumeTraded - b.totalVolumeTraded) || (a.time < b.time ? -1 : 1));
  return { ds, ok };
}

// Dung lai bo gop MOI tu REST cho moi ma, roi khop cac ban tin WebSocket da xep hang (chi lay tick SAU tick REST cuoi cua ma do). Tra { bo, soTick, thatBai: Set, huy: string | null }.
export async function dungBoTuREST({ md, dsMa, ngay, taoBo, hangCho, boCu = null, log = () => {}, songSong = BO_SUNG_SONG_SONG, tuGio = "08:55:00", chiSoTheoDoi = CHI_SO_THEO_DOI, hanMs = DONG_BO_TOI_DA_MS, cho = 1500 }) {
  const t0 = Date.now();
  const boMoi = taoBo();
  const catTheoMa = new Map(); // ma -> ms (trong ngay) cua tick REST cuoi: ban tin WebSocket <= moc nay da nam trong REST
  const thatBai = new Set();
  const hang = [...dsMa];
  let loiLienTiep = 0;
  let huy = null;
  let soTick = 0;
  const denTs = Math.floor(Date.now() / 1000) + 120;
  async function xuLy(ma) {
    const { ds, ok } = await layTickPhienREST(md, ma, ngay, { tuGio, denTs, cho });
    if (!ok) {
      thatBai.add(ma);
      loiLienTiep++;
    } else loiLienTiep = 0;
    let cuoi = -1;
    for (const x of ds) {
      if (boMoi.nhanTick(x)) soTick++;
      const tp = phanTichThoiGian(x.time);
      if (tp && tp.ngay === ngay && tp.ms > cuoi) cuoi = tp.ms;
    }
    catTheoMa.set(ma, cuoi);
    if (!ds.length && !ok) return;
    const fr = await goiREST(() => md.nuocNgoai(ma, tsGiay(`${ngay}T${tuGio}+07:00`), denTs, { limit: 1 }), { cho });
    const f = fr.json?.foreigners?.[0];
    if (fr.status === 200 && f) boMoi.nhanNuocNgoai({ ...f, symbol: ma });
  }
  await Promise.all(
    Array.from({ length: songSong }, async () => {
      while (hang.length && !huy) {
        if (Date.now() - t0 > hanMs) huy = "qua thoi gian";
        else if (loiLienTiep >= LOI_LIEN_TIEP_TOI_DA) huy = `REST loi lien tiep ${loiLienTiep} ma`;
        else if (hangCho.length > HANG_CHO_TOI_DA) huy = "hang cho ban tin WebSocket qua lon";
        if (huy) return;
        try {
          await xuLy(hang.shift());
        } catch (e) {
          loiLienTiep++;
          log(`bu REST LOI ${e.message}`);
        }
      }
    })
  );
  if (huy) return { bo: null, soTick, thatBai, huy };
  for (const ten of chiSoTheoDoi) {
    const r = await goiREST(() => md.chiSo(ten, { from: tsGiay(`${ngay}T${tuGio}+07:00`), to: denTs, limit: 1 }), { cho });
    const x = r.json?.marketIndices?.[0];
    if (r.status === 200 && x) boMoi.nhanChiSo(x);
  }
  // khop cac ban tin WebSocket xep hang trong luc bu: tick chi lay khi SAU tick REST cuoi cua ma; khoi ngoai / chi so la gia tri luy ke -> ban tin moi nhat thang
  for (const [loai, doi] of hangCho) {
    if (loai === "te") {
      const tp = phanTichThoiGian(doi.time);
      if (tp && tp.ngay === ngay && tp.ms <= (catTheoMa.get(doi.symbol) ?? -1)) continue;
      if (boMoi.nhanTick(doi)) soTick++;
    } else if (loai === "f") boMoi.nhanNuocNgoai(doi);
    else if (loai === "mi") boMoi.nhanChiSo(doi);
  }
  // ma bu REST that bai: giu trang thai cu neu no day du hon
  if (boCu) for (const ma of thatBai) if ((boCu.ma.get(ma)?.kl ?? 0) > (boMoi.ma.get(ma)?.kl ?? 0)) boMoi.ma.set(ma, boCu.ma.get(ma));
  return { bo: boMoi, soTick, thatBai, huy: null };
}

export function khoiDongDongTien({ apiKey, apiSecret, dsMa, upload = null, kichThuoc = 196, log = (s) => console.log(`[dong-tien] ${s}`), ketNoi = ketNoiWebSocketDNSE, chiTrongGio = true, rest = null, doiBuKhoiDongMs = 15_000, songSongBu = BO_SUNG_SONG_SONG, choThuLaiMs = 1500, homNay = ngayGioVN, themVaoMa = null }) {
  const taoBo = () => new BoGopDongTien({ vn30: VN30 });
  let bo = taoBo();
  const demLoai = {};
  // dang bu du lieu tu REST: moi ban tin WebSocket van vao bo hien tai nhu thuong, DONG THOI xep hang de khop vao bo moi
  let dangBu = false;
  let chanUpload = false; // luc khoi dong bo dang rong -> khong day de len du lieu cu tren web
  let hangCho = [];
  let lanBuCuoi = 0;
  let henBuLai = null;
  const onData = (loai, doi) => {
    demLoai[loai] = (demLoai[loai] ?? 0) + 1;
    if (dangBu && (loai === "te" || loai === "f" || loai === "mi")) hangCho.push([loai, doi]);
    if (loai === "te") bo.nhanTick(doi);
    else if (loai === "f") bo.nhanNuocNgoai(doi);
    else if (loai === "mi") bo.nhanChiSo(doi);
  };
  const dsKetNoi = [];
  const dsMaTheoDoi = dsMa.filter((m) => m !== "VNINDEX");
  const nhom = chiaNhoMang(dsMaTheoDoi, kichThuoc);
  const datLichBuLai = (lyDo) => {
    if (!rest || henBuLai) return;
    const cho = Math.max(10_000, lanBuCuoi + DONG_BO_LAI_TOI_THIEU_MS - Date.now());
    log(`${lyDo}: se bu lai tu REST sau ${Math.round(cho / 1000)} giay`);
    henBuLai = setTimeout(() => {
      henBuLai = null;
      buTuREST({ lyDo, khoiDong: false });
    }, cho);
  };
  nhom.forEach((ds, i) => {
    for (const [kenh, ten] of [["tick_extra.G1.json", "tick"], ["foreign.G1.json", "nn"]]) {
      dsKetNoi.push(
        ketNoi({ apiKey, apiSecret }, { kenh: [{ name: kenh, symbols: ds }], onTrangThai: (s) => log(`[${ten}#${i + 1}] ${s}`), onLoi: (e) => log(`[${ten}#${i + 1}] LOI ${e.message}`), onData, onKetNoiLai: ten === "tick" ? () => datLichBuLai(`[tick#${i + 1}] noi lai sau khi rot ket noi`) : undefined })
      );
    }
  });
  if (nhom.length * 2 + 1 + 4 > 10) log(`CANH BAO: ${nhom.length * 2 + 1} ket noi dong tien + 4 ket noi cua engine > 10 ket noi toi da cua tai khoan - kiem tra so ma (${dsMa.length}).`);
  dsKetNoi.push(
    ketNoi({ apiKey, apiSecret }, { kenh: CHI_SO_THEO_DOI.map((n) => ({ name: `market_index.${n}.json`, symbols: [] })), onTrangThai: (s) => log(`[chi so] ${s}`), onLoi: (e) => log(`[chi so] LOI ${e.message}`), onData })
  );

  let dangGui = false;
  let tickLanTruoc = -1;
  async function buTuREST({ lyDo, khoiDong }) {
    if (!rest || dangBu) return;
    const { ngay } = homNay();
    dangBu = true;
    chanUpload = khoiDong; // khoi dong: bo dang rong, KHONG day len (se ghi de du lieu cu tren web) cho den khi bu xong
    hangCho = [];
    lanBuCuoi = Date.now();
    const t0 = Date.now();
    log(`${lyDo}: bat dau bu du lieu ${ngay} tu REST (${dsMaTheoDoi.length} ma)...`);
    try {
      const kq = await dungBoTuREST({ md: rest, dsMa: dsMaTheoDoi, ngay, taoBo, hangCho, boCu: khoiDong ? null : bo, log, songSong: songSongBu, cho: choThuLaiMs });
      if (kq.huy || !kq.bo) {
        log(`bu REST BO CUOC (${kq.huy}) - giu du lieu dang co${khoiDong ? " (chi tu luc khoi dong)" : ""}`);
      } else {
        bo = kq.bo;
        tickLanTruoc = -1;
        log(`bu REST XONG sau ${Math.round((Date.now() - t0) / 1000)} giay: ${bo.ma.size} ma, ${kq.soTick} tick${kq.thatBai.size ? `, ${kq.thatBai.size} ma loi REST (${[...kq.thatBai].slice(0, 8).join(",")})` : ""}`);
      }
    } catch (e) {
      log(`bu REST LOI ${e.message}`);
    } finally {
      dangBu = false;
      chanUpload = false;
      hangCho = [];
    }
    gui({ chiTiet: true }); // day ngay ban day du len web, khong doi chu ky 3 phut
  }
  if (rest && doiBuKhoiDongMs >= 0 && (!chiTrongGio || trongKhungBuDuLieu())) {
    henBuLai = setTimeout(() => {
      henBuLai = null;
      buTuREST({ lyDo: "khoi dong", khoiDong: true });
    }, doiBuKhoiDongMs);
  }

  async function gui({ chiTiet }) {
    if (!upload || dangGui || chanUpload) return;
    if (bo.ngay == null || (bo.soTick === 0 && bo.chiSo.size === 0)) return;
    if (bo.soTick === tickLanTruoc && !chiTiet) return; // khong co khop moi
    dangGui = true;
    try {
      const anh = bo.chupAnh({ chiTiet });
      const tongHop = tongHopThiTruong(anh, { nganhCuaMa });
      // Phan them theo ma (so lenh, tran / san) gui kem tom tat tung ma; sau tongHop de khong lot vao so toan thi truong.
      if (themVaoMa) {
        for (const [ma, t] of Object.entries(anh.ma)) {
          try {
            Object.assign(t, themVaoMa(ma));
          } catch {
            // phan them loi thi bo qua, khong duoc lam hong goi dong tien
          }
        }
      }
      const goi ={ ngay: anh.ngay, luc: new Date().toISOString(), nguong: anh.nguong, chiTiet, thiTruong: { ...anh.thiTruong, ...tongHop }, ma: anh.ma };
      const body = gzipSync(JSON.stringify(goi));
      const res = await fetch(`${upload.goc}/api/upload-dong-tien`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "Content-Encoding": "gzip", "x-api-key": upload.key },
        body,
        signal: AbortSignal.timeout(60000),
      });
      tickLanTruoc = bo.soTick;
      log(`upload ${chiTiet ? "chi tiet" : "tom tat"}: HTTP ${res.status} (${(body.length / 1024).toFixed(0)} KB nen, ${Object.keys(anh.ma).length} ma, ${bo.soTick} tick)`);
    } catch (e) {
      log(`upload LOI: ${e.message}`);
    } finally {
      dangGui = false;
    }
  }

  const hen1 = setInterval(() => {
    if (chiTrongGio && !trongGioDongTien()) return;
    gui({ chiTiet: false });
  }, CHU_KY_TOM_TAT_MS);
  const hen2 = setInterval(() => {
    if (chiTrongGio && !trongGioDongTien()) return;
    gui({ chiTiet: true });
  }, CHU_KY_CHI_TIET_MS);
  // nhat ky suc khoe 5 phut / lan: so ban tin theo loai (te = tick co chieu, f = khoi ngoai, mi = chi so), so chieu khop la
  const hen3 = setInterval(() => {
    if (chiTrongGio && !trongGioDongTien()) return;
    // KIEM TRA DON VI KL: tong KL tick (da nhan he so 10) / tong KL ca 3 san theo chi so (VNINDEX + HNX + UPCOM, so co phieu that) phai ~ 0,85-1,0 (thieu phan thoa thuan / lo le); ~0,1 hoac ~10 = sai he so
    let klTick = 0;
    for (const s of bo.ma.values()) klTick += s.kl;
    const klSan = ["VNINDEX", "HNX", "UPCOM"].reduce((t, k) => t + (bo.chiSo.get(k)?.kl ?? 0), 0);
    log(`suc khoe: ban tin ${JSON.stringify(demLoai)} | ngay ${bo.ngay} | ${bo.ma.size} ma | chieu la ${bo.demChieuLa} | KL tick/KL san = ${klSan > 0 ? (klTick / klSan).toFixed(2) : "?"}`);
  }, 5 * 60_000);

  return {
    get bo() {
      return bo;
    },
    demLoai,
    // dang bu REST? (de test / chan doan)
    get dangBu() {
      return dangBu;
    },
    // goi lan cuoi cung (ket qua ATC ~14:45:05 + chi tiet) truoc khi dung dich vu
    async chotCuoiNgay() {
      chanUpload = false;
      await gui({ chiTiet: true });
    },
    // bu ngay (chan doan / goi tay)
    buNgay: (lyDo = "thu cong") => buTuREST({ lyDo, khoiDong: false }),
    dong() {
      if (henBuLai) clearTimeout(henBuLai);
      clearInterval(hen1);
      clearInterval(hen2);
      clearInterval(hen3);
      dsKetNoi.forEach((k) => k.dong());
    },
  };
}

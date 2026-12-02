// CANH BAO DINH: ban DOI XUNG cua engine/loi/checklistBatDay.js (checklist bat day). Cung 8 dieu kien, cung thang diem (toi da 9, bao khi vuot 5), nhung lat nguoc: tang nong thay vi chiet khau, qua mua thay vi qua ban, dinh sau thap hon thay vi day sau cao hon...
// KHONG DUNG TREN WEB: kiem chung 02/12/2026 (engine/dich-vu/nghienCuuCanhBaoDinh.mjs) cho thay diem cao KHONG bao truoc nhip giam (diem >= 5 -> 20 phien sau +3,2% so voi nen +1,2%). Chi giu lam cong cu nghien cuu. Nhan "Dinh" (climax) da thu tren bieu do roi BO ngay 02/12/2026 vi bao khong chinh xac.
// KHAC voi checklist bat day: KHONG co AFL tuong ung - day la bo dieu kien moi.
// Nhat ky SU KIEN nhu tinhChecklistBatDay: 1 ma tra ve NHIEU dong (moi dong = 1 lan tong diem vuot nguong trong QUA KHU). Chi so "pct_sau_*" la % GIA THAY DOI sau 5 / 10 / 20 phien; canh bao dung khi gia GIAM (am).
import { hhv, llv, sma, ref, valueWhen } from "./mang.js";
import { rsi, mfi } from "./taChiBao.js";
import { VN100 } from "../danh-sach/vn100.js";

export const NGUONG_CANH_BAO_DINH = 5;
const SO_NEN_TOI_THIEU = 260; // can du cho LLV(L,252) / MA200 co y nghia, giong checklist bat day

// Thong so mac dinh cua tung dieu kien (doi xung voi bat day: chiet khau 20% / RSI 35 / MFI 30 / %R -80 / duoi MA200 12% / FTD tang 1,25% khi chiet khau 15%).
// Nghien cuu co the truyen thong so khac qua tham so thu 2 cua cac ham tinh.
export const THAM_SO_DINH = {
  tangSoDay: 30, // D1: gia cao hon day 252 phien tu bao nhieu % tro len
  rsiQuaMua: 65, // D2: RSI(14) tren muc nay +0,5 diem
  mfiQuaMua: 70, // D2: MFI(14) tren muc nay +0,5 diem
  wprQuaMua: -20, // D3: Williams %R(14) tren muc nay
  tren200: 15, // D4: gia cao hon MA200 tu bao nhieu % tro len
  ngayPhanPhoiGiam: 1.25, // D9: phien giam it nhat bao nhieu % (kem khoi luong cao hon hom truoc)
  vungPhanPhoi: 20, // D9: chi tinh khi gia dang cao hon day 252 phien tu bao nhieu % tro len
};

// Phan TINH TOAN dung chung: tra ve cac mang theo tung phien (dung cho su kien lich su va trang thai HIEN TAI).
function tinhMang(nen, tp = THAM_SO_DINH) {
  const high = nen.map((b) => b.h);
  const low = nen.map((b) => b.l);
  const close = nen.map((b) => b.c);
  const volume = nen.map((b) => b.v);

  // D1: tang nong - gia cao hon day 252 phien tu `tangSoDay`% (doi xung "chiet khau so voi dinh 252 phien").
  const day252 = llv(low, 252);
  const tangSoDay = close.map((c, i) => (day252[i] > 0 ? ((c - day252[i]) / day252[i]) * 100 : null));
  const d1TangNong = tangSoDay.map((v) => v != null && v >= tp.tangSoDay);

  // D2: qua mua (RSI > rsiQuaMua hoac MFI > mfiQuaMua, moi dieu kien 0,5 diem, cong don toi da 1).
  const rsiVal = rsi({ close }, 14);
  const mfiVal = mfi({ high, low, close, volume }, 14);
  const d2QuaMua = close.map((_, i) => (rsiVal[i] != null && rsiVal[i] > tp.rsiQuaMua ? 0.5 : 0) + (mfiVal[i] != null && mfiVal[i] > tp.mfiQuaMua ? 0.5 : 0));

  // D3: Williams %R > -20 (san tran 14 phien).
  const hh14 = hhv(high, 14);
  const ll14 = llv(low, 14);
  const wpr = close.map((c, i) => (hh14[i] != null && ll14[i] != null && hh14[i] !== ll14[i] ? ((hh14[i] - c) / (hh14[i] - ll14[i])) * -100 : 0));
  const d3Wpr = wpr.map((v) => v > tp.wprQuaMua);

  // D4: gia cao hon MA200 tu `tren200`%.
  const ma200 = sma(close, 200);
  const ma200Dev = close.map((c, i) => (ma200[i] > 0 ? ((c - ma200[i]) / ma200[i]) * 100 : 0));
  const d4Ma200 = ma200Dev.map((v) => v >= tp.tren200);

  const nhomMotDiem = close.map((_, i) => (d1TangNong[i] ? 1 : 0) + d2QuaMua[i] + (d3Wpr[i] ? 1 : 0) + (d4Ma200[i] ? 1 : 0));

  // D6: buying climax - TANG gia + khoi luong dot bien + bien do nen dot bien (doi xung capitulation).
  const avgVol20 = sma(volume, 20);
  const bienDoNen = high.map((h, i) => h - low[i]);
  const avgBienDo20 = sma(bienDoNen, 20);
  const d6Climax = close.map(
    (c, i) => i > 0 && avgVol20[i] != null && avgBienDo20[i] != null && c > close[i - 1] && volume[i] > avgVol20[i] * 2 && bienDoNen[i] > avgBienDo20[i] * 1.5
  );

  // D7/D8: phan ky am / dong thuan RSI tai dinh cuc bo (2 lan dinh gan nhat trong 20 phien).
  const dinh20 = hhv(high, 20);
  const isLocalHigh = high.map((h, i) => dinh20[i] != null && h === dinh20[i]);
  const prevHighRSI = valueWhen(isLocalHigh, rsiVal, 2);
  const prevHighPrice = valueWhen(isLocalHigh, high, 2);
  const d7PhanKyAm = high.map(
    (h, i) => isLocalHigh[i] && prevHighPrice[i] != null && h > prevHighPrice[i] && rsiVal[i] != null && prevHighRSI[i] != null && rsiVal[i] < prevHighRSI[i]
  );
  const d8DinhSauThapHon = high.map((h, i) => isLocalHigh[i] && prevHighPrice[i] != null && h < prevHighPrice[i]);
  const nhomHaiDiem = close.map((_, i) => (d6Climax[i] ? 1 : 0) + (d7PhanKyAm[i] ? 1 : 0) + (d8DinhSauThapHon[i] ? 1 : 0));

  // D9: distribution day (doi xung follow-through day): GIAM manh kem khoi luong cao hon hom truoc, khi gia dang o vung tang nong.
  const giamManh = close.map((c, i) => i > 0 && c <= close[i - 1] * (1 - tp.ngayPhanPhoiGiam / 100) && volume[i] > volume[i - 1]);
  const dangOVungDinh = tangSoDay.map((v) => v != null && v >= tp.vungPhanPhoi);
  const d9Phanphoi = close.map((_, i) => giamManh[i] && dangOVungDinh[i]);
  const diemPhanPhoi = d9Phanphoi.map((v) => (v ? 2 : 0));

  const tongDiemRiengMa = close.map((_, i) => nhomMotDiem[i] + nhomHaiDiem[i] + diemPhanPhoi[i]);
  return { high, low, close, volume, tangSoDay, d1TangNong, rsiVal, mfiVal, d2QuaMua, wpr, d3Wpr, ma200Dev, d4Ma200, d6Climax, d7PhanKyAm, d8DinhSauThapHon, d9Phanphoi, diemPhanPhoi, nhomMotDiem, nhomHaiDiem, tongDiemRiengMa, avgVol20 };
}

// nen: [{t: "YYYY-MM-DD", o, h, l, c, v}] tang dan (index 0 = cu nhat).
// Tra ve [{ ngay, diem, gia_luc_tin_hieu, pct_sau_5, pct_sau_10, pct_sau_20, tang_so_day, rsi, climax, phan_phoi }].
// nguong: diem kich hoat (mac dinh 5); tp: thong so tung dieu kien (mac dinh THAM_SO_DINH); gtgdToiThieuTy: loc thanh khoan khi mo rong ra moi ma (null = khong loc, VN100).
export function tinhCanhBaoDinh(nen, { namBatDauTheoDoi = 2024, gtgdToiThieuTy = null, nguong = NGUONG_CANH_BAO_DINH, tp = THAM_SO_DINH } = {}) {
  const n = nen.length;
  if (n < SO_NEN_TOI_THIEU) return [];
  const { close, volume, tangSoDay, rsiVal, d6Climax, d9Phanphoi, tongDiemRiengMa } = tinhMang(nen, tp);

  // Tin hieu = SU KIEN (vuot nguong DUNG NGAY hom do), khong phai trang thai giu.
  const chiTuNam = nen.map((b) => namBatDauTheoDoi <= 0 || Number(b.t.slice(0, 4)) >= namBatDauTheoDoi);
  const kichHoat = tongDiemRiengMa.map((d, i) => i > 0 && d >= nguong && tongDiemRiengMa[i - 1] < nguong && chiTuNam[i]);

  const gia5 = ref(close, 5);
  const gia10 = ref(close, 10);
  const gia20 = ref(close, 20);
  const ketQua = [];
  for (let i = 0; i < n; i++) {
    if (!kichHoat[i]) continue;
    if (gtgdToiThieuTy != null) {
      if (i < 19) continue;
      let s = 0;
      for (let j = i - 19; j <= i; j++) s += (close[j] * volume[j]) / 1e6;
      if (!(s / 20 >= gtgdToiThieuTy)) continue;
    }
    const g = close[i];
    ketQua.push({
      ngay: nen[i].t,
      diem: tongDiemRiengMa[i],
      gia_luc_tin_hieu: g,
      pct_sau_5: gia5[i] != null ? (gia5[i] / g - 1) * 100 : null,
      pct_sau_10: gia10[i] != null ? (gia10[i] / g - 1) * 100 : null,
      pct_sau_20: gia20[i] != null ? (gia20[i] / g - 1) * 100 : null,
      tang_so_day: tangSoDay[i],
      rsi: rsiVal[i],
      climax: d6Climax[i],
      phan_phoi: d9Phanphoi[i],
    });
  }
  return ketQua;
}

// TRANG THAI HIEN TAI cua 1 ma (phien cuoi): tong diem + tung dieu kien dang dat hay chua. null neu chua du du lieu.
// Diem toi da: nhom 1 = 4 (tang nong, qua mua 0,5 + 0,5, Williams %R, tren MA200), nhom 2 = 3 (climax, phan ky am, dinh sau thap hon), phan phoi = 2.
// Luu y: climax / phan ky / dinh sau thap hon / phan phoi la dieu kien CUA PHIEN CUOI (chi dat khi phien cuoi la phien do).
export function tinhCanhBaoDinhHienTai(nen, tp = THAM_SO_DINH) {
  if (!Array.isArray(nen) || nen.length < SO_NEN_TOI_THIEU) return null;
  const m = tinhMang(nen, tp);
  const i = nen.length - 1;
  const so = (v) => (v == null || !Number.isFinite(v) ? null : v);
  return {
    diem: m.tongDiemRiengMa[i],
    tang_so_day: so(m.tangSoDay[i]),
    d1: m.d1TangNong[i] ? 1 : 0,
    d2: m.d2QuaMua[i],
    d3: m.d3Wpr[i] ? 1 : 0,
    d4: m.d4Ma200[i] ? 1 : 0,
    d6: m.d6Climax[i] ? 1 : 0,
    d7: m.d7PhanKyAm[i] ? 1 : 0,
    d8: m.d8DinhSauThapHon[i] ? 1 : 0,
    d9: m.d9Phanphoi[i] ? 2 : 0,
  };
}

// Toan bo ma trong nenTheoMa (Map<ma, nen[]>): VN100 khong loc thanh khoan (vn100 = true), ma ngoai VN100 chi tinh khi GTGD TB20 tai ngay tin hieu >= gtgdNgoaiVn100Ty (mac dinh 3 ty), vn100 = false - giong checklist bat day.
export function tinhCanhBaoDinhToanBo(nenTheoMa, opts = {}) {
  const { gtgdNgoaiVn100Ty = 3, ...rest } = opts;
  const vn100 = new Set(VN100);
  const ketQua = [];
  for (const [ma, nen] of nenTheoMa) {
    if (!nen) continue;
    const laVn100 = vn100.has(ma);
    for (const suKien of tinhCanhBaoDinh(nen, { ...rest, gtgdToiThieuTy: laVn100 ? null : gtgdNgoaiVn100Ty })) ketQua.push({ ma, ...suKien, vn100: laVn100 });
  }
  return ketQua;
}

function isoSangDMY(iso) {
  const [y, m, d] = iso.split("-");
  return `${Number(d)}/${Number(m)}/${y}`;
}
const so2 = (v) => (v == null ? "" : v.toFixed(2));
const bool01 = (v) => (v ? "1" : "0");

// CSV cho /api/upload-canh-bao-dinh: ma,ngay,diem,gia_luc_tin_hieu,pct_sau_5,pct_sau_10,pct_sau_20,tang_so_day,rsi,climax,phan_phoi,vn100
export function xayDungCsvCanhBaoDinh(dsSuKien) {
  const dong = ["ma,ngay,diem,gia_luc_tin_hieu,pct_sau_5,pct_sau_10,pct_sau_20,tang_so_day,rsi,climax,phan_phoi,vn100"];
  for (const s of dsSuKien) {
    dong.push([s.ma, isoSangDMY(s.ngay), so2(s.diem), so2(s.gia_luc_tin_hieu), so2(s.pct_sau_5), so2(s.pct_sau_10), so2(s.pct_sau_20), so2(s.tang_so_day), so2(s.rsi), bool01(s.climax), bool01(s.phan_phoi), bool01(s.vn100 !== false)].join(","));
  }
  return dong.join("\n") + "\n";
}

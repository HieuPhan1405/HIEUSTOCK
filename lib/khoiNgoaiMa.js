// Khoi ngoai mua / ban rong theo PHIEN cua tung ma (VNDirect finfo /v4/foreigns, du lieu cong khai, co ca phien dang chay trong ngay).
// netVol = KL mua rong (co phieu, gom ca thoa thuan), netVal = gia tri mua rong (dong). Tra mang TANG dan theo ngay, toi da `soPhien` phien gan nhat.
import { fetchThuLai } from "./fetchThuLai.js";

export const MA_NN_HOP_LE = /^[A-Z0-9]{2,12}$/;

export async function layKhoiNgoaiMa(ma, soPhien = 10) {
  const url = `https://api-finfo.vndirect.com.vn/v4/foreigns?q=code:${ma}&sort=tradingDate:desc&size=${soPhien}&fields=tradingDate,buyVol,sellVol,netVol,buyVal,sellVal,netVal`;
  const res = await fetchThuLai(url, { next: { revalidate: 60 } });
  if (!res.ok) throw new Error(`Nguồn khối ngoại trả về lỗi (HTTP ${res.status}).`);
  const j = await res.json();
  const so = (v) => (Number.isFinite(v) ? v : 0);
  return (j.data ?? [])
    .map((d) => ({
      ngay: d.tradingDate,
      mua: so(d.buyVol),
      ban: so(d.sellVol),
      rongKL: Number.isFinite(d.netVol) ? d.netVol : so(d.buyVol) - so(d.sellVol),
      rongTy: so(d.netVal) / 1e9,
    }))
    .sort((a, b) => (a.ngay < b.ngay ? -1 : 1));
}

// ---------- CA THI TRUONG (bo loc /bo-loc, dieu kien "khoi ngoai") ----------
export const SO_PHIEN_NN_TAT_CA = 10;

// rows [{ code, tradingDate, netVal }] -> { ngay: [moi nhat truoc], ma: { MA: [rong ty dong theo dung thu tu ngay] } }. Phien ma khong co dong = 0.
export function gomKhoiNgoai(rows, soPhien = SO_PHIEN_NN_TAT_CA) {
  const ngay = [...new Set((rows ?? []).map((d) => d.tradingDate).filter(Boolean))].sort().reverse().slice(0, soPhien);
  const viTri = new Map(ngay.map((d, i) => [d, i]));
  const ma = {};
  for (const d of rows ?? []) {
    const i = viTri.get(d.tradingDate);
    if (i === undefined || !/^[A-Z0-9]{3}$/.test(d.code ?? "")) continue; // chi co phieu (ma 3 ky tu)
    ma[d.code] ??= Array(ngay.length).fill(0);
    ma[d.code][i] = Math.round((Number(d.netVal) || 0) / 1e7) / 100;
  }
  return { ngay, ma };
}

// 1 lan goi lay moi co phieu cua ca ba san trong ~10 phien gan nhat
export async function layKhoiNgoaiTatCa(bayGio = Date.now()) {
  const tu = new Date(bayGio - 20 * 86400e3).toISOString().slice(0, 10);
  const url = `https://api-finfo.vndirect.com.vn/v4/foreigns?q=type:STOCK~tradingDate:gte:${tu}&sort=tradingDate:desc&size=30000&fields=code,tradingDate,netVal`;
  const res = await fetchThuLai(url, { next: { revalidate: 600 } });
  if (!res.ok) throw new Error(`Nguồn khối ngoại trả về lỗi (HTTP ${res.status}).`);
  const j = await res.json();
  const kq = gomKhoiNgoai(j.data);
  if (!kq.ngay.length) throw new Error("Nguồn khối ngoại chưa có dữ liệu.");
  return kq;
}

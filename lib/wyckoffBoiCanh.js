// Boi canh cho lop Wyckoff (22/12/2026): (1) doc khung TUAN, (2) suc manh tuong doi so voi VNINDEX - hai buoc trong "5 buoc" cua Wyckoff (xu huong lon, ma manh hon chi so).
// Ham THUAN, chi dung du lieu toi nen cuoi. Con so kiem dinh o components/BangWyckoff.js lay tu engine/dich-vu/nghienCuuWyckoffBoiCanh.mjs (389 ma, 2014-2026).
import { docWyckoff } from "./wyckoff.js";

const khoaNgay = (t) => String(t).slice(0, 10);

// nenTuan: nen tuan (cu -> moi). Tra ve xu huong tuan (gia vs duong trung binh 30 tuan, co xet huong cua duong) va cach doc Wyckoff tren khung tuan (can >= 120 tuan).
export function docKhungTuan(nenTuan) {
  if (!Array.isArray(nenTuan) || nenTuan.length < 40) return null;
  const n = nenTuan.length - 1;
  const sma = (e) => {
    let s = 0;
    for (let k = e - 29; k <= e; k++) s += nenTuan[k].c;
    return s / 30;
  };
  const s0 = sma(n), s5 = sma(n - 5), c = nenTuan[n].c;
  const xuHuong = c > s0 && s0 > s5 ? "len" : c < s0 && s0 < s5 ? "xuong" : "ngang";
  return { xuHuong, sma30: s0, giaCuoi: c, soTuan: nenTuan.length, wk: nenTuan.length >= 120 ? docWyckoff(nenTuan) : null };
}

// nen: nen ngay cua ma (cu -> moi), chiSo: nen ngay VNINDEX, iSC: chi so nen bat dau vung (cao trao). Ghep theo NGAY.
// Tra ve hieu loi suat 20/60/120 phien, duong RS (gia chia VNINDEX) co o dinh 60 phien khong, va tu dau vung.
export function sucManhTuongDoi(nen, chiSo, iSC) {
  if (!Array.isArray(nen) || !Array.isArray(chiSo) || nen.length < 70 || chiSo.length < 70) return null;
  const vi = new Map(chiSo.map((b, i) => [khoaNgay(b.t), i]));
  const T = nen.length - 1;
  const iT = vi.get(khoaNgay(nen[T].t));
  if (iT == null) return null;
  const doi = (tu, nhan) => {
    if (tu < 0 || tu >= T) return null;
    const j = vi.get(khoaNgay(nen[tu].t));
    if (j == null) return null;
    const cp = (nen[T].c / nen[tu].c - 1) * 100, cs = (chiSo[iT].c / chiSo[j].c - 1) * 100;
    return { ...nhan, cp, cs, chenh: cp - cs };
  };
  const cuaSo = [20, 60, 120].map((n) => doi(T - n, { n })).filter(Boolean);
  let max = 0, cuoi = 0;
  for (let k = T - 59; k <= T; k++) {
    const j = vi.get(khoaNgay(nen[k].t));
    if (j == null) continue;
    const v = nen[k].c / chiSo[j].c;
    if (v > max) max = v;
    if (k === T) cuoi = v;
  }
  return { cuaSo, rsMoi: cuoi > 0 ? cuoi >= 0.98 * max : null, tuVung: iSC != null ? doi(iSC, { t: khoaNgay(nen[iSC].t), n: T - iSC }) : null };
}

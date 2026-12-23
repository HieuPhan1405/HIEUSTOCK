// SUC MANH NGANH TINH TU MOT MOC CHUNG (23/12/2026, cach Duc Trong so cac nganh tu cung mot day): moi ma tinh loi suat tu gia dong cua tai moc toi phien cuoi,
// nganh lay TRUNG VI, so voi VN-Index cung khoang. Ham THUAN, import tuong doi de test tay: engine/test/sucManhTuMoc.test.mjs.
// KIEM DINH engine/dich-vu/nghienCuuNganhTuMoc.mjs: 2014-2021 nganh manh nhat tu moc di tiep tot hon, 2022-2026 gan nhu khong khac => de DOC dong tien, khong du doan.
import { NGANH_NHAN } from "./nganh.js";

const SO_MA_TOI_THIEU = 3; // giong bang xep hang RS
const TRE_TOI_DA = 10; // ma co phien cuoi cu hon VN-Index qua 10 ngay (tam ngung) thi bo
export const MOC_THUE_QUAN = "2025-04-09"; // day VN-Index sau tin thue doi ung (04/2025)

const trungVi = (a) => {
  const s = [...a].sort((x, y) => x - y);
  const g = s.length >> 1;
  return s.length % 2 ? s[g] : (s[g - 1] + s[g]) / 2;
};
const cachNgay = (a, b) => (Date.parse(b) - Date.parse(a)) / 86400000;
const viTriTruoc = (bars, t) => {
  let k = -1;
  for (let i = 0; i < bars.length && bars[i].t <= t; i++) k = i;
  return k;
};

// cac moc goi y tinh tu chinh du lieu VN-Index (250 phien = khoang 1 nam)
export function mocGoiY(vni) {
  if (!vni?.length) return [];
  const nam = vni.slice(-250);
  const day = nam.reduce((a, b) => (b.c < a.c ? b : a));
  const dinh = nam.reduce((a, b) => (b.c > a.c ? b : a));
  const cuoi = vni[vni.length - 1].t;
  const cuoiNamTruoc = `${Number(cuoi.slice(0, 4)) - 1}-12-31`;
  const k = viTriTruoc(vni, cuoiNamTruoc);
  return [
    ...(vni[0].t <= MOC_THUE_QUAN ? [{ khoa: "thue", nhan: "Đáy thuế quan", t: MOC_THUE_QUAN }] : []),
    { khoa: "day", nhan: "Đáy 1 năm", t: day.t },
    { khoa: "dinh", nhan: "Đỉnh 1 năm", t: dinh.t },
    ...(k >= 0 ? [{ khoa: "nam", nhan: "Từ đầu năm", t: vni[k].t }] : []),
  ];
}

// vni: nen VN-Index [{t, c}]; ds: [{ma, nganh, bars}]; tMoc "yyyy-mm-dd". Ngoai du lieu -> null.
export function sucManhTuMoc(vni, ds, tMoc) {
  if (!vni?.length || !tMoc) return null;
  const i0 = viTriTruoc(vni, tMoc);
  if (i0 < 0 || i0 >= vni.length - 1) return null;
  const tu = vni[i0], den = vni[vni.length - 1];
  const vniPct = (den.c / tu.c - 1) * 100;
  const nhom = {};
  let thieu = 0;
  for (const m of ds) {
    const b = m.bars;
    const a = b?.length ? viTriTruoc(b, tu.t) : -1;
    const z = b?.length ? viTriTruoc(b, den.t) : -1;
    if (a < 0 || z <= a || !(b[a].c > 0) || cachNgay(b[a].t, tu.t) > TRE_TOI_DA || cachNgay(b[z].t, den.t) > TRE_TOI_DA) {
      thieu++;
      continue;
    }
    (nhom[m.nganh] ||= []).push({ ma: m.ma, pct: (b[z].c / b[a].c - 1) * 100 });
  }
  // ma o GIUA toan thi truong: VN-Index tinh theo von hoa, vai ma lon co the keo chi so xa hon phan dong co phieu
  const tatCaMa = Object.values(nhom).flat();
  const thiTruong = tatCaMa.length ? trungVi(tatCaMa.map((x) => x.pct)) : null;
  const nganh = Object.entries(nhom)
    .filter(([, v]) => v.length >= SO_MA_TOI_THIEU)
    .map(([khoa, v]) => {
      v.sort((x, y) => y.pct - x.pct);
      const giua = trungVi(v.map((x) => x.pct));
      return { khoa, nhan: NGANH_NHAN[khoa] || khoa, soMa: v.length, pct: giua, hon: giua - vniPct, honTT: giua - thiTruong, tyHon: (v.filter((x) => x.pct > vniPct).length / v.length) * 100, cacMa: v };
    })
    .sort((x, y) => y.pct - x.pct);
  return { tu: tu.t, den: den.t, vni: { tu: tu.c, den: den.c, pct: vniPct }, thiTruong, nganh, thieu };
}

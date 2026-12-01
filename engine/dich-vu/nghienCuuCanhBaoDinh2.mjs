// CANH BAO DINH (vong 2): vong 1 (nghienCuuCanhBaoDinh.mjs) cho thay checklist doi xung "qua mua / tang nong" KHONG bao truoc duoc nhip giam (diem cao -> 20 phien sau con TANG nhieu hon muc nen).
// Giong cach bat day can phien XAC NHAN (qua ban != day; diem B = lay lai Tenkan + Kijun), o day thu cac dinh nghia "da tang nong roi GAY": mirror diem B, thung Kijun, ngay phan phoi, climax, phan ky, thung day 10 phien...
// Thang do giong vong 1: vao MO CUA phien sau, loi nhuan sau 5 / 10 / 20 phien, "vuot troi" = tru TB cung ngay cua toan vu tru; ty le giam >= 8% trong 20 phien.
// Chay: node engine/dich-vu/nghienCuuCanhBaoDinh2.mjs
import { readFileSync } from "node:fs";
import { hhv, llv, sma } from "../loi/mang.js";
import { rsi } from "../loi/taChiBao.js";
import { tinhIchimoku } from "../loi/ichimoku.js";
import { VN100 } from "../danh-sach/vn100.js";

const nen = JSON.parse(readFileSync(new URL("../output/nen_dai.json", import.meta.url), "utf8"));
const vn100 = new Set(VN100);
const MOC = "2022-07-01";
const HOLD = [5, 10, 20];
const NAM_BAT_DAU = 2014;
const tb = (a) => (a.length ? a.reduce((s, x) => s + x, 0) / a.length : NaN);
const p = (x, d = 2) => (Number.isFinite(x) ? x.toFixed(d) : "—");
const loi = (ds, i, h) => (i + 1 + h < ds.length && ds[i + 1].o > 0 ? (ds[i + 1 + h].c / ds[i + 1].o - 1) * 100 : null);
function giam8(ds, i) {
  if (i + 21 >= ds.length || !(ds[i + 1].o > 0)) return null;
  let min = Infinity;
  for (let j = i + 1; j <= i + 21; j++) if (ds[j].c < min) min = ds[j].c;
  return (min / ds[i + 1].o - 1) * 100 <= -8;
}

// ---- chuan bi tung ma ----
const vuTru = [];
for (const [ma, ds] of Object.entries(nen)) {
  if (!ds || ds.length < 300) continue;
  const high = ds.map((b) => b.h), low = ds.map((b) => b.l), close = ds.map((b) => b.c), vol = ds.map((b) => b.v), open = ds.map((b) => b.o);
  const gtgd = ds.map((_, i) => { if (i < 19) return null; let s = 0; for (let j = i - 19; j <= i; j++) s += (close[j] * vol[j]) / 1e6; return s / 20; });
  const ich = tinhIchimoku({ high, low, close });
  vuTru.push({
    ma, ds, laVn100: vn100.has(ma), gtgd, high, low, close, vol, open,
    tenkan: ich.tenkan, kijun: ich.kijun,
    h20: hhv(high, 20), l20: llv(low, 20), h252: hhv(high, 252), l252: llv(low, 252), l10: llv(low, 10),
    ma20: sma(close, 20), ma50: sma(close, 50), av20: sma(vol, 20), rsi: rsi({ close }, 14),
  });
}

// ---- muc nen theo ngay ----
const nenNgay = new Map();
for (const s of vuTru) {
  for (let i = 260; i + 1 < s.ds.length; i++) {
    if (Number(s.ds[i].t.slice(0, 4)) < NAM_BAT_DAU) continue;
    if (!s.laVn100 && !(s.gtgd[i] >= 3)) continue;
    let e = nenNgay.get(s.ds[i].t);
    if (!e) nenNgay.set(s.ds[i].t, (e = { s: [0, 0, 0], n: [0, 0, 0] }));
    HOLD.forEach((h, k) => { const r = loi(s.ds, i, h); if (r != null) { e.s[k] += r; e.n[k]++; } });
  }
}
const tbNgay = (ngay, k) => { const e = nenNgay.get(ngay); return e && e.n[k] ? e.s[k] / e.n[k] : null; };
let nenG = 0, nenN = 0;
for (const s of vuTru) for (let i = 260; i + 1 < s.ds.length; i++) { if (Number(s.ds[i].t.slice(0, 4)) < NAM_BAT_DAU) continue; if (!s.laVn100 && !(s.gtgd[i] >= 3)) continue; const g = giam8(s.ds, i); if (g != null) { nenN++; if (g) nenG++; } }
console.log(`Muc nen: giam >= 8% trong 20 phien = ${p((nenG / nenN) * 100, 1)}%`);

// ---- cac dinh nghia su kien: f(s, i) -> bool, cach nhau >= 10 nen cho moi ma ----
const tangTuDay20 = (s, i) => (s.l20[i] > 0 ? (s.close[i] / s.l20[i] - 1) * 100 : null);
const tangTuDay252 = (s, i) => (s.l252[i] > 0 ? (s.close[i] / s.l252[i] - 1) * 100 : null);
const duoiCaHai = (s, i) => s.tenkan[i] != null && s.kijun[i] != null && s.close[i] < s.tenkan[i] && s.close[i] < s.kijun[i];
const tren = (s, i) => s.kijun[i] != null && s.close[i] > s.kijun[i];
// mirror diem B: trong 11 nen gan nhat muc TANG lon nhat tu day 20 nen (dong cua) >= tu, dong cua < Tenkan va < Kijun, dinh 20 nen cach nen i >= 3 nen
function mirrorB(tu, den) {
  return (s, i) => {
    if (i < 30 || !duoiCaHai(s, i)) return false;
    let t = 0;
    for (let k = 0; k <= 10; k++) { const v = tangTuDay20(s, i - k); if (v != null && v > t) t = v; }
    if (!(t >= tu && t < den)) return false;
    let dinh = -Infinity, kd = i;
    for (let j = i - 19; j <= i; j++) if (s.high[j] >= dinh) { dinh = s.high[j]; kd = j; }
    return i - kd >= 3;
  };
}
const DEF = {
  "MIRROR B tang 20-30%": mirrorB(20, 30),
  "MIRROR B tang 30-50%": mirrorB(30, 50),
  "MIRROR B tang >= 50%": mirrorB(50, 1e9),
  "Thung Kijun sau chuoi tren >=10 nen, tang>=20%": (s, i) => i > 30 && s.close[i] < s.kijun[i] && [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].every((k) => s.close[i - k] > s.kijun[i - k]) && tangTuDay20(s, i - 1) >= 20,
  "Phan phoi: giam >=1,25% + KL > hom truoc, gia >= 90% dinh 252, tang>=50% tu day 252": (s, i) => i > 1 && s.close[i] <= s.close[i - 1] * 0.9875 && s.vol[i] > s.vol[i - 1] && s.close[i] >= 0.9 * s.h252[i] && tangTuDay252(s, i) >= 50,
  "Climax: tang + KL>2x + bien do>1,5x, tang>=50% tu day 252": (s, i) => { if (i < 30 || !(s.av20[i] > 0)) return false; let bd = 0; for (let j = i - 20; j < i; j++) bd += s.high[j] - s.low[j]; bd /= 20; return s.close[i] > s.close[i - 1] && s.vol[i] > 2 * s.av20[i] && s.high[i] - s.low[i] > 1.5 * bd && tangTuDay252(s, i) >= 50; },
  "Dao chieu ngoai: cao>hom truoc, dong<day hom truoc, KL>1,5x, gia>=90% dinh 252": (s, i) => i > 1 && s.high[i] > s.high[i - 1] && s.close[i] < s.low[i - 1] && s.vol[i] > 1.5 * s.av20[i] && s.close[i] >= 0.9 * s.h252[i],
  "Thung day 10 nen khi cach dinh 252 <10% trong 20 nen qua": (s, i) => { if (i < 30 || !(s.l10[i - 1] > 0)) return false; if (!(s.close[i] < s.l10[i - 1])) return false; for (let k = 1; k <= 20; k++) if (s.h20[i - k] != null && s.high[i - k] >= 0.9 * s.h252[i - k] && s.high[i - k] >= s.h252[i - k] * 0.9) return tangTuDay252(s, i) >= 30; return false; },
  "RSI roi vung qua mua: cat xuong 70 sau >75": (s, i) => i > 3 && s.rsi[i] != null && s.rsi[i] < 70 && s.rsi[i - 1] >= 70 && Math.max(...[1, 2, 3, 4, 5].map((k) => s.rsi[i - k] ?? 0)) > 75,
  "Dong cua < MA20 lan dau sau chuoi tren MA20 >=15 nen, tang>=30% tu day 252": (s, i) => i > 30 && s.close[i] < s.ma20[i] && [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15].every((k) => s.close[i - k] > s.ma20[i - k]) && tangTuDay252(s, i) >= 30,
};

function suKien(f) {
  const kq = [];
  for (const s of vuTru) {
    let ult = -99;
    for (let i = 260; i + 1 < s.ds.length; i++) {
      if (Number(s.ds[i].t.slice(0, 4)) < NAM_BAT_DAU) continue;
      if (!s.laVn100 && !(s.gtgd[i] >= 3)) continue;
      if (i - ult < 10) continue;
      if (!f(s, i)) continue;
      ult = i;
      const r = HOLD.map((h) => loi(s.ds, i, h));
      kq.push({ ngay: s.ds[i].t, r, vt: HOLD.map((h, k) => (r[k] != null && tbNgay(s.ds[i].t, k) != null ? r[k] - tbNgay(s.ds[i].t, k) : null)), g8: giam8(s.ds, i) });
    }
  }
  return kq;
}
const dong = (a, nhan) => {
  const o = HOLD.map((h, k) => { const x = a.map((e) => e.r[k]).filter((v) => v != null); const vt = a.map((e) => e.vt[k]).filter((v) => v != null); return `${h}p ${p(tb(x)).padStart(6)}% giam ${String(Math.round((x.filter((v) => v < 0).length / (x.length || 1)) * 100)).padStart(2)}% vuot ${p(tb(vt)).padStart(6)}`; });
  const g = a.filter((e) => e.g8 != null);
  console.log(`   ${nhan.padEnd(16)} n ${String(a.length).padStart(5)} | ${o.join(" | ")} | giam>=8% ${p((g.filter((e) => e.g8).length / (g.length || 1)) * 100, 0)}%`);
};
for (const [ten, f] of Object.entries(DEF)) {
  const ds = suKien(f);
  console.log(`\n=== ${ten} ===`);
  dong(ds, "TAT CA");
  dong(ds.filter((e) => e.ngay < MOC), "KP (den 06/2022)");
  dong(ds.filter((e) => e.ngay >= MOC), "KC (tu 07/2022)");
  const by = {};
  for (const e of ds) if (e.vt[2] != null) (by[e.ngay.slice(0, 4)] ??= []).push(e.vt[2]);
  const nam = Object.keys(by).filter((y) => by[y].length >= 15);
  console.log(`   vuot troi 20p theo nam: ` + Object.keys(by).sort().map((y) => `${y.slice(2)} ${p(tb(by[y]), 1)}(${by[y].length})`).join(" ") + `  | nam am: ${nam.filter((y) => tb(by[y]) < 0).length}/${nam.length}`);
}

// ---- KIEM CHUNG BIEN DONG: cac su kien "tang nong" thuong nam o ma bien dong manh, nen ty le giam >= 8% cao hon muc nen CHUA chung to canh bao co gia tri.
// So sanh ty le giam >= 8% (va loi nhuan 20 phien) cua su kien voi MUC KY VONG neu rut ngau nhien cung ma-ngay trong cung nhom bien dong (bien do TB 14 nen / gia, chia 5 nhom) va cung nam.
if (process.env.BIEN_DONG !== "0") {
  const { tinhCanhBaoDinh } = await import("../loi/checklistCanhBaoDinh.js");
  const bdong = (s, i) => { let t = 0; for (let k = 0; k < 14; k++) t += (s.high[i - k] - s.low[i - k]) / s.close[i]; return (t / 14) * 100; };
  // nguong nhom bien dong: 20/40/60/80% cua toan bo ma-ngay trong vu tru
  const mauBD = [];
  for (const s of vuTru) for (let i = 260; i + 21 < s.ds.length; i += 7) { if (Number(s.ds[i].t.slice(0, 4)) < NAM_BAT_DAU) continue; if (!s.laVn100 && !(s.gtgd[i] >= 3)) continue; mauBD.push(bdong(s, i)); }
  mauBD.sort((a, b) => a - b);
  const cat = [0.2, 0.4, 0.6, 0.8].map((q) => mauBD[Math.floor(q * mauBD.length)]);
  const nhomBD = (v) => cat.filter((c) => v > c).length;
  // muc nen theo (nam, nhom bien dong): ty le giam >= 8% va loi nhuan 20 phien
  const nen2 = new Map();
  const khoaNen = (ngay, nb) => ngay.slice(0, 4) + "|" + nb;
  for (const s of vuTru) for (let i = 260; i + 21 < s.ds.length; i++) {
    if (Number(s.ds[i].t.slice(0, 4)) < NAM_BAT_DAU) continue;
    if (!s.laVn100 && !(s.gtgd[i] >= 3)) continue;
    const g = giam8(s.ds, i), r = loi(s.ds, i, 20);
    if (g == null || r == null) continue;
    const k = khoaNen(s.ds[i].t, nhomBD(bdong(s, i)));
    const e = nen2.get(k) ?? { n: 0, g: 0, r: 0 };
    e.n++; if (g) e.g++; e.r += r; nen2.set(k, e);
  }
  const danhGia = (ten, ds) => {
    let n = 0, gQs = 0, gKv = 0, rQs = 0, rKv = 0;
    for (const e of ds) {
      const b = nen2.get(khoaNen(e.ngay, e.nb)); if (!b || e.g8 == null || e.r20 == null) continue;
      n++; if (e.g8) gQs++; gKv += b.g / b.n; rQs += e.r20; rKv += b.r / b.n;
    }
    console.log(`   ${ten.padEnd(58)} n ${String(n).padStart(5)} | giam>=8%: that ${p((gQs / n) * 100, 1)}% vs ky vong ${p((gKv / n) * 100, 1)}% | 20p: that ${p(rQs / n)}% vs ky vong ${p(rKv / n)}%  => chenh ${p(rQs / n - rKv / n)}`);
  };
  console.log("\n=== SO VOI MA CUNG NHOM BIEN DONG, CUNG NAM ===");
  const lay = (f, nguong = null) => {
    const kq = [];
    for (const s of vuTru) { let ult = -99; for (let i = 260; i + 21 < s.ds.length; i++) {
      if (Number(s.ds[i].t.slice(0, 4)) < NAM_BAT_DAU) continue; if (!s.laVn100 && !(s.gtgd[i] >= 3)) continue; if (i - ult < 10) continue; if (!f(s, i)) continue; ult = i;
      kq.push({ ngay: s.ds[i].t, nb: nhomBD(bdong(s, i)), g8: giam8(s.ds, i), r20: loi(s.ds, i, 20) });
    } }
    return kq;
  };
  for (const [ten, f] of Object.entries(DEF)) danhGia(ten.slice(0, 58), lay(f));
  for (const ng of [5, 6]) {
    const kq = [];
    for (const s of vuTru) for (const e of tinhCanhBaoDinh(s.ds, { namBatDauTheoDoi: NAM_BAT_DAU, gtgdToiThieuTy: s.laVn100 ? null : 3, nguong: ng })) {
      const i = s.ds.findIndex((b) => b.t === e.ngay); if (i < 0 || i + 21 >= s.ds.length) continue;
      kq.push({ ngay: e.ngay, nb: nhomBD(bdong(s, i)), g8: giam8(s.ds, i), r20: loi(s.ds, i, 20) });
    }
    danhGia(`CHECKLIST DOI XUNG diem >= ${ng}`, kq);
  }
}

// CANH BAO DINH: kiem xem checklist doi xung (engine/loi/checklistCanhBaoDinh.js) co bao truoc duoc nhung nhip GIAM hay khong.
// Cau hoi: sau khi 1 ma vuot nguong canh bao dinh, gia di xuong NHIEU HON bao nhieu so voi cac ma khac cung ngay (khong chon loc)? Thang do:
//   - loi nhuan TB sau 5 / 10 / 20 phien tinh tu GIA MO CUA PHIEN SAU tin hieu (nguoi dung chi hanh dong duoc tu phien sau, khong the ban dung gia dong cua phien bao) - cung cach nghienCuuBatDayNguong.mjs;
//   - "vuot troi" = loi nhuan cua ma tru loi nhuan TB cua toan bo cac ma trong vu tru cung ngay (loai bo bien dong cua ca thi truong);
//   - ty le giam >= 8% (gia dong cua thap nhat trong 20 phien sau <= -8% so voi gia mo cua phien sau) so voi muc nen.
// Vu tru: VN100 khong loc thanh khoan, ma khac GTGD TB20 >= 3 ty (giong checklist bat day). KP = den 2022-06-30, KC = tu 2022-07-01.
// Chay: node engine/dich-vu/nghienCuuCanhBaoDinh.mjs   (NGUONG=4,5,6 doi muc; BIEN_THE=1 thu them cac bo thong so)
import { readFileSync } from "node:fs";
import { tinhCanhBaoDinh, THAM_SO_DINH } from "../loi/checklistCanhBaoDinh.js";
import { VN100 } from "../danh-sach/vn100.js";

const nen = JSON.parse(readFileSync(new URL("../output/nen_dai.json", import.meta.url), "utf8"));
const vn100 = new Set(VN100);
const NGUONG = (process.env.NGUONG ?? "4,5,6").split(",").map(Number);
const MOC = "2022-07-01";
const HOLD = [5, 10, 20];
const tb = (a) => (a.length ? a.reduce((s, x) => s + x, 0) / a.length : NaN);
const med = (a) => (a.length ? [...a].sort((x, y) => x - y)[Math.floor(a.length / 2)] : NaN);
const p = (x, d = 2) => (Number.isFinite(x) ? x.toFixed(d) : "—");
const NAM_BAT_DAU = 2014; // can du lich su cho 252 phien dau + thanh khoan

// Vu tru: ma + chi so phien thoa dieu kien thanh khoan, dung chung cho nen va su kien.
const vuTru = [];
for (const [ma, ds] of Object.entries(nen)) {
  if (!ds || ds.length < 300) continue;
  const gtgd = ds.map((_, i) => {
    if (i < 19) return null;
    let s = 0;
    for (let j = i - 19; j <= i; j++) s += (ds[j].c * ds[j].v) / 1e6;
    return s / 20;
  });
  vuTru.push({ ma, ds, gtgd, laVn100: vn100.has(ma), idx: new Map(ds.map((b, i) => [b.t, i])) });
}

// Muc nen: loi nhuan TB moi ngay (vao mo cua phien sau -> dong cua sau h phien) tren toan vu tru + ty le giam >= 8% trong 20 phien sau.
const nenNgay = new Map(); // ngay -> {sum[h], n[h]}
const nenGiam = { gioiHan: 0, giam: 0 };
const loiTheoNgay = (ds, i, h) => (i + 1 + h < ds.length && ds[i + 1].o > 0 ? (ds[i + 1 + h].c / ds[i + 1].o - 1) * 100 : null);
function giam8(ds, i) {
  if (i + 21 >= ds.length || !(ds[i + 1].o > 0)) return null;
  let min = Infinity;
  for (let j = i + 1; j <= i + 21; j++) if (ds[j].c < min) min = ds[j].c;
  return (min / ds[i + 1].o - 1) * 100 <= -8;
}
const nenTheoKy = { KP: { n: 0, g: 0 }, KC: { n: 0, g: 0 } };
for (const { ds, gtgd, laVn100 } of vuTru) {
  for (let i = 260; i + 1 < ds.length; i++) {
    if (Number(ds[i].t.slice(0, 4)) < NAM_BAT_DAU) continue;
    if (!laVn100 && !(gtgd[i] >= 3)) continue;
    let e = nenNgay.get(ds[i].t);
    if (!e) nenNgay.set(ds[i].t, (e = { s: [0, 0, 0], n: [0, 0, 0] }));
    HOLD.forEach((h, k) => {
      const r = loiTheoNgay(ds, i, h);
      if (r != null) { e.s[k] += r; e.n[k]++; }
    });
    const g = giam8(ds, i);
    if (g != null) { const ky = ds[i].t < MOC ? "KP" : "KC"; nenTheoKy[ky].n++; if (g) nenTheoKy[ky].g++; nenGiam.gioiHan++; if (g) nenGiam.giam++; }
  }
}
const tbNgay = (ngay, k) => { const e = nenNgay.get(ngay); return e && e.n[k] ? e.s[k] / e.n[k] : null; };
// loi nhuan TB cua muc nen theo ky (de so truc tiep)
const nenKy = { all: [[], [], []], KP: [[], [], []], KC: [[], [], []] };
for (const [ngay, e] of nenNgay) HOLD.forEach((h, k) => { if (e.n[k]) { const v = e.s[k] / e.n[k]; nenKy.all[k].push(v); nenKy[ngay < MOC ? "KP" : "KC"][k].push(v); } });

console.log(`Vu tru: ${vuTru.length} ma, ${nenNgay.size} ngay. Muc nen (TB cac ngay, vao mo cua phien sau): ` + HOLD.map((h, k) => `${h}p ${p(tb(nenKy.all[k]))}%`).join(" | "));
console.log(`  KP: ` + HOLD.map((h, k) => `${h}p ${p(tb(nenKy.KP[k]))}%`).join(" | ") + `   KC: ` + HOLD.map((h, k) => `${h}p ${p(tb(nenKy.KC[k]))}%`).join(" | "));
console.log(`  Ty le giam >= 8% trong 20 phien sau (muc nen): KP ${p((nenTheoKy.KP.g / nenTheoKy.KP.n) * 100, 1)}%  KC ${p((nenTheoKy.KC.g / nenTheoKy.KC.n) * 100, 1)}%  tat ca ${p((nenGiam.giam / nenGiam.gioiHan) * 100, 1)}%`);

function suKien(nguong, tp) {
  const kq = [];
  for (const { ma, ds, laVn100, idx } of vuTru) {
    for (const e of tinhCanhBaoDinh(ds, { namBatDauTheoDoi: NAM_BAT_DAU, gtgdToiThieuTy: laVn100 ? null : 3, nguong, tp })) {
      const i = idx.get(e.ngay);
      if (i == null || i + 1 >= ds.length) continue;
      const r = HOLD.map((h) => loiTheoNgay(ds, i, h));
      kq.push({ ma, ngay: e.ngay, diem: e.diem, r, vt: HOLD.map((h, k) => (r[k] != null && tbNgay(e.ngay, k) != null ? r[k] - tbNgay(e.ngay, k) : null)), g8: giam8(ds, i), afl: [e.pct_sau_5, e.pct_sau_10, e.pct_sau_20] });
    }
  }
  return kq;
}
const dong = (a, nhan) => {
  const o = HOLD.map((h, k) => {
    const x = a.map((e) => e.r[k]).filter((v) => v != null);
    const vt = a.map((e) => e.vt[k]).filter((v) => v != null);
    return `${h}p ${p(tb(x)).padStart(6)}% giam ${String(Math.round((x.filter((v) => v < 0).length / (x.length || 1)) * 100)).padStart(2)}% vuot ${p(tb(vt)).padStart(6)}`;
  });
  const g = a.filter((e) => e.g8 != null);
  console.log(`   ${nhan.padEnd(26)} n ${String(a.length).padStart(5)} | ${o.join(" | ")} | giam>=8% ${p((g.filter((e) => e.g8).length / (g.length || 1)) * 100, 0)}%`);
};
function baoCao(ten, ds) {
  console.log(`\n=== ${ten}: ${ds.length} su kien, ${new Set(ds.map((e) => e.ma)).size} ma ===`);
  dong(ds, "TAT CA");
  dong(ds.filter((e) => e.ngay < MOC), "KP (den 06/2022)");
  dong(ds.filter((e) => e.ngay >= MOC), "KC (tu 07/2022)");
  dong(ds.filter((e) => e.ngay >= "2025-01-01"), "tu 2025");
  const aflMoc = ds.filter((e) => e.afl[2] != null);
  console.log(`   doi chieu AFL (dong cua ngay bao, 20p): TB ${p(tb(aflMoc.map((e) => e.afl[2])))}%  giam ${p((aflMoc.filter((e) => e.afl[2] < 0).length / (aflMoc.length || 1)) * 100, 0)}%`);
  const by = {};
  for (const e of ds) if (e.vt[2] != null) (by[e.ngay.slice(0, 4)] ??= []).push(e.vt[2]);
  console.log(`   vuot troi 20p theo nam: ` + Object.keys(by).sort().map((y) => `${y} ${p(tb(by[y]), 1)}(${by[y].length})`).join("  "));
  const nam = Object.keys(by).filter((y) => by[y].length >= 20);
  console.log(`   nam co vuot troi < 0 (giam nhieu hon nen): ${nam.filter((y) => tb(by[y]) < 0).length}/${nam.length}`);
}
for (const ng of NGUONG) baoCao(`MAC DINH, nguong ${ng}`, suKien(ng, THAM_SO_DINH));

if (process.env.BIEN_THE) {
  const bt = {
    "tang >= 50%": { ...THAM_SO_DINH, tangSoDay: 50, vungPhanPhoi: 30 },
    "tang >= 25%": { ...THAM_SO_DINH, tangSoDay: 25, vungPhanPhoi: 20 },
    "MA200 +25%": { ...THAM_SO_DINH, tren200: 25 },
    "RSI 70 / MFI 80": { ...THAM_SO_DINH, rsiQuaMua: 70, mfiQuaMua: 80 },
    "RSI 60 / MFI 65": { ...THAM_SO_DINH, rsiQuaMua: 60, mfiQuaMua: 65 },
  };
  for (const [ten, tp] of Object.entries(bt)) baoCao(`BIEN THE ${ten}, nguong 5`, suKien(5, tp));
}

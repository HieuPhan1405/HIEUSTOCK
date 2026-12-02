// RSI PHAN KY XA (02/12/2026): hai day / hai dinh KHONG LIEN KE (lib/phanKyRSI.js -> phanKyRSIXa). Hieu: "lam luat 2 di, kiem tren 390 ma truoc, van giu ca loai truoc".
// Do ket qua tren 391 ma (engine/output/nen_dai.json), vao MO CUA phien sau phien xac nhan (pivot +-2 nen => xac nhan o nen i2+2), loi nhuan sau 5 / 10 / 20 phien (dong cua), chua tru phi.
// Doi chieu 3 lop: (1) TB cung ngay cua ca vu tru (vuot troi), (2) cung nhom bien dong (ATR% 5 nhom x nam) — vi ma qua ban/dang hoi thuong bien dong manh, (3) cac phien RSI14 <= 40 (hoac >= 60 cho phan ky giam) KHONG can phan ky.
// Vu tru: VN100 khong loc thanh khoan, ma khac GTGD TB20 >= 3 ty. Ky ngay: <= 2022-06 (cu) / >= 2022-07 (moi). Cac loai: Chat + Som (lib cu) va Xa (moi, 1 bo tham so chot TRUOC khi chay + 2 bien the de xem do nhay).
// Chay: node engine/dich-vu/nghienCuuPhanKyXa.mjs
import { readFileSync } from "node:fs";
import { rsi } from "../../lib/chiBaoPhu.js";
import { phanKyRSI, phanKyRSISom, phanKyRSIXa } from "../../lib/phanKyRSI.js";
import { VN100 } from "../danh-sach/vn100.js";

const nen = JSON.parse(readFileSync(new URL("../output/nen_dai.json", import.meta.url), "utf8"));
const vn100 = new Set(VN100);
const MOC = "2022-07-01";
const HOLD = [5, 10, 20];
const tb = (a) => (a.length ? a.reduce((s, x) => s + x, 0) / a.length : NaN);
const p = (x, d = 2) => (Number.isFinite(x) ? x.toFixed(d) : "—");
const pad = (s, n) => String(s).padStart(n);
const dlch = (a) => { if (a.length < 2) return NaN; const m = tb(a); return Math.sqrt(a.reduce((s, x) => s + (x - m) ** 2, 0) / (a.length - 1)); };
const loi = (ds, i, h) => (i + 1 + h < ds.length && ds[i + 1].o > 0 ? (ds[i + 1 + h].c / ds[i + 1].o - 1) * 100 : null);
// cham +5% truoc -5% trong 20 phien (1 / -1 / 0), tu mo cua nen i+1
function cham5(ds, i) {
  if (i + 21 >= ds.length || !(ds[i + 1].o > 0)) return null;
  const o = ds[i + 1].o;
  for (let j = i + 1; j <= i + 20; j++) {
    if (ds[j].l <= o * 0.95) return -1;
    if (ds[j].h >= o * 1.05) return 1;
  }
  return 0;
}

// ---- chuan bi tung ma ----
const vu = [];
for (const [ma, ds] of Object.entries(nen)) {
  if (!ds || ds.length < 300) continue;
  const close = ds.map((b) => b.c), vol = ds.map((b) => b.v || 0);
  const r = rsi(close, 14);
  const gtgd = ds.map((_, i) => { if (i < 19) return null; let s = 0; for (let j = i - 19; j <= i; j++) s += (close[j] * vol[j]) / 1e6; return s / 20; });
  const atr = ds.map((_, i) => { if (i < 14) return null; let s = 0; for (let j = i - 13; j <= i; j++) s += Math.max(ds[j].h - ds[j].l, Math.abs(ds[j].h - ds[j - 1].c), Math.abs(ds[j].l - ds[j - 1].c)); return (s / 14 / close[i]) * 100; });
  vu.push({ ma, ds, r, gtgd, atr, laVn100: vn100.has(ma) });
}
const duDK = (m, i) => m.r[i] != null && m.atr[i] != null && m.gtgd[i] != null && (m.laVn100 || m.gtgd[i] >= 3);

// ---- pass 1: bien dong -> 5 nhom (cat theo phan vi toan bo mau) ----
const atrAll = [];
for (const m of vu) for (let i = 260; i + 22 < m.ds.length; i += 2) if (duDK(m, i)) atrAll.push(m.atr[i]);
atrAll.sort((a, b) => a - b);
const cat = [1, 2, 3, 4].map((q) => atrAll[Math.floor((atrAll.length * q) / 5)]);
const nhom = (a) => (a < cat[0] ? 0 : a < cat[1] ? 1 : a < cat[2] ? 2 : a < cat[3] ? 3 : 4);

// ---- pass 2: nen (moi phien dung dieu kien) : TB theo ngay + theo (nam, nhom bien dong) ----
const ngayTB = HOLD.map(() => new Map());
const oTB = HOLD.map(() => new Map());
const sTB = HOLD.map(() => new Map()); // cung nam x nhom bien dong x trang thai RSI (<=40 / giua / >=60)
const them = (mp, k, v) => { const o = mp.get(k); if (o) { o.s += v; o.n++; } else mp.set(k, { s: v, n: 1 }); };
const nenAll = HOLD.map(() => []), nenQuaBan = HOLD.map(() => []), nenQuaMua = HOLD.map(() => []);
const c5All = [], c5Ban = [], c5Mua = [];
for (const m of vu) {
  for (let i = 260; i + 2 < m.ds.length; i++) {
    if (!duDK(m, i)) continue;
    const t = m.ds[i].t, nam = t.slice(0, 4), g = nhom(m.atr[i]), tt = m.r[i] <= 40 ? 0 : m.r[i] >= 60 ? 2 : 1;
    HOLD.forEach((h, hi) => {
      const v = loi(m.ds, i, h); if (v == null) return;
      them(ngayTB[hi], t, v); them(oTB[hi], nam + "|" + g, v); them(sTB[hi], nam + "|" + g + "|" + tt, v);
      if (i % 2 === 0) { nenAll[hi].push(v); if (m.r[i] <= 40) nenQuaBan[hi].push(v); if (m.r[i] >= 60) nenQuaMua[hi].push(v); }
    });
    if (i % 2 === 0) { const c = cham5(m.ds, i); if (c != null) { c5All.push(c); if (m.r[i] <= 40) c5Ban.push(c); if (m.r[i] >= 60) c5Mua.push(c); } }
  }
}
const kyvong = (mp, k) => { const o = mp.get(k); return o ? o.s / o.n : NaN; };

// ---- su kien ----
function suKien(loai, kieu) {
  const ra = [];
  for (const m of vu) {
    const { ds, r } = m;
    const cungChieu = (e) => e.loai === loai;
    let ev;
    if (kieu.ten === "chat") ev = phanKyRSI(ds, r, { k: 2 }).filter(cungChieu);
    else if (kieu.ten === "som") ev = phanKyRSISom(ds, r, { k: 2 }).filter(cungChieu).filter((e) => !e.choXacNhan);
    else ev = phanKyRSIXa(ds, r, kieu.tham).filter(cungChieu);
    const gap = new Set();
    for (const e of ev) {
      const i = e.xacNhan;
      if (i + 1 >= ds.length || gap.has(i) || !duDK(m, i) || i < 260) continue;
      gap.add(i);
      const d = { ma: m.ma, t: ds[i].t, thang: ds[i].t.slice(0, 7), nam: ds[i].t.slice(0, 4), g: nhom(m.atr[i]), tt: m.r[i] <= 40 ? 0 : m.r[i] >= 60 ? 2 : 1, gia2: e.gia2 };
      HOLD.forEach((h, hi) => {
        const v = loi(ds, i, h);
        d["r" + h] = v;
        d["x" + h] = v == null ? null : v - kyvong(ngayTB[hi], ds[i].t);
        d["o" + h] = v == null ? null : v - kyvong(oTB[hi], d.nam + "|" + d.g);
        d["s" + h] = v == null ? null : v - kyvong(sTB[hi], d.nam + "|" + d.g + "|" + d.tt);
      });
      d.c5 = cham5(ds, i);
      let thung = null;
      if (i + 21 < ds.length) { thung = false; for (let j = i + 1; j <= i + 20; j++) { if (loai === "tang" ? ds[j].l < e.gia2 : ds[j].h > e.gia2) { thung = true; break; } } }
      d.thung = thung;
      ra.push(d);
    }
  }
  return ra;
}
const tin = (a) => a.filter((v) => v != null && Number.isFinite(v));
// sai so chuan gop theo THANG (cac su kien cung dot hoi / cung dot giam khong doc lap)
function seThang(ev, k) {
  const a = ev.filter((e) => e[k] != null && Number.isFinite(e[k]));
  const m = tb(a.map((e) => e[k]));
  const g = new Map();
  for (const e of a) g.set(e.thang, (g.get(e.thang) || 0) + (e[k] - m));
  let ss = 0; for (const v of g.values()) ss += v * v;
  return Math.sqrt(ss) / a.length;
}
function dong(ten, ev, loai) {
  const cs = (hi) => { const a = tin(ev.map((e) => e["r" + HOLD[hi]])); return a.length ? (100 * a.filter((v) => v > 0).length) / a.length : NaN; };
  const m = (k) => tb(tin(ev.map((e) => e[k])));
  const c5 = tin(ev.map((e) => e.c5)); const th = tin(ev.map((e) => e.thung));
  console.log("  " + ten.padEnd(34) + "n " + pad(ev.length, 5) + " | tang% 5/10/20p " + pad(p(cs(0), 0), 3) + "/" + pad(p(cs(1), 0), 3) + "/" + pad(p(cs(2), 0), 3) + " | TB 5/10/20p " + pad(p(m("r5")), 5) + " " + pad(p(m("r10")), 5) + " " + pad(p(m("r20")), 5) +
    " | vuot 20p: cung ngay " + pad(p(m("x20")), 5) + ", cung bien dong " + pad(p(m("o20")), 5) + ", +cung trang thai RSI " + pad(p(m("s20")), 5) + " (±" + p(seThang(ev, "s20")) + " gop thang; 10p " + p(m("s10")) + ") | +5%/-5%: " + pad(p((100 * c5.filter((v) => v === 1).length) / (c5.length || 1), 0), 2) + "%/" + pad(p((100 * c5.filter((v) => v === -1).length) / (c5.length || 1), 0), 2) + "%" +
    (th.length ? " | day 2 bi thung 20p " + pad(p((100 * th.filter(Boolean).length) / th.length, 0), 2) + "%" : ""));
}
const dongNen = (ten, arr, c5) => {
  const f = (hi) => { const a = arr[hi]; return [tb(a), (100 * a.filter((v) => v > 0).length) / a.length]; };
  const [a5, p5] = f(0), [a10, p10] = f(1), [a20, p20] = f(2);
  console.log("  " + ten.padEnd(34) + "n " + pad(arr[2].length, 5) + " | tang% 5/10/20p " + pad(p(p5, 0), 3) + "/" + pad(p(p10, 0), 3) + "/" + pad(p(p20, 0), 3) + " | TB 5/10/20p " + pad(p(a5), 5) + " " + pad(p(a10), 5) + " " + pad(p(a20), 5) + " | +5%/-5%: " + pad(p((100 * c5.filter((v) => v === 1).length) / c5.length, 0), 2) + "% / " + pad(p((100 * c5.filter((v) => v === -1).length) / c5.length, 0), 2) + "%");
};

const KIEU = [
  { ten: "chat", mo: "Chat (pivot ±2, ke nhau, RSI+2, RSI day truoc<=40)" },
  { ten: "som", mo: "Som (ke nhau, RSI cao hon, da xac nhan)" },
  { ten: "xa", mo: "XA chinh: cach 15-60 nen, gia -2%, RSI +3, RSI1<=40", tham: { k: 2 } },
  { ten: "xa", mo: "XA long: cach 10-60, gia -1%, RSI +2, RSI1<=40", tham: { k: 2, toiThieu: 10, chenhGiaPct: 1, chenhRSI: 2 } },
  { ten: "xa", mo: "XA chat: cach 15-60, gia -3%, RSI +5, RSI1<=35", tham: { k: 2, chenhGiaPct: 3, chenhRSI: 5, rsiDay: 35 } },
];
const KIEU_GIAM = [
  { ten: "chat", mo: "Chat (ke nhau)" },
  { ten: "som", mo: "Som (ke nhau)" },
  { ten: "xa", mo: "XA chinh: cach 15-60, gia +2%, RSI -3, RSI1>=60", tham: { k: 2 } },
  { ten: "xa", mo: "XA long: cach 10-60, gia +1%, RSI -2, RSI1>=60", tham: { k: 2, toiThieu: 10, chenhGiaPct: 1, chenhRSI: 2 } },
  { ten: "xa", mo: "XA chat: cach 15-60, gia +3%, RSI -5, RSI1>=65", tham: { k: 2, chenhGiaPct: 3, chenhRSI: 5, rsiDinh: 65 } },
];

console.log("Vu tru: " + vu.length + " ma, " + atrAll.length + " mau (nhom ATR%: <" + p(cat[0]) + " / " + p(cat[1]) + " / " + p(cat[2]) + " / " + p(cat[3]) + ")\n");
console.log("=== DOI CHIEU (khong can phan ky; moi 2 phien lay 1) ===");
dongNen("Moi phien trong vu tru", nenAll, c5All);
dongNen("Phien RSI14 <= 40", nenQuaBan, c5Ban);
dongNen("Phien RSI14 >= 60", nenQuaMua, c5Mua);

const tomTatNam = (ev, dau) => {
  const theoNam = new Map(); for (const e of ev) { if (e.s20 == null || !Number.isFinite(e.s20)) continue; (theoNam.get(e.nam) || theoNam.set(e.nam, []).get(e.nam)).push(e.s20); }
  const co = [...theoNam.entries()].filter(([, a]) => a.length >= 5);
  const tot = co.filter(([, a]) => dau * tb(a) > 0).length;
  return `${tot}/${co.length} nam (>=5 su kien) dung chieu` + " [" + co.map(([y, a]) => y.slice(2) + ":" + p(tb(a), 1)).join(" ") + "]";
};

const ketQua = {};
for (const [loai, ds, ten] of [["tang", KIEU, "PHAN KY TANG (day)"], ["giam", KIEU_GIAM, "PHAN KY GIAM (dinh)"]]) {
  console.log("\n=== " + ten + " ===");
  console.log("  (so voi cung ngay / cung bien dong: > 0 la hon nen; phan ky giam muon < 0)");
  for (const k of ds) {
    const ev = suKien(loai, k); ketQua[loai + "|" + k.mo] = ev;
    dong(k.mo, ev, loai);
  }
  const chinh = ketQua[loai + "|" + ds[2].mo];
  const cu = chinh.filter((e) => e.t < MOC), moi = chinh.filter((e) => e.t >= MOC);
  console.log("  -- XA chinh chia ky:"); dong("  <= 2022-06", cu, loai); dong("  >= 2022-07", moi, loai);
  console.log("  -- XA chinh theo nam (vuot troi 20p cung bien dong + trang thai RSI, %): " + tomTatNam(chinh, loai === "tang" ? 1 : -1));
  const nhomTK = [0, 1, 2, 3, 4].map((g) => { const a = tin(chinh.filter((e) => e.g === g).map((e) => e.s20)); return `${g + 1}:${p(tb(a), 1)}(n${a.length})`; });
  console.log("  -- XA chinh vuot troi (cung bien dong + trang thai RSI) 20p theo nhom bien dong (1 thap -> 5 cao): " + nhomTK.join(" "));
}

// ---- kiem tra ca ACB ----
{
  const m = vu.find((x) => x.ma === "ACB");
  const ev = phanKyRSIXa(m.ds, m.r, { k: 2 });
  console.log("\n=== ACB: su kien XA gan day ===");
  for (const e of ev.filter((x) => x.loai === "tang").slice(-6)) console.log("  " + e.loai + " " + m.ds[e.i1].t + " (gia " + e.gia1 + ", RSI " + p(e.rsi1, 1) + ") -> " + m.ds[e.i2].t + " (gia " + e.gia2 + ", RSI " + p(e.rsi2, 1) + "), cach " + (e.i2 - e.i1) + " nen, xac nhan " + m.ds[e.xacNhan].t);
}

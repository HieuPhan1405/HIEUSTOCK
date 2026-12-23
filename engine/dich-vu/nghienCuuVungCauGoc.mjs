// KIEM DINH "vung cau goc nhip tang" (23/12/2026, theo cach Duc Trong chon vung canh): day swing ma nhip tang tu do DONG CUA VUOT dinh swing truoc,
// ve lai vung do lan dau thi canh. So voi VACH BUA (cung cach do, muc dich +-5% / +-10%). Kem dieu kien "du bien do" (da giam bao nhieu tu dinh).
// Khong nhin truoc: day xac nhan khi gia bat >= NGUONG; vung chi co hieu luc SAU phien pha dinh. HOC 2013-2021 | KIEM 2022-2026.
// Chay: node engine/dich-vu/nghienCuuVungCauGoc.mjs
import fs from "node:fs";
import { atr14, vungCauGoc, chamDau, vungCungGoc, chamDauCung } from "../../lib/vungCauGoc.js";

const nenDai = JSON.parse(fs.readFileSync(new URL("../output/nen_dai.json", import.meta.url)));
const NGUONG = [0.1, 0.2]; // bien do dao chieu toi thieu de tinh la mot day / dinh swing
const DICH = [0.9, 0.95, 1.05, 1.1];

// tu phien cham: bat len +d truoc hay xuyen xuong -d truoc (doi xung nen ngau nhien ~50%), trong 40 phien; va loi 20 / 60 phien (tru phi 0,4%)
function ketQua(b, t, Z, d) {
  let bat = null;
  for (let i = t; i < Math.min(b.length, t + 40); i++) {
    if (b[i].l <= Z - d) { bat = 0; break; }
    if (i > t && b[i].h >= Z + d) { bat = 1; break; }
  }
  const loi = (n) => (t + n < b.length ? b[t + n].c / b[t].c - 1 - 0.004 : null);
  return { bat, r20: loi(20), r60: loi(60) };
}

if (process.argv[1].endsWith("nghienCuuVungCauGoc.mjs")) {
  for (const nguong of NGUONG) {
    const MAU = [];
    for (const [ma, b] of Object.entries(nenDai)) {
      if (b.length < 700 || ma === "VNINDEX") continue;
      const a = atr14(b);
      for (const v of vungCauGoc(b, nguong)) {
        const Z = v.L + a[v.iL]; // vung = day .. day + 1 ATR
        for (const k of [1, ...DICH]) {
          const t = chamDau(b, v.iB, Z * k);
          if (t < 20) continue;
          let gt = 0;
          for (let i = t - 20; i < t; i++) gt += b[i].c * b[i].v;
          if (gt / 20 < 1e6 || !a[t - 1]) continue;
          let dinh = 0;
          for (let i = v.iB; i < t; i++) if (b[i].h > dinh) dinh = b[i].h;
          MAU.push({ that: k === 1, ky: String(b[t].t) < "2022-01-01" ? "HOC" : "KIEM", giam: 1 - (Z * k) / dinh, ...ketQua(b, t, Z * k, 2 * a[t - 1]) });
        }
      }
    }
    const tom = (ds) => {
      const bat = ds.filter((m) => m.bat != null);
      const med = (f) => { const x = ds.map((m) => m[f]).filter((v) => v != null).sort((p, q) => p - q); return x.length ? x[x.length >> 1] : NaN; };
      const thang = ds.map((m) => m.r60).filter((v) => v != null);
      return `n=${String(ds.length).padStart(5)} bat truoc ${String(Math.round((bat.filter((m) => m.bat).length / bat.length) * 100)).padStart(2)}% | giua r20 ${(med("r20") * 100).toFixed(1).padStart(5)}% r60 ${(med("r60") * 100).toFixed(1).padStart(5)}% | thang 60p ${Math.round((thang.filter((v) => v > 0).length / thang.length) * 100)}%`;
    };
    console.log(`\n######## nguong swing ${nguong * 100}%`);
    for (const [ten, loc] of [["moi lan", () => true], ["giam <15%", (m) => m.giam < 0.15], ["giam 15-30%", (m) => m.giam >= 0.15 && m.giam < 0.3], ["giam >=30%", (m) => m.giam >= 0.3]]) {
      for (const ky of ["HOC", "KIEM"]) {
        console.log(`${ten.padEnd(12)} ${ky.padEnd(4)} VUNG CAU ${tom(MAU.filter((m) => m.that && m.ky === ky && loc(m)))}`);
        console.log(`${"".padEnd(17)} VACH BUA ${tom(MAU.filter((m) => !m.that && m.ky === ky && loc(m)))}`);
      }
    }
  }

  // HAI PHIA theo dung cach VE LEN BIEU DO (vung cu toi 750 phien): lan dau quay ve, gia quay dau 2 ATR truoc khi xuyen 2 ATR, so voi muc lech +-5% / +-10%
  console.log("\n######## hai phia, swing 10%, vung cu toi 750 phien");
  const HAI = [];
  for (const [ma, b] of Object.entries(nenDai)) {
    if (b.length < 700 || ma === "VNINDEX") continue;
    const a = atr14(b);
    for (const cau of [true, false]) {
      for (const v of cau ? vungCauGoc(b, 0.1) : vungCungGoc(b, 0.1)) {
        const Z = cau ? v.L + a[v.iL] : v.H - a[v.iH];
        if (!(Z > 0)) continue;
        for (const k of [1, ...DICH]) {
          const t = cau ? chamDau(b, v.iB, Z * k, 750) : chamDauCung(b, v.iB, Z * k, 750);
          if (t < 20 || !a[t - 1]) continue;
          let gt = 0;
          for (let i = t - 20; i < t; i++) gt += b[i].c * b[i].v;
          if (gt / 20 < 1e6) continue;
          let bat = null;
          for (let i = t; i < Math.min(b.length, t + 40); i++) {
            if (cau ? b[i].l <= Z * k - 2 * a[t - 1] : b[i].h >= Z * k + 2 * a[t - 1]) { bat = 0; break; }
            if (i > t && (cau ? b[i].h >= Z * k + 2 * a[t - 1] : b[i].l <= Z * k - 2 * a[t - 1])) { bat = 1; break; }
          }
          HAI.push({ cau, that: k === 1, ky: String(b[t].t) < "2022-01-01" ? "2013-21" : "2022-26", bat });
        }
      }
    }
  }
  for (const cau of [true, false]) {
    for (const ky of ["2013-21", "2022-26"]) {
      const tl = (that) => {
        const x = HAI.filter((m) => m.cau === cau && m.ky === ky && m.that === that && m.bat != null);
        return `${Math.round((x.filter((m) => m.bat).length / x.length) * 100)}% (n=${x.length})`;
      };
      console.log(`${cau ? "CAU GOC" : "CUNG GOC"} ${ky}: quay dau tai vung ${tl(true)} | tai muc bat ky ${tl(false)}`);
    }
  }
}

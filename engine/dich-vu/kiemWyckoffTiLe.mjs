// KIEM DINH TI LE BA KICH BAN tren bieu do Wyckoff (23/12/2026, ra soat lai): tach theo DO RONG vung va so voi DOI CHUNG DI NGAU NHIEN.
// Do rong = (dinh - day) / day. Ban truoc (nghienCuuWyckoffKichBan.mjs) gop moi do rong nen sai lon cho vung rat rong hoac rat hep.
// Doi chung: tu chinh nen T, dung 200 duong gia ngau nhien (lay mau lai bien dong ngay cua 250 phien truoc do, da BO xu huong), roi phan loai y het.
//   Neu ti le that ~ doi chung thi so do chi phan anh hinh hoc (bien gan hay xa), khong phai thong tin cua phuong phap.
// HOC 2014-2021 | KIEM 2022-2026. Cach lay mau giu nguyen nhu nghienCuuWyckoffKichBan.mjs. Chay: node engine/dich-vu/kiemWyckoffTiLe.mjs [--dung-mau]
import fs from "node:fs";
import { docWyckoff, thoatVung } from "../../lib/wyckoff.js";
import { mulberry, khoBienDong, moPhongTrong, moPhongSau } from "./wyckoffNgauNhien.mjs";

const TEP_MAU = new URL("../output/wyckoff_mau_kichban.json", import.meta.url);

function layMau() {
  const nenDai = JSON.parse(fs.readFileSync(new URL("../output/nen_dai.json", import.meta.url)));
  const TRONG = [], SAU = [];
  const rnd = mulberry(20261223);
  let soMa = 0;
  for (const [ma, b] of Object.entries(nenDai)) {
    if (b.length < 700 || ma === "VNINDEX") continue;
    soMa++;
    const daT = new Set(), daS = new Set();
    for (let T = 250; T < b.length - 60; T += 5) {
      let gtgd = 0;
      for (let k = T - 19; k <= T; k++) gtgd += b[k].c * b[k].v;
      if (gtgd / 20 < 1e6) continue;
      const s = b.slice(Math.max(0, T - 499), T + 1);
      const r = docWyckoff(s);
      if (!r) continue;
      const { lo, hi } = r.vung, w = hi - lo, c0 = b[T].c;
      const ky = String(b[T].t) < "2022-01-01" ? "HOC" : "KIEM";
      const khoa = `${r.loai}|${s[r.vung.iSC].t}`;
      const chung = { ma, t: b[T].t, ky, loai: r.loai, rong: w / lo };
      if (!r.thoat) {
        if (c0 > hi || c0 < lo) continue;
        const vt = (c0 - lo) / w, o = vt < 1 / 3 ? "duoi" : vt <= 2 / 3 ? "giua" : "tren";
        if (daT.has(`${khoa}|${o}`)) continue;
        daT.add(`${khoa}|${o}`);
        const th = thoatVung(b, T + 1, lo, hi);
        const ra = th && th.i <= T + 60 ? (th.huong > 0 ? "len" : "xuong") : "ngang";
        TRONG.push({ ...chung, o, ra, ng: moPhongTrong(khoBienDong(b, T), c0, lo, hi, rnd) });
        continue;
      }
      if (s.length - 1 - r.thoat.i > 6 || daS.has(khoa) || T + 120 >= b.length) continue;
      daS.add(khoa);
      const len = r.thoat.huong > 0;
      if (len ? c0 <= hi : c0 >= lo) continue;
      const dich = len ? hi + w : lo - w;
      if (!len && dich <= 0) continue;
      let ra = "lung";
      for (let k = T + 1; k <= T + 120; k++) {
        const x = b[k];
        if (len ? x.h >= dich : x.l <= dich) { ra = "toi"; break; }
        if (len ? x.c < lo : x.c > hi) { ra = "gia"; break; }
      }
      SAU.push({ ...chung, huong: len ? "len" : "xuong", ra, ng: moPhongSau(khoBienDong(b, T), c0, lo, hi, len, dich, rnd) });
    }
    if (soMa % 50 === 0) console.error(soMa, "ma...");
  }
  const kq = { soMa, TRONG, SAU };
  fs.writeFileSync(TEP_MAU, JSON.stringify(kq));
  return kq;
}

const { soMa, TRONG, SAU } = process.argv.includes("--dung-mau") ? JSON.parse(fs.readFileSync(TEP_MAU)) : layMau();

const NHOM_RONG = [["hep", 0, 0.2], ["vua", 0.2, 0.35], ["rong", 0.35, 99]];
const tronTram = (x) => Math.round(x * 100);
const that = (a, k) => (a.length ? tronTram(a.filter((m) => m.ra === k).length / a.length) : "-");
const ngau = (a, k) => (a.length ? tronTram(a.reduce((s, m) => s + m.ng[k], 0) / a.length) : "-");
const hang = (ds, cot) =>
  ["HOC", "KIEM"]
    .map((ky) => {
      const a = ds.filter((m) => m.ky === ky);
      return `${ky} n=${String(a.length).padStart(4)} that ${cot.map((k) => that(a, k)).join("/")} | ngau nhien ${cot.map((k) => ngau(a, k)).join("/")}`;
    })
    .join("   ||   ");

console.log("so ma", soMa, "| mau trong vung", TRONG.length, "| mau vua thoat", SAU.length);
const rong = [...TRONG, ...SAU].map((m) => m.rong).sort((a, b) => a - b);
console.log("do rong vung: 25% =", tronTram(rong[rong.length >> 2]), "| giua =", tronTram(rong[rong.length >> 1]), "| 75% =", tronTram(rong[(rong.length * 3) >> 2]), "| 90% =", tronTram(rong[(rong.length * 9) / 10 | 0]));
console.log("\n== VUA THOAT (toi dich / lung chung / di het dau kia)");
for (const loai of ["tich", "phan"]) for (const huong of ["len", "xuong"]) for (const [ten, a0, a1] of NHOM_RONG) {
  console.log(`${loai} ${huong.padEnd(5)} ${ten.padEnd(4)} ${hang(SAU.filter((m) => m.loai === loai && m.huong === huong && m.rong >= a0 && m.rong < a1), ["toi", "lung", "gia"])}`);
}
console.log("\n== DANG TRONG VUNG, 60 phien (len / ngang / xuong)");
for (const loai of ["tich", "phan"]) for (const o of ["duoi", "giua", "tren"]) for (const [ten, a0, a1] of NHOM_RONG) {
  console.log(`${loai} ${o} ${ten.padEnd(4)} ${hang(TRONG.filter((m) => m.loai === loai && m.o === o && m.rong >= a0 && m.rong < a1), ["len", "ngang", "xuong"])}`);
}

// Do lech tuyet doi trung binh giua ti le that va doi chung, theo tung o (chi o co tu 50 mau)
const lech = [];
for (const [ds, cot, khoa] of [[SAU, ["toi", "lung", "gia"], (m) => `${m.loai}${m.huong}`], [TRONG, ["len", "ngang", "xuong"], (m) => `${m.loai}${m.o}`]]) {
  const nhom = new Map();
  for (const m of ds) {
    const k = `${khoa(m)}|${m.ky}|${NHOM_RONG.find(([, a0, a1]) => m.rong >= a0 && m.rong < a1)[0]}`;
    if (!nhom.has(k)) nhom.set(k, []);
    nhom.get(k).push(m);
  }
  const d = [];
  for (const a of nhom.values()) if (a.length >= 50) for (const k of cot) d.push(Math.abs(that(a, k) - ngau(a, k)));
  d.sort((a, b) => a - b);
  lech.push(`${ds === SAU ? "vua thoat" : "trong vung"}: lech giua = ${d[d.length >> 1]} diem, 90% o lech <= ${d[(d.length * 9) / 10 | 0]} diem (${d.length} o so)`);
}
console.log("\n== THAT so voi NGAU NHIEN:", lech.join(" | "));

// --xuat: ghi bang ti le ma web dung (lib/wyckoffTiLe.js). Sinh bang may de khong chep tay.
if (process.argv.includes("--xuat")) {
  const khoang = (ds, k) => ["HOC", "KIEM"].map((ky) => that(ds.filter((m) => m.ky === ky), k)).sort((a, b) => a - b);
  const o = (ds, cot) => ({ ...Object.fromEntries(cot.map((k) => [k, khoang(ds, k)])), n: ["HOC", "KIEM"].map((ky) => ds.filter((m) => m.ky === ky).length) });
  const loc = (ds, a0, a1) => ds.filter((m) => m.rong >= a0 && m.rong < a1);
  const sau = {}, trong = {};
  for (const huong of ["len", "xuong"]) for (const loai of ["tich", "phan"]) for (const [ten, a0, a1] of NHOM_RONG)
    (((sau[huong] ??= {})[loai] ??= {})[ten] = o(loc(SAU.filter((m) => m.loai === loai && m.huong === huong), a0, a1), ["toi", "lung", "gia"]));
  for (const loai of ["tich", "phan"]) for (const vt of ["duoi", "giua", "tren"]) for (const [ten, a0, a1] of NHOM_RONG)
    (((trong[loai] ??= {})[vt] ??= {})[ten] = o(loc(TRONG.filter((m) => m.loai === loai && m.o === vt), a0, a1), ["len", "ngang", "xuong"]));
  const viet = (x) => JSON.stringify(x, null, 2).replace(/\[\s+(\d+),\s+(\d+)\s+\]/g, "[$1, $2]").replace(/"(\w+)":/g, "$1:");
  fs.writeFileSync(
    new URL("../../lib/wyckoffTiLe.js", import.meta.url),
    "// TEP SINH TU DONG boi: node engine/dich-vu/kiemWyckoffTiLe.mjs --xuat (23/12/2026). KHONG sua tay.\n" +
      "// Ti le ba kich ban LOAI TRU NHAU (cong lai xap xi 100%). Moi khoang [thap, cao] = hai giai doan 2014-2021 va 2022-2026; n = so lan dem cua tung giai doan.\n" +
      "// Do rong vung = (dinh - day) / day. Doi chung di ngau nhien cho gan dung cac so nay (xem script): day la hinh hoc, khong phai loi the du doan.\n" +
      `export const SO_MA = ${soMa};\n` +
      "// [ten nhom, tu, duoi muc]\n" +
      `export const NHOM_RONG = [${NHOM_RONG.map(([t, a, b]) => `["${t}", ${a}, ${b > 9 ? "Infinity" : b}]`).join(", ")}];\n` +
      "export const nhomRong = (bienDo) => NHOM_RONG.find(([, a, b]) => bienDo >= a && bienDo < b)?.[0] ?? NHOM_RONG[0][0];\n" +
      "export const moTaNhom = { hep: \"hẹp (dưới 20%)\", vua: \"vừa (20–35%)\", rong: \"rộng (từ 35%)\" };\n" +
      "// Sau khi VUA THOAT vung, 120 phien: toi = cham dich mot be cao truoc; gia = dong cua di het sang dau kia; lung = chua toi dau.\n" +
      `export const SAU_THOAT = ${viet(sau)};\n` +
      "// Gia con TRONG vung, theo vi tri 1/3, 60 phien.\n" +
      `export const TRONG_VUNG = ${viet(trong)};\n`,
  );
  console.log("da ghi lib/wyckoffTiLe.js");
}

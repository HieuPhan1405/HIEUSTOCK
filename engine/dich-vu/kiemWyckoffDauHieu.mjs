// KIEM DINH TUNG DAU HIEU WYCKOFF so voi DOI CHUNG DI NGAU NHIEN (23/12/2026, ra soat lai).
// Cau hoi cho moi dau hieu (Spring, SOS, pha, 9 bai kiem, khung tuan, suc manh so VNINDEX, khoi luong can...): khi co dau hieu, ti le thoat LEN / XUONG that
// co LECH khoi ti le ma duong gia ngau nhien (cung vi tri trong vung, cung do rong, cung do bien dong) cho ra khong? Chi coi la co that khi lech CUNG CHIEU o ca hai giai doan.
// Ket qua = huong thoat dau tien trong 250 phien (thoatVung). Moi vung moi dau hieu lay mau MOT lan (lan dau thay). HOC 2014-2021 | KIEM 2022-2026.
// Chay: node engine/dich-vu/kiemWyckoffDauHieu.mjs
import fs from "node:fs";
import { docWyckoff, thoatVung } from "../../lib/wyckoff.js";
import { chinBaiKiem } from "../../lib/wyckoffChinBai.js";
import { sucManhTuongDoi } from "../../lib/wyckoffBoiCanh.js";
import { gopNenTuan } from "../../lib/wyckoffChuKy.js";
import { mulberry, khoBienDong, moPhongTrong } from "./wyckoffNgauNhien.mjs";

const nenDai = JSON.parse(fs.readFileSync(new URL("../output/nen_dai.json", import.meta.url)));
const vni = JSON.parse(fs.readFileSync(new URL("../output/vnindex_dai.json", import.meta.url)));
const rnd = mulberry(20261223);

function xuHuongTuan(tuan) {
  if (tuan.length < 40) return null;
  const n = tuan.length - 1;
  const sma = (e) => { let s = 0; for (let k = e - 29; k <= e; k++) s += tuan[k].c; return s / 30; };
  const s0 = sma(n), s5 = sma(n - 5), c = tuan[n].c;
  return c > s0 && s0 > s5 ? "len" : c < s0 && s0 < s5 ? "xuong" : "ngang";
}

const MAU = [];
let soMa = 0;
for (const [ma, b] of Object.entries(nenDai)) {
  if (b.length < 700 || ma === "VNINDEX") continue;
  soMa++;
  const thay = new Set();
  const tuanDu = gopNenTuan(b); // gop san, cat theo ngay de khong nhin truoc
  let iTuan = 0;
  for (let T = 250; T < b.length; T += 5) {
    let gtgd = 0;
    for (let k = T - 19; k <= T; k++) gtgd += b[k].c * b[k].v;
    if (gtgd / 20 < 1e6) continue;
    const lech = Math.max(0, T - 499);
    const s = b.slice(lech, T + 1);
    const r = docWyckoff(s);
    if (!r || r.thoat) continue;
    const { lo, hi } = r.vung, c0 = b[T].c;
    if (c0 > hi || c0 < lo) continue;
    const sau = thoatVung(b.slice(0, Math.min(b.length, T + 251)), T + 1, lo, hi);
    const ra = sau ? sau.huong : T + 250 < b.length ? 0 : null;
    if (ra == null) continue;
    const khoa = `${r.loai}|${s[r.vung.iSC].t}`;

    const co = ["moi vung", `pha ${r.pha}`];
    if (r.ben !== "can") co.push(`tong: ${r.ben} lan`);
    if (r.luat.cungCau.ket !== "can") co.push(`luat cung-cau: ${r.luat.cungCau.ket}`);
    if (r.luat.noLuc.ket !== "can") co.push(`luat no luc: ${r.luat.noLuc.ket}`);
    const n = T - lech;
    for (const d of r.diem) if (["Spring", "Rũ", "UT", "UTAD", "SOS", "SOW", "LPS", "LPSY"].includes(d.ma) && n - d.i <= 6) co.push(`vua co ${d.ma}`);
    const a0 = lech + r.vung.iAR + 3, nv = T - a0 + 1;
    if (nv >= 40) {
      const k3 = Math.floor(nv * 0.3);
      const tbv = (i, j) => { let t = 0; for (let k = i; k < j; k++) t += b[k].v; return t / (j - i); };
      const ti = tbv(T - k3 + 1, T + 1) / tbv(a0, a0 + k3);
      if (ti < 0.75) co.push("khoi luong can dan");
      else if (ti > 1.25) co.push("khoi luong nong len");
    }
    const rs = sucManhTuongDoi(s, vni, r.vung.iSC);
    const c60 = rs?.cuaSo?.find((x) => x.n === 60);
    if (c60 && c60.chenh > 5) co.push("manh hon VNINDEX >5");
    if (c60 && c60.chenh < -5) co.push("yeu hon VNINDEX >5");
    if (rs?.rsMoi) co.push("RS o dinh 60 phien");
    const kq = chinBaiKiem(s, r, rs);
    if (kq && kq.dat >= 5) co.push("9 bai: dat >=5");
    if (kq && kq.dat <= 2) co.push("9 bai: dat <=2");
    while (iTuan + 1 < tuanDu.length && String(tuanDu[iTuan + 1].t) <= String(b[T].t)) iTuan++;
    // tuan dang chay chi gom toi nen T
    const tuan = tuanDu.slice(0, iTuan);
    let dau = T;
    while (dau > 0 && String(b[dau - 1].t) >= String(tuanDu[iTuan].t)) dau--;
    tuan.push(...gopNenTuan(b.slice(dau, T + 1)));
    const xh = xuHuongTuan(tuan);
    if (xh === "len" || xh === "xuong") co.push(`tuan di ${xh}`);

    const moi = co.filter((x) => !thay.has(`${khoa}|${x}`));
    if (!moi.length) continue;
    const ng = moPhongTrong(khoBienDong(b, T), c0, lo, hi, rnd, 250);
    const ky = String(b[T].t) < "2022-01-01" ? "HOC" : "KIEM";
    for (const x of moi) {
      thay.add(`${khoa}|${x}`);
      const vt = (c0 - lo) / (hi - lo);
      MAU.push({ ky, loai: r.loai, co: x, o: vt < 1 / 3 ? "duoi" : vt <= 2 / 3 ? "giua" : "tren", ra, ng });
    }
  }
  if (soMa % 50 === 0) console.error(soMa, "ma...");
}

const tinh = (a) => {
  const n = a.length;
  const d = (dk, k) => {
    const that = a.filter(dk).length / n, ky = a.reduce((s, m) => s + m.ng[k], 0) / n;
    const se = Math.sqrt(a.reduce((s, m) => s + m.ng[k] * (1 - m.ng[k]), 0)) / n;
    return { that: Math.round(that * 100), d: Math.round((that - ky) * 100), z: se ? (that - ky) / se : 0 };
  };
  return { n, len: d((m) => m.ra > 0, "len"), xuong: d((m) => m.ra < 0, "xuong") };
};

fs.writeFileSync(new URL("../output/wyckoff_mau_dauhieu.json", import.meta.url), JSON.stringify(MAU));
console.log("so ma", soMa, "| mau", MAU.length);
const ten = [...new Set(MAU.map((m) => m.co))].sort();
for (const loai of ["tich", "phan"]) {
  console.log(`\n== ${loai === "tich" ? "VUNG SAU DOT GIAM" : "VUNG SAU DOT TANG"}: lech so voi ngau nhien (diem %), LEN | XUONG ; HOC / KIEM`);
  for (const x of ten) {
    const a = MAU.filter((m) => m.loai === loai && m.co === x);
    const h = a.filter((m) => m.ky === "HOC"), k = a.filter((m) => m.ky === "KIEM");
    if (h.length < 30 || k.length < 30) continue;
    const H = tinh(h), K = tinh(k);
    const that = (c) => [H, K].every((y) => Math.abs(y[c].d) >= 5 && Math.abs(y[c].z) >= 2) && Math.sign(H[c].d) === Math.sign(K[c].d);
    console.log(`${x.padEnd(26)} n=${String(H.n).padStart(4)}/${String(K.n).padStart(4)} | len ${String(H.len.d).padStart(3)} / ${String(K.len.d).padStart(3)} | xuong ${String(H.xuong.d).padStart(3)} / ${String(K.xuong.d).padStart(3)} | that len ${H.len.that}/${K.len.that} ${that("len") || that("xuong") ? "  <== LECH BEN" : ""}`);
  }
}

// Tung o ma bang tren web neu dich danh: phan THEM cua dau hieu = (lech so voi ngau nhien khi CO dau hieu) - (lech cua moi vung cung o, cung giai doan)
console.log("\n== CAC O BANG TREN WEB NEU DICH DANH: phan them cua dau hieu (diem %), HOC / KIEM");
const O = [
  ["phan", "duoi", "tuan di len", "len"], ["phan", "duoi", "manh hon VNINDEX >5", "len"], ["phan", "tren", "RS o dinh 60 phien", "len"],
  ["tich", "tren", "9 bai: dat >=5", "len"], ["tich", "duoi", "9 bai: dat >=5", "len"], ["phan", "duoi", "9 bai: dat >=5", "xuong"],
  ["tich", "giua", "vua co SOS", "len"], ["phan", "giua", "vua co SOW", "xuong"], ["tich", "duoi", "vua co Spring", "len"],
  ["tich", "tren", "khoi luong can dan", "len"], ["tich", "giua", "khoi luong can dan", "len"], ["tich", "duoi", "khoi luong can dan", "len"],
];
for (const [loai, o, x, k] of O) {
  const ra = k === "len" ? 1 : -1;
  const kq = ["HOC", "KIEM"].map((ky) => {
    const chon = (f) => MAU.filter((m) => m.loai === loai && m.o === o && m.co === f && m.ky === ky);
    const lech = (a) => (a.filter((m) => m.ra === ra).length - a.reduce((t, m) => t + m.ng[k], 0)) / a.length;
    const a = chon(x), nen = chon("moi vung");
    const se = Math.sqrt(a.reduce((t, m) => t + m.ng[k] * (1 - m.ng[k]), 0)) / a.length;
    const them = a.length ? lech(a) - lech(nen) : NaN;
    return `${Math.round(them * 100)} (n=${a.length}, sai so ~${Math.round(2 * se * 100)})`;
  });
  console.log(loai, o.padEnd(4), x.padEnd(22), k.padEnd(5), kq.join(" / "));
}

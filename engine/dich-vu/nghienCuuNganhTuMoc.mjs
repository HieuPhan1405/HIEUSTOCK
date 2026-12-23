// KIEM DINH "suc manh nganh tinh tu mot moc chung" (23/12/2026, cach Duc Trong so nganh tu cung mot day): nganh manh nhat tu moc co di tiep tot hon khong?
// Moc = phien VNINDEX dong cua THAP nhat (hoac CAO nhat) trong 250 phien truoc, cach it nhat 20 phien. Xep nganh theo trung vi loi suat moc -> nay,
// so 3 nganh manh nhat voi 3 nganh yeu nhat o 60 phien SAU do (tru trung vi ca thi truong). Lay mau moi 20 phien. Khong nhin truoc.
// Chay: node engine/dich-vu/nghienCuuNganhTuMoc.mjs
import fs from "node:fs";
import { nganhCuaMa } from "../danh-sach/nganh.js";

const nenDai = JSON.parse(fs.readFileSync(new URL("../output/nen_dai.json", import.meta.url)));
const vni = JSON.parse(fs.readFileSync(new URL("../output/vnindex_dai.json", import.meta.url)));
const trungVi = (a) => {
  const s = [...a].sort((x, y) => x - y);
  const g = s.length >> 1;
  return s.length % 2 ? s[g] : (s[g - 1] + s[g]) / 2;
};
// gia dong cua theo NGAY (lay phien gan nhat <= ngay)
const ma = Object.keys(nenDai).filter((m) => m !== "VNINDEX" && nganhCuaMa(m));
const gia = new Map(ma.map((m) => [m, new Map(nenDai[m].map((b) => [String(b.t), b.c]))]));
const lay = (m, i) => {
  for (let k = i; k > i - 8 && k >= 0; k--) {
    const c = gia.get(m).get(String(vni[k].t));
    if (c > 0) return c;
  }
  return null;
};

const KQ = [];
for (let t = 260; t + 60 < vni.length; t += 20) {
  for (const kieu of ["day", "dinh"]) {
    let a = t - 250;
    for (let k = t - 250; k <= t - 20; k++) if (kieu === "day" ? vni[k].c < vni[a].c : vni[k].c > vni[a].c) a = k;
    const nhom = {}, sau = [];
    for (const m of ma) {
      const c0 = lay(m, a), c1 = lay(m, t), c2 = lay(m, t + 60);
      if (!c0 || !c1 || !c2) continue;
      const r = c2 / c1 - 1;
      sau.push(r);
      const g = (nhom[nganhCuaMa(m)] ||= { tu: [], sau: [] });
      g.tu.push(c1 / c0 - 1);
      g.sau.push(r);
    }
    const nen = trungVi(sau);
    const ds = Object.values(nhom).filter((g) => g.tu.length >= 5).map((g) => ({ tu: trungVi(g.tu), sau: trungVi(g.sau) - nen }));
    if (ds.length < 8) continue;
    ds.sort((x, y) => y.tu - x.tu);
    const tb = (x) => x.reduce((s, y) => s + y.sau, 0) / x.length;
    KQ.push({ kieu, ky: String(vni[t].t) < "2022-01-01" ? "2014-21" : "2022-26", manh: tb(ds.slice(0, 3)), yeu: tb(ds.slice(-3)) });
  }
}
const pt = (x) => `${x >= 0 ? "+" : ""}${(x * 100).toFixed(1)}%`;
for (const kieu of ["day", "dinh"]) {
  for (const ky of ["2014-21", "2022-26"]) {
    const x = KQ.filter((k) => k.kieu === kieu && k.ky === ky);
    const tb = (f) => x.reduce((s, k) => s + k[f], 0) / x.length;
    console.log(
      `tu ${kieu} VNINDEX, ${ky}: 3 nganh manh nhat ${pt(tb("manh"))} | 3 nganh yeu nhat ${pt(tb("yeu"))} (so voi thi truong, 60 phien sau) | manh thang yeu ${Math.round((x.filter((k) => k.manh > k.yeu).length / x.length) * 100)}% so lan (n=${x.length})`
    );
  }
}

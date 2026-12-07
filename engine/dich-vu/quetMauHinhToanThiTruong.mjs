// Quet mau hinh gia toan thi truong (dung ham nhan dien cua bieu do: lib/mauHinh.js, them: true) - du lieu VNDirect dieu chinh (lib/lichSuGia.js)
// node quetMH.mjs <web_dir> <out.json>
import { readFileSync, writeFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
const [, , WEB, OUT] = process.argv;
const L = await import(pathToFileURL(`${WEB}/lib/lichSuGia.js`).href);
const M = await import(pathToFileURL(`${WEB}/lib/mauHinh.js`).href);
const cache = JSON.parse(readFileSync(`${WEB}/engine/output/nen_dai.json`, "utf8"));
const dsMa = Object.keys(cache).filter((m) => !L.laChiSo(m) && L.MA_HOP_LE.test(m)).sort();
const kq = [], loi = [];
let xong = 0;
const lam = async (ma) => {
  let bars;
  try { bars = await L.layLichSuGia(ma); } catch (e) { loi.push([ma, String(e?.message || e)]); return; }
  if (!Array.isArray(bars) || bars.length < 120) { loi.push([ma, "it nen " + (bars?.length ?? 0)]); return; }
  const n = bars.length, cuoi = bars[n - 1];
  const tb20 = bars.slice(-20);
  const gtgd = tb20.reduce((s, b) => s + b.c * b.v, 0) / tb20.length / 1e6; // ty dong (gia nghin dong)
  const klTB = tb20.reduce((s, b) => s + b.v, 0) / tb20.length;
  const tuan = L.gopNenTuan(bars);
  for (const [khung, nen, tuoi, soNen] of [["ngay", bars, 10, 60], ["tuan", tuan, 6, 30]]) {
    const c = nen[nen.length - 1].c;
    for (const m of M.nhanDienDangHinhThanh(nen, { khung, them: true })) {
      for (const k of m.kichBan) kq.push({ ma, khung, loai: "dang_hinh_thanh", khoa: m.khoa, ten: m.ten, huong: k.huong, hai: m.kichBan.length > 1, gia: c, mucPhaVo: k.mucPhaVo, mucTieu: k.mucTieu, catLo: k.catLo, cachPhaVoPct: (k.mucPhaVo / c - 1) * 100, tNen: nen[nen.length - 1].t, diem: m.diem?.map((d) => ({ t: nen[d.i]?.t, gia: d.gia, nhan: d.nhan })), gtgd, klTB, tCuoi: cuoi.t });
    }
    for (const m of M.nhanDienMauHinh(nen, { khung, them: true, tuoiToiDa: tuoi })) {
      const r = M.ketQuaMauHinh(nen, m, { soNen });
      kq.push({ ma, khung, loai: "da_pha_vo", khoa: m.khoa, ten: m.ten, huong: m.huong, gia: c, giaPhaVo: m.gia, tPhaVo: m.t, cach: m.cach, mucTieu: m.mucTieu, catLo: m.catLo, ketQua: r.ketQua, tKQ: r.tKQ, tienDo: r.tienDo, diem: m.diem?.map((d) => ({ t: nen[d.i]?.t, gia: d.gia, nhan: d.nhan })), gtgd, klTB, tCuoi: cuoi.t });
    }
  }
};
const hang = [...dsMa];
await Promise.all(Array.from({ length: 6 }, async () => { while (hang.length) { const ma = hang.shift(); await lam(ma); if (++xong % 50 === 0) console.error(xong, "/", dsMa.length); } }));
writeFileSync(OUT, JSON.stringify({ luc: new Date().toISOString(), soMa: dsMa.length, loi, kq }));
const ngayCuoi = {}; for (const x of kq) ngayCuoi[x.tCuoi] = (ngayCuoi[x.tCuoi] || 0) + 1;
console.log("so ma", dsMa.length, "loi", loi.length, "dong", kq.length, "ngay cuoi", JSON.stringify(ngayCuoi));

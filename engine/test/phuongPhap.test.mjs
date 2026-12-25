// node engine/test/phuongPhap.test.mjs
import assert from "node:assert/strict";
import { moPhong, tomTat, bonPhuongPhap, tinHieuNhipChinh, tinHieuBamXuHuong, tinHieuXuHuongDai, PHI_PCT } from "../../lib/phuongPhap.js";

const nen = (ds) => ds.map((x, i) => ({ t: `d${String(i).padStart(4, "0")}`, o: x[0], h: x[1], l: x[2], c: x[3], v: 1000 }));
const phang = (g) => [g, g + 0.5, g - 0.5, g];
const th = (n, mua = [], ban = [], them = {}) => ({
  mua: Array.from({ length: n }, (_, i) => mua.includes(i)),
  ban: Array.from({ length: n }, (_, i) => ban.includes(i)),
  duoi: 0,
  catLo: null,
  moc2: null,
  ...them,
});
const gan = (a, b, chu) => assert.ok(Math.abs(a - b) < 1e-9, `${chu}: ${a} khac ${b}`);

// 1. Mua o gia mo phien sau, ban o gia mo phien sau tin hieu ban, tru phi.
{
  const d = nen([phang(10), [20, 21, 19, 20], phang(20), phang(20), phang(22), [24, 25, 23, 24], phang(24)]);
  const { lenh, von } = moPhong(d, th(d.length, [0], [4]), 0);
  assert.equal(lenh.length, 1);
  assert.deepEqual([lenh[0].iMua, lenh[0].iBan, lenh[0].giaMua, lenh[0].giaBan], [1, 5, 20, 24]);
  gan(lenh[0].lai, 20 - PHI_PCT, "lai");
  gan(von.at(-1), 1.2 - PHI_PCT / 100, "von cuoi");
}

// 2. T+2,5: tin hieu ban ngay phien mua thi phai cho den phien mua + 2.
{
  const d = nen([phang(10), phang(10), phang(11), [12, 13, 11, 12], phang(12)]);
  const { lenh } = moPhong(d, th(d.length, [0], [1]), 0);
  assert.deepEqual([lenh[0].iBan, lenh[0].giaBan, lenh[0].lyDo], [3, 12, "tinHieu"]);
}

// 3. Cat duoi: muc ban = dinh cac phien truoc x 0,85; mo cua thung muc thi ban o gia mo cua.
{
  const d = nen([phang(10), [10, 10, 10, 10], [10, 20, 10, 20], [20, 20, 19, 19], [19, 19, 16, 18]]);
  const { lenh } = moPhong(d, th(d.length, [0], [], { duoi: 0.15 }), 0);
  assert.deepEqual([lenh[0].iBan, lenh[0].lyDo], [4, "catDuoi"]);
  gan(lenh[0].giaBan, 17, "gia ban");
  const d2 = nen([phang(10), [10, 10, 10, 10], [10, 20, 10, 20], [20, 20, 19, 19], [15, 16, 14, 15]]);
  assert.equal(moPhong(d2, th(d2.length, [0], [], { duoi: 0.15 }), 0).lenh[0].giaBan, 15);
}

// 4. Gia thung cat lo khi hang chua ve -> ban o gia mo cua phien ban duoc dau tien.
{
  const d = nen([phang(10), [10, 10, 8, 8], phang(8), [7, 8, 6, 7], phang(7)]);
  const { lenh } = moPhong(d, th(d.length, [0], [], { catLo: [9, 0, 0, 0, 0] }), 0);
  assert.deepEqual([lenh[0].iBan, lenh[0].giaBan, lenh[0].lyDo], [3, 7, "catLo"]);
}

// 5. Mo cua tran cung thi khong mua duoc; lenh chua ban thi dang giu, von theo gia dong cua.
{
  const d = nen([phang(10), [10.7, 10.7, 10.7, 10.7], phang(11), phang(11)]);
  assert.equal(moPhong(d, th(d.length, [0]), 0).lenh.length, 0);
  const d2 = nen([phang(10), phang(10), phang(11), phang(12)]);
  const r = moPhong(d2, th(d2.length, [0]), 0);
  assert.equal(r.lenh[0].iBan, null);
  gan(r.von.at(-1), 1.2, "von dang giu");
  gan(r.lenh[0].lai, 20, "lai tam tinh");
}

// 6. tomTat + 4 phuong phap tren chuoi gia gia lap: khong nhin truoc (cat bot duoi khong doi lenh da dong).
{
  const dai = [];
  let g = 20;
  for (let i = 0; i < 900; i++) {
    const c = 20 + 8 * Math.sin(i / 90) + 1.5 * Math.sin(i / 7) + i / 200;
    dai.push([g, Math.max(g, c) + 0.3, Math.min(g, c) - 0.3, c]);
    g = c;
  }
  const d = nen(dai);
  for (const tin of [tinHieuNhipChinh, tinHieuBamXuHuong, tinHieuXuHuongDai]) {
    const day = moPhong(d, tin(d));
    const cat = d.slice(0, 700);
    const it = moPhong(cat, tin(cat));
    const daDong = it.lenh.filter((l) => l.iBan != null);
    assert.deepEqual(day.lenh.slice(0, daDong.length), daDong, `${tin.name}: lenh da dong phai giu nguyen`);
  }
  const kq = tomTat(d, tinHieuBamXuHuong(d));
  assert.ok(kq.soLenh > 3 && kq.sut >= 0 && kq.sut < 100 && kq.duong.length > 50 && kq.duong.length <= 161);
  assert.equal(kq.duong.at(-1).t, d.at(-1).t);
  const bon = bonPhuongPhap(d, null); // khong co chuoi cua he -> con 3
  assert.deepEqual(bon.map((p) => p.khoa), ["nhipChinh", "bamXuHuong", "xuHuongDai"]);
  assert.equal(tomTat(d.slice(0, 200), tinHieuBamXuHuong(d.slice(0, 200))), null);
}

console.log("OK phuongPhap");

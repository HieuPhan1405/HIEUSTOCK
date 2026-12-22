// Test lib/wyckoffBoiCanh.js: node engine/test/wyckoffBoiCanh.test.mjs
import assert from "node:assert/strict";
import { docKhungTuan, sucManhTuongDoi } from "../../lib/wyckoffBoiCanh.js";

const ngay = (i) => new Date(Date.UTC(2024, 0, 1 + i)).toISOString().slice(0, 10);
const tao = (n, f) => Array.from({ length: n }, (_, i) => { const c = f(i); return { t: ngay(i), o: c, h: c * 1.01, l: c * 0.99, c, v: 1000 }; });

// khung tuan
assert.equal(docKhungTuan(tao(30, () => 10)), null, "it hon 40 tuan thi khong doc");
const len = docKhungTuan(tao(60, (i) => 10 + i * 0.2));
assert.equal(len.xuHuong, "len");
assert.equal(len.wk, null, "duoi 120 tuan thi khong doc vung");
assert.equal(docKhungTuan(tao(60, (i) => 30 - i * 0.2)).xuHuong, "xuong");
assert.equal(docKhungTuan(tao(60, () => 10)).xuHuong, "ngang");

// suc manh tuong doi: ma tang gap doi chi so trong 60 phien
const cs = tao(200, (i) => 100 + i * 0.1);
const cp = tao(200, (i) => 50 + i * 0.2);
const rs = sucManhTuongDoi(cp, cs, 100);
const c60 = rs.cuaSo.find((x) => x.n === 60);
assert.ok(c60.chenh > 0 && c60.cp > c60.cs, "ma manh hon chi so");
assert.equal(rs.rsMoi, true, "duong RS dang o dinh");
assert.ok(rs.tuVung && rs.tuVung.n === 99);
// ma yeu hon
const yeu = sucManhTuongDoi(tao(200, (i) => 50 - i * 0.05), cs, null);
assert.ok(yeu.cuaSo.find((x) => x.n === 60).chenh < 0);
assert.equal(yeu.rsMoi, false);
assert.equal(yeu.tuVung, null);
// thieu du lieu hoac lech ngay
assert.equal(sucManhTuongDoi(cp.slice(0, 50), cs, null), null);
assert.equal(sucManhTuongDoi(cp, cs.map((b) => ({ ...b, t: "1999-01-01" })), null), null, "khong ghep duoc ngay");
console.log("wyckoffBoiCanh OK");

// Chay: node engine/test/duPhong.test.mjs
// Du phong 10 nen (lib/duPhong.js): dung so buoc, thap <= giua <= cao, ti le theo gia, thieu du lieu thi khong ve.
import assert from "node:assert/strict";
import { duPhong, SO_NEN_DU_PHONG, LUA_CHON_SO_NEN, tiLeVungDuPhong } from "../../lib/duPhong.js";

let seed = 5;
const rnd = () => (seed = (seed * 48271) % 2147483647) / 2147483647;
const c = [20];
for (let i = 1; i < 600; i++) c.push(c[i - 1] * Math.exp((rnd() - 0.5) * 0.05));

const d = duPhong(c);
assert.equal(d.duong.length, SO_NEN_DU_PHONG);
assert.equal(d.soDoan, 30);
assert.ok(d.tiLeTang >= 0 && d.tiLeTang <= 1);
for (const x of d.duong) assert.ok(x.thap < x.giua && x.giua < x.cao, `buoc ${x.h}: ${x.thap} ${x.giua} ${x.cao}`);
assert.ok(d.duong.at(-1).cao - d.duong.at(-1).thap > d.duong[0].cao - d.duong[0].thap, "vung mo phai rong dan theo thoi gian");

// cung chuoi gia nhan 1000 lan -> du phong nhan dung 1000 lan
const d2 = duPhong(c.map((x) => x * 1000));
assert.ok(Math.abs(d2.duong[9].giua / d.duong[9].giua - 1000) < 1e-6);

assert.equal(duPhong(c.slice(0, 150)), null, "it du lieu thi khong ve");
for (const so of LUA_CHON_SO_NEN) assert.equal(duPhong(c.slice(0, 228), so).duong.length, so, `bieu do tuan 228 nen ve duoc ${so} nen`);
assert.deepEqual([tiLeVungDuPhong("D", 30), tiLeVungDuPhong("W", 10), tiLeVungDuPhong("W", 20), tiLeVungDuPhong("H", 30)], ["8/10", "8/10", "7/10", "8/10"]);
assert.equal(duPhong(Array(600).fill(10)), null, "gia dung yen thi khong ve");
assert.equal(duPhong([...c.slice(0, -1), 0]), null, "gia 0 thi khong ve");
console.log("duPhong: OK");

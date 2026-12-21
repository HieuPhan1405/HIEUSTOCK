// Chay: node engine/test/duPhong.test.mjs
// Du phong 10 nen (lib/duPhong.js): dung so buoc, 2 kich ban tang / giam, ti le theo gia, thieu du lieu thi khong ve.
import assert from "node:assert/strict";
import { duPhong, SO_NEN_DU_PHONG, LUA_CHON_SO_NEN, tiLeKichBan, tiLeVungDuPhong } from "../../lib/duPhong.js";

let seed = 5;
const rnd = () => (seed = (seed * 48271) % 2147483647) / 2147483647;
const c = [20];
for (let i = 1; i < 600; i++) c.push(c[i - 1] * Math.exp((rnd() - 0.5) * 0.05));

const d = duPhong(c);
assert.equal(d.duong.length, SO_NEN_DU_PHONG);
for (const x of d.duong) assert.ok(x.thap < x.cao, `buoc ${x.h}: ${x.thap} ${x.cao}`);
const gia = c.at(-1), cuoi = d.duong.at(-1);
assert.ok(cuoi.tang > gia && cuoi.giam < gia, `kich ban tang phai tren, giam phai duoi gia hien tai: ${cuoi.giam} ${gia} ${cuoi.tang}`);
assert.ok(cuoi.cao - cuoi.thap > d.duong[0].cao - d.duong[0].thap, "vung mo phai rong dan theo thoi gian");

// cung chuoi gia nhan 1000 lan -> du phong nhan dung 1000 lan
const d2 = duPhong(c.map((x) => x * 1000));
assert.ok(Math.abs(d2.duong[9].tang / d.duong[9].tang - 1000) < 1e-6 && Math.abs(d2.duong[9].giam / d.duong[9].giam - 1000) < 1e-6);

// duong 5 nen phai la doan dau cua duong 30 nen (bam nut khac khong duoc doi huong di)
const dai = duPhong(c, 30).duong;
for (const so of LUA_CHON_SO_NEN) assert.deepEqual(duPhong(c, so).duong, dai.slice(0, so), `${so} nen phai trung doan dau cua 30 nen`);
for (const x of dai) assert.ok(x.thap < x.giam && x.giam < gia && gia < x.tang && x.tang < x.cao, `buoc ${x.h}: ${x.thap} ${x.giam} ${gia} ${x.tang} ${x.cao}`);

for (let i = 1; i < dai.length; i++) assert.ok(dai[i].tang >= dai[i - 1].tang && dai[i].giam <= dai[i - 1].giam, `buoc ${dai[i].h}: duong kich ban quay dau`);

assert.deepEqual([tiLeKichBan("D", 10), tiLeKichBan("W", 30), tiLeKichBan("H", 10), tiLeKichBan("M5", 5)], [[48, 49], [53, 47], null, null]);
for (const k of ["D", "W"]) for (const so of LUA_CHON_SO_NEN) { const [t, g] = tiLeKichBan(k, so); assert.ok(t + g <= 100 && t >= 45 && g >= 45, `${k} ${so}`); }

assert.equal(duPhong(c.slice(0, 150)), null, "it du lieu thi khong ve");
for (const so of LUA_CHON_SO_NEN) assert.equal(duPhong(c.slice(0, 228), so).duong.length, so, `bieu do tuan 228 nen ve duoc ${so} nen`);
assert.deepEqual([tiLeVungDuPhong("D", 30), tiLeVungDuPhong("W", 10), tiLeVungDuPhong("W", 20), tiLeVungDuPhong("H", 30)], ["8/10", "8/10", "7/10", "8/10"]);
assert.equal(duPhong(Array(600).fill(10)), null, "gia dung yen thi khong ve");
assert.equal(duPhong([...c.slice(0, -1), 0]), null, "gia 0 thi khong ve");
console.log("duPhong: OK");

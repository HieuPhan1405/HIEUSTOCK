// Chay: node engine/test/thongSoMa.test.mjs
import assert from "node:assert/strict";
import { test } from "node:test";
import { thongKeNen, viTri } from "../../lib/thongSoMa.js";
import { chuoiTheoQuy } from "../../lib/chuoiBctc.js";

// 300 phien lien tiep (khong can dung lich nghi), KL = so thu tu
const nen = Array.from({ length: 300 }, (_, i) => {
  const d = new Date(Date.UTC(2025, 9, 1) + i * 86400e3).toISOString().slice(0, 10);
  return { t: d, h: i === 0 ? 999 : 10 + i / 100, l: i === 1 ? 1 : 9, c: 10, v: i + 1 };
});
const cuoi = nen.at(-1).t;

test("52 tuan chi lay nen trong 1 nam tinh tu phien cuoi", () => {
  const k = thongKeNen(nen, new Date(`${cuoi}T12:00:00+07:00`));
  const cu = nen[0].t <= `${Number(cuoi.slice(0, 4)) - 1}${cuoi.slice(4)}`;
  assert.equal(k.du52, cu);
  assert.equal(k.cuoi.t, cuoi);
  assert.ok(k.thap52 === 1 || k.thap52 === 9);
});

test("KL trung binh bo phien hom nay dang chay, tinh ca sau 15:00", () => {
  const dangChay = thongKeNen(nen, new Date(`${cuoi}T10:00:00+07:00`));
  const daDong = thongKeNen(nen, new Date(`${cuoi}T15:05:00+07:00`));
  assert.equal(dangChay.klTuan, 297); // phien 295..299
  assert.equal(daDong.klTuan, 298); // phien 296..300
});

test("lich su ngan: khong du phien thi khong co KL trung binh, du52 = false", () => {
  const k = thongKeNen(nen.slice(-3), new Date("2027-01-01T12:00:00+07:00"));
  assert.equal(k.klTuan, null);
  assert.equal(k.du52, false);
  assert.equal(thongKeNen([]), null);
});

test("vi tri trong bien do", () => {
  assert.equal(viTri(15, 10, 20), 50);
  assert.equal(viTri(25, 10, 20), 100);
  assert.equal(viTri(15, 10, 10), null);
});

test("chuoi BCTC: doi sang ty, ngan hang dung thu nhap hoat dong va bo dong tien", () => {
  const q = { "2025-06-30": { 21001: 5e9, 23003: 1e9, 12700: 9e9, 13000: 4e9, 32000: -2e9 }, "2025-03-31": { 421701: 7e9, 23000: 2.55e9, 32000: 1e9 } };
  assert.deepEqual(chuoiTheoQuy({ loai: "pi", q }), [
    ["2025-03-31", null, 2.6, null, null, 1],
    ["2025-06-30", 5, 1, 9, 4, -2],
  ]);
  assert.deepEqual(chuoiTheoQuy({ loai: "nh", q })[0], ["2025-03-31", 7, 2.6, null, null, null]);
  assert.deepEqual(chuoiTheoQuy(undefined), []);
});

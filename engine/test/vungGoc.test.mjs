// Test lib/vungCauGoc.js: cau goc / cung goc va cac vung con hieu luc de ve. Chay: node --test engine/test/vungGoc.test.mjs
import test from "node:test";
import assert from "node:assert/strict";
import { vungCauGoc, vungCungGoc, vungGocConHieuLuc, chamDauCung } from "../../lib/vungCauGoc.js";

// noi cac moc gia thanh nen: [gia dich, so nen]
function dung(moc) {
  const nen = [];
  let gia = moc[0];
  for (const [den, so] of moc.slice(1)) {
    const tu = gia;
    for (let k = 1; k <= so; k++) {
      const c = tu + ((den - tu) * k) / so;
      nen.push({ t: nen.length, o: gia, h: Math.max(gia, c) * 1.005, l: Math.min(gia, c) * 0.995, c, v: 1000 });
      gia = c;
    }
  }
  return nen;
}

test("cau goc: day ma nhip tang tu do vuot dinh truoc", () => {
  const b = dung([100, [120, 20], [105, 20], [140, 30]]);
  const ds = vungCauGoc(b, 0.1);
  assert.equal(ds.length, 1);
  assert.ok(Math.abs(ds[0].L - 105 * 0.995) < 0.5);
  assert.ok(b[ds[0].iB].c > ds[0].H);
  assert.equal(vungCungGoc(b, 0.1).length, 0);
});

test("cung goc: dinh ma nhip giam tu do thung day truoc", () => {
  const b = dung([100, [80, 20], [92, 20], [60, 30]]);
  const ds = vungCungGoc(b, 0.1);
  assert.equal(ds.length, 1);
  assert.ok(Math.abs(ds[0].H - 92 * 1.005) < 0.5);
  assert.ok(b[ds[0].iB].c < ds[0].L);
  assert.equal(vungCauGoc(b, 0.1).length, 0);
});

test("vung ve len bieu do: dem lan ve, bo vung da bi dong cua xuyen qua", () => {
  const goc = [100, [80, 20], [92, 20], [60, 30]];
  const ve = dung([...goc, [91.5, 30], [70, 15]]); // hoi len cham vung cung roi quay xuong
  const r = vungGocConHieuLuc(ve, 0.1);
  assert.equal(r.cung.length, 1);
  assert.equal(r.cung[0].lanVe, 1);
  assert.ok(r.cung[0].lo < r.cung[0].hi && r.cung[0].lo >= ve.at(-1).c);
  assert.ok(chamDauCung(ve, vungCungGoc(ve, 0.1)[0].iB, r.cung[0].lo) > 0);
  assert.equal(vungGocConHieuLuc(dung([...goc, [105, 40]]), 0.1).cung.length, 0, "dong cua vuot dinh thi vung cung het hieu luc");
});

test("du lieu qua ngan thi khong co vung", () => {
  assert.deepEqual(vungGocConHieuLuc(dung([100, [120, 10]]), 0.1), { cau: [], cung: [] });
});

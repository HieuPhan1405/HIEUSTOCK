// Test lib/sucManhTuMoc.js. Chay: node --test engine/test/sucManhTuMoc.test.mjs
import test from "node:test";
import assert from "node:assert/strict";
import { sucManhTuMoc, mocGoiY } from "../../lib/sucManhTuMoc.js";

const nen = (gia) => gia.map(([t, c]) => ({ t, c }));
const vni = nen([["2025-12-31", 100], ["2026-01-05", 80], ["2026-03-02", 130], ["2026-06-01", 120]]);
const ma = (ten, nganh, c0, c1) => ({ ma: ten, nganh, bars: nen([["2025-12-31", c0], ["2026-01-05", c0], ["2026-06-01", c1]]) });

test("moc goi y: day, dinh, dau nam lay tu du lieu VN-Index", () => {
  const g = Object.fromEntries(mocGoiY(vni).map((x) => [x.khoa, x.t]));
  assert.equal(g.day, "2026-01-05");
  assert.equal(g.dinh, "2026-03-02");
  assert.equal(g.nam, "2025-12-31");
  assert.equal(g.thue, undefined, "du lieu khong toi 04/2025 thi khong co moc thue quan");
});

test("nganh lay trung vi loi suat tu moc, so voi VN-Index, bo ma thieu du lieu", () => {
  const ds = [ma("A1", "NH", 10, 20), ma("A2", "NH", 10, 18), ma("A3", "NH", 10, 11), ma("B1", "BDS", 10, 10), ma("B2", "BDS", 10, 12), ma("B3", "BDS", 10, 9),
    ma("C1", "it", 10, 30), { ma: "MOI", nganh: "NH", bars: nen([["2026-03-02", 5], ["2026-06-01", 50]]) }];
  const r = sucManhTuMoc(vni, ds, "2026-01-07"); // ngay khong giao dich -> lay phien truoc do
  assert.equal(r.tu, "2026-01-05");
  assert.equal(Math.round(r.vni.pct), 50);
  assert.deepEqual(r.nganh.map((n) => n.khoa), ["NH", "BDS"], "nganh duoi 3 ma khong xep");
  assert.equal(Math.round(r.nganh[0].pct), 80);
  assert.equal(Math.round(r.nganh[0].hon), 30);
  assert.equal(Math.round(r.thiTruong), 20, "trung vi ca 7 ma co du lieu");
  assert.equal(Math.round(r.nganh[0].honTT), 60);
  assert.equal(Math.round(r.nganh[0].tyHon), 67);
  assert.deepEqual(r.nganh[0].cacMa.map((m) => m.ma), ["A1", "A2", "A3"]);
  assert.equal(r.thieu, 1);
});

test("moc ngoai du lieu thi khong tinh", () => {
  assert.equal(sucManhTuMoc(vni, [], "2024-01-01"), null);
  assert.equal(sucManhTuMoc(vni, [], "2026-06-01"), null);
});

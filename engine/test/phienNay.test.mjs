import test from "node:test";
import assert from "node:assert/strict";
import { phanKLDaQua, klDuKien, tranSan, locTheoPhien } from "../../lib/phienNay.js";

test("phan khoi luong da qua: tang dan, nghi trua dung yen, het phien = 1", () => {
  assert.equal(phanKLDaQua(540), 0);
  assert.equal(phanKLDaQua(630), 0.263);
  assert.equal(phanKLDaQua(700), phanKLDaQua(775));
  assert.equal(phanKLDaQua(900), 1);
  for (let p = 541; p <= 900; p++) assert.ok(phanKLDaQua(p) >= phanKLDaQua(p - 1), `phut ${p}`);
});

test("KL du kien: chia theo gio, sau phien giu nguyen, dau phien tra null", () => {
  // 10:30 gio VN = 03:30 UTC
  assert.equal(klDuKien(0.526, "2026-12-25T03:30:00Z", "2026-12-25"), 2);
  assert.equal(klDuKien(1.4, "2026-12-25T08:05:00Z", "2026-12-25"), 1.4); // 15:05
  assert.equal(klDuKien(1.4, "2026-12-26T03:30:00Z", "2026-12-25"), 1.4); // day len ngay khac
  assert.equal(klDuKien(0.3, "2026-12-25T02:30:00Z", "2026-12-25"), null); // 09:30
  assert.equal(klDuKien(null, "2026-12-25T03:30:00Z", "2026-12-25"), null);
});

test("tran / san theo buoc gia tung san; UPCOM khong xet", () => {
  assert.equal(tranSan(26.75, (26.75 / 25 - 1) * 100, "HOSE"), "tran");
  assert.equal(tranSan(26.7, (26.7 / 25 - 1) * 100, "HOSE"), "");
  assert.equal(tranSan(23.25, (23.25 / 25 - 1) * 100, "HOSE"), "san");
  assert.equal(tranSan(1.6, (1.6 / 1.5 - 1) * 100, "HOSE"), "tran"); // gia nho: tran chi +6,7%
  // du lieu cu con ghi HNX: tinh theo HOSE (±7%), khong con ±10%
  assert.equal(tranSan(26.75, (26.75 / 25 - 1) * 100, "HNX"), "tran");
  assert.equal(tranSan(23.25, (23.25 / 25 - 1) * 100, "HNX"), "san");
  assert.equal(tranSan(6.39, (6.39 / 5.98 - 1) * 100, "HOSE"), "tran");
  assert.equal(tranSan(5.57, (5.57 / 5.98 - 1) * 100, "HOSE"), "san");
  assert.equal(tranSan(30, 14, "UPCOM"), null);
});

test("loc theo phien: bo ma khong giao dich phien moi nhat, KL va khoi ngoai", () => {
  const ds = [
    { ma: "A", doi: 1, kl_du_kien: 2.5, khoi_luong_tb20: 500000, cb_ngay: "2026-12-25" },
    { ma: "B", doi: 2, kl_du_kien: 3, khoi_luong_tb20: 5000, cb_ngay: "2026-12-25" },
    { ma: "C", doi: 3, cb_ngay: "2026-12-10" },
  ];
  const nn = (m) => ({ A: -5, B: 2 })[m] ?? null;
  const ma = (k) => locTheoPhien(ds, k, nn, "2026-12-25").map((r) => r.ma);
  assert.deepEqual(ma("tang"), ["A", "B"]);
  assert.deepEqual(ma("kl"), ["A"]);
  assert.deepEqual(ma("nnMua"), ["B"]);
  assert.deepEqual(ma("nnBan"), ["A"]);
  assert.deepEqual(ma(null), ["A", "B", "C"]);
});

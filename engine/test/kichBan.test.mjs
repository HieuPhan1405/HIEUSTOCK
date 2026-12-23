// Test lib/kichBanThuan.js. Chay: node --test engine/test/kichBan.test.mjs
import test from "node:test";
import assert from "node:assert/strict";
import { chuanHoaKichBan, chamKichBan, tongKet, mucNgauNhien } from "../../lib/kichBanThuan.js";

const kb = { ma: "FPT", lo: 45, hi: 47, dich: 55, sai: 43, ngayTao: "2026-01-05", ngayGoc: "2026-01-02", giaGoc: 50 };
const nen = (ds) => [{ t: "2026-01-02", o: 50, h: 51, l: 49, c: 50 }, ...ds.map(([h, l, c], i) => ({ t: `2026-01-${String(6 + i).padStart(2, "0")}`, o: c, h, l, c }))];
const cham = (ds, k = kb) => chamKichBan(k, nen(ds));

test("kiem du lieu nhap: thu tu cac muc, so am, gia hien tai", () => {
  const ok = chuanHoaKichBan({ ma: "fpt", lo: "45,5", hi: "47", dich: 55, sai: 43 }, 50);
  assert.equal(ok.kb.ma, "FPT");
  assert.equal(ok.kb.lo, 45.5);
  for (const d of [{ lo: 47, hi: 45 }, { sai: 46 }, { dich: 46 }, { lo: -1 }, { ma: "f p" }]) {
    assert.ok(chuanHoaKichBan({ ma: "FPT", lo: 45, hi: 47, dich: 55, sai: 43, ...d }).loi, JSON.stringify(d));
  }
  assert.ok(chuanHoaKichBan(kb, 42).loi, "gia da duoi muc sai");
  assert.ok(chuanHoaKichBan(kb, 56).loi, "gia da qua dich");
});

test("cham: cho, vao vung, dung, sai, lo", () => {
  assert.equal(cham([[50, 48, 49]]).tt, "cho");
  assert.equal(cham([[49, 46, 48]]).tt, "vao");
  const d = cham([[49, 46, 48], [56, 48, 54]]);
  assert.deepEqual([d.tt, d.vao, d.ngayXong], ["dung", "2026-01-06", "2026-01-07"]);
  assert.equal(cham([[49, 46, 48], [48, 41, 42]]).tt, "sai");
  assert.equal(cham([[56, 49, 55]]).tt, "lo");
  assert.equal(cham([[49, 40, 42]]).tt, "sai", "lao thang qua vung");
});

test("cham: thung trong phien nhung dong cua tren muc sai thi chua sai; cung phien cham vung va dich thi chua tinh dich", () => {
  assert.equal(cham([[48, 41, 46]]).tt, "vao");
  assert.equal(cham([[56, 46, 54]]).tt, "vao");
});

test("cham: chi tinh tu phien sau ngay ghi", () => {
  const bars = [{ t: "2026-01-02", h: 51, l: 49, c: 50 }, { t: "2026-01-05", h: 60, l: 40, c: 41 }];
  assert.equal(chamKichBan(kb, bars).tt, "cho");
});

test("cham: gia dieu chinh sau ngay ghi thi cac muc doi cung ti le", () => {
  const bars = [{ t: "2026-01-02", h: 25.5, l: 24.5, c: 25 }, { t: "2026-01-06", h: 24, l: 23.4, c: 23.8 }];
  const r = chamKichBan(kb, bars);
  assert.equal(r.heSo, 0.5);
  assert.equal(r.muc.hi, 23.5);
  assert.equal(r.tt, "vao");
});

test("muc ngau nhien: dung nhu bang da do, noi suy va kep o bien", () => {
  assert.deepEqual(mucNgauNhien({ hi: 100, dich: 110, sai: 95 }), { pct: 45, ngoaiBang: false });
  assert.equal(mucNgauNhien({ hi: 100, dich: 112.5, sai: 95 }).pct, 41);
  assert.equal(mucNgauNhien({ hi: 100, dich: 300, sai: 99 }).ngoaiBang, true);
  assert.equal(mucNgauNhien({ hi: 100, dich: 90, sai: 95 }), null);
});

test("tong ket: dem trang thai va ky vong dung neu mua ngau nhien", () => {
  const k = { lo: 100, hi: 100, dich: 110, sai: 95 };
  const t = tongKet([{ kb: k, kq: { tt: "dung" } }, { kb: k, kq: { tt: "sai" } }, { kb: k, kq: { tt: "cho" } }, { kb: k, kq: null }]);
  assert.deepEqual([t.dung, t.sai, t.cho, t.daNgaNgu], [1, 1, 1, 2]);
  assert.ok(Math.abs(t.kyVongDung - 0.9) < 1e-9);
});

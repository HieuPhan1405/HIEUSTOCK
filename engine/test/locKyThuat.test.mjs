// node --test engine/test/locKyThuat.test.mjs
import test from "node:test";
import assert from "node:assert/strict";
import { danhGia, taoDKKyThuat, chuanHoaDKKyThuat, ghepGiaHienTai, dsDieuKien, hienKetQua, KICH_BAN, LOAI } from "../../lib/locKyThuat.js";
import { tinhCanBang } from "../../lib/chiBaoKyThuat.js";
import { rsi } from "../../lib/chiBaoPhu.js";

// nen tu chuoi gia dong cua; high / low = close +- 0.5
const tuDong = (ds, them = {}) => ds.map((c, i) => ({ t: `2000-01-${String((i % 28) + 1).padStart(2, "0")}`, h: c + 0.5, l: c - 0.5, c, v: 1000, ...(them[i] ?? {}) }));
const dai = (n, f) => Array.from({ length: n }, (_, i) => f(i));
const dkMA = (dk, o = {}) => taoDKKyThuat("ma", { khung: "MO", ts: { n: 5 }, dk, ...o });

test("gia dang ve sat ho tro: con tren duong va trong nguong", () => {
  const b = tuDong([10, 10, 10, 10, 10, 13, 12, 11, 10.9, 10.8]);
  const ma5 = (13 + 12 + 11 + 10.9 + 10.8) / 5;
  const kq = danhGia(b, dkMA("ve_ho_tro", { x: 5 }));
  assert.equal(kq.khop, false, "gia 10.8 nam DUOI MA5 thi khong phai ve ho tro");
  assert.ok(Math.abs(kq.duong - ma5) < 1e-9);
  const b2 = tuDong([10, 10, 10, 10, 10, 10, 10, 10, 10, 10.3]);
  const kq2 = danhGia(b2, dkMA("ve_ho_tro", { x: 5 }));
  assert.equal(kq2.khop, true);
  assert.ok(kq2.cach > 0 && kq2.cach < 5);
  assert.equal(danhGia(b2, dkMA("ve_ho_tro", { x: 1 })).khop, false, "cach xa hon nguong");
});

test("dangGiam: chi lay ma dong cua thap hon 3 nen truoc", () => {
  const tang = tuDong([10, 10, 10, 10, 10, 10, 10, 10, 10, 10.2]);
  assert.equal(danhGia(tang, dkMA("ve_ho_tro", { x: 5, dangGiam: true })).khop, false);
  const giam = tuDong([8, 8, 8, 8, 8, 8, 11, 10.8, 10.4, 10.1]);
  assert.equal(danhGia(giam, dkMA("ve_ho_tro", { x: 20, dangGiam: true })).khop, true);
});

test("cham ho tro va giu: day nen xuong sat duong, dong cua van tren", () => {
  const gia = dai(10, () => 10);
  gia[8] = 10.6;
  gia[9] = 10.5;
  const b = tuDong(gia, { 9: { l: 10.15 } });
  assert.equal(danhGia(b, dkMA("cham_giu", { x: 2 })).khop, true);
  assert.equal(danhGia(tuDong(gia, { 9: { l: 10.45 } }), dkMA("cham_giu", { x: 2 })).khop, false, "day con cach xa duong");
});

test("vua vuot len / vua thung xuong trong N nen", () => {
  const len = tuDong([10, 10, 10, 10, 10, 9, 9, 9, 11, 11.2]);
  assert.equal(danhGia(len, dkMA("vuot_len", { x: 3 })).khop, true);
  assert.equal(danhGia(len, dkMA("vuot_len", { x: 1 })).khop, false, "vuot tu nen truoc do, khong phai nen cuoi");
  const xuong = tuDong([10, 10, 10, 10, 10, 11, 11, 11, 9, 8.8]);
  assert.equal(danhGia(xuong, dkMA("thung", { x: 3 })).khop, true);
  assert.equal(danhGia(len, dkMA("thung", { x: 3 })).khop, false);
});

test("can bang dai han khop dung cong thuc bieu do; thieu duong 2 thi dung duong 1", () => {
  const b = tuDong(dai(100, (i) => 20 + Math.sin(i / 7) * 3 + i * 0.05));
  const cb = tinhCanBang(b);
  const kq = danhGia(b, taoDKKyThuat("can_bang", { khung: "MO", dk: "quanh", x: 100 }));
  assert.equal(kq.thieu, false);
  assert.equal(kq.duong, cb.cb1[99], "100 nen: chi co duong 65");
  assert.equal(kq.thieuDuong, true);
  assert.equal(danhGia(b, taoDKKyThuat("can_bang", { khung: "MO", dk: "trong_vung" })).khop, false, "trong vung can du 2 duong");
  assert.equal(danhGia(b, taoDKKyThuat("can_bang", { khung: "MO", dk: "tren", ts: { dung: "2" } })).thieu, true);
  assert.equal(danhGia(tuDong(dai(40, () => 10)), taoDKKyThuat("can_bang", { khung: "MO" })).thieu, true);
});

test("doi thong so thi doi ket qua", () => {
  const b = tuDong([...dai(20, () => 20), ...dai(10, () => 10)]);
  assert.equal(danhGia(b, taoDKKyThuat("ma", { ts: { n: 30 }, dk: "duoi" })).khop, true);
  assert.equal(danhGia(b, taoDKKyThuat("ma", { ts: { n: 10 }, dk: "duoi" })).khop, false);
});

test("RSI: cung ham voi bieu do; vuot len muc trong 3 nen", () => {
  const gia = [...dai(30, (i) => 40 - i), 11, 14, 18];
  const b = tuDong(gia);
  const kq = danhGia(b, taoDKKyThuat("rsi", { dk: "lon", x: 30 }));
  assert.equal(kq.giaTri, rsi(gia, 14).at(-1));
  assert.equal(kq.khop, true);
  assert.equal(danhGia(b, taoDKKyThuat("rsi", { dk: "vuot_len", x: 30 })).khop, true);
});

test("khoi luong, bien dong gia, dinh day", () => {
  const b = tuDong(dai(30, () => 10), { 29: { v: 3000, c: 11, h: 11.5 } });
  assert.equal(danhGia(b, taoDKKyThuat("kl", { dk: "lon", x: 2 })).khop, true);
  assert.equal(danhGia(b, taoDKKyThuat("bien_dong", { ts: { n: 3 }, dk: "tang", x: 9 })).khop, true);
  assert.equal(danhGia(b, taoDKKyThuat("dinh_day", { ts: { n: 20 }, dk: "sat_dinh", x: 5 })).khop, true);
  assert.equal(danhGia(b, taoDKKyThuat("dinh_day", { ts: { n: 20 }, dk: "xa_dinh", x: 20 })).khop, false);
});

test("moi loai x moi dieu kien chay duoc, khong loi", () => {
  const b = tuDong(dai(300, (i) => 50 + Math.sin(i / 9) * 8 + Math.sin(i / 31) * 5));
  for (const loai of Object.keys(LOAI)) {
    for (const c of dsDieuKien(loai)) {
      const d = taoDKKyThuat(loai, { dk: c.k });
      const kq = danhGia(b, d);
      assert.equal(kq.thieu, false, `${loai}.${c.k}`);
      assert.equal(typeof kq.khop, "boolean", `${loai}.${c.k}`);
      assert.ok(Number.isFinite(kq.sapXep), `${loai}.${c.k}`);
      assert.notEqual(hienKetQua(d, kq).chinh, "—");
    }
  }
  for (const k of KICH_BAN) assert.ok(taoDKKyThuat(k.dk.loai, k.dk), k.k);
});

test("chuan hoa: loai la bi loai bo, thong so bi kep trong gioi han", () => {
  assert.equal(chuanHoaDKKyThuat({ loai: "khong_co" }), null);
  assert.equal(chuanHoaDKKyThuat({ loai: "__proto__" }), null);
  assert.equal(chuanHoaDKKyThuat({ loai: "toString" }), null);
  const d = chuanHoaDKKyThuat({ loai: "can_bang", khung: "X", ts: { n1: 99999, n2: "abc", dung: "zz" }, dk: "la", x: "2,5" });
  assert.deepEqual(d.ts, { n1: 400, n2: 129, dung: "ca" });
  assert.equal(d.khung, "D");
  assert.equal(d.dk, "ve_ho_tro");
  assert.equal(d.x, 2.5);
  assert.equal(chuanHoaDKKyThuat({ loai: "ma", dk: "trong_vung" }).dk, "ve_ho_tro", "MA 1 duong khong co dieu kien trong vung");
});

test("ghep gia hien tai vao nen dang chay", () => {
  const nen = { cuoi: "2026-12-01", bars: [{ t: "2026-11-02", h: 12, l: 9, c: 11, v: 5 }, { t: "2026-12-01", h: 11, l: 10, c: 10.5, v: 3 }] };
  const cungThang = ghepGiaHienTai(nen, 11.2, "2026-12-03T04:00:00Z", "MO");
  assert.equal(cungThang.length, 2);
  assert.deepEqual([cungThang[1].c, cungThang[1].h, cungThang[1].l], [11.2, 11.2, 10]);
  assert.equal(nen.bars[1].c, 10.5, "khong sua mang goc");
  assert.equal(ghepGiaHienTai(nen, 10.8, "2026-12-02T04:00:00Z", "D").length, 3, "khung ngay: phien moi thi them nen");
  assert.equal(ghepGiaHienTai(nen, 10.8, "2026-12-05T04:00:00Z", "D"), nen.bars, "thu Bay khong them nen");
  assert.equal(ghepGiaHienTai(nen, 7, "2026-12-01T08:00:00Z", "MO"), nen.bars, "lech qua bien do -> khong ghep");
  assert.equal(ghepGiaHienTai(nen, 10.8, "2026-11-30T08:00:00Z", "MO"), nen.bars, "gia cu hon lich su");
});

test("cat bot nen cu khong lam doi gia tri duong (cua so co dinh)", () => {
  const b = tuDong(dai(520, (i) => 50 + Math.sin(i / 11) * 9 + Math.sin(i / 47) * 6));
  const cb = tinhCanBang(b);
  const kq = danhGia(b, taoDKKyThuat("can_bang", { dk: "quanh", x: 100 }));
  const gan = [cb.cb1.at(-1), cb.cb2.at(-1)].sort((x, y) => Math.abs(b.at(-1).c / x - 1) - Math.abs(b.at(-1).c / y - 1))[0];
  assert.equal(kq.duong, gan);
});

test("ma khong khop lenh (gia y nguyen) thi khong them nen gia o ky moi", () => {
  const nen = { cuoi: "2026-11-30", bars: [{ t: "2026-10-01", h: 12, l: 9, c: 11, v: 5 }, { t: "2026-11-02", h: 11, l: 8.5, c: 8.99, v: 3 }] };
  assert.equal(ghepGiaHienTai(nen, 8.99, "2026-12-01T08:30:00Z", "MO"), nen.bars);
  assert.equal(ghepGiaHienTai(nen, 9.1, "2026-12-01T08:30:00Z", "MO").length, 3, "co giao dich thi them nen thang moi");
});

// node --test engine/test/thongKeLoc.test.mjs
import test from "node:test";
import assert from "node:assert/strict";
import { thongKeKetQua, trungVi } from "../../lib/thongKeLoc.js";
import { nhanNgan, taoDKKyThuat, dsDieuKien, LOAI } from "../../lib/locKyThuat.js";

test("trung vi", () => {
  assert.equal(trungVi([]), null);
  assert.equal(trungVi([3, 1, 2]), 2);
  assert.equal(trungVi([4, 1, 2, 3]), 2.5);
});

test("thong ke chi tinh tren ma dang loc, ma thieu so lieu khong tinh la 0", () => {
  const ds = [
    { ma: "A", nganh: "Thep", doi: 2, gtgd_tb20: 10, von_hoa_ty: 100, cb_pe: 8, cb_roe: 10 },
    { ma: "B", nganh: "Thep", doi: -1, gtgd_tb20: "5", von_hoa_ty: 50, cb_pe: -3, cb_roe: 20 },
    { ma: "C", nganh: "Ngan hang", doi: 0, von_hoa_ty: 1000 },
    { ma: "D", nganh: "Ngan hang", doi: null, cb_pe: 12 },
    { ma: "E", doi: 4 },
  ];
  const t = thongKeKetQua(ds);
  assert.deepEqual([t.so, t.tang, t.giam, t.dung], [5, 2, 1, 2]);
  assert.equal(t.doiTB, (2 - 1 + 0 + 4) / 4);
  assert.equal(t.gtgd, 15);
  assert.equal(t.peTrungVi, 10, "bo P/E am");
  assert.equal(t.roeTrungVi, 15);
  assert.deepEqual(t.nganh.map((n) => [n.ma, n.so]), [["Ngan hang", 2], ["Thep", 2], ["", 1]], "bang so ma thi nganh von hoa lon dung truoc");
  assert.equal(t.nganh[0].doiTB, 0);
  const rong = thongKeKetQua([]);
  assert.deepEqual([rong.so, rong.doiTB, rong.peTrungVi, rong.nganh.length], [0, null, null, 0]);
});

test("nhan ngan cho nhan dieu kien: moi loai x dieu kien ra chu gon, khong rong", () => {
  for (const k of Object.keys(LOAI)) {
    for (const c of dsDieuKien(k)) {
      const chu = nhanNgan(taoDKKyThuat(k, { dk: c.k }));
      assert.ok(chu && chu.length <= 70 && !/undefined|null|NaN/.test(chu), `${k}.${c.k}: ${chu}`);
    }
  }
  assert.equal(nhanNgan(taoDKKyThuat("pe", { dk: "duoi", x: 10 })), "P/E ≤ 10");
  assert.equal(nhanNgan(taoDKKyThuat("roe", { dk: "tren", x: 12 })), "ROE ≥ 12%");
  assert.equal(nhanNgan(taoDKKyThuat("pb", { dk: "khoang", x: 0.5, y: 2 })), "P/B 0,5 – 2");
  assert.equal(nhanNgan(taoDKKyThuat("von_hoa", { dk: "tren", x: 5000 })), "Vốn hoá ≥ 5.000 tỷ");
  assert.equal(nhanNgan(taoDKKyThuat("nn_rong", { dk: "mua", x: 20, ts: { n: "5" } })), "NN mua ròng 5 phiên ≥ 20 tỷ");
  assert.equal(nhanNgan(taoDKKyThuat("nn_rong", { dk: "mua_lien", x: 3 })), "NN mua liên tiếp ≥ 3 phiên");
  assert.equal(nhanNgan(taoDKKyThuat("can_bang", { khung: "MO", dk: "ve_ho_tro", x: 5 })), "Cân bằng · Tháng: về sát hỗ trợ ≤ 5%");
  assert.equal(nhanNgan(taoDKKyThuat("rsi", { khung: "W", dk: "nho", x: 40 })), "RSI · Tuần: dưới 40");
  assert.equal(nhanNgan(taoDKKyThuat("kl", { khung: "D", dk: "lon", x: 1.5 })), "KL · Ngày: gấp ≥ 1,5 lần");
  assert.equal(nhanNgan(taoDKKyThuat("dinh_day", { khung: "D", dk: "vuot_dinh", ts: { n: 20 } })), "Đỉnh đáy · Ngày: vượt đỉnh 20 nến");
});

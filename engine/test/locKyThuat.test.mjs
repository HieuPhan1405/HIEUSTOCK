// node --test engine/test/locKyThuat.test.mjs
import test from "node:test";
import assert from "node:assert/strict";
import { danhGia, danhGiaBang, taoDKKyThuat, chuanHoaDKKyThuat, ghepGiaHienTai, dsDieuKien, hienKetQua, tenCot, gopCoBan, taoTuMau, trungMau, laBang, MAU_NOI_BAT, NHOM_MAU, NHOM_LOAI, TAB_LOAI, SO_DIEU_KIEN_TOI_DA, LOAI } from "../../lib/locKyThuat.js";
import { gomKhoiNgoai } from "../../lib/khoiNgoaiMa.js";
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
  for (const loai of Object.keys(LOAI).filter((k) => LOAI[k].nguon !== "bang")) {
    for (const c of dsDieuKien(loai)) {
      const d = taoDKKyThuat(loai, { dk: c.k });
      const kq = danhGia(b, d);
      assert.equal(kq.thieu, false, `${loai}.${c.k}`);
      assert.equal(typeof kq.khop, "boolean", `${loai}.${c.k}`);
      assert.ok(Number.isFinite(kq.sapXep), `${loai}.${c.k}`);
      assert.notEqual(hienKetQua(d, kq).chinh, "—");
    }
  }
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

test("vuot dinh N nen truoc: so voi dinh KHONG tinh nen hien tai", () => {
  const nen = (cuoi) => tuDong(dai(30, () => 10), { 29: cuoi });
  const d = taoDKKyThuat("dinh_day", { ts: { n: 20 }, dk: "vuot_dinh" });
  assert.equal(danhGia(nen({ c: 10.8, h: 11 }), d).khop, true, "dinh truoc = 10.5");
  assert.equal(danhGia(nen({ c: 10.4, h: 12 }), d).khop, false, "chi bong nen vuot, dong cua chua vuot");
  assert.equal(danhGia(tuDong(dai(20, () => 10)), d).thieu, true);
});

test("dieu kien tren bang: tren / duoi / khoang, P/E lo khong khop, thieu bao cao la thieu", () => {
  const r = { ma: "AAA", cb_co: 1, cb_pe: 8.5, cb_pb: 1.2, cb_roe: 15, cb_ln_quy: -20, von_hoa_ty: 1200, gtgd_tb20: 3 };
  const kq = (loai, o) => danhGiaBang(r, taoDKKyThuat(loai, o));
  assert.equal(kq("pe", { dk: "duoi", x: 10 }).khop, true);
  assert.equal(kq("pe", { dk: "duoi", x: 8 }).khop, false);
  assert.equal(kq("pe", { dk: "khoang", x: 15, y: 5 }).khop, true, "nhap nguoc tu / den van dung");
  assert.equal(kq("roe", { dk: "tren", x: 15 }).khop, true, "bang muc la khop");
  assert.equal(kq("ln_quy", { dk: "duoi", x: -10 }).khop, true, "nguong am");
  assert.equal(kq("von_hoa", { dk: "tren", x: 500 }).khop, true);
  assert.equal(kq("gtgd", { dk: "tren", x: 5 }).khop, false);
  const lo = danhGiaBang({ ma: "LO", cb_co: 1 }, taoDKKyThuat("pe", { dk: "duoi", x: 10 }));
  assert.deepEqual([lo.khop, lo.thieu], [false, false], "co bao cao, khong co P/E = lo");
  assert.equal(danhGiaBang({ ma: "AM", cb_co: 1, cb_pe: -3 }, taoDKKyThuat("pe", { dk: "duoi", x: 10 })).khop, false);
  assert.equal(danhGiaBang({ ma: "KHONG" }, taoDKKyThuat("pe")).thieu, true);
  assert.equal(danhGiaBang({ ma: "KHONG", cb_roe: null }, taoDKKyThuat("roe")).thieu, true);
});

test("khoi ngoai: cong don N phien, ban rong, mua lien tiep", () => {
  const nn = { AAA: [12, 8, 5, -3, 4, 1, 1, 1, 1, 1], BBB: [-30, -5, 2, 0, 0], CCC: [0, 9] };
  const kq = (ma, o) => danhGiaBang({ ma }, taoDKKyThuat("nn_rong", o), nn);
  assert.equal(kq("AAA", { dk: "mua", x: 20, ts: { n: "5" } }).giaTri, 26);
  assert.equal(kq("AAA", { dk: "mua", x: 20, ts: { n: "5" } }).khop, true);
  assert.equal(kq("AAA", { dk: "mua", x: 20, ts: { n: "1" } }).khop, false);
  assert.equal(kq("BBB", { dk: "ban", x: 30, ts: { n: "5" } }).khop, true);
  assert.equal(kq("BBB", { dk: "mua", x: 0, ts: { n: "5" } }).khop, false, "ban rong khong phai mua rong du muc 0");
  assert.equal(kq("AAA", { dk: "mua_lien", x: 3 }).giaTri, 3);
  assert.equal(kq("AAA", { dk: "mua_lien", x: 4 }).khop, false);
  assert.equal(kq("CCC", { dk: "mua_lien", x: 1 }).khop, false, "phien moi nhat khong mua rong");
  assert.equal(kq("BBB", { dk: "mua", ts: { n: "10" } }).thieu, true);
  assert.equal(kq("ZZZ", { dk: "mua" }).thieu, true);
});

test("gom khoi ngoai: xep phien moi truoc, don vi ty, bo chung quyen, phien trong = 0", () => {
  const rows = [
    { code: "SSI", tradingDate: "2026-11-30", netVal: 2_500_000_000 },
    { code: "SSI", tradingDate: "2026-12-01", netVal: -10_532_810_000 },
    { code: "FPT", tradingDate: "2026-12-01", netVal: 1_000_000_000 },
    { code: "CMSN2635", tradingDate: "2026-12-01", netVal: 9e9 },
  ];
  const kq = gomKhoiNgoai(rows);
  assert.deepEqual(kq.ngay, ["2026-12-01", "2026-11-30"]);
  assert.deepEqual(kq.ma.SSI, [-10.53, 2.5]);
  assert.deepEqual(kq.ma.FPT, [1, 0]);
  assert.equal(kq.ma.CMSN2635, undefined);
  assert.equal(gomKhoiNgoai(rows, 1).ngay.length, 1);
  assert.deepEqual(gomKhoiNgoai([]), { ngay: [], ma: {} });
});

test("gan so lieu co ban vao dung ma, khong sua mang goc", () => {
  const ds = [{ ma: "AAA" }, { ma: "BBB" }];
  const kq = gopCoBan(ds, [{ ma: "AAA", quy: "2026-09-30", pe: 8, pb: 1, roe: 14, coTuc: 5, lnQuyYoY: 30, lnYoY: 20, dtYoY: 10, f: 7, d360: 6.6 }]);
  assert.deepEqual([kq[0].cb_co, kq[0].cb_pe, kq[0].cb_ln_quy, kq[0].cb_360], [1, 8, 30, 6.6]);
  assert.equal(kq[1].cb_co, undefined);
  assert.equal(ds[0].cb_pe, undefined);
});

test("gop bo loc co ban: diem Z'' va bien loi nhuan duoc gan va loc dung", () => {
  const kq = gopCoBan([{ ma: "AAA" }, { ma: "NH1" }], [
    { ma: "AAA", quy: "2026-09-30", pe: 8, pb: 1, roe: 14, bienLN: 12.5, z2: 3.2 },
    { ma: "NH1", quy: "2026-09-30", pe: 7, pb: 1, roe: 16, bienLN: 40, z2: null },
  ]);
  assert.deepEqual([kq[0].cb_bien_ln, kq[0].cb_z2, kq[1].cb_z2], [12.5, 3.2, null]);
  const nguyCo = taoDKKyThuat("diem_z", { dk: "duoi", x: 4.15 });
  assert.equal(danhGiaBang(kq[0], nguyCo).khop, true, "Z 3,2 la vung nguy co");
  assert.equal(danhGiaBang(kq[1], nguyCo).thieu, true, "ngan hang khong co Z: thieu so lieu, khong khop");
  assert.equal(danhGiaBang(kq[0], taoDKKyThuat("bien_ln", { dk: "tren", x: 10 })).khop, true);
  assert.equal(danhGiaBang(kq[0], taoDKKyThuat("bien_ln", { dk: "tren", x: 15 })).khop, false);
  const m = MAU_NOI_BAT.find((x) => x.k === "canh_bao_tai_chinh");
  assert.ok(m && m.nhom === "coBan" && trungMau(taoTuMau(m), m));
});

test("mau noi bat: dung duoc het, thuoc nhom co that, trung mau nhan dung", () => {
  const khoa = new Set();
  for (const m of MAU_NOI_BAT) {
    assert.ok(!khoa.has(m.k), "trung khoa " + m.k);
    khoa.add(m.k);
    assert.ok(NHOM_MAU.some((n) => n.k === m.nhom), m.k);
    const ds = taoTuMau(m);
    assert.equal(ds.length, m.dks.length, m.k);
    assert.ok(ds.length <= SO_DIEU_KIEN_TOI_DA);
    m.dks.forEach((goc, i) => assert.equal(ds[i].dk, goc.dk, m.k + " dieu kien bi doi sang mac dinh"));
    assert.equal(trungMau(ds, m), true, m.k);
    assert.equal(trungMau([...ds].reverse(), m), true, "khong tinh thu tu");
    assert.equal(MAU_NOI_BAT.filter((x) => trungMau(ds, x)).length, 1, "mau khong duoc giong nhau: " + m.k);
  }
  const re = MAU_NOI_BAT.find((m) => m.k === "re_hieu_qua");
  const sua = taoTuMau(re);
  sua[0] = { ...sua[0], x: 12 };
  assert.equal(trungMau(sua, re), false, "doi nguong thi khong con la mau");
  assert.equal(trungMau([...taoTuMau(re), { ...taoDKKyThuat("rsi"), tat: true }], re), true, "dieu kien tat khong tinh");
});

test("moi loai deu co nhom trong bang chon va co cau giai thich; ten cot gon", () => {
  for (const [k, v] of Object.entries(LOAI)) {
    const nhom = NHOM_LOAI.find((n) => n.k === v.nhom);
    assert.ok(nhom && TAB_LOAI.some((t) => t.k === nhom.tab), k);
    assert.ok(v.moTa && v.moTa.length > 10, k + " thieu mo ta");
    for (const c of dsDieuKien(k)) {
      const d = taoDKKyThuat(k, { dk: c.k });
      assert.equal(d.dk, c.k);
      if (laBang(d)) assert.ok(tenCot(d) && !tenCot(d).includes("·"), k);
    }
  }
  assert.equal(tenCot(taoDKKyThuat("nn_rong", { dk: "mua", ts: { n: "10" } })), "Khối ngoại 10 phiên");
  assert.equal(hienKetQua(taoDKKyThuat("roe"), { thieu: false, giaTri: 15.234 }).chinh, "15,2%");
  assert.equal(hienKetQua(taoDKKyThuat("nn_rong"), { thieu: false, giaTri: -3.5 }).chinh, "−3,5 tỷ");
});

// ---------- chi bao them 14/12/2026 ----------
const chay = (b, loai, o) => danhGia(b, taoDKKyThuat(loai, o));
const giam_roi_tang = tuDong([...dai(80, (i) => 40 - i * 0.2), ...dai(30, (i) => 24 + i * 0.8)]);

test("SuperTrend va SAR: tang manh thi gia tren duong, giam deu thi gia duoi duong", () => {
  // bien do phai THAY DOI: ATR hang tuyet doi lam K-means khong chia duoc cum (khong gap voi gia that)
  const tang = tuDong(dai(300, (i) => 20 + i * 0.2 + Math.sin(i * 1.7) * 0.4));
  const giam = tuDong(dai(300, (i) => 90 - i * 0.2 + Math.sin(i * 1.7) * 0.4));
  for (const loai of ["supertrend", "sar"]) {
    assert.equal(chay(tang, loai, { dk: "tren" }).khop, true, loai);
    assert.equal(chay(giam, loai, { dk: "duoi" }).khop, true, loai);
    assert.equal(chay(giam, loai, { dk: "tren" }).khop, false, loai);
  }
});

test("MA cat nhau, Tenkan cat Kijun: chi khop khi vua cat trong N nen", () => {
  const o = { ts: { nhanh: 3, cham: 10 } };
  assert.equal(chay(giam_roi_tang.slice(0, 80), "cat_ma", { ...o, dk: "duoi" }).khop, true);
  assert.equal(chay(giam_roi_tang, "cat_ma", { ...o, dk: "tren" }).khop, true);
  assert.equal(chay(giam_roi_tang, "cat_ma", { ...o, dk: "cat_len", x: 3 }).khop, false, "cat tu lau");
  let n = 81;
  while (n < 110 && !chay(giam_roi_tang.slice(0, n), "cat_ma", { ...o, dk: "cat_len", x: 1 }).khop) n++;
  assert.ok(n < 110, "phai co 1 nen cat len");
  assert.equal(chay(giam_roi_tang.slice(0, n + 2), "cat_ma", { ...o, dk: "cat_len", x: 3 }).khop, true);
  assert.equal(chay(giam_roi_tang, "tk_kj", { dk: "tren" }).khop, true);
});

test("CCI, Williams, CMF, MCDX, OBV theo chieu gia", () => {
  const tang = tuDong(dai(200, (i) => 20 + i * 0.3)).map((b) => ({ ...b, l: b.c - 0.8, h: b.c + 0.1 }));
  assert.equal(chay(tang, "cci", { dk: "lon", x: 50 }).khop, true);
  assert.equal(chay(tang, "willr", { dk: "lon", x: -20 }).khop, true);
  assert.equal(chay(tang, "cmf", { dk: "lon", x: 0.5 }).khop, true, "dong cua sat dinh nen");
  const m = chay(tang, "mcdx", { dk: "lon", x: 75 });
  assert.equal(m.khop, true);
  assert.equal(m.giaTri, 100);
  const o = chay(tang, "obv", { dk: "vuot_dinh" });
  assert.equal(o.khop, true);
  assert.equal(o.giaTri, 20, "20 nen tang lien tiep = 20 lan KL TB");
  assert.equal(chay(tang, "obv", { dk: "truoc_gia" }).khop, false, "gia cung vuot dinh");
});

test("ATR va do rong Bollinger", () => {
  const dao = tuDong(dai(120, (i) => 50 + (i % 2 ? 5 : -5)).map((c, i) => (i < 90 ? c : 50 + (i % 2 ? 0.2 : -0.2))));
  assert.equal(chay(dao, "boll_rong", { dk: "hep_nhat", x: 60 }).khop, true);
  assert.equal(chay(dao, "boll_rong", { dk: "lon", x: 15 }).khop, false);
  assert.equal(chay(tuDong(dai(60, () => 10)), "atr", { dk: "nho", x: 15 }).khop, true);
});

test("phan ky RSI: day gia thap hon, RSI cao hon", () => {
  // giam sau -> hoi -> xuong day thap hon nhung cham hon
  const gia = [...dai(30, () => 50), ...dai(10, (i) => 50 - (i + 1) * 2), ...dai(8, (i) => 30 + (i + 1) * 1.2), ...dai(10, (i) => 39.6 - (i + 1) * 1.05), ...dai(4, (i) => 29.1 + (i + 1) * 0.8)];
  const b = tuDong(gia);
  const kq = chay(b, "rsi_pk", { dk: "tang", x: 10 });
  assert.equal(kq.khop, true);
  assert.equal(kq.giaTri, 4, "day moi cach nen cuoi 4 nen");
  assert.equal(chay(b, "rsi_pk", { dk: "tang", x: 3 }).khop, false);
  assert.equal(chay(b, "rsi_pk", { dk: "giam", x: 10 }).khop, false);
});

test("RSI cat EMA / WMA tren khung RSI: cung cong thuc bieu do, chi khop khi vua cat", () => {
  const b = tuDong([...dai(100, (i) => 60 - i * 0.2 + Math.sin(i) * 0.5), ...dai(60, (i) => 40 + i * 0.4 + Math.sin(i) * 0.5)]);
  let n = 101;
  while (n < 160 && !chay(b.slice(0, n), "rsi_cat", { dk: "ema_len", x: 1 }).khop) n++;
  assert.ok(n < 160, "phai co 1 nen EMA cat len WMA");
  assert.equal(chay(b.slice(0, n - 1), "rsi_cat", { dk: "ema_duoi" }).khop, true);
  assert.equal(chay(b.slice(0, n + 2), "rsi_cat", { dk: "ema_len", x: 3 }).khop, true);
  assert.equal(chay(b, "rsi_cat", { dk: "ema_tren" }).khop, true);
  const kq = chay(b, "rsi_cat", { dk: "ema_tren" });
  const r = rsi(b.map((x) => x.c), 14);
  assert.equal(kq.giaTri, r[r.length - 1]);
  assert.equal(chay(b.slice(0, 50), "rsi_cat", { dk: "ema_tren" }).thieu, true, "chua du 14 + 45 nen");
});

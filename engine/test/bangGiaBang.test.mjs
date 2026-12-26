// Chay: node --test engine/test/bangGiaBang.test.mjs
import test from "node:test";
import assert from "node:assert/strict";
import { COT_BANG_GIA, dongBangGia, goiBangGia, kiemGoiBangGia } from "../../lib/bangGiaGoi.js";
import { giaiGoi, locDanhSach, locNhanh, demNut, sapXep, thongKe, nhomTheoNganh, oVuaDoi, klGon } from "../../lib/bangGiaBang.js";

const nen = (v, c, ngay = "2026-12-25") => [
  { t: "2026-12-24", o: 10, h: 10, l: 10, c: 10, v: 1000 },
  { t: ngay, o: c, h: c + 0.2, l: c - 0.2, c, v },
];
const boTick = (ngay) => ({ ngay, ma: new Map([["ACB", { klCuoi: 100, tb: 18.5, nn: { klMua: 500, klBan: 200, mua: 9000, ban: 3000 } }]]), chiSo: new Map([["VNINDEX", { gt: 1573 }]]) });
const goiMau = (bo = boTick("2026-12-25")) =>
  goiBangGia({
    ngay: "2026-12-25",
    dsMa: ["VNINDEX", "ACB", "HPG", "SHS"],
    sanTheoMa: new Map([["ACB", "HOSE"], ["HPG", "HOSE"], ["SHS", "HNX"]]),
    vn30: new Set(["ACB", "HPG"]),
    bienDoTheoMa: new Map([["ACB", { tc: 18, tran: 19.25, san: 16.75 }], ["HPG", { tc: 20, tran: 21.4, san: 18.6 }], ["SHS", { tc: 10, tran: 11, san: 9 }]]),
    nenTheoMa: new Map([["ACB", nen(5_000_000, 18.5)], ["HPG", nen(2_000_000, 18.6)], ["SHS", [{ t: "2026-12-24", o: 10, h: 10, l: 10, c: 10, v: 1000 }]]]),
    soLenhTheoMa: new Map([["ACB", { mua: [[18.45, 1000]], ban: [[18.55, 2000]] }]]),
    bo,
    luc: new Date("2026-12-25T08:10:00Z"),
  });

test("goi bang gia: bo VNINDEX, moi dong du cot, qua duoc kiem cua may chu", () => {
  const g = goiMau();
  assert.equal(g.ma.length, 3);
  assert.ok(g.ma.every((d) => d.length === COT_BANG_GIA.length));
  assert.ok(kiemGoiBangGia(g));
  assert.equal(kiemGoiBangGia({ ...g, cot: ["ma"] }), null);
  assert.equal(kiemGoiBangGia({ ...g, ngay: "25/12" }), null);
});

test("ma chua khop hom nay: khong lay gia phien truoc", () => {
  const d = dongBangGia({ ma: "SHS", san: "HNX", ngay: "2026-12-25", nen: [{ t: "2026-12-24", o: 10, h: 10, l: 10, c: 10, v: 1000 }] });
  const r = Object.fromEntries(COT_BANG_GIA.map((c, i) => [c, d[i]]));
  assert.equal(r.gia, null);
  assert.equal(r.kl, 0);
  assert.equal(r.tb20, 1000);
});

test("so dong tien cua phien truoc khong duoc tron vao phien nay", () => {
  const [r] = giaiGoi(goiMau(boTick("2026-12-24")));
  assert.equal(r.klk, null);
  assert.equal(r.nnr, null);
});

test("mo goi: doi gia, %, gia tri, mau, khoi ngoai", () => {
  const ds = giaiGoi(goiMau());
  const acb = ds.find((r) => r.ma === "ACB"), hpg = ds.find((r) => r.ma === "HPG"), shs = ds.find((r) => r.ma === "SHS");
  assert.equal(acb.doi, 0.5);
  assert.equal(acb.loai, "tang");
  assert.equal(acb.gt, (5_000_000 * 18.5) / 1e6); // 92,5 ty
  assert.equal(acb.nnr, 6000);
  assert.equal(acb.mg1, 18.45);
  assert.equal(acb.bk1, 2000);
  assert.equal(hpg.loai, "san");
  assert.equal(shs.pct, null);
});

test("loc, dem nut, sap xep", () => {
  const ds = giaiGoi(goiMau());
  assert.deepEqual(locDanhSach(ds, { nhom: "HOSE" }).map((r) => r.ma), ["ACB", "HPG", "SHS"]); // SHS trong goi con ghi HNX, da chuyen sang HOSE
  assert.deepEqual(locDanhSach(ds, { nhom: "VN30", tim: "h" }).map((r) => r.ma), ["HPG"]);
  assert.deepEqual(locDanhSach(ds, { nhom: "theoDoi", dsTheoDoi: new Set(["SHS"]) }).map((r) => r.ma), ["SHS"]);
  const d = demNut(ds);
  assert.equal(d.tang, 1);
  assert.equal(d.giam, 1);
  assert.equal(d.san, 1);
  assert.equal(d.nnMua, 1); // 6 ty
  assert.deepEqual(locNhanh(ds, "san").map((r) => r.ma), ["HPG"]);
  assert.deepEqual(sapXep(ds, { cot: "pct", chieu: -1 }).map((r) => r.ma), ["ACB", "HPG", "SHS"]);
  assert.deepEqual(sapXep(ds, { cot: "pct", chieu: 1 }).map((r) => r.ma), ["HPG", "ACB", "SHS"]); // chua co so: cuoi
});

test("toan canh va nhom nganh", () => {
  const ds = giaiGoi(goiMau());
  const k = thongKe(ds);
  assert.deepEqual([k.tang, k.dung, k.giam, k.san], [1, 0, 1, 1]);
  assert.ok(Math.abs(k.gt - (k.gtTang + k.gtDung + k.gtGiam)) < 1e-9);
  assert.equal(nhomTheoNganh(ds)[0].khoa, "VN30");
  assert.deepEqual(nhomTheoNganh(ds)[0].ds.map((r) => r.ma), ["ACB", "HPG"]);
});

test("o vua doi va khoi luong gon", () => {
  const a = giaiGoi(goiMau());
  const b = a.map((r) => (r.ma === "ACB" ? { ...r, gia: 18.6 } : r));
  assert.deepEqual([...oVuaDoi(a, b)], ["ACB:gia"]);
  assert.equal(oVuaDoi([], b).size, 0);
  assert.equal(klGon(12_350_000), "12,35tr");
  assert.equal(klGon(45_600), "45,6k");
  assert.equal(klGon(10_000), "10k");
  assert.equal(klGon(620), "620");
  assert.equal(klGon(0), "");
});

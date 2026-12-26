import test from "node:test";
import assert from "node:assert/strict";
import { sanHienTai } from "../../lib/sanGiaoDich.js";
import { TEN_CONG_TY } from "../../lib/tenCongTy.js";
import { giaiGoi, locDanhSach } from "../../lib/bangGiaBang.js";

test("HNX doi thanh HOSE, san khac giu nguyen", () => {
  assert.equal(sanHienTai("HNX"), "HOSE");
  assert.equal(sanHienTai("HOSE"), "HOSE");
  assert.equal(sanHienTai("UPCOM"), "UPCOM");
  assert.equal(sanHienTai(null), null);
  assert.equal(sanHienTai(undefined), undefined);
});

test("danh sach ten cong ty: khong con co phieu nao ghi HNX (chi giu chi so HNX-Index)", () => {
  const con = Object.entries(TEN_CONG_TY).filter(([, t]) => t[2] === "HNX").map(([ma]) => ma);
  assert.deepEqual(con, ["HNXINDEX"]);
  assert.equal(TEN_CONG_TY.PVS[2], "HOSE");
  assert.equal(TEN_CONG_TY.SHS[2], "HOSE");
});

test("bang gia: goi cu con ghi HNX van vao nhom HOSE", () => {
  const ds = giaiGoi({ ngay: "2026-12-25", luc: "2026-12-25T08:05:00Z", cot: ["ma", "san", "kl"], ma: [["PVS", "HNX", 0], ["FPT", "HOSE", 1], ["BSR", "UPCOM", 2]] });
  assert.deepEqual(locDanhSach(ds, { nhom: "HOSE" }).map((r) => r.ma), ["PVS", "FPT"]);
  assert.deepEqual(locDanhSach(ds, { nhom: "UPCOM" }).map((r) => r.ma), ["BSR"]);
});

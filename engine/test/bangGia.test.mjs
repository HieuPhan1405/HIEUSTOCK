import test from "node:test";
import assert from "node:assert/strict";
import { loaiGia, xepSoLenh } from "../../lib/bangGia.js";

test("loai gia so voi tran / tham chieu / san", () => {
  const b = { tc: 18.35, tran: 19.6, san: 17.1 };
  assert.deepEqual([19.6, 17.1, 18.55, 18.3, 18.35].map((g) => loaiGia(g, b)), ["tran", "san", "tang", "giam", "tc"]);
  assert.equal(loaiGia(18.55, {}), null);
  assert.equal(loaiGia(0, b), null);
});

test("xep so lenh: luon 3 dong, thieu buoc thi de trong", () => {
  const s = xepSoLenh({ mua: [[18.55, 23600], [18.5, 56400]], ban: [[18.6, 5000]] });
  assert.equal(s.dong.length, 3);
  assert.equal(s.dong[1].ban, null);
  assert.equal(s.dong[2].mua, null);
  assert.equal(s.tongMua, 80000);
  assert.equal(s.tongBan, 5000);
  assert.equal(s.lonNhat, 56400);
  assert.equal(xepSoLenh(undefined), null);
  assert.equal(xepSoLenh({ mua: [], ban: [] }), null);
});

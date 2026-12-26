// Chay: node --test engine/test/guiBangGia.test.mjs
import test from "node:test";
import assert from "node:assert/strict";
import { khoiDongBangGia } from "../dich-vu/guiBangGia.mjs";
import { COT_BANG_GIA, docJsonCoTheNen, kiemGoiBangGia } from "../../lib/bangGiaGoi.js";

const goiMau = (gia) => ({ ngay: "2026-12-28", luc: new Date().toISOString(), cot: COT_BANG_GIA, ma: [COT_BANG_GIA.map((c) => (c === "ma" ? "ACB" : c === "gia" ? gia : null))], chiSo: {} });
const upload = { goc: "http://may-chu.test", key: "khoa-thu" };

test("gui goi nen, may chu doc va kiem duoc; so khong doi thi khong gui lai", async () => {
  const nhan = [];
  let gia = 18.5;
  const dv = khoiDongBangGia({
    upload,
    layGoi: () => goiMau(gia),
    trongGio: () => true,
    fetchFn: async (url, init) => {
      const req = new Request(url, init);
      nhan.push({ url, khoa: req.headers.get("x-api-key"), goi: kiemGoiBangGia(await docJsonCoTheNen(req)) });
      return { ok: true, status: 200 };
    },
  });
  await dv.gui();
  await dv.gui();
  gia = 18.6;
  await dv.gui();
  dv.dong();
  assert.equal(nhan.length, 2);
  assert.equal(nhan[0].url, "http://may-chu.test/api/upload-bang-gia");
  assert.equal(nhan[0].khoa, "khoa-thu");
  assert.equal(nhan[1].goi.ma[0][COT_BANG_GIA.indexOf("gia")], 18.6);
});

test("doc ca JSON khong nen", async () => {
  const req = new Request("http://may-chu.test", { method: "POST", body: JSON.stringify(goiMau(1)) });
  assert.ok(kiemGoiBangGia(await docJsonCoTheNen(req)));
});

test("ngoai gio khong gui; web chua co duong nhan (404) 3 lan thi nghi 10 phut roi thu lai", async () => {
  let lan = 0;
  let trong = false;
  let gia = 1;
  let dongHo = 1_000_000;
  const dv = khoiDongBangGia({ upload, layGoi: () => goiMau(gia++), trongGio: () => trong, log: () => {}, gioMs: () => dongHo, fetchFn: async () => (lan++, { ok: false, status: 404 }) });
  await dv.gui();
  assert.equal(lan, 0);
  trong = true;
  for (let i = 0; i < 6; i++) await dv.gui();
  assert.equal(lan, 3);
  assert.equal(dv.dangNghi(), true);
  dongHo += 10 * 60_000;
  await dv.gui();
  dv.dong();
  assert.equal(lan, 4);
});

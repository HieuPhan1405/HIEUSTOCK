// node --test engine/test/boLocBieuDo.test.mjs
import test from "node:test";
import assert from "node:assert/strict";
import { chayBoLoc, danhGiaMotDong, dinhNghiaTuMau, sapXepDong, docDangLoc, ghiDangLoc, ghiNho, KHOA_DANG_LOC } from "../../lib/boLocBieuDo.js";
import { MAU_NOI_BAT, LOAI } from "../../lib/locKyThuat.js";

const dong = [
  { ma: "AAA", diem: 1, gia: 10 },
  { ma: "BBB", diem: 9, gia: 30 },
  { ma: "CCC", diem: 5, gia: 20 },
];
const layCot = (k) => ({ gia: (r) => r.gia, ma: (r) => r.ma })[k];
const tat = () => ({ khop: true, sapXep: 0 });

test("khong co dieu kien: sap theo cot da chon, cot la thi theo diem giam dan", () => {
  const dn = (khoa, chieu) => ({ locKyThuat: [], sapXep: { khoa, chieu } });
  const ma = (x) => x.map((y) => y.r.ma);
  assert.deepEqual(ma(chayBoLoc(dong, dn("gia", "asc"), { danhGiaDong: tat, layCot })), ["AAA", "CCC", "BBB"]);
  assert.deepEqual(ma(chayBoLoc(dong, dn("ma", "desc"), { danhGiaDong: tat, layCot })), ["CCC", "BBB", "AAA"]);
  assert.deepEqual(ma(chayBoLoc(dong, dn("cot_khong_co", "asc"), { danhGiaDong: tat, layCot })), ["BBB", "CCC", "AAA"]);
  assert.deepEqual(ma(chayBoLoc(dong, null, { danhGiaDong: tat, layCot })), ["BBB", "CCC", "AAA"]);
});

test("phai khop MOI dieu kien dang bat; chua du so lieu thi chua hien; sap theo ket qua dieu kien", () => {
  const dn = { locKyThuat: [{ id: "a" }, { id: "b" }, { id: "tat", tat: true }], sapXep: { khoa: "kt_b", chieu: "asc" } };
  const danhGiaDong = (r, d) => {
    assert.notEqual(d.id, "tat");
    if (r.ma === "AAA" && d.id === "b") return undefined; // chua tai xong
    return { khop: true, sapXep: d.id === "b" ? r.gia : 0 };
  };
  const kq = chayBoLoc(dong, dn, { danhGiaDong, layCot });
  assert.deepEqual(kq.map((x) => x.r.ma), ["CCC", "BBB"]);
  assert.equal(kq[0].kq.length, 2);
  assert.deepEqual(chayBoLoc(dong, dn, { danhGiaDong: () => ({ khop: false }), layCot }), []);
});

test("moi mau co san deu ra dinh nghia hop le, cot sap ton tai", () => {
  for (const m of MAU_NOI_BAT) {
    const dn = dinhNghiaTuMau(m);
    assert.ok(dn.locKyThuat.length > 0, m.k);
    assert.ok(dn.locKyThuat.every((d) => d.id && LOAI[d.loai]), m.k);
    if (m.nhom === "coBan") assert.equal(dn.sapXep.khoa, "von_hoa_ty", m.k);
    else assert.ok(dn.locKyThuat.some((d) => `kt_${d.id}` === dn.sapXep.khoa), m.k);
  }
});

test("dieu kien theo nen gia: chua co nen thi chua danh gia", () => {
  const mau = MAU_NOI_BAT.find((m) => dinhNghiaTuMau(m).locKyThuat.some((d) => LOAI[d.loai].nguon !== "bang"));
  const d = dinhNghiaTuMau(mau).locKyThuat.find((x) => LOAI[x.loai].nguon !== "bang");
  assert.equal(danhGiaMotDong({ ma: "AAA" }, d, { layNen: () => null, khoiNgoai: null }), undefined);
});

test("sapXepDong khong sua mang goc, gia tri thieu xuong cuoi khi giam dan", () => {
  const ds = [{ v: null }, { v: 2 }, { v: 1 }];
  assert.deepEqual(sapXepDong(ds, (x) => x.v, "desc").map((x) => x.v), [2, 1, null]);
  assert.equal(ds[0].v, null);
});

test("ghi / doc bo loc dang chon; du lieu hong hoac khong co localStorage thi tra null", () => {
  assert.equal(docDangLoc(), null); // node: chua co localStorage
  const kho = new Map();
  globalThis.localStorage = { getItem: (k) => kho.get(k) ?? null, setItem: (k, v) => kho.set(k, v), removeItem: (k) => kho.delete(k) };
  try {
    ghiDangLoc("Thu", { loc: { san: "HNX" } });
    assert.deepEqual(docDangLoc(), { ten: "Thu", dinhNghia: { loc: { san: "HNX" } } });
    kho.set(KHOA_DANG_LOC, "{hong");
    assert.equal(docDangLoc(), null);
    ghiNho(KHOA_DANG_LOC, null);
    assert.equal(kho.size, 0);
  } finally {
    delete globalThis.localStorage;
  }
});

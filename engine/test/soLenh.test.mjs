import test from "node:test";
import assert from "node:assert/strict";
import { docSoLenh, docGiaTranSan, taiGiaTranSan } from "../loi/soLenh.js";

test("so lenh: nhan lo 10, bo buoc khong co gia hoac het khoi luong, toi da 3 buoc", () => {
  const s = docSoLenh({
    bid: [{ price: 18.55, qtty: 2360 }, { price: 18.5, qtty: 5640 }, { price: 18.45, qtty: 1030 }, { price: 18.4, qtty: 5 }],
    offer: [{ price: 0, qtty: 100 }, { price: 18.65, quantity: 200 }, { price: 18.7, qtty: 0 }],
  });
  assert.deepEqual(s.mua, [[18.55, 23600], [18.5, 56400], [18.45, 10300]]);
  assert.deepEqual(s.ban, [[18.65, 2000]]);
  assert.equal(docSoLenh({ bid: [], offer: [] }), null);
  assert.equal(docSoLenh(undefined), null);
});

test("tran / san / tham chieu: chi lay bang G1, so lieu vo ly thi bo", () => {
  const g1 = { boardId: "G1", basicPrice: 18.55, ceilingPrice: 19.8, floorPrice: 17.3 };
  assert.deepEqual(docGiaTranSan([{ boardId: "T1", basicPrice: 1, ceilingPrice: 2, floorPrice: 1 }, g1]), { tc: 18.55, tran: 19.8, san: 17.3 });
  assert.equal(docGiaTranSan([{ ...g1, floorPrice: 0 }]), null);
  assert.equal(docGiaTranSan({ errorCode: 400 }), null);
});

test("tai tran / san: ghi vao Map, loi lien tiep thi dung som", async () => {
  const dich = new Map();
  const md = { thongTinMa: async (ma) => (ma === "LOI" ? { status: 500 } : { status: 200, json: [{ boardId: "G1", basicPrice: 10, ceilingPrice: 10.7, floorPrice: 9.3 }] }) };
  assert.equal(await taiGiaTranSan(md, ["AAA", "LOI", "BBB"], dich), 2);
  assert.deepEqual(dich.get("BBB"), { tc: 10, tran: 10.7, san: 9.3 });

  let soGoi = 0;
  const hong = { thongTinMa: async () => (soGoi++, { status: 429 }) };
  await taiGiaTranSan(hong, Array.from({ length: 300 }, (_, i) => `M${i}`), new Map(), { songSong: 4, dungSauLoi: 20 });
  assert.ok(soGoi <= 24, `goi ${soGoi} lan`);
});

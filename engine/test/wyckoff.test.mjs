// Test lib/wyckoff.js tren du lieu dung: giam manh + cao trao -> hoi -> di ngang -> vung dung bien; khong nhin truoc; thoat vung. Chay: node engine/test/wyckoff.test.mjs
import assert from "node:assert/strict";
import { docWyckoff, thoatVung, TI_LE_VI_TRI, CUA_SO_WK } from "../../lib/wyckoff.js";

// noi cac moc gia thanh nen ngay; kl = khoi luong tung doan
function dung(doan) {
  const nen = [];
  let gia = doan[0][0];
  for (const [den, soNen, kl = 1000] of doan.slice(1)) {
    const tu = gia;
    for (let k = 1; k <= soNen; k++) {
      const c = tu + ((den - tu) * k) / soNen;
      nen.push({ t: `n${nen.length}`, o: gia, h: Math.max(gia, c) * 1.008, l: Math.min(gia, c) * 0.992, c, v: kl });
      gia = c;
    }
  }
  return nen;
}
const NEN_GIAM = [[100], [101, 70], [99, 40], [75, 30, 1200], [60, 4, 4000], [78, 15, 1500]];
const DI_NGANG = [[66, 14, 900], [74, 14, 1000], [65, 14, 700], [72, 14, 900], [68, 8, 600]];

assert.equal(docWyckoff([]), null, "khong co nen");
assert.equal(docWyckoff(dung([[100], [150, 300]])), null, "xu huong tang deu -> khong co vung");

const nen = dung([...NEN_GIAM, ...DI_NGANG]);
const r = docWyckoff(nen);
assert.ok(r, "phai thay vung");
assert.equal(r.loai, "tich");
assert.ok(Math.abs(r.vung.lo - 60 * 0.992) < 0.6, "day vung = day cao trao " + r.vung.lo);
assert.ok(Math.abs(r.vung.hi - 78 * 1.008) < 0.8, "dinh vung = dinh nhip hoi " + r.vung.hi);
assert.equal(r.thoat, null);
assert.ok(["B", "C", "D"].includes(r.pha), r.pha);
for (const ma of ["SC", "AR", "ST"]) assert.ok(r.diem.some((d) => d.ma === ma), "thieu diem " + ma);
assert.ok(r.diem.every((d) => d.i >= 0 && d.i < nen.length && d.doc.length > 10));
assert.deepEqual(r.kichBan.map((k) => k.ma), ["len", "ngang", "xuong"]);
assert.ok(r.kichBan[0].dich > r.vung.hi && r.kichBan[2].dich < r.vung.lo);

// khong nhin truoc: them nen tuong lai khong lam doi ket qua doc tai thoi diem cu
assert.deepEqual(docWyckoff(nen.slice()), r);
const dai = dung([...NEN_GIAM, ...DI_NGANG, [100, 25, 3000]]);
assert.deepEqual(docWyckoff(dai.slice(0, nen.length)), r, "cat du lieu ra dung ket qua cu");

// vuot han dinh vung -> thoat len, pha E
const sauThoat = docWyckoff(dung([...NEN_GIAM, ...DI_NGANG, [90, 12, 3000]]));
assert.equal(sauThoat.thoat?.huong, 1);
assert.equal(sauThoat.pha, "E");
// thung han day vung -> vung gay
const sauGay = docWyckoff(dung([...NEN_GIAM, ...DI_NGANG, [50, 12, 3000]]));
assert.equal(sauGay.thoat?.huong, -1);
assert.equal(sauGay.pha, "vo");

// thoatVung: 5 phien lien ngoai bien
const phang = (c) => ({ c });
assert.equal(thoatVung(Array(4).fill(phang(10.5)), 0, 8, 10), null);
assert.deepEqual(thoatVung(Array(5).fill(phang(10.1)), 0, 8, 10), { huong: 1, i: 4 });
assert.deepEqual(thoatVung([phang(7)], 0, 8, 10), { huong: -1, i: 0 });

// hon 500 nen: chi so tra ve van theo mang goc
const rat = dung([[100], [100, 400], ...NEN_GIAM.slice(1), ...DI_NGANG]);
assert.ok(rat.length > CUA_SO_WK);
const rr = docWyckoff(rat);
assert.ok(Math.abs(rat[rr.vung.iSC].l - rr.vung.lo) < 1e-9, "chi so theo mang goc");
assert.equal(TI_LE_VI_TRI.tich.duoi.length, 2);
console.log("wyckoff OK");

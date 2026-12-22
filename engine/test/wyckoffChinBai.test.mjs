// Test lib/wyckoffChinBai.js: node engine/test/wyckoffChinBai.test.mjs
import assert from "node:assert/strict";
import { docWyckoff } from "../../lib/wyckoff.js";
import { chinBaiKiem } from "../../lib/wyckoffChinBai.js";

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

const nen = dung([...NEN_GIAM, ...DI_NGANG]);
const wk = docWyckoff(nen);
assert.ok(Array.isArray(wk.cuc) && wk.cuc.length >= 2, "docWyckoff phai tra cac dinh / day sau AR");

const kq = chinBaiKiem(nen, wk, null);
assert.equal(kq.huong, "mua");
assert.equal(kq.bai.length, 9);
assert.deepEqual(kq.bai.map((x) => x.so), [1, 2, 3, 4, 5, 6, 7, 8, 9], "dung thu tu 9 bai cua sach");
assert.equal(kq.bai[0].ket, "khong", "bai 1 can P&F");
assert.equal(kq.bai[6].ket, "khong", "khong co VNINDEX thi khong do duoc bai 7");
assert.equal(kq.doDuoc, 7);
assert.ok(kq.dat >= 0 && kq.dat <= kq.doDuoc);
assert.ok(kq.bai.every((x) => x.chu.length > 8 && ["dat", "chua", "khong"].includes(x.ket)));
assert.equal(kq.bai[1].ket, "chua", "nen tong hop khong co Do so bo -> bai 2 chua dat");
assert.ok(kq.bai[1].chu.includes("Chưa thấy: Đỡ sơ bộ") && kq.bai[1].chu.includes("Cao trào bán"), kq.bai[1].chu);
// co VNINDEX phang va ma manh hon -> bai 7 do duoc
const rs = { cuaSo: [{ n: 60, chenh: 8 }], tuVung: { chenh: 5 } };
assert.equal(chinBaiKiem(nen, wk, rs).bai[6].ket, "dat");
assert.equal(chinBaiKiem(nen, wk, { cuaSo: [{ n: 60, chenh: 8 }], tuVung: { chenh: -2 } }).bai[6].ket, "chua", "can ca hai");
// vung da bi pha thi khong cham
const gay = docWyckoff(dung([...NEN_GIAM, ...DI_NGANG, [50, 12, 3000]]));
assert.equal(chinBaiKiem(dung([...NEN_GIAM, ...DI_NGANG, [50, 12, 3000]]), gay, null), null);
// khong nhin truoc: them nen sau khong doi ket qua o thoi diem cu
const dai = dung([...NEN_GIAM, ...DI_NGANG, [100, 25, 3000]]);
assert.deepEqual(chinBaiKiem(dai.slice(0, nen.length), docWyckoff(dai.slice(0, nen.length)), null), kq);

// vung sau dot tang -> bai kiem BAN, danh so theo sach (bai 2 = hoat dong, bai 3 = cao trao, ...)
const TANG = [[100], [99, 70], [101, 40], [130, 30, 1200], [150, 4, 4000], [132, 15, 1500]];
const NGANG_TREN = [[144, 14, 900], [136, 14, 1000], [145, 14, 700], [138, 14, 900], [142, 8, 600]];
const nenP = dung([...TANG, ...NGANG_TREN]);
const wkP = docWyckoff(nenP);
if (wkP && wkP.loai === "phan" && !wkP.thoat) {
  const ban = chinBaiKiem(nenP, wkP, null);
  assert.equal(ban.huong, "ban");
  assert.deepEqual(ban.bai.map((x) => x.so), [1, 2, 3, 4, 5, 6, 7, 8, 9]);
  assert.equal(ban.bai[3].ket, "khong");
}
console.log("wyckoffChinBai OK");

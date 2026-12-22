// Test lib/wyckoffSoDo.js (so do chu thich) va viec chon cau truc lon trong lib/wyckoff.js. Chay: node engine/test/wyckoffSoDo.test.mjs
import assert from "node:assert/strict";
import { docWyckoff } from "../../lib/wyckoff.js";
import { soDoWyckoff } from "../../lib/wyckoffSoDo.js";

// noi cac moc gia thanh nen; kl = khoi luong tung doan
function dung(doan) {
  const nen = [];
  let gia = doan[0][0];
  for (const [den, soNen, kl = 1000] of doan.slice(1)) {
    const tu = gia;
    for (let k = 1; k <= soNen; k++) {
      const c = tu + ((den - tu) * k) / soNen;
      const d = new Date(Date.UTC(2025, 0, 1) + nen.length * 86400e3).toISOString().slice(0, 10);
      nen.push({ t: d, o: gia, h: Math.max(gia, c) * 1.008, l: Math.min(gia, c) * 0.992, c, v: kl });
      gia = c;
    }
  }
  return nen;
}
const NEN_GIAM = [[100], [101, 70], [99, 40], [75, 30, 1200], [60, 4, 4000], [78, 15, 1500]];
const DI_NGANG = [[66, 14, 900], [74, 14, 1000], [65, 14, 700], [72, 14, 900], [68, 8, 600]];

// ---- dang trong vung: hai kich ban len / xuong, khong co dich co dinh
const trong = dung([...NEN_GIAM, ...DI_NGANG]);
const wk1 = docWyckoff(trong);
assert.ok(wk1 && !wk1.thoat);
const s1 = soDoWyckoff(trong, wk1, { ma: "ABC", coTiLe: true });
assert.deepEqual(s1.kichBan.map((k) => k.ma), ["len", "xuong"]);
assert.equal(s1.dich, null);
assert.ok(s1.kichBan.every((k) => k.pts.length >= 2 && /Đã kiểm/.test(k.dong[1])));
assert.ok(s1.kichBan.filter((k) => k.chinh).length <= 1, "khong the hai kich ban cung la chinh");
assert.ok(s1.tieuDe[0].startsWith("ABC · Wyckoff"));
assert.ok(s1.tuDau < wk1.vung.iSC, "phai thay ca nhip truoc vung");
assert.ok(s1.nhan.some((n) => n.khoa === "SC" && /KL/.test(n.dong[1])));
assert.ok(soDoWyckoff(trong, wk1, { ma: "ABC" }).kichBan.every((k) => !k.chinh && k.dong[1] === ""), "khong co ti le da kiem thi khong chon kich ban chinh, khong ghi so");

// ---- thung vung: nhan "Thung ho tro" tai phien dau tien ra ngoai, dich = 1 be cao, KB1 di tiep, KB2 quay lai
const thung = dung([...NEN_GIAM, ...DI_NGANG, [50, 12, 2000]]);
const wk2 = docWyckoff(thung);
assert.equal(wk2.thoat?.huong, -1);
const s2 = soDoWyckoff(thung, wk2, { ma: "ABC", coTiLe: true });
const tn = s2.nhan.find((n) => n.khoa === "thoat");
assert.ok(tn && /Thủng hỗ trợ/.test(tn.dong[0]) && tn.i <= wk2.thoat.i && thung[tn.i].c < wk2.vung.lo && thung[tn.i - 1].c >= wk2.vung.lo);
assert.equal(s2.dich.p, wk2.moc.dichXuong);
assert.deepEqual(s2.kichBan.map((k) => [k.ma, k.chinh]), [["tiep", true], ["quayLai", false]]);
assert.equal(s2.kichBan[1].pts.at(-1)[1], wk2.vung.hi, "kich ban lay lai: ve dinh vung");
assert.ok(/41–50%/.test(s2.kichBan[0].dong[1]) && /58–72%/.test(s2.kichBan[1].dong[1]));
assert.match(s2.tieuDe[0], /thủng xuống – không phải pha C/);
assert.equal(new Set(s2.nhan.map((n) => n.i + "|" + n.khoa)).size, s2.nhan.length);

// ---- moi vung deu da xong: giu cau truc LON, khong nhay sang vung con ben trong (loi VSC 22/12/2026)
const vungLon = [...NEN_GIAM, [66, 14, 900], [74, 14, 1000], [65, 14, 700], [63, 20, 700], [76, 8, 3500], [66, 9, 1200], [72, 6, 800]];
const long = dung([...vungLon, [50, 10, 2000]]);
const wk3 = docWyckoff(long);
assert.ok(wk3.thoat, "vung da thoat");
assert.ok(long[wk3.vung.iSC].l <= 61, `phai doc vung mo tu cao trao ban (~60), khong phai vung con: iSC gia ${long[wk3.vung.iSC].l}`);

assert.equal(soDoWyckoff(null, null), null);
console.log("wyckoffSoDo OK");

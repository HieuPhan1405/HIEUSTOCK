// Test lib/wyckoffSoDo.js (so do chu thich) va viec chon cau truc lon trong lib/wyckoff.js. Chay: node engine/test/wyckoffSoDo.test.mjs
import assert from "node:assert/strict";
import { docWyckoff } from "../../lib/wyckoff.js";
import { soDoWyckoff } from "../../lib/wyckoffSoDo.js";
import { ketQuaVung } from "../../lib/wyckoffChuKy.js";
import { SAU_THOAT, TRONG_VUNG, NHOM_RONG, nhomRong } from "../../lib/wyckoffTiLe.js";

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

// ---- bang ti le (sinh tu dong): du moi o, moi giai doan cong lai xap xi 100, du mau
const boBa = [
  ...Object.values(SAU_THOAT).flatMap((x) => Object.values(x)).flatMap((x) => Object.values(x)).map((o) => [[o.toi, o.lung, o.gia], o.n]),
  ...Object.values(TRONG_VUNG).flatMap((x) => Object.values(x)).flatMap((x) => Object.values(x)).map((o) => [[o.len, o.ngang, o.xuong], o.n]),
];
assert.equal(boBa.length, (2 * 2 + 2 * 3) * NHOM_RONG.length);
for (const [b, n] of boBa) {
  // khoang da sap [thap, cao] nen tong hai dau phai xap xi 200
  assert.ok(Math.abs(b.reduce((s, a) => s + a[0] + a[1], 0) - 200) <= 4, JSON.stringify(b));
  assert.ok(n.every((x) => x >= 30), "o qua it mau " + JSON.stringify(n));
}
assert.deepEqual([0.1, 0.2, 0.34, 0.35, 0.9].map(nhomRong), ["hep", "vua", "vua", "rong", "rong"]);

// ---- dang trong vung: ba kich ban len / ngang / xuong, khong co dich co dinh
const trong = dung([...NEN_GIAM, ...DI_NGANG]);
const wk1 = docWyckoff(trong);
assert.ok(wk1 && !wk1.thoat);
const s1 = soDoWyckoff(trong, wk1, { ma: "ABC", coTiLe: true });
assert.deepEqual(s1.kichBan.map((k) => k.ma), ["len", "ngang", "xuong"]);
assert.ok(s1.kichBan[1].pts.every(([, p], i) => i === 0 || (p > wk1.vung.lo && p < wk1.vung.hi)), "duong ngang phai nam trong vung");
assert.equal(s1.dich, null);
assert.ok(s1.kichBan.every((k) => k.pts.length >= 2 && /Đã kiểm/.test(k.dong[1])));
assert.ok(s1.kichBan.filter((k) => k.chinh).length <= 1, "khong the hai kich ban cung la chinh");
assert.ok(s1.tieuDe[0].startsWith("ABC · Wyckoff"));
assert.ok(s1.tuDau < wk1.vung.iSC, "phai thay ca nhip truoc vung");
assert.ok(s1.nhan.some((n) => n.khoa === "SC" && /KL/.test(n.dong[1])));
assert.ok(soDoWyckoff(trong, wk1, { ma: "ABC" }).kichBan.every((k) => !k.chinh && k.dong[1] === ""), "khong co ti le da kiem thi khong chon kich ban chinh, khong ghi so");

// ---- thung vung: nhan "Thung ho tro" tai phien dau tien ra ngoai, dich = 1 be cao; KB1 di tiep, KB2 lung chung, KB3 thoat gia
const thung = dung([...NEN_GIAM, ...DI_NGANG, [50, 12, 2000]]);
const wk2 = docWyckoff(thung);
assert.equal(wk2.thoat?.huong, -1);
const s2 = soDoWyckoff(thung, wk2, { ma: "ABC", coTiLe: true });
const tn = s2.nhan.find((n) => n.khoa === "thoat");
assert.ok(tn && /Thủng hỗ trợ/.test(tn.dong[0]) && tn.i <= wk2.thoat.i && thung[tn.i].c < wk2.vung.lo && thung[tn.i - 1].c >= wk2.vung.lo);
assert.equal(s2.dich.p, wk2.moc.dichXuong);
assert.deepEqual(s2.kichBan.map((k) => [k.ma, k.chinh]), [["tiep", true], ["lung", false], ["quayLai", false]]);
assert.deepEqual(s2.kichBan.map((k) => k.dong[0].slice(0, 3)), ["KB1", "KB2", "KB3"]);
assert.equal(s2.kichBan[2].pts.at(-1)[1], wk2.vung.hi, "kich ban thoat gia: ve toi dau kia cua vung");
assert.ok(s2.kichBan[1].pts.every(([, p]) => p > s2.dich.p && p < wk2.vung.hi), "duong lung chung khong cham dich, khong len het vung");
{
  // ti le phai lay dung nhom do rong cua vung nay, khong tron
  const o = SAU_THOAT.xuong[wk2.loai][nhomRong(wk2.vung.bienDo)];
  const co = (k, a) => s2.kichBan[k].dong[1].includes(a[0] === a[1] ? `${a[0]}%` : `${a[0]}–${a[1]}%`);
  assert.ok(co(0, o.toi) && co(1, o.lung) && co(2, o.gia), s2.kichBan.map((k) => k.dong[1]).join(" | "));
  assert.equal(s2.tiLeDung.nhom, nhomRong(wk2.vung.bienDo));
  assert.deepEqual(s2.tiLeDung.n, o.n);
}
// cu thoat da cu: nhan phai ghi ro da bao nhieu phien
{
  const cu = [...thung];
  const c = thung.at(-1).c;
  for (let k = 1; k <= 14; k++) cu.push({ t: `2027-01-${String(k).padStart(2, "0")}`, o: c, h: c * 1.004, l: c * 0.996, c, v: 1000 });
  const s = soDoWyckoff(cu, docWyckoff(cu), { ma: "ABC", coTiLe: true });
  assert.ok(s.tiLeDung?.truoc > 10, JSON.stringify(s.tiLeDung));
  assert.match(s.kichBan[0].dong[1], /phiên trước/);
}
assert.match(s2.tieuDe[0], /thủng xuống – không phải pha C/);
assert.equal(new Set(s2.nhan.map((n) => n.i + "|" + n.khoa)).size, s2.nhan.length);
assert.deepEqual(wk2.kichBan.map((k) => k.ma), ["giu", "lung", "quayLai"], "bang cung phai co ba the");

// ---- gia da quay lai trong vung sau khi thoat: khong ghi ti le, khong to dam
const lai = [...thung];
for (const c of [(wk2.vung.lo + wk2.vung.hi) / 2]) lai.push({ t: "2026-12-31", o: c, h: c * 1.008, l: c * 0.992, c, v: 1000 });
const wk4 = docWyckoff(lai);
assert.equal(wk4.thoat?.huong, -1);
const s4 = soDoWyckoff(lai, wk4, { ma: "ABC", coTiLe: true });
assert.equal(s4.kichBan.length, 3);
assert.ok(s4.kichBan.every((k) => !k.chinh && !/Đã kiểm/.test(k.dong[1])));
assert.match(s4.kichBan[2].dong[1], /quay lại trong vùng/);

// ---- moi vung deu da xong: giu cau truc LON, khong nhay sang vung con ben trong (loi VSC 22/12/2026)
const vungLon = [...NEN_GIAM, [66, 14, 900], [74, 14, 1000], [65, 14, 700], [63, 20, 700], [76, 8, 3500], [66, 9, 1200], [72, 6, 800]];
const long = dung([...vungLon, [50, 10, 2000]]);
const wk3 = docWyckoff(long);
assert.ok(wk3.thoat, "vung da thoat");
assert.ok(long[wk3.vung.iSC].l <= 61, `phai doc vung mo tu cao trao ban (~60), khong phai vung con: iSC gia ${long[wk3.vung.iSC].l}`);

// ---- thuoc nhan qua 1-2-3 lan be rong
{
  const { lo, hi } = wk2.vung, w = hi - lo;
  const th = s2.thuoc;
  assert.equal(th.huong, -1);
  assert.deepEqual(th.muc.map((m) => m.k), [1, 2, 3].filter((k) => lo - k * w > 0));
  assert.ok(Math.abs(th.muc[0].p - (lo - w)) < 1e-9);
  const day = Math.min(...thung.slice(wk2.thoat.i - 10).map((b) => b.l));
  assert.ok(Math.abs(th.xaNhat - (lo - day) / w) < 1e-9, `xa nhat ${th.xaNhat}`);
  assert.ok(th.muc.every((m) => m.daCham === day <= m.p));
  const t1 = s1.thuoc;
  assert.equal(t1.huong, 0);
  assert.ok(t1.len.length === 3 && Math.abs(t1.len[2].p - (wk1.vung.hi + 3 * (wk1.vung.hi - wk1.vung.lo))) < 1e-9);
  assert.ok(t1.xuong.every((m) => m.p > 0));
}

// ---- "nguyen nhan da cho ket qua bao xa": dem toi khi gia sang han dau kia
{
  const nen = [
    { t: "a", h: 11, l: 10, c: 10.5 }, { t: "b", h: 12, l: 10, c: 11 }, { t: "c", h: 11, l: 9, c: 9.5 },
    { t: "d", h: 9.8, l: 8, c: 8.2 }, { t: "e", h: 9, l: 6, c: 7 }, { t: "f", h: 13, l: 7, c: 12.5 }, { t: "g", h: 13, l: 2, c: 3 },
  ];
  const r = { lo: 10, hi: 12, iAR: 1, thoat: { huong: -1, i: 3 } };
  // thung tu phien c (dong 9,5 < 10); day 6 => (10 - 6) / 2 = 2 lan; phien f dong 12,5 > tran nen dung, khong tinh day 2 ve sau
  assert.equal(ketQuaVung(nen, r), 2);
}

assert.equal(soDoWyckoff(null, null), null);
console.log("wyckoffSoDo OK");

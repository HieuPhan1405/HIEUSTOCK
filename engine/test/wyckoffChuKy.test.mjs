// Test lib/wyckoffChuKy.js (chu ky lon, khong gioi han) va thu tu pha A-E trong lib/wyckoff.js. Chay: node engine/test/wyckoffChuKy.test.mjs
import assert from "node:assert/strict";
import { docWyckoff, lietKeVung } from "../../lib/wyckoff.js";
import { docChuKy, doiChieuChuKy, gopNenTuan, tenGiaiDoan } from "../../lib/wyckoffChuKy.js";

// noi cac moc gia thanh nen; kl = khoi luong tung doan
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

// ---- gop tuan: thu Hai den Chu nhat la mot tuan
const ngay = (t, o, h, l, c, v) => ({ t, o, h, l, c, v });
const tuan = gopNenTuan([ngay("2026-12-14", 10, 11, 9, 10.5, 100), ngay("2026-12-15", 10.5, 12, 10, 11, 100), ngay("2026-12-18", 11, 11.5, 8, 9, 100), ngay("2026-12-21", 9, 9.5, 8.5, 9.2, 50)]);
assert.equal(tuan.length, 2);
assert.deepEqual([tuan[0].o, tuan[0].h, tuan[0].l, tuan[0].c, tuan[0].v], [10, 12, 8, 9, 300]);
assert.equal(tuan[1].v, 50);

// ---- du lieu ngan hon 140 nen: khong doc
assert.equal(docChuKy(dung([[100], [150, 100]])), null);
assert.equal(docChuKy(null), null);

// ---- ten giai doan phu thuoc giai doan truoc
assert.equal(tenGiaiDoan("tich", "giam", 1), "Tích lũy");
assert.equal(tenGiaiDoan("tich", "tang", 0), "Tái tích lũy hay phân phối", "vung sau giam nam giua dot tang chua xong: khong duoc goi la tich luy moi");
assert.equal(tenGiaiDoan("tich", "tang", 1), "Tái tích lũy");
assert.equal(tenGiaiDoan("tich", "tang", -1), "Phân phối");
assert.equal(tenGiaiDoan("phan", "tang", 0), "Phân phối hay tái tích lũy");
assert.equal(tenGiaiDoan("phan", "giam", -1), "Tái phân phối");

// ---- liet ke vung khong cat cua so: day du lieu dai hon 500 nen van thay vung o dau
const dai = dung([[100], [100, 600], ...NEN_GIAM.slice(1), ...DI_NGANG, [95, 40, 3000], [95, 600]]);
assert.ok(dai.length > 500);
const ds = lietKeVung(dai);
assert.ok(ds.length >= 1, "phai liet ke duoc vung");
assert.ok(ds.every((v) => v.iSC >= 0 && v.iAR > v.iSC && v.hi > v.lo && (v.thoat === null || v.thoat.i > v.iAR)));
assert.ok(ds.some((v) => v.iSC < dai.length - 500), "co vung nam xa hon 500 nen so voi nen cuoi (khong gioi han cua so)");

// ---- chu ky: chuoi giai doan theo thu tu thoi gian, vung chua xong thi khong xet gi sau no
const ck = docChuKy(dai);
assert.ok(ck && ck.giaiDoan.length >= 2, "phai co chuoi giai doan");
for (let k = 1; k < ck.giaiDoan.length; k++) assert.ok(ck.giaiDoan[k].tuI >= ck.giaiDoan[k - 1].denI, "giai doan sau chi bat dau khi giai doan truoc da xong");
for (let k = 0; k < ck.giaiDoan.length - 1; k++) assert.ok(ck.giaiDoan[k].xong, "chi giai doan cuoi duoc phep chua xong");
assert.equal(ck.hienTai, ck.giaiDoan[ck.giaiDoan.length - 1]);
assert.ok(ck.giaiDoan.every((g) => /^\d|^n/.test(g.ngayTu) || g.ngayTu.length > 0));

// ---- khong nhin truoc: cat bot nen cuoi thi cac giai doan DA xong truoc do khong doi
const ckCu = docChuKy(dai.slice(0, 400));
if (ckCu) {
  const xongCu = ckCu.giaiDoan.filter((g) => g.xong && g.loai !== "tang" && g.loai !== "giam");
  for (const g of xongCu) assert.ok(ck.giaiDoan.some((h) => h.tuI === g.tuI && h.loai === g.loai), "vung da xong o thoi diem cu van con trong chuoi moi");
}

// ---- doi chieu voi vung nho
const wk = docWyckoff(dai.slice(0, 400));
if (wk && ck.hienTai) {
  const dc = doiChieuChuKy(wk, dai.slice(0, 400), ck, dai);
  assert.ok(dc === null || (typeof dc.ma === "string" && dc.chu.length > 20));
}

// ---- thu tu pha: khong co phep thu C thi khong len pha D du co phien manh
const nen = dung([...NEN_GIAM, ...DI_NGANG]);
const r = docWyckoff(nen);
assert.ok(r.thuTu && r.thuTu.tienDo.length === 4 && r.thuTu.tienDo[0].xong === true);
const [A, B, C, D] = r.thuTu.tienDo.map((t) => t.xong);
assert.ok(!D || C, "pha D chi xong khi C xong");
assert.ok(!C || B, "pha C chi xong khi B xong");
assert.ok(r.pha !== "D" || r.thuTu.tienDo[3].xong, "nhan pha D chi khi D da xong theo thu tu");
assert.ok(r.pha !== "C" || r.thuTu.tienDo[2].xong);
assert.deepEqual(r.thuTu.thieu, [], "chua thoat vung thi khong co danh sach buoc thieu");
// thoat vung ma chua du buoc: ghi ro buoc chua thay
const sauThoat = docWyckoff(dung([...NEN_GIAM, ...DI_NGANG, [90, 12, 3000]]));
assert.equal(sauThoat.thoat?.huong, 1);
assert.ok(Array.isArray(sauThoat.thuTu.thieu));
assert.equal(sauThoat.thuTu.thieu.length === 0, sauThoat.thuTu.tienDo.every((t) => t.xong), "thieu rong khi du A-D");

console.log("wyckoffChuKy OK");

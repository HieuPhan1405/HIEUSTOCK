// node --test engine/test/locWyckoff.test.mjs - dieu kien Wyckoff va vung cau goc trong bo loc ky thuat
import test from "node:test";
import assert from "node:assert/strict";
import { danhGia, taoDKKyThuat, chuanHoaDKKyThuat, hienKetQua, nhanNgan, ghepGiaHienTai, SO_TUAN_WYCKOFF } from "../../lib/locKyThuat.js";
import { docWyckoff } from "../../lib/wyckoff.js";
import { vungCauGoc, vungCauDangCanh } from "../../lib/vungCauGoc.js";

// noi cac moc gia thanh nen ngay (giong wyckoff.test.mjs)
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
const DI_NGANG = [[66, 14, 900], [74, 14, 1000], [65, 14, 700], [72, 14, 900], [65, 8, 600]];
const dk = (dieuKien, o = {}) => taoDKKyThuat("wyckoff", { dk: dieuKien, ...o });

test("gia o phan duoi vung: khop gan_day, khong khop gan_dinh; loc loai vung", () => {
  const b = dung([...NEN_GIAM, ...DI_NGANG]);
  const wk = docWyckoff(b);
  assert.equal(wk.loai, "tich");
  const kq = danhGia(b, dk("gan_day", { x: 33 }));
  assert.equal(kq.khop, true);
  assert.ok(Math.abs(kq.giaTri - wk.vung.viTri) < 1e-12, "cung so voi lop Wyckoff tren bieu do");
  assert.match(hienKetQua(dk("gan_day"), kq).phu, /từ đáy · sau nhịp giảm/);
  assert.equal(danhGia(b, dk("gan_dinh", { x: 33 })).khop, false);
  assert.equal(danhGia(b, dk("gan_day", { x: 1 })).khop, false);
  assert.equal(danhGia(b, dk("gan_day", { ts: { vung: "phan" } })).khop, false);
  assert.equal(danhGia(b, dk("trong")).khop, true);
  assert.equal(danhGia(b, dk("duoi_day")).khop, false);
  // dong cua ngay duoi day vung 1 phien: chua xac nhan roi -> khong tinh la "phan duoi vung", ma la "dang thung day"
  const thung = dung([...NEN_GIAM, ...DI_NGANG, [58.5, 1]]);
  assert.equal(danhGia(thung, dk("duoi_day")).khop, true);
  assert.equal(danhGia(thung, dk("gan_day", { x: 33 })).khop, false);
});

test("thoat len / thung xuong chi khop khi vua xay ra va gia con o phia do", () => {
  const len = dung([...NEN_GIAM, ...DI_NGANG, [90, 8, 3000]]);
  assert.equal(danhGia(len, dk("thoat_len", { x: 10 })).khop, true);
  assert.equal(danhGia(len, dk("thoat_xuong", { x: 10 })).khop, false);
  assert.equal(danhGia(len, dk("trong")).khop, false, "da roi vung thi khong con la dang di ngang");
  const cu = dung([...NEN_GIAM, ...DI_NGANG, [90, 8, 3000], [92, 20]]);
  assert.equal(danhGia(cu, dk("thoat_len", { x: 10 })).khop, false, "thoat qua lau");
  const xuong = dung([...NEN_GIAM, ...DI_NGANG, [50, 8, 3000]]);
  assert.equal(danhGia(xuong, dk("thoat_xuong", { x: 10 })).khop, true);
});

test("khung: Wyckoff chi Ngay / Tuan, vung cau goc chi Ngay; tuan cat dung do dai bieu do", () => {
  assert.equal(chuanHoaDKKyThuat({ loai: "wyckoff", khung: "MO" }).khung, "D");
  assert.equal(chuanHoaDKKyThuat({ loai: "wyckoff", khung: "W" }).khung, "W");
  assert.equal(chuanHoaDKKyThuat({ loai: "cau_goc", khung: "W" }).khung, "D");
  const dai = dung([[100], [100, 200], ...NEN_GIAM.slice(1), ...DI_NGANG]);
  assert.ok(dai.length > SO_TUAN_WYCKOFF);
  const kq = danhGia(dai, dk("trong", { khung: "W" }));
  const wk = docWyckoff(dai.slice(-SO_TUAN_WYCKOFF));
  assert.equal(kq.giaTri, wk?.vung.viTri ?? null);
  assert.equal(danhGia(dai.slice(-100), dk("trong")).thieu, true, "duoi 120 nen thi thieu lich su");
  assert.match(nhanNgan(dk("gan_day", { ts: { vung: "tich" } })), /^Wyckoff · Ngày: phần dưới vùng ≤ 33% \(sau nhịp giảm\)$/);
});

test("gia ghep them nen moi co gia mo (dung cho phien manh SOS / SOW)", () => {
  const ra = ghepGiaHienTai({ cuoi: "2026-12-01", bars: [{ t: "2026-12-01", o: 10, h: 10, l: 10, c: 10, v: 1 }] }, 10.5, "2026-12-02T04:00:00Z", "D");
  assert.equal(ra[1].o, 10.5);
});

// 100 -> 120 (dinh) -> 96 (day) -> vuot 120 -> quay ve gan 96
const LEN_VE = (cuoi, soNen) => dung([[100], [100, 100], [120, 20], [96, 20], [135, 30], [cuoi, soNen]]);

test("vung cau goc: chan nhip tang da vuot dinh cu", () => {
  const b = LEN_VE(97.5, 25);
  const ds = vungCauGoc(b, 0.1);
  assert.equal(ds.length, 1);
  assert.ok(Math.abs(ds[0].L - 96 * 0.992) < 0.5, "day = " + ds[0].L);
  const v = vungCauDangCanh(b, 0.1);
  assert.ok(v && v.Z > v.L && v.iB > ds[0].iL);
  const gan = taoDKKyThuat("cau_goc", { dk: "gan", x: 5 });
  assert.equal(danhGia(b, gan).khop, true);
  assert.match(hienKetQua(gan, danhGia(b, gan)).phu, /giảm \d+% từ đỉnh/);
  assert.equal(danhGia(LEN_VE(115, 15), gan).khop, false, "con cach xa vung");
});

test("vung cau goc: bo khi da dong cua duoi day, hoac da ve mot lan truoc do", () => {
  assert.equal(vungCauDangCanh(LEN_VE(88, 25), 0.1), null, "thung day");
  const veRoiDi = dung([[100], [100, 100], [120, 20], [96, 20], [135, 30], [96.5, 25], [110, 25], [97.5, 10]]);
  const v = vungCauDangCanh(veRoiDi, 0.1);
  assert.ok(!v || Math.abs(v.L - 96 * 0.992) > 0.5, "lan ve thu hai khong tinh lai vung cu");
});

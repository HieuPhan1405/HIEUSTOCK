// Test moc xac nhan / moc sai (lib/wyckoffSoDo.js) va hop vung cu (lib/wyckoffChuKy.js). Chay: node engine/test/wyckoffMoc.test.mjs
import assert from "node:assert/strict";
import { mocXacNhan } from "../../lib/wyckoffSoDo.js";
import { vungCuTrenNen } from "../../lib/wyckoffChuKy.js";

const nen = (ds) => ds.map((c, i) => ({ t: `2026-01-${String(i + 1).padStart(2, "0")}`, o: c, h: c + 0.5, l: c - 0.5, c, v: 1000 }));
const wk = (them) => ({ loai: "tich", thoat: null, ru: null, thuTu: { tienDo: [{ xong: true }, { xong: true }, { xong: false }, { xong: false }] }, vung: { lo: 10, hi: 20, iSC: 0, iAR: 1 }, ...them });

// trong vung, sau dot giam: doc tich luy, xac nhan = tran, sai = san (chua co phep thu)
let m = mocXacNhan(nen([10, 20, 15]), wk());
assert.deepEqual([m.trangThai, m.huong, m.ten, m.xacNhan.p, m.sai.p, m.sai.trong], ["trongVung", 1, "Tích lũy", 20, 10, false]);
assert.equal(m.xacNhan.xa, 23.5);
// dang dong tren tran 2 phien -> dem 2
assert.equal(mocXacNhan(nen([10, 15, 21, 22]), wk()).xacNhan.dem, 2);
// phep thu da giu (moc 12 nam trong vung) -> moc sai = 12
m = mocXacNhan(nen([10, 20, 15]), wk({ ru: { muc: 12, p: 11 }, thuTu: { tienDo: [{ xong: true }, { xong: true }, { xong: true }, { xong: false }] } }));
assert.deepEqual([m.sai.p, m.sai.trong], [12, true]);
// Spring (moc = san) -> moc sai chinh la san, khong ve vach rieng
m = mocXacNhan(nen([10, 20, 15]), wk({ ru: { muc: 10, p: 9 }, thuTu: { tienDo: [{ xong: true }, { xong: true }, { xong: true }, { xong: false }] } }));
assert.deepEqual([m.sai.p, m.sai.trong], [10, false]);
// sau dot tang: doc phan phoi, xac nhan = san, sai = tran
m = mocXacNhan(nen([20, 10, 15]), wk({ loai: "phan" }));
assert.deepEqual([m.huong, m.ten, m.xacNhan.p, m.sai.p, m.xacNhan.xa], [-1, "Phân phối", 10, 20, 7.5]);
// da thoat len va con o ngoai: xac nhan = dinh xa nhat tu luc roi, sai = tran cu
m = mocXacNhan(nen([10, 20, 15, 21, 26, 23]), wk({ thoat: { huong: 1, i: 4 } }));
assert.deepEqual([m.trangThai, m.xacNhan.p, m.sai.p], ["ngoaiVung", 26.5, 20]);
// thoat roi quay lai trong vung / sang han dau kia
assert.equal(mocXacNhan(nen([10, 20, 26, 18]), wk({ thoat: { huong: 1, i: 2 } })).trangThai, "quayLai");
assert.equal(mocXacNhan(nen([10, 20, 26, 9]), wk({ thoat: { huong: 1, i: 2 } })).trangThai, "hong");

// hop vung cu: bo vung dang chay, vung truoc du lieu, vung chong len vung dang doc
const ngay = Array.from({ length: 100 }, (_, i) => ({ t: new Date(Date.UTC(2025, 0, 1) + i * 86400e3).toISOString().slice(0, 10) }));
const g = (ten, tu, den, them = {}) => ({ ten, lo: 1, hi: 2, huong: 1, ngayTu: tu, ngayDen: den, ...them });
const ck = { giaiDoan: [g("cu qua", "2024-01-06", "2024-06-03"), g("A", "2024-12-30", "2025-01-20"), { ten: "Tăng giá", ngayTu: "2025-01-20", ngayDen: "2025-02-01" }, g("B", "2025-02-03", "2025-02-17"), g("chong", "2025-03-03", "2025-04-07"), g("dang chay", "2025-03-03", "2025-04-07", { dangChay: true })] };
const r = vungCuTrenNen(ck, ngay, 62);
assert.deepEqual(r.map((x) => x.ten), ["A", "B"]);
assert.equal(r[0].iTu, 0);
assert.equal(ngay[r[0].iDen].t, "2025-01-26"); // het tuan cuoi (bat dau 20/01)
assert.equal(ngay[r[1].iTu].t, "2025-02-03");
assert.equal(vungCuTrenNen(null, ngay).length, 0);
console.log("wyckoffMoc OK");

// ---- so do: moi moc mot the chu o dau phai, chi ve vach khi moc khong trung bien
{
  const { soDoWyckoff } = await import("../../lib/wyckoffSoDo.js");
  const { docWyckoff } = await import("../../lib/wyckoff.js");
  const dung = (doan) => {
    const ds = [];
    let gia = doan[0][0];
    for (const [den, soNen, kl = 1000] of doan.slice(1)) {
      const tu = gia;
      for (let k = 1; k <= soNen; k++) {
        const c = tu + ((den - tu) * k) / soNen;
        ds.push({ t: new Date(Date.UTC(2025, 0, 1) + ds.length * 86400e3).toISOString().slice(0, 10), o: gia, h: Math.max(gia, c) * 1.008, l: Math.min(gia, c) * 0.992, c, v: kl });
        gia = c;
      }
    }
    return ds;
  };
  const trong = dung([[100], [101, 70], [99, 40], [75, 30, 1200], [60, 4, 4000], [78, 15, 1500], [66, 14, 900], [74, 14, 1000], [65, 14, 700], [72, 14, 900], [68, 8, 600]]);
  const wk1 = docWyckoff(trong);
  const s = soDoWyckoff(trong, wk1, { ma: "ABC" });
  assert.deepEqual(s.duongMoc.map((x) => x.ma), ["xacNhan", "sai"]);
  assert.equal(s.duongMoc[0].vach, false); // xac nhan khi con trong vung chinh la bien
  assert.match(s.duongMoc[0].chu, /✓ Xác nhận: đóng trên/);
  assert.match(s.duongMoc[1].chu, /✗ Sai: đóng dưới/);
  assert.ok(wk1.kichBan.every((k) => k.sai), "moi dien bien phai co 'Sai khi'");
  assert.ok(!/xác nhận|= sai/.test(s.bien.hi.chu + s.bien.lo.chu), "nhan hai bien giu nguyen, khong noi them chu");
  console.log("wyckoffMoc so do OK");
}

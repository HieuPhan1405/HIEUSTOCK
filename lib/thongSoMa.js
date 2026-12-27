// HAM THUAN cho dai thong so o trang ma (components/ThongSoMa.js). Test tay: engine/test/thongSoMa.test.mjs.
// nen = mang nen NGAY tang dan [{ t: "yyyy-mm-dd", h, l, c, v }] (lib/lichSuGia.js, gia nghin dong, KL co phieu).

// Phien cuoi, cao / thap 52 tuan, KL trung binh 5 phien (1 tuan). (TB 20 phien da co o the "Thong tin co phieu".)
// Phien hom nay chua dong cua (truoc 15:00 gio VN) khong tinh vao KL trung binh vi KL con dang cong.
export function thongKeNen(nen, bayGio = new Date()) {
  if (!Array.isArray(nen) || !nen.length) return null;
  const cuoi = nen[nen.length - 1];
  const vn = new Date(bayGio.getTime() + 7 * 3600e3);
  const dangChay = cuoi.t === vn.toISOString().slice(0, 10) && vn.getUTCHours() < 15;
  const daXong = dangChay ? nen.slice(0, -1) : nen;
  const klTb = (n) => {
    const d = daXong.slice(-n);
    return d.length === n ? Math.round(d.reduce((s, x) => s + (Number(x.v) || 0), 0) / n) : null;
  };
  const moc = new Date(`${cuoi.t}T00:00:00Z`);
  moc.setUTCFullYear(moc.getUTCFullYear() - 1);
  const tu = moc.toISOString().slice(0, 10);
  const nam = nen.filter((x) => x.t > tu);
  return {
    cuoi,
    cao52: Math.max(...nam.map((x) => x.h)),
    thap52: Math.min(...nam.map((x) => x.l)),
    du52: nen[0].t <= tu, // false: lich su ngan hon 52 tuan (ma moi niem yet)
    tuNgay: nam[0].t,
    klTuan: klTb(5),
  };
}

// Vi tri gia trong bien do (0 - 100), null khi bien do khong hop le.
export function viTri(gia, thap, cao) {
  if (!(cao > thap) || !(gia > 0)) return null;
  return Math.max(0, Math.min(100, Math.round(((gia - thap) / (cao - thap)) * 100)));
}

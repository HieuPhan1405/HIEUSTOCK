// SO KICH BAN (23/12/2026): nguoi dung ghi VUNG CHO, DICH va MUC SAI cho tung ma (co phieu co so, chieu mua); web cham ve sau bang nen ngay.
// Ham THUAN dung chung cho trinh duyet (components/SoKichBan.js) va may chu (lib/kichBanDb.js). Test: engine/test/kichBan.test.mjs.

export const GIOI_HAN_KICH_BAN = { so: 50, ghiChu: 200 };

export const TRANG_THAI = {
  cho: { nhan: "Đang chờ giá về vùng", mau: "var(--mo)" },
  vao: { nhan: "Đã vào vùng, chưa ngã ngũ", mau: "var(--vang)" },
  dung: { nhan: "Đúng: tới đích", mau: "var(--xanh)" },
  sai: { nhan: "Sai: đóng cửa dưới mức sai", mau: "var(--do)" },
  lo: { nhan: "Lỡ: chạy tới đích, không về vùng", mau: "var(--mo)" },
};

// MUC NGAU NHIEN (engine/dich-vu/nghienCuuMucNgauNhien.mjs, ~390 ma 2013-2026, 61.740 diem mua bat ky): % cham dich truoc khi dong cua duoi muc sai,
// trong 250 phien. Hang = khoang toi dich, cot = khoang toi muc sai.
const U = [0.05, 0.1, 0.15, 0.2, 0.3, 0.5];
const D = [0.03, 0.05, 0.08, 0.12, 0.2];
const BANG_NGAU_NHIEN = [[51, 60, 68, 75, 83], [36, 45, 54, 62, 72], [29, 36, 45, 53, 64], [24, 31, 39, 46, 58], [18, 24, 30, 37, 49], [12, 16, 21, 27, 37]];

const viTri = (truc, x) => {
  const v = Math.min(Math.max(x, truc[0]), truc[truc.length - 1]);
  let i = 0;
  while (i < truc.length - 2 && v > truc[i + 1]) i++;
  return [i, (v - truc[i]) / (truc[i + 1] - truc[i])];
};

// % ngau nhien cho 1 kich ban, tinh tu mep tren cua vung (cho gia cham dau tien). ngoaiBang = khoang cach ngoai pham vi da do (lay gia tri o bien).
export function mucNgauNhien({ hi, dich, sai }) {
  if (!(sai > 0 && hi > sai && dich > hi)) return null;
  const u = dich / hi - 1, d = 1 - sai / hi;
  const [i, a] = viTri(U, u), [j, b] = viTri(D, d);
  const hang = (k) => BANG_NGAU_NHIEN[k][j] * (1 - b) + BANG_NGAU_NHIEN[k][j + 1] * b;
  return { pct: Math.round(hang(i) * (1 - a) + hang(i + 1) * a), ngoaiBang: u < U[0] - 1e-9 || u > U[U.length - 1] + 1e-9 || d < D[0] - 1e-9 || d > D[D.length - 1] + 1e-9 };
}

const soDuong = (v) => {
  const x = typeof v === "string" ? Number(v.trim().replace(",", ".")) : Number(v);
  return Number.isFinite(x) && x > 0 ? Math.round(x * 1000) / 1000 : null;
};

// Lam sach du lieu tu trinh duyet. giaNay (neu co) = gia dong cua gan nhat. Tra ve { kb } hoac { loi }.
export function chuanHoaKichBan(d, giaNay = null) {
  const ma = String(d?.ma ?? "").trim().toUpperCase();
  if (!/^[A-Z0-9]{2,12}$/.test(ma)) return { loi: "Mã không hợp lệ." };
  const lo = soDuong(d?.lo), hi = soDuong(d?.hi), dich = soDuong(d?.dich), sai = soDuong(d?.sai);
  if (lo == null || hi == null || dich == null || sai == null) return { loi: "Hãy nhập đủ vùng chờ (từ, đến), đích và mức sai bằng số dương." };
  if (!(sai < lo && lo <= hi && hi < dich)) return { loi: "Thứ tự phải là: mức sai < vùng chờ từ ≤ đến < đích." };
  if (giaNay != null) {
    if (giaNay < sai) return { loi: "Giá hiện tại đã ở dưới mức sai, kịch bản này đã hỏng từ đầu." };
    if (giaNay >= dich) return { loi: "Giá hiện tại đã tới đích rồi, hãy đặt đích cao hơn." };
  }
  return { kb: { ma, lo, hi, dich, sai, ghiChu: String(d?.ghiChu ?? "").trim().slice(0, GIOI_HAN_KICH_BAN.ghiChu) } };
}

// Cham 1 kich ban bang nen ngay (gia da dieu chinh HIEN TAI). kb: { lo, hi, dich, sai, ngayTao, ngayGoc, giaGoc }.
// Gia doi do co tuc / chia co phieu sau ngay ghi -> cac muc duoc doi cung ti le (so gia phien goc luc do voi bay gio).
// Tinh tu phien SAU ngay ghi. Cung 1 phien vua cham vung vua cham dich: khong ro thu tu nen chua tinh dich.
export function chamKichBan(kb, bars) {
  if (!kb || !bars?.length) return null;
  let goc = null;
  for (const b of bars) {
    if (b.t > kb.ngayGoc) break;
    goc = b;
  }
  let heSo = 1;
  if (goc && kb.giaGoc > 0 && goc.t === kb.ngayGoc && Math.abs(goc.c / kb.giaGoc - 1) > 0.005) heSo = goc.c / kb.giaGoc;
  const muc = { lo: kb.lo * heSo, hi: kb.hi * heSo, dich: kb.dich * heSo, sai: kb.sai * heSo };
  const cuoi = bars[bars.length - 1];
  const ra = (tt, vao = null, ngayXong = null) => ({ tt, vao, ngayXong, heSo, muc, gia: cuoi.c, ngayGia: cuoi.t });
  let vao = null;
  for (const b of bars) {
    if (b.t <= kb.ngayTao) continue;
    if (vao == null) {
      if (b.l <= muc.hi) {
        vao = b.t;
        if (b.c < muc.sai) return ra("sai", vao, b.t);
      } else if (b.h >= muc.dich) return ra("lo", null, b.t);
      continue;
    }
    if (b.c < muc.sai) return ra("sai", vao, b.t);
    if (b.h >= muc.dich) return ra("dung", vao, b.t);
  }
  return ra(vao ? "vao" : "cho", vao);
}

// Tong ket cac kich ban da cham: [{ kb, kq }]. kyVongDung = so lan dung neu mua ngau nhien voi cung khoang cach (chi tinh cac kich ban da nga ngu).
export function tongKet(ds) {
  const dem = { cho: 0, vao: 0, dung: 0, sai: 0, lo: 0 };
  let kyVong = 0;
  for (const { kb, kq } of ds) {
    if (!kq) continue;
    dem[kq.tt]++;
    if (kq.tt === "dung" || kq.tt === "sai") kyVong += (mucNgauNhien(kb)?.pct ?? 0) / 100;
  }
  return { ...dem, daNgaNgu: dem.dung + dem.sai, kyVongDung: kyVong };
}

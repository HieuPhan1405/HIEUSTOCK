// DIEN BIEN PHIEN cho bo loc nhanh o /bo-loc (26/12/2026). Ham THUAN (chi import ham thuan) - test tay: engine/test/phienNay.test.mjs.
import { sanHienTai } from "./sanGiaoDich.js";
//
// KL DU KIEN CA PHIEN: giua phien khoi luong moi chay duoc 1 phan nen "KL / TB20" luon thap. Chia cho phan khoi luong THUONG da chay den gio do.
// Duong duoi do tu nen 15 phut DNSE cua 195 co phieu, 64 phien (28/09 - 25/12/2026), lay trung vi tung ma-phien: [phut trong ngay (gio VN), phan da khop].
// Kiem tren doan sau (19/11 - 25/12, duong do tu doan truoc): bao "du kien >= 2 lan" luc 10:30 thi cuoi ngay 66% dat tu 1,5 lan, 10% thap hon trung binh;
// luc 9:45 con 29% thap hon trung binh, nen truoc khi chay du 15% (khoang 10:00) thi khong du phong.
const DUONG_KL = [
  [555, 0], [570, 0.048], [585, 0.102], [600, 0.158], [615, 0.21], [630, 0.263], [645, 0.312], [660, 0.359], [675, 0.402], [690, 0.444],
  [780, 0.444], [795, 0.527], [810, 0.606], [825, 0.682], [840, 0.754], [855, 0.833], [870, 0.94], [885, 1],
];
export const PHAN_TOI_THIEU = 0.15;

// Phan khoi luong ca phien thuong da khop tinh den phut thu `phut` (9h00 = 540).
export function phanKLDaQua(phut) {
  if (!(phut > DUONG_KL[0][0])) return 0;
  for (let i = 1; i < DUONG_KL.length; i++) {
    const [p, v] = DUONG_KL[i];
    if (phut <= p) {
      const [p0, v0] = DUONG_KL[i - 1];
      return v0 + ((v - v0) * (phut - p0)) / (p - p0);
    }
  }
  return 1;
}

// Thoi diem (Date / chuoi ISO) -> { ngay: "yyyy-mm-dd", phut } theo gio Viet Nam (UTC+7, khong co gio mua he).
function gioVN(luc) {
  const t = new Date(luc).getTime();
  if (!Number.isFinite(t)) return null;
  const d = new Date(t + 7 * 3600_000);
  return { ngay: d.toISOString().slice(0, 10), phut: d.getUTCHours() * 60 + d.getUTCMinutes() };
}

// KL ca phien du kien so voi TB20. klTyLe = KL da khop cua nen ngay `ngayNen` / TB20 phien truoc; capNhatLuc = luc engine day so lieu.
// So lieu day sau phien (hoac ngay khac) la da du ca phien. Tra null khi chua du co so (dau phien).
export function klDuKien(klTyLe, capNhatLuc, ngayNen) {
  const ty = Number(klTyLe);
  if (klTyLe == null || !Number.isFinite(ty)) return null;
  const g = capNhatLuc ? gioVN(capNhatLuc) : null;
  if (!g || !ngayNen || g.ngay !== String(ngayNen).slice(0, 10)) return ty;
  const phan = phanKLDaQua(g.phut);
  if (phan >= 1) return ty;
  return phan >= PHAN_TOI_THIEU ? ty / phan : null;
}

// Gia dang o TRAN / SAN? Suy gia tham chieu tu gia va % doi, lam tron theo buoc gia cua san. CHI HOSE (±7%, gom ca ma chuyen tu HNX sang):
// UPCOM lay gia binh quan phien truoc lam tham chieu nen khong suy ra duoc tu gia dong cua.
const BIEN_DO = { HOSE: 0.07 };
const buocGia = (gia) => (gia < 10 ? 0.01 : gia < 50 ? 0.05 : 0.1);
const tron = (x, buoc, kieu) => Math.round(kieu(x / buoc + (kieu === Math.floor ? 1e-6 : kieu === Math.ceil ? -1e-6 : 0)) * buoc * 100) / 100;
export function tranSan(gia, doi, san) {
  const g = Number(gia), d = Number(doi), bd = BIEN_DO[sanHienTai(san) || "HOSE"];
  if (!bd || !(g > 0) || doi == null || !Number.isFinite(d) || d <= -100) return null;
  const thamTho = g / (1 + d / 100);
  const tham = tron(thamTho, buocGia(thamTho), Math.round);
  const tranTho = tham * (1 + bd), sanTho = tham * (1 - bd);
  if (g >= tron(tranTho, buocGia(tranTho), Math.floor) - 1e-6) return "tran";
  if (g <= tron(sanTho, buocGia(sanTho), Math.ceil) + 1e-6) return "san";
  return "";
}

export const KL_DOT_BIEN = 2; // du kien gap may lan TB20
export const KL_TB20_TOI_THIEU = 100000; // co phieu / phien - bo ma qua it giao dich
export const NN_TOI_THIEU_TY = 1; // khoi ngoai mua / ban rong tu bao nhieu ty

// Cac nut loc nhanh theo phien. khop(r, nn): r = dong bo loc, nn = khoi ngoai rong phien gan nhat (ty) hoac null.
export const LOC_PHIEN = [
  { k: "tang", nhan: "Tăng", mau: "xanh", khop: (r) => r.doi > 0 },
  { k: "giam", nhan: "Giảm", mau: "do", khop: (r) => r.doi < 0 },
  { k: "tran", nhan: "Trần", mau: "xanh", moTa: "Giá đang ở mức trần. Chỉ tính mã HOSE (không tính UPCoM).", khop: (r) => tranSan(r.gia, r.doi, r.san) === "tran" },
  { k: "san", nhan: "Sàn", mau: "do", moTa: "Giá đang ở mức sàn. Chỉ tính mã HOSE (không tính UPCoM).", khop: (r) => tranSan(r.gia, r.doi, r.san) === "san" },
  {
    k: "kl",
    nhan: "KL đột biến",
    moTa: "Khối lượng cả phiên dự kiến từ 2 lần trung bình 20 phiên (mã khớp từ 100.000 cổ phiếu/phiên). Trong phiên là số ước tính, có từ khoảng 10:00.",
    khop: (r) => r.kl_du_kien >= KL_DOT_BIEN && r.khoi_luong_tb20 >= KL_TB20_TOI_THIEU,
  },
  { k: "nnMua", nhan: "NN mua ròng", mau: "xanh", canNN: true, moTa: `Khối ngoại mua ròng từ ${NN_TOI_THIEU_TY} tỷ đồng.`, khop: (r, nn) => nn >= NN_TOI_THIEU_TY },
  { k: "nnBan", nhan: "NN bán ròng", mau: "do", canNN: true, moTa: `Khối ngoại bán ròng từ ${NN_TOI_THIEU_TY} tỷ đồng.`, khop: (r, nn) => nn <= -NN_TOI_THIEU_TY },
];

// Khong con giao dich trong phien moi nhat (du lieu cu) thi khong tinh vao bo loc phien.
export const locTheoPhien = (ds, khoa, nnCuaMa, phien) => {
  const m = LOC_PHIEN.find((x) => x.k === khoa);
  return m ? ds.filter((r) => (!phien || !r.cb_ngay || r.cb_ngay === phien) && m.khop(r, nnCuaMa(r.ma))) : ds;
};

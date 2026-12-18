// DU LIEU CUA BO LOC (may chu): dung chung cho trang /bo-loc va /api/bo-loc-du-lieu (tab "Bo loc" o trang Bieu do) de 2 noi cung so lieu va cung 1 cach khoa thong tin.
import { layTatCaTinHieu } from "@/lib/tinHieu";
import { layChiBaoKyThuat } from "@/lib/chiBaoLocDb";
import { layBangCoBan } from "@/lib/phanTichCoBanDb";
import { gopCoBan } from "@/lib/locKyThuat";
import { gopChiBao } from "@/lib/boLocLuuDb";
import { thongBaoLoi } from "@/lib/loiAnToan";
import { layNguoiDungHienTai } from "@/lib/nguoiDung";
import { lamSachChoKhach } from "@/lib/lamSachChoKhach";

export async function layDuLieuBoLoc() {
  let tatCa = [];
  let loi = null;
  let chiBaoLuc = null;
  // Tin hieu, nguoi dung, chi bao ky thuat va so lieu co ban doc SONG SONG (truoc day lan luot nhieu lan di-ve toi DB).
  const [kqTinHieu, nguoiDung, kqChiBao, kqCoBan] = await Promise.all([
    layTatCaTinHieu().then((v) => ({ v }), (e) => ({ e })),
    layNguoiDungHienTai().catch(() => null),
    layChiBaoKyThuat().then((v) => ({ v }), () => null),
    layBangCoBan().catch(() => null),
  ]);
  const coNguoiDung = !!nguoiDung?.da_duyet;
  if (kqTinHieu.e) loi = thongBaoLoi(kqTinHieu.e);
  else tatCa = kqTinHieu.v;
  // KHOA THONG TIN QUAN TRONG (2026-10-09): khach chua dang nhap / chua duoc duyet khong nhan tin hieu va thong tin vi the trong du lieu trang (truoc day chi bi lam mo o giao dien,
  // van doc duoc trong ma nguon trang). Cot Tin hieu cua khach da la chu mau mo co dinh nen dung gia tri gia dinh TRUNG LAP.
  if (!loi && !coNguoiDung) tatCa = lamSachChoKhach(tatCa, { tinGiaDinh: "AN" });
  // Chi bao ky thuat (RSI, MACD, MA...) gop vao tung ma - loi o day khong duoc lam mat bang chinh, chi mat bo loc chi bao.
  if (!loi && kqChiBao) {
    try {
      tatCa = gopChiBao(tatCa, kqChiBao.v);
      chiBaoLuc = kqChiBao.v.capNhatLuc;
    } catch {}
  }
  // So lieu co ban (du lieu cong khai, nhu trang /co-ban) cho cac dieu kien co ban; loi thi chi mat nhom dieu kien do.
  if (!loi && kqCoBan) tatCa = gopCoBan(tatCa, kqCoBan.hang);
  return { tatCa, loi, chiBaoLuc, coNguoiDung };
}

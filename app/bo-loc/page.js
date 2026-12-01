import { Suspense } from "react";
import { layTatCaTinHieu } from "@/lib/tinHieu";
import { layChiBaoKyThuat } from "@/lib/chiBaoLocDb";
import { layBangCoBan } from "@/lib/phanTichCoBanDb";
import { gopCoBan } from "@/lib/locKyThuat";
import { gopChiBao } from "@/lib/boLocLuuDb";
import BangBoLoc from "@/components/BangBoLoc";
import NhanCapNhat from "@/components/NhanCapNhat";
import NhanThiTruong5Phien from "@/components/NhanThiTruong5Phien";
import { capNhatMoiNhat } from "@/components/dungChung";
import { thongBaoLoi } from "@/lib/loiAnToan";
import { layNguoiDungHienTai } from "@/lib/nguoiDung";
import { lamSachChoKhach } from "@/lib/lamSachChoKhach";
import { donCot } from "@/lib/goiCot";
import { taoMeta } from "@/lib/seo";

export const dynamic = "force-dynamic";
export const metadata = taoMeta({
  tieuDe: "Bộ lọc cổ phiếu",
  moTa: "Lọc và sắp xếp toàn bộ cổ phiếu HOSE, HNX, UPCOM theo tín hiệu, xu hướng, chỉ báo kỹ thuật, báo cáo tài chính (P/E, ROE, điểm F, điểm Z), dòng tiền, thanh khoản và vốn hoá.",
  duongDan: "/bo-loc",
});

export default async function TrangBoLoc() {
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
  if (kqTinHieu.e) loi = thongBaoLoi(kqTinHieu.e);
  else tatCa = kqTinHieu.v;
  // KHOA THONG TIN QUAN TRONG (2026-10-09): khach chua dang nhap / chua duoc duyet khong nhan tin hieu va thong tin vi the trong du lieu trang (truoc day chi bi lam mo o giao dien,
  // van doc duoc trong ma nguon trang). Cot Tin hieu cua khach da la chu mau mo co dinh nen dung gia tri gia dinh TRUNG LAP.
  if (!loi && !nguoiDung?.da_duyet) tatCa = lamSachChoKhach(tatCa, { tinGiaDinh: "AN" });
  // Chi bao ky thuat (RSI, MACD, MA...) gop vao tung ma - loi o day khong duoc lam mat bang chinh, chi mat bo loc chi bao.
  if (!loi && kqChiBao) {
    try {
      tatCa = gopChiBao(tatCa, kqChiBao.v);
      chiBaoLuc = kqChiBao.v.capNhatLuc;
    } catch {}
  }

  // So lieu co ban (du lieu cong khai, nhu trang /co-ban) cho cac dieu kien co ban; loi thi chi mat nhom dieu kien do.
  if (!loi && kqCoBan) tatCa = gopCoBan(tatCa, kqCoBan.hang);

  return (
    // BO CUC TOAN MAN HINH (02/12/2026, theo FireAnt): khong con tieu de to va khung hep; ten trang giu cho may tim kiem / trinh doc man hinh,
    // gio du lieu + nhan thi truong chuyen xuong dong trang thai duoi bang.
    <div style={{ color: "var(--chu)" }}>
      <h1 className="sr-only">Bộ lọc cổ phiếu</h1>
      {loi ? (
        <p className="text-sm px-4 sm:px-6 py-8" style={{ color: "var(--do)" }}>
          Lỗi tải dữ liệu: {loi}
        </p>
      ) : (
        <Suspense fallback={null}>
          {/* Gui DANG COT (lib/goiCot.js): ten truong 1 lan + mang gia tri, so lam tron 6 chu so -> trang nhe ~45% */}
          <BangBoLoc
            duLieuGon={donCot(tatCa)}
            chiBaoLuc={chiBaoLuc}
            chanBang={
              <>
                <NhanCapNhat luc={capNhatMoiNhat(tatCa)} />
                <Suspense fallback={null}>
                  <NhanThiTruong5Phien />
                </Suspense>
              </>
            }
          />
        </Suspense>
      )}
    </div>
  );
}

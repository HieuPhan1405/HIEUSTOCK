import { Suspense } from "react";
import { layDuLieuBoLoc } from "@/lib/duLieuBoLoc";
import BangBoLoc from "@/components/BangBoLoc";
import NhanCapNhat from "@/components/NhanCapNhat";
import NhanThiTruong5Phien from "@/components/NhanThiTruong5Phien";
import { capNhatMoiNhat } from "@/components/dungChung";
import { donCot } from "@/lib/goiCot";
import { taoMeta } from "@/lib/seo";

export const dynamic = "force-dynamic";
export const metadata = taoMeta({
  tieuDe: "Bộ lọc cổ phiếu",
  moTa: "Lọc và sắp xếp toàn bộ cổ phiếu HOSE, HNX, UPCOM theo tín hiệu, xu hướng, chỉ báo kỹ thuật, báo cáo tài chính (P/E, ROE, điểm F, điểm Z), dòng tiền, thanh khoản và vốn hoá.",
  duongDan: "/bo-loc",
});

export default async function TrangBoLoc() {
  const { tatCa, loi, chiBaoLuc } = await layDuLieuBoLoc();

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

import { layNguoiDungHienTai } from "@/lib/nguoiDung";
import KhoaTrangNoiDung from "@/components/KhoaTrangNoiDung";
import TrangBangGia from "@/components/bang-gia/TrangBangGia";
import { taoMeta } from "@/lib/seo";

export const dynamic = "force-dynamic";
export const metadata = taoMeta({
  tieuDe: "Bảng giá cổ phiếu",
  moTa: "Bảng giá cổ phiếu HOSE, HNX, UPCoM: trần, sàn, sổ lệnh 3 bước, khối ngoại, biểu đồ và chi tiết mã trên cùng một màn hình.",
  duongDan: "/bang-gia",
});

// Bang gia toan thi truong (components/bang-gia). Thanh vien da duyet, quan tri va may dev xem duoc; API /api/bang-gia-truc-tuyen co cung quy tac.
export default async function TrangBangGiaPage() {
  let nd = null;
  try {
    nd = await layNguoiDungHienTai();
  } catch {
    nd = null;
  }
  const duocXem = process.env.NODE_ENV !== "production" || nd?.la_admin === true || nd?.da_duyet === true;
  if (!duocXem) {
    return <KhoaTrangNoiDung tieuDe="Bảng giá cổ phiếu" moTa="Đăng ký hoặc đăng nhập miễn phí để xem bảng giá, sổ lệnh và khối ngoại trong phiên." choDuyet={!!nd} />;
  }
  return <TrangBangGia />;
}

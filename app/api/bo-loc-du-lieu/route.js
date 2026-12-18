import { layDuLieuBoLoc } from "@/lib/duLieuBoLoc";
import { donCot } from "@/lib/goiCot";
import { thongBaoLoi } from "@/lib/loiAnToan";

// DU LIEU BO LOC cho tab "Bo loc" o trang Bieu do (chi tai khi mo tab). Cung du lieu trang /bo-loc da gui xuong trinh duyet: khach / chua duoc duyet nhan ban da lam sach.
export const dynamic = "force-dynamic";
const KHONG_LUU = { "Cache-Control": "private, no-store" }; // noi dung theo nguoi xem - khong cho CDN / trinh duyet dung chung

export async function GET() {
  try {
    const d = await layDuLieuBoLoc();
    if (d.loi) return Response.json({ trangThai: "loi", thongBao: d.loi }, { status: 500, headers: KHONG_LUU });
    return Response.json({ trangThai: "ok", goi: donCot(d.tatCa), coNguoiDung: d.coNguoiDung }, { headers: KHONG_LUU });
  } catch (e) {
    return Response.json({ trangThai: "loi", thongBao: thongBaoLoi(e) }, { status: 500, headers: KHONG_LUU });
  }
}

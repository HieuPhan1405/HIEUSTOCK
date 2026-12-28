import { layThongTinDN } from "@/lib/thongTinDoanhNghiep";
import { MA_HOP_LE } from "@/lib/lichSuGia";
import { thongBaoLoi } from "@/lib/loiAnToan";

// Ho so doanh nghiep + co dong lon + lich quyen + tin theo ma: GET /api/thong-tin-dn?ma=BSR (du lieu cong khai, co cache).
export async function GET(request) {
  const ma = String(new URL(request.url).searchParams.get("ma") || "").toUpperCase();
  if (!MA_HOP_LE.test(ma)) return Response.json({ trangThai: "loi", thongBao: "Mã không hợp lệ" }, { status: 400 });
  try {
    const du = await layThongTinDN(ma);
    // thieu phan nao thi cache ngan de lan sau thu lai
    const cache = du.loi ? "public, s-maxage=30" : "public, s-maxage=600, stale-while-revalidate=3600";
    return Response.json({ trangThai: "ok", ma, du }, { headers: { "Cache-Control": cache } });
  } catch (loi) {
    return Response.json({ trangThai: "loi", thongBao: thongBaoLoi(loi) }, { status: 502 });
  }
}

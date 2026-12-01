import { layKhoiNgoaiTatCa } from "@/lib/khoiNgoaiMa";
import { thongBaoLoi } from "@/lib/loiAnToan";

export const maxDuration = 30;

// Khoi ngoai rong ~10 phien gan nhat cua MOI co phieu, cho dieu kien "khoi ngoai" o /bo-loc: GET /api/khoi-ngoai-tat-ca (du lieu cong khai, cache CDN 15 phut).
export async function GET() {
  try {
    const kq = await layKhoiNgoaiTatCa();
    return Response.json({ trangThai: "ok", ...kq }, { headers: { "Cache-Control": "public, s-maxage=900, stale-while-revalidate=3600" } });
  } catch (loi) {
    return Response.json({ trangThai: "loi", thongBao: thongBaoLoi(loi) }, { status: 502, headers: { "Cache-Control": "no-store" } });
  }
}

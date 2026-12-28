import { layChiSoPhien, layPhaiSinhPhien, layChungQuyenPhien, layToanCanhPhien } from "@/lib/thiTruongPhien";
import { thongBaoLoi } from "@/lib/loiAnToan";

// So lieu phien cho trang bang gia: GET /api/phien-thi-truong?phan=chi-so | phai-sinh | chung-quyen | toan-canh (du lieu cong khai, nho 10-15 giay).
const PHAN = { "chi-so": layChiSoPhien, "phai-sinh": layPhaiSinhPhien, "chung-quyen": layChungQuyenPhien, "toan-canh": layToanCanhPhien };

export async function GET(request) {
  const phan = new URL(request.url).searchParams.get("phan") || "chi-so";
  if (!Object.hasOwn(PHAN, phan)) return Response.json({ trangThai: "loi", thongBao: "Phần không hợp lệ" }, { status: 400 });
  try {
    const du = await PHAN[phan]();
    return Response.json({ trangThai: "ok", du }, { headers: { "Cache-Control": "public, s-maxage=10, stale-while-revalidate=30" } });
  } catch (loi) {
    return Response.json({ trangThai: "loi", thongBao: thongBaoLoi(loi) }, { status: 502 });
  }
}

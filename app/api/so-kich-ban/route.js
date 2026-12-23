import { layNguoiDungTuToken } from "@/lib/nguoiDung";
import { layKichBanCuaToi, xuLyKichBan } from "@/lib/kichBanDb";
import { thongBaoLoi, LoiNguoiDung } from "@/lib/loiAnToan";

// SO KICH BAN: GET danh sach cua tai khoan dang nhap; POST { loai: "tao" | "xoa" | "baoVeMay", ... } (xem lib/kichBanDb.js).
const TEN_COOKIE = "cs_token";
export const dynamic = "force-dynamic";

const duocDung = (nd) => nd && (nd.da_duyet === true || nd.la_admin === true);

export async function GET(request) {
  const nguoiDung = await layNguoiDungTuToken(request.cookies.get(TEN_COOKIE)?.value);
  if (!duocDung(nguoiDung)) return Response.json({ danhSach: null });
  try {
    return Response.json({ danhSach: await layKichBanCuaToi(nguoiDung.id) }, { headers: { "Cache-Control": "no-store" } });
  } catch (e) {
    return Response.json({ loi: thongBaoLoi(e) }, { status: 500 });
  }
}

export async function POST(request) {
  const nguoiDung = await layNguoiDungTuToken(request.cookies.get(TEN_COOKIE)?.value);
  if (!duocDung(nguoiDung)) return Response.json({ loi: "Cần đăng nhập để dùng sổ kịch bản." }, { status: 401 });
  let body;
  try {
    body = await request.json();
  } catch {
    return Response.json({ loi: "Dữ liệu gửi lên không đúng định dạng" }, { status: 400 });
  }
  try {
    return Response.json(await xuLyKichBan(nguoiDung.id, body));
  } catch (e) {
    return Response.json({ loi: thongBaoLoi(e) }, { status: e instanceof LoiNguoiDung ? 400 : 500 });
  }
}

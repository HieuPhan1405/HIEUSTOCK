import { withDb, daoDamBangBangGia } from "@/lib/db";
import { layNguoiDungHienTai } from "@/lib/nguoiDung";
import { thongBaoLoi } from "@/lib/loiAnToan";

// GET /api/bang-gia-truc-tuyen[?sau=<capNhat>] - bang gia toan thi truong (ngay moi nhat). Chi thanh vien da duyet. Nho 5 giay trong bo nho de nhieu nguoi mo cung luc chi doc DB 1 lan.
export const dynamic = "force-dynamic";
const HAN_MS = 5000;
let nho = null; // { luc, hua }

function docMoiNhat() {
  if (nho && Date.now() - nho.luc < HAN_MS) return nho.hua;
  const hua = withDb(async (client) => {
    await daoDamBangBangGia(client);
    const { rows } = await client.query(`SELECT du_lieu, cap_nhat FROM bang_gia_ngay ORDER BY ngay DESC LIMIT 1`);
    return rows[0] ? { ...rows[0].du_lieu, capNhat: new Date(rows[0].cap_nhat).toISOString() } : null;
  });
  nho = { luc: Date.now(), hua };
  hua.catch(() => {
    nho = null;
  });
  return hua;
}

export async function GET(request) {
  const tieuDe = { "Cache-Control": "private, no-store" };
  const nguoiDung = await layNguoiDungHienTai().catch(() => null);
  if (process.env.NODE_ENV === "production" && !nguoiDung?.da_duyet && !nguoiDung?.la_admin) return Response.json({ trangThai: "khoa" }, { headers: tieuDe });
  try {
    const du = await docMoiNhat();
    if (du && new URL(request.url).searchParams.get("sau") === du.capNhat) return Response.json({ trangThai: "khong-doi" }, { headers: tieuDe });
    return Response.json({ trangThai: "ok", du }, { headers: tieuDe });
  } catch (e) {
    return Response.json({ trangThai: "loi", loi: thongBaoLoi(e) }, { status: 500, headers: tieuDe });
  }
}

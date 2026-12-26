import { withDb, daoDamBangBangGia } from "@/lib/db";
import { kiemGoiBangGia, docJsonCoTheNen } from "@/lib/bangGiaGoi";

// Nhan bang gia toan thi truong tu engine (engine/dich-vu/guiBangGia.mjs): JSON nen gzip { ngay, luc, cot, ma: [[...]], chiSo }. Ghi de 1 dong / ngay, giu 5 ngay.
const SO_NGAY_GIU = 5;

export async function POST(request) {
  const dungKey = process.env.UPLOAD_API_KEY;
  if (!dungKey || request.headers.get("x-api-key") !== dungKey) return Response.json({ loi: "API key khong dung" }, { status: 401 });
  let goi;
  try {
    goi = kiemGoiBangGia(await docJsonCoTheNen(request));
  } catch {
    goi = null;
  }
  if (!goi) return Response.json({ loi: "Goi bang gia khong hop le" }, { status: 400 });
  await withDb(async (client) => {
    await daoDamBangBangGia(client);
    await client.query(
      `INSERT INTO bang_gia_ngay (ngay, du_lieu, cap_nhat) VALUES ($1::date, $2::jsonb, now())
       ON CONFLICT (ngay) DO UPDATE SET du_lieu = EXCLUDED.du_lieu, cap_nhat = now()`,
      [goi.ngay, JSON.stringify(goi)]
    );
    await client.query(`DELETE FROM bang_gia_ngay WHERE ngay < $1::date - $2::int`, [goi.ngay, SO_NGAY_GIU]);
  });
  return Response.json({ trangThai: "ok", soMa: goi.ma.length });
}

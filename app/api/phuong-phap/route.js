import { layNguoiDungTuToken } from "@/lib/nguoiDung";
import { layLichSuGia, MA_HOP_LE, SO_NEN_TOI_DA_DAI, laChiSo, laPhaiSinh } from "@/lib/lichSuGia";
import { tenCongTy } from "@/lib/tenMa";
import { thongBaoLoi } from "@/lib/loiAnToan";
import { bonPhuongPhap, NEN_KHOI_DONG } from "@/lib/phuongPhap";
import { tinhTinHieuChoMa } from "@/engine/tinhTinHieuChoMa";

// PHUONG PHAP MO PHONG cua 1 co phieu: GET /api/phuong-phap?ma=SSI (bang "Phương pháp" o trang Bieu do, lib/phuongPhap.js).
// Ket qua co ngay mua / ban cua diem A nen CHI thanh vien da duyet xem duoc (giong /api/diem-bieu-do); khach / chua duyet chi nhan { khoa: true }.
export const dynamic = "force-dynamic";
const TEN_COOKIE = "cs_token";

export async function GET(request) {
  const ma = String(new URL(request.url).searchParams.get("ma") || "").toUpperCase();
  if (!MA_HOP_LE.test(ma)) return Response.json({ loi: "Mã không hợp lệ" }, { status: 400 });
  try {
    const nguoiDung = await layNguoiDungTuToken(request.cookies.get(TEN_COOKIE)?.value).catch(() => null);
    if (!(nguoiDung?.da_duyet || nguoiDung?.la_admin)) return Response.json({ khoa: true }, { headers: { "Cache-Control": "no-store" } });
    if (laChiSo(ma) || laPhaiSinh(ma)) return Response.json({ khoa: false, ma, khongApDung: true, ds: [] });
    const [nen, vni] = await Promise.all([layLichSuGia(ma, SO_NEN_TOI_DA_DAI), layLichSuGia("VNINDEX", SO_NEN_TOI_DA_DAI)]);
    if (nen.length <= NEN_KHOI_DONG + 20) return Response.json({ khoa: false, ma, thieuDuLieu: true, ds: [] });
    const vniTheoNgay = new Map(vni.map((b) => [b.t, b.c]));
    let cuoi = vni[0]?.c ?? 0;
    const vniClose = nen.map((b) => (cuoi = vniTheoNgay.get(b.t) ?? cuoi));
    // Cung tham so voi ban da thu lai (do rong thi truong de trung tinh): lich su dung lai co the lech vai lenh so voi tin hieu da phat.
    const { _chuoi: chuoi } = tinhTinHieuChoMa({ ma, nen, vniClose, san: tenCongTy(ma)?.san ?? "HOSE", ketQuaBreadth: { theoNganh: new Map(), trungBinh: 50 }, thamSo: { traChuoi: true, ketThucTaiTP3: false, thoatKijunSauTP2: false } });
    return Response.json({ khoa: false, ma, ds: bonPhuongPhap(nen, chuoi) }, { headers: { "Cache-Control": "private, max-age=120" } });
  } catch (e) {
    return Response.json({ loi: thongBaoLoi(e) }, { status: 502 });
  }
}

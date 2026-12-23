import { layLichSuNgayTho, gopNenTuan, gopNenThang, MA_HOP_LE } from "@/lib/lichSuGia";
import { SO_NEN_KHUNG } from "@/lib/locKyThuat";

// NEN GON NHIEU MA cho bo loc ky thuat: GET /api/nen-gon?kt=D|W|MO&ma=AAA,BBB,... (toi da 30 ma / lan).
// Tra ve { trangThai, kt, nen: { MA: { cuoi, t[], o[], h[], l[], c[], v[] } }, loi: [ma khong lay duoc] }. Gia da dieu chinh (cung nguon voi bieu do).
// Du lieu thi truong cong khai; cache o may chu phan phoi (CDN) de nhieu nguoi dung chung 1 lan tinh.
export const maxDuration = 60;

const TOI_DA_MA = 30;
const SONG_SONG = 10;
// So nen NGAY can lay de gop ra du nen moi khung (thang: toan bo lich su nguon co, tu cuoi 2012)
const SO_NEN_NGAY = { D: 520, W: 1650, MO: 3000 };
const lam = (x) => Math.round(x * 100) / 100;

async function nenMotMa(ma, kt) {
  const ngay = await layLichSuNgayTho(ma, SO_NEN_NGAY[kt]);
  if (!ngay.length) throw new Error("trống");
  const gop = kt === "W" ? gopNenTuan(ngay) : kt === "MO" ? gopNenThang(ngay) : ngay;
  const ds = gop.slice(-SO_NEN_KHUNG[kt]);
  return {
    cuoi: ngay[ngay.length - 1].t,
    t: ds.map((b) => b.t),
    o: ds.map((b) => lam(b.o)),
    h: ds.map((b) => lam(b.h)),
    l: ds.map((b) => lam(b.l)),
    c: ds.map((b) => lam(b.c)),
    v: ds.map((b) => Math.round(b.v)),
  };
}

export async function GET(request) {
  const { searchParams } = new URL(request.url);
  const kt = searchParams.get("kt");
  if (!Object.hasOwn(SO_NEN_NGAY, kt)) return Response.json({ trangThai: "loi", thongBao: "Khung thời gian không hợp lệ" }, { status: 400 });
  const dsMa = [...new Set(String(searchParams.get("ma") || "").toUpperCase().split(",").filter((m) => MA_HOP_LE.test(m)))].slice(0, TOI_DA_MA);
  if (!dsMa.length) return Response.json({ trangThai: "loi", thongBao: "Thiếu danh sách mã" }, { status: 400 });

  const nen = {};
  const loi = [];
  let i = 0;
  const lamViec = async () => {
    while (i < dsMa.length) {
      const ma = dsMa[i++];
      try {
        nen[ma] = await nenMotMa(ma, kt);
      } catch {
        loi.push(ma);
      }
    }
  };
  await Promise.all(Array.from({ length: SONG_SONG }, lamViec));

  // Co ma loi (nguon gia chap chon) thi chi cache ngan de lan sau lay lai duoc.
  const cache = loi.length ? "public, s-maxage=60" : "public, s-maxage=1800, stale-while-revalidate=21600";
  return Response.json({ trangThai: "ok", kt, nen, loi }, { headers: { "Cache-Control": cache } });
}

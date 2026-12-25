// LOAI BIEU DO (25/12/2026): cac kieu ve gia cho components/BieuDoKyThuat.js. Chi doi CACH VE; moi chi bao, tin hieu, canh bao van tinh tren gia that.
export const LOAI_BIEU_DO = [
  { khoa: "nen", nhan: "Nến" },
  { khoa: "rong", nhan: "Nến rỗng" },
  { khoa: "ha", nhan: "Heikin Ashi" },
  { khoa: "thanh", nhan: "Thanh (OHLC)" },
  { khoa: "duong", nhan: "Đường" },
  { khoa: "vung", nhan: "Vùng" },
];
export const KHOA_LOAI_BIEU_DO = "cs-loai-bieu-do";
// Kieu khong ve than nen: nen that van nam trong bieu do (trong suot) de cac mui ten tin hieu va hinh ve bam dung vi tri.
export const AN_THAN_NEN = new Set(["thanh", "duong", "vung"]);

// Heikin Ashi: dong = TB (mo, cao, thap, dong); mo = TB (mo, dong) HA cua nen truoc. Chi dung du lieu toi nen dang xet.
export function heikinAshi(nen) {
  let moTruoc = null;
  let dongTruoc = null;
  return nen.map((b) => {
    const close = (b.o + b.h + b.l + b.c) / 4;
    const open = moTruoc == null ? (b.o + b.c) / 2 : (moTruoc + dongTruoc) / 2;
    moTruoc = open;
    dongTruoc = close;
    return { time: b.t, open, high: Math.max(b.h, open, close), low: Math.min(b.l, open, close), close };
  });
}

// Chi so nen cao nhat / thap nhat trong khung nhin [tu, den] (chi so logic cua thu vien, co the le / nam ngoai du lieu).
export function dinhDayKhungNhin(nen, tu, den) {
  const a = Math.max(0, Math.ceil(tu));
  const b = Math.min(nen.length - 1, Math.floor(den));
  if (b <= a) return null;
  let cao = a;
  let thap = a;
  for (let i = a + 1; i <= b; i++) {
    if (nen[i].h > nen[cao].h) cao = i;
    if (nen[i].l < nen[thap].l) thap = i;
  }
  return { cao, thap };
}

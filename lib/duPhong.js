// DU PHONG VAI NEN TOI cho bieu do ky thuat (21/12/2026), tinh tu CHINH chuoi nen dang xem. O MOI buoc h lay moi doan qua khu dai h nen,
// quy theo do bien dong 20 nen roi nhan lai do bien dong hien tai:
//  - 2 kich ban: trung vi cua cac doan DA TANG va trung vi cua cac doan DA GIAM ("neu tang / neu giam thi toi nen do thuong o dau");
//  - vung mo: phan vi 10% - 90% cua moi doan.
// Gia tri o buoc h chi phu thuoc cac buoc <= h, nen duong ve 5 nen la doan dau cua duong 10 / 20 / 30 nen.
// Hai duong kich ban khong duoc quay dau (tang chi di len, giam chi di xuong): lech nguoc la do nhieu lay mau.
// DA BO cach chon doan "co hinh dang giong": doi nut 5 / 10 la doi ca nhom doan (hai duong ve khac nhau, co luc xa hon ma giam it hon)
// va muc dich con lech thuc te nhieu hon (ngay 10 nen: 3,97% so voi 3,86%).
// Kiem dinh 389 ma: vung mo chua gia that 79-81% o khung ngay (5-60 nen) va khung phut / gio (10 nen), dung nhu ghi "8/10".
// Khung TUAN it du lieu hon: 5 nen 78%, 10 nen 76%, 20 nen 75%, 30 nen 72% -> ghi "7/10" tu 20 nen (xem tiLeVungDuPhong).
// HUONG thi KHONG du doan duoc: % ghi tren bieu do la ti le tang / giam THAT do tren qua khu (TI_LE).

export const SO_NEN_DU_PHONG = 10;
export const LUA_CHON_SO_NEN = [5, 10, 20, 30];
const CUA_SO = 20; // so nen de do do bien dong
const TOI_THIEU_DOAN = 150; // it doan qua khu hon thi khong ve (bieu do tuan co ~228 nen)

const phanVi = (a, p) => (a.length ? a[Math.round(p * (a.length - 1))] : null);

// Ti le "gia that nam trong vung mo" ghi tren nhan, theo ket qua kiem dinh.
export const tiLeVungDuPhong = (khung, soNen) => (khung === "W" && soNen >= 20 ? "7/10" : "8/10");

// [% tang, % giam] that sau soNen nen (phan con lai dung gia): ngay 389 ma 2019-2026, tuan 2013-2026.
// Khung phut / gio chi co vai ngay den hon 1 nam du lieu, ti le lech theo xu huong dang dien ra -> khong ghi (null).
const TI_LE = {
  D: { 5: [47, 48], 10: [48, 49], 20: [49, 48], 30: [51, 48] },
  W: { 5: [50, 48], 10: [51, 48], 20: [51, 48], 30: [53, 47] },
};
export const tiLeKichBan = (khung, soNen) => TI_LE[khung]?.[soNen] ?? null;

// closes: mang gia dong cua (cu -> moi). Tra ve { duong: [{ h, thap, cao, tang, giam }] } (gia, cung don vi voi closes; tang / giam = null neu khong co doan nao) hoac null.
export function duPhong(closes, soNen = SO_NEN_DU_PHONG) {
  const c = closes;
  const n = c.length;
  if (n < CUA_SO + soNen + TOI_THIEU_DOAN || c.some((x) => !(x > 0))) return null;
  const r = c.map((x, i) => (i ? Math.log(x / c[i - 1]) : 0));
  const sd = (i) => {
    let s = 0;
    for (let k = i - CUA_SO + 1; k <= i; k++) s += r[k] * r[k];
    return Math.sqrt(s / CUA_SO);
  };
  const cuoi = n - 1;
  const sdNay = sd(cuoi);
  if (!(sdNay > 0.001)) return null;

  const doan = []; // diem bat dau cac doan qua khu + do bien dong tai do
  for (let j = CUA_SO + 1; j < cuoi; j++) {
    const v = sd(j);
    if (v > 0.001) doan.push({ j, v });
  }
  if (doan.filter((d) => d.j + soNen <= cuoi).length < TOI_THIEU_DOAN) return null;

  const gia = (x) => (x == null ? null : c[cuoi] * Math.exp(x * sdNay));
  const duong = [];
  let tang = null, giam = null; // muc xa nhat toi buoc hien tai
  const xaHon = (cu, moi, chon) => (moi == null ? cu : cu == null ? moi : chon(cu, moi));
  for (let h = 1; h <= soNen; h++) {
    const loi = doan.filter((d) => d.j + h <= cuoi).map((d) => Math.log(c[d.j + h] / c[d.j]) / d.v).sort((a, b) => a - b);
    // dung gia (loi = 0) khong tinh vao kich ban nao
    tang = xaHon(tang, phanVi(loi.filter((x) => x > 0), 0.5), Math.max);
    giam = xaHon(giam, phanVi(loi.filter((x) => x < 0), 0.5), Math.min);
    duong.push({ h, thap: gia(phanVi(loi, 0.1)), cao: gia(phanVi(loi, 0.9)), tang: gia(tang), giam: gia(giam) });
  }
  return { duong };
}

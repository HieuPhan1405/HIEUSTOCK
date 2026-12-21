// DU PHONG VAI NEN TOI cho bieu do ky thuat (21/12/2026), tinh tu CHINH chuoi nen dang xem:
//  - duong giua: trung vi cua SO_DOAN_GIONG doan qua khu co hinh dang 20 nen giong 20 nen gan nhat;
//  - vung mo: phan vi 10% - 90% cua MOI doan qua khu, quy theo do bien dong 20 nen roi nhan lai do bien dong hien tai.
// Kiem dinh 389 ma: vung mo chua gia that 79-81% o khung ngay (5-60 nen) va khung phut / gio (10 nen), dung nhu ghi "8/10".
// Khung TUAN it du lieu hon: 5 nen 78%, 10 nen 76%, 20 nen 75%, 30 nen 72% -> ghi "7/10" tu 20 nen (xem tiLeVungDuPhong).
// HUONG cua duong giua thi KHONG du doan duoc: dung huong 52% (chi tim trong chinh ma), 50% (tim ca thi truong) - nhu tung dong xu.

export const SO_NEN_DU_PHONG = 10;
export const LUA_CHON_SO_NEN = [5, 10, 20, 30];
const CUA_SO = 20; // so nen de so hinh dang va do do bien dong
const SO_DOAN_GIONG = 30;
const TOI_THIEU_DOAN = 150; // it doan qua khu hon thi khong ve (bieu do tuan co ~228 nen)

const phanVi = (a, p) => a[Math.round(p * (a.length - 1))];

// Ti le "gia that nam trong vung mo" ghi tren nhan, theo ket qua kiem dinh.
export const tiLeVungDuPhong = (khung, soNen) => (khung === "W" && soNen >= 20 ? "7/10" : "8/10");

// closes: mang gia dong cua (cu -> moi). Tra ve { duong: [{ h, giua, thap, cao }], tiLeTang, soDoan } (gia, cung don vi voi closes) hoac null.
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
  const hinh = (i, v) => {
    let t = 0;
    return r.slice(i - CUA_SO + 1, i + 1).map((x) => (t += x / v));
  };
  const cuoi = n - 1;
  const sdNay = sd(cuoi);
  if (!(sdNay > 0.001)) return null;
  const hinhNay = hinh(cuoi, sdNay);

  const doan = []; // moi doan qua khu da biet du soNen nen sau do
  for (let j = CUA_SO + 1; j + soNen <= cuoi; j++) {
    const v = sd(j);
    if (!(v > 0.001)) continue;
    const xa = hinh(j, v).reduce((s, x, k) => s + (x - hinhNay[k]) ** 2, 0);
    doan.push({ j, v, xa });
  }
  if (doan.length < TOI_THIEU_DOAN) return null;
  const giong = [...doan].sort((a, b) => a.xa - b.xa).slice(0, SO_DOAN_GIONG);

  const loi = (ds, h) => ds.map((d) => Math.log(c[d.j + h] / c[d.j]) / d.v).sort((a, b) => a - b);
  const gia = (x) => c[cuoi] * Math.exp(x * sdNay);
  const duong = [];
  for (let h = 1; h <= soNen; h++) {
    const tatCa = loi(doan, h);
    duong.push({ h, giua: gia(phanVi(loi(giong, h), 0.5)), thap: gia(phanVi(tatCa, 0.1)), cao: gia(phanVi(tatCa, 0.9)) });
  }
  const sau = loi(giong, soNen);
  return { duong, tiLeTang: sau.filter((x) => x > 0).length / sau.length, soDoan: giong.length };
}

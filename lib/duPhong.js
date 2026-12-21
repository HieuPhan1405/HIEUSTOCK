// DU PHONG VAI NEN TOI cho bieu do ky thuat (21/12/2026), tinh tu CHINH chuoi nen dang xem:
//  - 2 kich ban: trung vi cua SO_DOAN_GIONG doan qua khu giong 20 nen gan nhat DA TANG, va cua SO_DOAN_GIONG doan DA GIAM;
//  - vung mo: phan vi 10% - 90% cua MOI doan qua khu, quy theo do bien dong 20 nen roi nhan lai do bien dong hien tai.
// Kiem dinh 389 ma: vung mo chua gia that 79-81% o khung ngay (5-60 nen) va khung phut / gio (10 nen), dung nhu ghi "8/10".
// Khung TUAN it du lieu hon: 5 nen 78%, 10 nen 76%, 20 nen 75%, 30 nen 72% -> ghi "7/10" tu 20 nen (xem tiLeVungDuPhong).
// HUONG thi KHONG du doan duoc: ti le "doan giong da tang" 65% hay 35% thi gia that van tang khoang 45-50%. Vi vay % ghi tren bieu do
// la ti le THAT do tren qua khu (TI_LE), khong phai ti le doan giong. Muc dich tung kich ban thi sat thuc te (ngay 10 nen: tang that +4,1%
// / ve +4,3%; giam that -3,5% / ve -3,6%).

export const SO_NEN_DU_PHONG = 10;
export const LUA_CHON_SO_NEN = [5, 10, 20, 30];
const CUA_SO = 20; // so nen de so hinh dang va do do bien dong
const SO_DOAN_GIONG = 60; // moi kich ban; 30 thi muc dich doi khi nhay: gia cuoi doi 0,3% lam 2% truong hop xe dich hon 1 diem %
const TOI_THIEU_DOAN = 150; // it doan qua khu hon thi khong ve (bieu do tuan co ~228 nen)

const phanVi = (a, p) => a[Math.round(p * (a.length - 1))];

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
  // chia theo ket cuc tai dung soNen (dung gia thi khong tinh vao kich ban nao)
  const tang = [], giam = [];
  for (const d of [...doan].sort((a, b) => a.xa - b.xa)) {
    const lech = c[d.j + soNen] - c[d.j];
    const nhom = lech > 0 ? tang : lech < 0 ? giam : null;
    if (nhom && nhom.length < SO_DOAN_GIONG) nhom.push(d);
    if (tang.length === SO_DOAN_GIONG && giam.length === SO_DOAN_GIONG) break;
  }

  const loi = (ds, h) => ds.map((d) => Math.log(c[d.j + h] / c[d.j]) / d.v).sort((a, b) => a - b);
  const gia = (x) => c[cuoi] * Math.exp(x * sdNay);
  const giua = (ds, h) => (ds.length ? gia(phanVi(loi(ds, h), 0.5)) : null);
  const duong = [];
  for (let h = 1; h <= soNen; h++) {
    const tatCa = loi(doan, h);
    duong.push({ h, thap: gia(phanVi(tatCa, 0.1)), cao: gia(phanVi(tatCa, 0.9)), tang: giua(tang, h), giam: giua(giam, h) });
  }
  return { duong };
}

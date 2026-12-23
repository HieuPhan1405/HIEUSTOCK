// DOI CHUNG DI NGAU NHIEN cho cac kiem dinh Wyckoff (23/12/2026): tu nen T, dung nhieu duong gia ngau nhien co cung do bien dong (da BO xu huong)
// roi phan loai y het quy tac cua lib/wyckoff.js (thoatVung). Ti le that tru ti le ngau nhien = phan thong tin THEM ngoai hinh hoc (vi tri, do rong, do bien dong).
export const SO_DUONG = 200;

// sinh so ngau nhien co hat giong (chay lai ra dung ket qua)
export function mulberry(a) {
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// bien dong ngay cua 250 phien truoc nen T: [ti le dong cua da bo xu huong, cao / dong, thap / dong]
export function khoBienDong(b, T) {
  const tu = Math.max(1, T - 249);
  const r = [];
  for (let k = tu; k <= T; k++) r.push(Math.log(b[k].c / b[k - 1].c));
  const tb = r.reduce((s, x) => s + x, 0) / r.length;
  return r.map((x, i) => {
    const n = b[tu + i];
    return [Math.exp(x - tb), n.h / n.c, n.l / n.c];
  });
}

// gia dang TRONG vung: thoat huong nao truoc trong `soPhien` (cung quy tac thoatVung: 5 phien lien dong ngoai bien, hoac dong vuot xa)
export function moPhongTrong(kho, c0, lo, hi, rnd, soPhien = 60) {
  const w = hi - lo;
  const dem = { len: 0, ngang: 0, xuong: 0 };
  for (let s = 0; s < SO_DUONG; s++) {
    let c = c0, tren = 0, duoi = 0, ra = "ngang";
    for (let i = 0; i < soPhien; i++) {
      c *= kho[(rnd() * kho.length) | 0][0];
      tren = c > hi ? tren + 1 : 0;
      duoi = c < lo ? duoi + 1 : 0;
      if (tren >= 5 || c > hi + 0.35 * w) { ra = "len"; break; }
      if (duoi >= 5 || c < lo - 0.25 * w) { ra = "xuong"; break; }
    }
    dem[ra]++;
  }
  return { len: dem.len / SO_DUONG, ngang: dem.ngang / SO_DUONG, xuong: dem.xuong / SO_DUONG };
}

// VUA thoat vung: cham dich (ke ca rau nen) / dong cua di het sang dau kia / chua toi dau, trong 120 phien
export function moPhongSau(kho, c0, lo, hi, len, dich, rnd) {
  const dem = { toi: 0, lung: 0, gia: 0 };
  for (let s = 0; s < SO_DUONG; s++) {
    let c = c0, ra = "lung";
    for (let i = 0; i < 120; i++) {
      const [r, cao, thap] = kho[(rnd() * kho.length) | 0];
      c *= r;
      if (len ? c * cao >= dich : c * thap <= dich) { ra = "toi"; break; }
      if (len ? c < lo : c > hi) { ra = "gia"; break; }
    }
    dem[ra]++;
  }
  return { toi: dem.toi / SO_DUONG, lung: dem.lung / SO_DUONG, gia: dem.gia / SO_DUONG };
}

// UOC TINH cho ma khong co bang dem (chi so): 2.000 duong (10 lan chay), hat giong co dinh de so khong nhay moi lan ve; lam tron cho cong du 100.
// Voi co phieu, cach tinh nay lech so dem thuc trung vi 4-5 diem phan tram (kiem 23/12/2026); voi chi so chua kiem rieng duoc vi qua it vung.
export function uocBienDong(nen, T, c, lo, hi) {
  const kho = khoBienDong(nen, T), rnd = mulberry(1);
  const tong = { len: 0, ngang: 0, xuong: 0 };
  for (let k = 0; k < 10; k++) {
    const r = moPhongTrong(kho, c, lo, hi, rnd, 60);
    for (const x in tong) tong[x] += r[x] * 10;
  }
  const ra = { len: Math.round(tong.len), ngang: Math.round(tong.ngang), xuong: Math.round(tong.xuong) };
  const lon = Object.keys(ra).reduce((a, b) => (ra[b] > ra[a] ? b : a));
  ra[lon] += 100 - ra.len - ra.ngang - ra.xuong;
  return ra;
}

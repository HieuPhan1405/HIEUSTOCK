// VUNG CAU GOC NHIP TANG (23/12/2026) - cach chon "vung canh sau khi giam" cua Duc Trong (video VNINDEX, GAS, MWG): day ma nhip tang tu do
// DONG CUA VUOT dinh truoc; khi gia quay ve LAN DAU thi canh. Vung = [day, day + ATR14 tai day]. Ham THUAN, khong nhin truoc.
// KIEM DINH engine/dich-vu/nghienCuuVungCauGoc.mjs (~390 ma, 2013-2026): bat truoc 2 ATR 54-55% (2013-2021) va 43-45% (2022-2026), vach bat ky 55% va 46%
// => KHONG hon vach bat ky. Chi dung de gom ma vao danh sach theo doi. Test: engine/test/vungCauGoc.test.mjs.

export const CHO_TOI_DA = 250; // vung pha dinh qua lau ma gia chua ve thi bo (dung mau da kiem)
const DANG_GHE = 20; // lan ve dau tien trong 20 phien gan nhat van tinh la "dang ghe vung"

export function atr14(b) {
  const a = new Array(b.length).fill(0);
  let s = 0;
  for (let i = 1; i < b.length; i++) {
    const tr = Math.max(b[i].h - b[i].l, Math.abs(b[i].h - b[i - 1].c), Math.abs(b[i].l - b[i - 1].c));
    s = i <= 14 ? s + tr / 14 : (s * 13 + tr) / 14;
    a[i] = s;
  }
  return a;
}

// moi day swing da pha dinh truoc do: [{ iL: nen day, L: gia day, H: dinh bi vuot, iB: phien dong cua vuot }]. nguong = bien do dao chieu (0.1 = 10%).
export function vungCauGoc(b, nguong) {
  const ra = [];
  let huong = 0, iCuc = 0, dinhTruoc = null;
  const cho = []; // day da xac nhan, cho pha dinh
  for (let i = 1; i < b.length; i++) {
    if (huong >= 0) {
      if (b[i].h > b[iCuc].h) iCuc = i;
      else if (b[i].l <= b[iCuc].h * (1 - nguong)) { dinhTruoc = b[iCuc].h; huong = -1; iCuc = i; }
    } else if (b[i].l < b[iCuc].l) iCuc = i;
    else if (b[i].h >= b[iCuc].l * (1 + nguong)) {
      if (dinhTruoc != null) cho.push({ iL: iCuc, L: b[iCuc].l, H: dinhTruoc });
      huong = 1; iCuc = i;
    }
    for (let k = cho.length - 1; k >= 0; k--) {
      if (b[i].c < cho[k].L) cho.splice(k, 1);
      else if (b[i].c > cho[k].H) { ra.push({ ...cho[k], iB: i }); cho.splice(k, 1); }
    }
  }
  return ra;
}

// lan dau gia tu TREN cham muc Z sau phien iB; -1 = chua cham
export function chamDau(b, iB, Z, cho = CHO_TOI_DA) {
  if (b[iB].l <= Z) {
    // con dang o sat muc: doi gia roi han len tren truoc
    let j = iB;
    while (j < b.length && b[j].l <= Z * 1.03) j++;
    iB = j;
  }
  for (let i = iB + 1; i < Math.min(b.length, iB + cho); i++) if (b[i].l <= Z) return i;
  return -1;
}

// DOI XUNG: VUNG CUNG GOC NHIP GIAM = dinh swing ma nhip giam tu do DONG CUA THUNG day truoc. [{ iH: nen dinh, H: gia dinh, L: day bi thung, iB: phien dong cua thung }]
export function vungCungGoc(b, nguong) {
  const ra = [];
  let huong = 0, iCuc = 0, dayTruoc = null;
  const cho = [];
  for (let i = 1; i < b.length; i++) {
    if (huong <= 0) {
      if (b[i].l < b[iCuc].l) iCuc = i;
      else if (b[i].h >= b[iCuc].l * (1 + nguong)) { dayTruoc = b[iCuc].l; huong = 1; iCuc = i; }
    } else if (b[i].h > b[iCuc].h) iCuc = i;
    else if (b[i].l <= b[iCuc].h * (1 - nguong)) {
      if (dayTruoc != null) cho.push({ iH: iCuc, H: b[iCuc].h, L: dayTruoc });
      huong = -1; iCuc = i;
    }
    for (let k = cho.length - 1; k >= 0; k--) {
      if (b[i].c > cho[k].H) cho.splice(k, 1);
      else if (b[i].c < cho[k].L) { ra.push({ ...cho[k], iB: i }); cho.splice(k, 1); }
    }
  }
  return ra;
}

// lan dau gia tu DUOI cham muc Z sau phien iB
export function chamDauCung(b, iB, Z, cho = CHO_TOI_DA) {
  if (b[iB].h >= Z) {
    let j = iB;
    while (j < b.length && b[j].h >= Z * 0.97) j++;
    iB = j;
  }
  for (let i = iB + 1; i < Math.min(b.length, iB + cho); i++) if (b[i].h >= Z) return i;
  return -1;
}

// So lan gia quay ve vung sau phien iB (moi lan cach nhau boi mot lan roi xa hon 3%).
function soLanVe(b, iB, lo, hi, cau) {
  let ngoai = false, so = 0;
  for (let i = iB; i < b.length; i++) {
    if (cau ? b[i].l > hi * 1.03 : b[i].h < lo * 0.97) ngoai = true;
    else if (ngoai && (cau ? b[i].l <= hi : b[i].h >= lo)) { so++; ngoai = false; }
  }
  return so;
}

// CAC VUNG GOC CON HIEU LUC tai nen cuoi, de ve len bieu do: cau goc o duoi / quanh gia, cung goc o tren / quanh gia; toi da `soVung` moi phia, gan gia nhat,
// bo vung chong len vung gan hon. Con hieu luc = chua phien nao dong cua xuyen qua (cau: duoi day; cung: tren dinh).
export function vungGocConHieuLuc(b, nguong = 0.1, soVung = 2) {
  if (!Array.isArray(b) || b.length < 60) return { cau: [], cung: [] };
  const T = b.length - 1, c = b[T].c, a = atr14(b);
  const con = (z, cau) => {
    for (let i = z.iB; i <= T; i++) if (cau ? b[i].c < z.lo : b[i].c > z.hi) return false;
    return true;
  };
  const chon = (ds, cau) => {
    const ra = [];
    for (const z of ds.filter((z) => z.lo > 0 && a[z.i] > 0 && con(z, cau) && (cau ? z.lo <= c : z.hi >= c)).sort((p, q) => (cau ? q.hi - p.hi : p.lo - q.lo))) {
      if (ra.some((x) => z.lo <= x.hi && z.hi >= x.lo)) continue;
      ra.push({ ...z, lanVe: soLanVe(b, z.iB, z.lo, z.hi, cau) });
      if (ra.length >= soVung) break;
    }
    return ra;
  };
  return {
    cau: chon(vungCauGoc(b, nguong).map((v) => ({ i: v.iL, iB: v.iB, lo: v.L, hi: v.L + a[v.iL] })), true),
    cung: chon(vungCungGoc(b, nguong).map((v) => ({ i: v.iH, iB: v.iB, lo: v.H - a[v.iH], hi: v.H })), false),
  };
}

// vung cao nhat (gan gia nhat) con dung duoc tai nen cuoi: chua phien nao dong cua duoi day, va chua ghe hoac moi ghe lan dau. Khong co -> null.
export function vungCauDangCanh(b, nguong) {
  const T = b.length - 1;
  const a = atr14(b);
  let chon = null;
  for (const v of vungCauGoc(b, nguong)) {
    if (T - v.iB >= CHO_TOI_DA) continue;
    const Z = v.L + a[v.iL];
    if (chon && Z <= chon.Z) continue;
    let gay = false;
    for (let i = v.iB; i <= T && !gay; i++) gay = b[i].c < v.L;
    if (gay) continue;
    const cham = chamDau(b, v.iB, Z);
    if (cham >= 0 && T - cham >= DANG_GHE) continue; // da ve mot lan truoc day
    chon = { ...v, Z, cham };
  }
  if (!chon) return null;
  let dinh = 0;
  for (let i = chon.iB; i <= T; i++) dinh = Math.max(dinh, b[i].h);
  return { ...chon, giamTuDinh: 1 - b[T].c / dinh };
}

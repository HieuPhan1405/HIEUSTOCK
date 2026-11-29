// TU VE 3 TRONG 1 cho bieu do co phieu (29/11/2026): DUONG XU HUONG + HO TRO / KHANG CU "doi vai" + FIBONACCI HAI CHIEU co xac suat cham.
// Ban JS cua engine/dich-vu/{fibo2Chieu, trendline2Chieu, htkc_co_phieu, veBaTrongMot}.py - kiem thu engine/test/tuVe3TrongMot.test.mjs so TUNG SO voi ban Python.
// KHONG VE LAI: dinh / day chi duoc dung sau khi nen xac nhan da dong.
// KET QUA KIEM DINH (co phieu khung ngay) - phai giu khi hien len web:
//  - Cham duong xu huong khong bat tot hon vach bua; PHA duong xu huong GIAM thi 10 phien sau KEM trung binh thi truong cung thang 0,67% (ca 2 giai doan).
//  - Doi vai (dinh cu da vuot / day cu da thung) chi hon vach bua mot it (bat 50,0% so voi 48,3%): vung quan sat, khong phai tin hieu.
//  - Ty le Fibonacci khong co gi dac biet (xac suat di toi gan bang buoc ngau nhien); so % hien thi la tan suat CHAM theo khoang cach + trang thai song.
import { BANG_CHAM, KHOANG_CACH_ATR } from "./fiboXacSuatBang.js";

export const HE_SO_SONG = 3; // dinh / day duoc xac nhan khi gia DONG CUA dao chieu >= 3 x ATR14 (bang xac suat do o muc nay)
export const MUC_HOI = [0.382, 0.5, 0.618, 0.786, 1, 1.272, 1.618];
export const MUC_MO_RONG = [0, 0.272, 0.618, 1];
export const SO_MUC_MOI_CHIEU = 6;
export const TEN_TRANG_THAI = [
  "Sau sóng tăng, đang điều chỉnh",
  "Sau sóng giảm, đang hồi",
  "Sóng đang chạy xuống (chưa xác nhận đáy)",
  "Sóng đang chạy lên (chưa xác nhận đỉnh)",
];
export const NEN_TOI_THIEU = 60;

export function atrRma(high, low, close, n = 14) {
  const ra = new Array(close.length);
  let e = 0;
  for (let i = 0; i < close.length; i++) {
    const truoc = i > 0 ? close[i - 1] : close[0];
    const tr = Math.max(high[i] - low[i], Math.abs(high[i] - truoc), Math.abs(low[i] - truoc));
    e = i === 0 ? tr : e + (tr - e) / n;
    ra[i] = e;
  }
  return ra;
}

// chi so cua gia tri nho nhat / lon nhat DAU TIEN trong [tu, den)
function viTriNho(a, tu, den) {
  let k = tu;
  for (let i = tu + 1; i < den; i++) if (a[i] < a[k]) k = i;
  return k;
}
function viTriLon(a, tu, den) {
  let k = tu;
  for (let i = tu + 1; i < den; i++) if (a[i] > a[k]) k = i;
  return k;
}

// -> [{ xacNhan, i, gia, loai: 1 dinh | -1 day }]
export function zigzag(high, low, close, heSo = HE_SO_SONG, boDau = 20) {
  const atr = atrRma(high, low, close);
  const ra = [];
  let huong = 0, hi = boDau, lo = boDau;
  for (let t = boDau + 1; t < close.length; t++) {
    if (huong >= 0 && high[t] > high[hi]) hi = t;
    if (huong <= 0 && low[t] < low[lo]) lo = t;
    if (huong >= 0 && hi < t && close[t] <= high[hi] - heSo * atr[t]) {
      ra.push({ xacNhan: t, i: hi, gia: high[hi], loai: 1 });
      huong = -1;
      lo = viTriNho(low, hi + 1, t + 1);
    } else if (huong <= 0 && lo < t && close[t] >= low[lo] + heSo * atr[t]) {
      ra.push({ xacNhan: t, i: lo, gia: low[lo], loai: -1 });
      huong = 1;
      hi = viTriLon(high, lo + 1, t + 1);
    }
  }
  return ra;
}

// day pivot: thap hon HAN k nen truoc va khong cao hon k nen sau
function pivotThap(low, k) {
  const ra = [];
  for (let i = k; i < low.length - k; i++) {
    let dung = true;
    for (let j = i - k; j < i && dung; j++) if (!(low[i] < low[j])) dung = false;
    for (let j = i + 1; j <= i + k && dung; j++) if (!(low[i] <= low[j])) dung = false;
    if (dung) ra.push(i);
  }
  return ra;
}

// ---------------- DUONG XU HUONG ----------------
const TL = { k: 5, soPivot: 6, ngan: 10, dai: 150, sai: 0.25 };
const giaTren = (d, t) => d.y1 + ((d.y2 - d.y1) / (d.x2 - d.x1)) * (t - d.x1);

// duong TANG tren chuoi (low, close); duong giam = lat nguoc gia
function duongTang(low, close, atr) {
  const n = close.length;
  const laPivot = new Set(pivotThap(low, TL.k));
  let pv = [], dang = null;
  const lichSu = [];
  const ketThuc = (i, vi) => {
    const c = lichSu[lichSu.length - 1];
    if (c && c.het == null) Object.assign(c, { het: i, lyDo: vi });
  };
  const vach = new Array(n).fill(null);
  const gay = [];
  for (let i = 0; i < n; i++) {
    if (dang) {
      if (close[i] < giaTren(dang, i) - TL.sai * atr[i]) {
        gay.push(i);
        dang = null;
        ketThuc(i, "gay");
      } else if (i - dang.x1 > TL.dai) {
        dang = null;
        ketThuc(i, "hetHan");
      }
    }
    const p = i - TL.k;
    if (p >= 0 && laPivot.has(p)) {
      pv.push(p);
      pv = pv.slice(-TL.soPivot);
      let tot = null;
      for (const q of pv.slice(0, -1)) {
        const dai = p - q;
        if (!(low[p] > low[q] && dai >= TL.ngan && dai <= TL.dai)) continue;
        const d = { x1: q, y1: low[q], x2: p, y2: low[p] };
        let hopLe = true;
        for (let x = q; x <= i && hopLe; x++) if (close[x] < giaTren(d, x) - TL.sai * atr[x]) hopLe = false;
        if (!hopLe) continue;
        let cham = 0;
        for (const x of pv) if (x >= q && Math.abs(low[x] - giaTren(d, x)) <= TL.sai * atr[x]) cham++;
        if (!tot || cham > tot.cham || (cham === tot.cham && dai > tot.dai)) tot = { d, cham, dai };
      }
      if (tot) {
        ketThuc(i, "thay");
        dang = tot.d;
        lichSu.push({ lap: i, ...tot.d, cham: tot.cham, het: null, lyDo: null });
      }
    }
    if (dang && i + 1 < n) vach[i + 1] = giaTren(dang, i + 1);
  }
  return { vach, gay, lichSu };
}

// -> { vach[t], gay: [chi so nen lam gay], dangCo: duong con hieu luc | null, daGay: [duong da gay] } voi gia THAT (khong lat)
export function duongXuHuong(high, low, close, huong) {
  const atr = atrRma(high, low, close);
  const lat = (a) => a.map((v) => -v);
  const r = huong > 0 ? duongTang(low, close, atr) : duongTang(lat(high), lat(close), atr);
  const that = (v) => (v == null ? null : huong * v);
  const doi = (d) => ({ lap: d.lap, x1: d.x1, y1: that(d.y1), x2: d.x2, y2: that(d.y2), cham: d.cham, het: d.het, lyDo: d.lyDo });
  const ds = r.lichSu.map(doi);
  const cuoi = ds[ds.length - 1];
  return { vach: r.vach.map(that), gay: r.gay, lichSu: ds, dangCo: cuoi && cuoi.het == null ? cuoi : null, daGay: ds.filter((d) => d.lyDo === "gay") };
}
export const giaDuong = giaTren;

// ---------------- HO TRO / KHANG CU: DOI VAI ----------------
// -> { dinh: mang dai n + 1, day: mang dai n + 1 } ; phan tu t = muc dang co hieu luc o phien t (chi dung du lieu toi phien t-1); phan tu n = muc cho phien KE TIEP.
export function vachDoiVai(high, low, close, { k = 10, hieuLuc = 120 } = {}) {
  const n = close.length;
  const lat = high.map((v) => -v);
  const day = new Set(pivotThap(low, k));
  const dinh = new Set(pivotThap(lat, k));
  const raDinh = new Array(n + 1).fill(null);
  const raDay = new Array(n + 1).fill(null);
  let dayCho = null, dinhCho = null, vDinh = null, vDay = null, tDinh = 0, tDay = 0;
  for (let t = 1; t <= n; t++) {
    const p = t - 1 - k;
    if (p >= 0) {
      if (day.has(p)) dayCho = low[p];
      if (dinh.has(p)) dinhCho = high[p];
    }
    if (dayCho != null && close[t - 1] < dayCho) {
      vDay = dayCho;
      tDay = t;
      dayCho = null;
    }
    if (dinhCho != null && close[t - 1] > dinhCho) {
      vDinh = dinhCho;
      tDinh = t;
      dinhCho = null;
    }
    if (t - tDinh > hieuLuc) vDinh = null;
    if (t - tDay > hieuLuc) vDay = null;
    raDinh[t] = vDinh;
    raDay[t] = vDay;
  }
  return { dinh: raDinh, day: raDay };
}

// ---------------- FIBONACCI HAI CHIEU ----------------
export function xacSuatCham(trangThai, soPhien, chieu, khoangCachAtr) {
  const v = BANG_CHAM[String(trangThai)]?.[String(soPhien)]?.[chieu > 0 ? "len" : "xuong"];
  if (!v || !(khoangCachAtr >= 0)) return null;
  const x = [0, ...KHOANG_CACH_ATR], y = [100, ...v];
  if (khoangCachAtr >= x[x.length - 1]) return y[y.length - 1];
  let i = 1;
  while (khoangCachAtr > x[i]) i++;
  return y[i - 1] + ((y[i] - y[i - 1]) * (khoangCachAtr - x[i - 1])) / (x[i] - x[i - 1]);
}

const soMuc = (v) => String(v).replace(".", ",");

// -> null neu chua du du lieu; nguoc lai { trangThai, moTa, P0, P1, x0, x1, songGay, atr, gia, tang: [muc phia TREN gia, gan truoc], giam: [muc phia DUOI gia] }
export function fiboHaiChieu(high, low, close) {
  const n = close.length;
  if (n < NEN_TOI_THIEU) return null;
  const pv = zigzag(high, low, close);
  if (pv.length < 2) return null;
  const truoc = pv[pv.length - 2], moi = pv[pv.length - 1];
  const s = moi.loai; // +1: song vua xong la TANG
  if (moi.i + 1 >= n) return null;
  const mang = s === 1 ? low : high;
  const cucI = s === 1 ? viTriNho(mang, moi.i + 1, n) : viTriLon(mang, moi.i + 1, n);
  const cuc = mang[cucI];
  const songGay = s === 1 ? cuc <= truoc.gia : cuc >= truoc.gia;
  const [P0, P1, x0, x1] = songGay ? [moi.gia, cuc, moi.i, cucI] : [truoc.gia, moi.gia, truoc.i, moi.i];
  const trangThai = songGay ? (s === 1 ? 2 : 3) : s === 1 ? 0 : 1;
  const R = P1 - P0;
  if (!R) return null;
  const muc = [
    ...MUC_HOI.map((L) => ({ ten: `Hồi ${soMuc(L)}`, loai: "hoi", gia: P1 - L * R })),
    ...MUC_MO_RONG.map((u) => ({ ten: u === 0 ? (R > 0 ? "Đỉnh sóng" : "Đáy sóng") : `Mở rộng ${soMuc(u)}`, loai: "moRong", gia: P1 + u * R })),
  ];
  const atr = atrRma(high, low, close)[n - 1];
  const gia = close[n - 1];
  const them = (m, chieu) => {
    const k = atr > 0 ? Math.abs(m.gia - gia) / atr : null;
    return { ...m, cachPct: (m.gia / gia - 1) * 100, p20: xacSuatCham(trangThai, 20, chieu, k), p60: xacSuatCham(trangThai, 60, chieu, k) };
  };
  const tang = muc.filter((m) => m.gia > gia).sort((a, b) => a.gia - b.gia).slice(0, SO_MUC_MOI_CHIEU).map((m) => them(m, 1));
  const giam = muc.filter((m) => m.gia > 0 && m.gia < gia).sort((a, b) => b.gia - a.gia).slice(0, SO_MUC_MOI_CHIEU).map((m) => them(m, -1));
  return { trangThai, moTa: TEN_TRANG_THAI[trangThai], P0, P1, x0, x1, songGay, atr, gia, tang, giam };
}

// Bang xac suat chi do tren CO PHIEU co thanh khoan, khung NGAY. Chi so / phai sinh / khung khac: ve muc nhung KHONG hien %.
const KHONG_PHAI_CO_PHIEU = new Set(["HNX"]);
export const laCoPhieu = (ma) => /^[A-Z][A-Z0-9]{2}$/.test(String(ma ?? "").toUpperCase()) && !KHONG_PHAI_CO_PHIEU.has(String(ma).toUpperCase());
export const GTGD_TOI_THIEU = 5e9; // dong / phien (TB 20 phien) - nguong cua mau do xac suat
export function thanhKhoanTB20(nen) {
  const cuoi = nen.slice(-20);
  if (cuoi.length < 20) return null;
  return cuoi.reduce((s, b) => s + b.c * (b.v ?? 0) * 1000, 0) / 20; // gia theo nghin dong
}

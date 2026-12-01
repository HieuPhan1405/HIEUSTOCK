// LOC KY THUAT CO THONG SO + KHUNG THOI GIAN (02/12/2026) - vd "gia dang ve sat duong can bang dai han khung Thang", "RSI tuan < 40".
// Ham THUAN (import tuong doi de test bang node: engine/test/locKyThuat.test.mjs). Tinh o TRINH DUYET tren nen gon lay tu /api/nen-gon, dung DUNG cong thuc
// cua bieu do (lib/chiBaoKyThuat.js, lib/chiBaoPhu.js) de so loc khop voi duong nguoi dung thay tren bieu do. KHAC lib/boLocChiBao.js (chi bao tinh san o may chu: khung ngay, thong so co dinh).
// 1 dieu kien: { id, loai, khung: "D"|"W"|"MO", ts: { thong so }, dk: khoa dieu kien, x, y (nguong), dangGiam }.
// bars: [{ t: "yyyy-mm-dd", h, l, c, v }] tang dan; nen cuoi = nen dang chay.

import { trungDiemCaoThap, trungBinhDon, tinhIchimoku } from "./chiBaoKyThuat.js";
import { ema, rsi, macd, bollinger, stochastic, mfi, adx } from "./chiBaoPhu.js";

export const KHUNG = [
  { k: "D", nhan: "Ngày", donVi: "phiên" },
  { k: "W", nhan: "Tuần", donVi: "tuần" },
  { k: "MO", nhan: "Tháng", donVi: "tháng" },
];
export const TEN_KHUNG = Object.fromEntries(KHUNG.map((k) => [k.k, k]));
export const SO_NEN_KHUNG = { D: 500, W: 320, MO: 200 }; // so nen toi da moi khung API tra ve
export const SO_DIEU_KIEN_TOI_DA = 8;
const SO_NEN_SO_SANH_GIAM = 3; // "dang giam ve duong": dong cua thap hon 3 nen truoc

const so = (k, nhan, mac, min, max, buoc = 1) => ({ k, nhan, loai: "so", mac, min, max, buoc });
const chon = (k, nhan, mac, ds) => ({ k, nhan, loai: "chon", mac, ds });
const nguong = (nhan, mac, donVi, min, max, buoc = 1) => ({ nhan, mac, donVi, min, max, buoc });
const dk = (k, nhan, o = {}) => ({ k, nhan, ...o });
const phanTram = (nhan, mac, max = 100) => nguong(nhan, mac, "%", 0, max, 0.5);
const nenGan = (mac = 3) => nguong("Trong", mac, "nến gần nhất", 1, 30);
const muc = (nhan, mac) => nguong(nhan, mac, "", 0, 100);

// ---------- Gia so voi DUONG ho tro / khang cu (1 hoac 2 duong) ----------
export const DK_DUONG = [
  dk("ve_ho_tro", "Về sát hỗ trợ (giá còn trên đường)", { x: phanTram("Cách đường tối đa", 5), dangGiam: true }),
  dk("cham_giu", "Vừa chạm hỗ trợ và giữ được", { x: phanTram("Đáy nến cách đường tối đa", 2, 30) }),
  dk("quanh", "Đang ở quanh đường (trên hoặc dưới)", { x: phanTram("Cách đường tối đa", 3) }),
  dk("trong_vung", "Nằm trong vùng giữa hai đường", { haiDuong: true }),
  dk("tren", "Giá nằm trên đường"),
  dk("duoi", "Giá nằm dưới đường"),
  dk("vuot_len", "Vừa vượt lên trên đường", { x: nenGan() }),
  dk("thung", "Vừa thủng xuống dưới đường", { x: nenGan() }),
  dk("gan_khang_cu", "Sắp tới kháng cự (giá còn dưới đường)", { x: phanTram("Cách đường tối đa", 5) }),
];

const dongCua = (b) => b.map((x) => x.c);
// cuaSo(ts) = so nen ma duong can nhin lai (duong tinh theo cua so co dinh: chi can phan cuoi, ket qua y het ma nhanh hon). EMA khong co: can ca lich su.
const duong = (nhan, ngan, thamSo, lay, { haiDuong = false, cuaSo = null } = {}) => ({ nhom: "duong", nhan, ngan, thamSo, lay, haiDuong, cuaSo });
const DU_NEN_NHIN_LAI = 40; // du cho cac dieu kien "trong N nen" (N toi da 30)

const DK_DAO_DONG = (thap, cao) => [
  dk("nho", "Nhỏ hơn mức", { x: muc("Mức", thap) }),
  dk("lon", "Lớn hơn mức", { x: muc("Mức", cao) }),
  dk("khoang", "Nằm trong khoảng", { x: muc("Từ", 40), y: muc("Đến", 60) }),
  dk("vuot_len", "Vừa vượt lên trên mức (3 nến)", { x: muc("Mức", thap) }),
  dk("roi_xuong", "Vừa rơi xuống dưới mức (3 nến)", { x: muc("Mức", cao) }),
];

export const NHOM_LOAI = [
  { k: "duong", nhan: "Giá so với đường hỗ trợ / kháng cự" },
  { k: "dongLuong", nhan: "Động lượng" },
  { k: "khac", nhan: "Xu hướng, khối lượng, vùng giá" },
];

export const LOAI = {
  can_bang: duong(
    "Đường cân bằng dài hạn",
    "Cân bằng",
    [so("n1", "Chu kỳ đường 1", 65, 2, 400), so("n2", "Chu kỳ đường 2", 129, 2, 400), chon("dung", "Dùng đường", "ca", [["ca", "Cả hai"], ["1", "Chỉ đường 1"], ["2", "Chỉ đường 2"]])],
    (b, p) => {
      const l1 = trungDiemCaoThap(b, p.n1);
      const l2 = trungDiemCaoThap(b, p.n2);
      return p.dung === "1" ? [l1] : p.dung === "2" ? [l2] : [l1, l2];
    },
    { haiDuong: true, cuaSo: (p) => Math.max(p.n1, p.n2) }
  ),
  kijun: duong("Kijun (Ichimoku)", "Kijun", [so("n", "Chu kỳ", 17, 2, 400)], (b, p) => [trungDiemCaoThap(b, p.n)], { cuaSo: (p) => p.n }),
  tenkan: duong("Tenkan (Ichimoku)", "Tenkan", [so("n", "Chu kỳ", 9, 2, 400)], (b, p) => [trungDiemCaoThap(b, p.n)], { cuaSo: (p) => p.n }),
  may: duong(
    "Mây Kumo (Ichimoku)",
    "Mây",
    [so("tenkan", "Tenkan", 9, 2, 300), so("kijun", "Kijun", 17, 2, 300), so("senkouB", "Senkou B", 26, 2, 300), so("dichMay", "Độ dịch", 26, 1, 100)],
    (b, p) => {
      const ich = tinhIchimoku(b, p);
      return [ich.spanA.slice(0, b.length), ich.spanB.slice(0, b.length)]; // may nam duoi nen hien tai
    },
    { haiDuong: true, cuaSo: (p) => Math.max(p.tenkan, p.kijun, p.senkouB) + p.dichMay }
  ),
  ma: duong("Trung bình động MA", "MA", [so("n", "Chu kỳ", 50, 2, 400)], (b, p) => [trungBinhDon(b, p.n)], { cuaSo: (p) => p.n }),
  ema: duong("Trung bình động EMA", "EMA", [so("n", "Chu kỳ", 21, 2, 400)], (b, p) => [ema(dongCua(b), p.n)]),
  boll: duong(
    "Dải Bollinger",
    "Bollinger",
    [so("n", "Chu kỳ", 20, 2, 300), so("k", "Độ lệch chuẩn", 2, 0.5, 5, 0.1), chon("dai", "Dải", "duoi", [["duoi", "Dải dưới"], ["giua", "Đường giữa"], ["tren", "Dải trên"]])],
    (b, p) => {
      const r = bollinger(dongCua(b), p.n, p.k);
      return [p.dai === "giua" ? r.mid : p.dai === "tren" ? r.tren : r.duoi];
    },
    { cuaSo: (p) => p.n }
  ),

  rsi: { nhom: "dongLuong", nhan: "RSI", ngan: "RSI", thamSo: [so("n", "Chu kỳ", 14, 2, 200)], dieuKien: DK_DAO_DONG(30, 70), chuoi: (b, p) => rsi(dongCua(b), p.n) },
  mfi: { nhom: "dongLuong", nhan: "MFI (dòng tiền)", ngan: "MFI", thamSo: [so("n", "Chu kỳ", 14, 2, 200)], dieuKien: DK_DAO_DONG(20, 80), chuoi: (b, p) => mfi(b, p.n) },
  stoch: {
    nhom: "dongLuong",
    nhan: "Stochastic",
    ngan: "Stoch",
    thamSo: [so("n", "Chu kỳ %K", 14, 1, 200), so("k", "Làm mượt %K", 3, 1, 50), so("d", "Làm mượt %D", 3, 1, 50)],
    dieuKien: [
      dk("nho", "%K nhỏ hơn mức", { x: muc("Mức", 20) }),
      dk("lon", "%K lớn hơn mức", { x: muc("Mức", 80) }),
      dk("cat_len", "%K vừa cắt lên %D", { x: nenGan() }),
      dk("cat_xuong", "%K vừa cắt xuống %D", { x: nenGan() }),
    ],
  },
  macd: {
    nhom: "dongLuong",
    nhan: "MACD",
    ngan: "MACD",
    thamSo: [so("nhanh", "EMA nhanh", 12, 1, 200), so("cham", "EMA chậm", 26, 2, 400), so("tinHieu", "Đường tín hiệu", 9, 1, 100)],
    dieuKien: [
      dk("cat_len", "Vừa cắt lên đường tín hiệu", { x: nenGan() }),
      dk("cat_xuong", "Vừa cắt xuống đường tín hiệu", { x: nenGan() }),
      dk("tren_th", "Nằm trên đường tín hiệu"),
      dk("duoi_th", "Nằm dưới đường tín hiệu"),
      dk("tren_0", "MACD trên 0"),
      dk("duoi_0", "MACD dưới 0"),
    ],
  },
  adx: {
    nhom: "khac",
    nhan: "ADX / DI (sức mạnh xu hướng)",
    ngan: "ADX",
    thamSo: [so("n", "Chu kỳ", 14, 2, 200)],
    dieuKien: [
      dk("tang_manh", "Xu hướng tăng mạnh (ADX trên mức, +DI > −DI)", { x: muc("ADX trên", 25) }),
      dk("giam_manh", "Xu hướng giảm mạnh (ADX trên mức, −DI > +DI)", { x: muc("ADX trên", 25) }),
      dk("manh", "ADX trên mức", { x: muc("Mức", 25) }),
      dk("yeu", "ADX dưới mức (đi ngang)", { x: muc("Mức", 20) }),
    ],
  },
  kl: {
    nhom: "khac",
    nhan: "Khối lượng so với trung bình",
    ngan: "KL",
    thamSo: [so("n", "Số nến lấy trung bình", 20, 2, 200)],
    dieuKien: [dk("lon", "Gấp ít nhất", { x: nguong("Gấp ít nhất", 1.5, "lần", 0, 50, 0.1) }), dk("nho", "Thấp hơn", { x: nguong("Dưới", 0.7, "lần", 0, 50, 0.1) })],
  },
  bien_dong: {
    nhom: "khac",
    nhan: "Giá thay đổi qua N nến",
    ngan: "Đổi giá",
    thamSo: [so("n", "Số nến", 3, 1, 200)],
    dieuKien: [dk("tang", "Tăng ít nhất", { x: nguong("Ít nhất", 10, "%", 0, 1000, 0.5) }), dk("giam", "Giảm ít nhất", { x: nguong("Ít nhất", 10, "%", 0, 100, 0.5) })],
  },
  dinh_day: {
    nhom: "khac",
    nhan: "Vị trí so với đỉnh / đáy N nến",
    ngan: "Đỉnh đáy",
    thamSo: [so("n", "Số nến", 52, 2, 400)],
    dieuKien: [
      dk("sat_dinh", "Sát đỉnh (thấp hơn đỉnh không quá)", { x: phanTram("Không quá", 5) }),
      dk("xa_dinh", "Đã giảm sâu (thấp hơn đỉnh ít nhất)", { x: phanTram("Ít nhất", 30) }),
      dk("sat_day", "Sát đáy (cao hơn đáy không quá)", { x: phanTram("Không quá", 10, 500) }),
    ],
  },
};

export function dsDieuKien(loai) {
  const d = LOAI[loai];
  if (!d) return [];
  return d.nhom === "duong" ? DK_DUONG.filter((c) => !c.haiDuong || d.haiDuong) : d.dieuKien;
}
export const timDieuKien = (loai, k) => dsDieuKien(loai).find((c) => c.k === k) ?? null;
export const thamSoMacDinh = (loai) => Object.fromEntries((LOAI[loai]?.thamSo ?? []).map((t) => [t.k, t.mac]));

// Ep 1 so vao [min, max]; chuoi "2,5" cung nhan; khong hop le -> mac dinh. Buoc nguyen thi lam tron.
export function lamSachSo(v, def) {
  const n = typeof v === "number" ? v : Number(String(v ?? "").trim().replace(",", "."));
  if (!Number.isFinite(n) || String(v ?? "").trim() === "") return def.mac;
  const kep = Math.min(def.max, Math.max(def.min, n));
  return Number.isInteger(def.buoc) ? Math.round(kep) : Math.round(kep * 100) / 100;
}

// Chuan hoa 1 dieu kien tu nguon bat ky (may chu khong tin du lieu tu trinh duyet). Loai khong ro -> null.
export function chuanHoaDKKyThuat(raw) {
  const d = LOAI[raw?.loai];
  if (!d || !Object.hasOwn(LOAI, raw.loai)) return null;
  const khung = TEN_KHUNG[raw.khung] ? raw.khung : "D";
  const ts = {};
  for (const t of d.thamSo) {
    const v = raw.ts?.[t.k];
    ts[t.k] = t.loai === "chon" ? (t.ds.some(([x]) => x === v) ? v : t.mac) : lamSachSo(v, t);
  }
  const c = timDieuKien(raw.loai, raw.dk) ?? dsDieuKien(raw.loai)[0];
  const kq = { id: typeof raw.id === "string" ? raw.id.slice(0, 30) : "kt", loai: raw.loai, khung, ts, dk: c.k };
  if (c.x) kq.x = lamSachSo(raw.x, c.x);
  if (c.y) kq.y = lamSachSo(raw.y, c.y);
  if (c.dangGiam) kq.dangGiam = raw.dangGiam === true;
  return kq;
}

let demId = 0;
export function taoDKKyThuat(loai, o = {}) {
  const kq = chuanHoaDKKyThuat({ loai, ...o, ts: { ...thamSoMacDinh(loai), ...(o.ts ?? {}) } });
  return kq ? { ...kq, id: `kt${Date.now().toString(36)}${++demId}` } : null;
}

// ---------- DANH GIA ----------
const hopLe = (v) => v != null && Number.isFinite(v);
const THIEU = { khop: false, thieu: true };

function danhGiaDuong(toanBo, def, d) {
  const bars = def.cuaSo ? toanBo.slice(-(def.cuaSo(d.ts) + DU_NEN_NHIN_LAI)) : toanBo;
  const i = bars.length - 1;
  const ds = def.lay(bars, d.ts);
  const taiNen = (j) => ds.map((s) => s[j]).filter(hopLe);
  const L = taiNen(i);
  if (!L.length) return THIEU;
  const gia = bars[i].c;
  const cach = (m) => ((gia - m) / m) * 100;
  const tren = Math.max(...L);
  const duoi = Math.min(...L);
  const gan = L.reduce((a, b) => (Math.abs(cach(b)) < Math.abs(cach(a)) ? b : a));
  const kq = (khop, moc) => ({ khop, thieu: false, duong: moc, cach: cach(moc), sapXep: Math.abs(cach(moc)), thieuDuong: L.length < ds.length });
  const x = d.x;
  switch (d.dk) {
    case "ve_ho_tro": {
      const duoiGia = L.filter((v) => v <= gia);
      if (!duoiGia.length) return kq(false, gan);
      const moc = Math.max(...duoiGia); // ho tro gan nhat ben duoi
      const giam = !d.dangGiam || (i >= SO_NEN_SO_SANH_GIAM && gia < bars[i - SO_NEN_SO_SANH_GIAM].c);
      return kq(cach(moc) <= x && giam, moc);
    }
    case "cham_giu": {
      // nen truoc dong cua TREN duong, nen nay xuong sat / thung nhe roi dong cua van tren duong
      let moc = null;
      if (i >= 1) {
        for (const s of ds) {
          if (!hopLe(s[i]) || !hopLe(s[i - 1])) continue;
          if (bars[i - 1].c >= s[i - 1] && bars[i].l <= s[i] * (1 + x / 100) && gia >= s[i] && (moc == null || cach(s[i]) < cach(moc))) moc = s[i];
        }
      }
      return moc == null ? kq(false, gan) : kq(true, moc);
    }
    case "quanh":
      return kq(Math.abs(cach(gan)) <= x, gan);
    case "trong_vung":
      return kq(L.length >= 2 && gia >= duoi && gia <= tren, gan);
    case "tren":
      return kq(gia > tren, tren);
    case "duoi":
      return kq(gia < duoi, duoi);
    case "vuot_len":
    case "thung": {
      const len = d.dk === "vuot_len";
      const bien = (j) => {
        const v = taiNen(j);
        return v.length === L.length ? (len ? Math.max(...v) : Math.min(...v)) : null;
      };
      const moc = len ? tren : duoi;
      if (!(len ? gia > moc : gia < moc)) return kq(false, moc);
      for (let j = i; j >= Math.max(1, i - x + 1); j--) {
        const nay = bien(j);
        const truoc = bien(j - 1);
        if (nay == null || truoc == null) break;
        if (len ? bars[j].c > nay && bars[j - 1].c <= truoc : bars[j].c < nay && bars[j - 1].c >= truoc) return kq(true, moc);
      }
      return kq(false, moc);
    }
    case "gan_khang_cu": {
      const trenGia = L.filter((v) => v >= gia);
      if (!trenGia.length) return kq(false, gan);
      const moc = Math.min(...trenGia);
      return kq(((moc - gia) / gia) * 100 <= x, moc);
    }
    default:
      return kq(false, gan);
  }
}

// a vua cat b (len: tu <= len >) trong n nen cuoi VA hien tai van con o phia da cat sang.
function vuaCat(a, b, n, len) {
  const i = a.length - 1;
  const lay = (m, j) => (typeof m === "number" ? m : m[j]);
  if (!hopLe(a[i]) || !hopLe(lay(b, i)) || !(len ? a[i] > lay(b, i) : a[i] < lay(b, i))) return false;
  for (let j = i; j >= Math.max(1, i - n + 1); j--) {
    if (!hopLe(a[j - 1]) || !hopLe(lay(b, j - 1))) break;
    if (len ? a[j] > lay(b, j) && a[j - 1] <= lay(b, j - 1) : a[j] < lay(b, j) && a[j - 1] >= lay(b, j - 1)) return true;
  }
  return false;
}

const ketQuaSo = (khop, giaTri, them = {}) => ({ khop, thieu: false, giaTri, sapXep: giaTri, ...them });

// 1 ma + 1 dieu kien -> { khop, thieu (chua du lich su), sapXep, + duong/cach (loai duong) hoac giaTri (loai khac) }
export function danhGia(bars, d) {
  const def = LOAI[d.loai];
  if (!def || !bars || bars.length < 2) return THIEU;
  if (def.nhom === "duong") return danhGiaDuong(bars, def, d);
  const i = bars.length - 1;
  const { x, y, ts } = d;
  switch (d.loai) {
    case "rsi":
    case "mfi": {
      const s = def.chuoi(bars, ts);
      const v = s[i];
      if (!hopLe(v)) return THIEU;
      const khop = d.dk === "nho" ? v < x : d.dk === "lon" ? v > x : d.dk === "khoang" ? v >= Math.min(x, y) && v <= Math.max(x, y) : vuaCat(s, x, 3, d.dk === "vuot_len");
      return ketQuaSo(khop, v);
    }
    case "stoch": {
      const r = stochastic(bars, ts.n, ts.k, ts.d);
      const v = r.k[i];
      if (!hopLe(v) || !hopLe(r.d[i])) return THIEU;
      const khop = d.dk === "nho" ? v < x : d.dk === "lon" ? v > x : vuaCat(r.k, r.d, x, d.dk === "cat_len");
      return ketQuaSo(khop, v, { giaTri2: r.d[i] });
    }
    case "macd": {
      const r = macd(dongCua(bars), ts.nhanh, ts.cham, ts.tinHieu);
      const v = r.macd[i];
      const th = r.signal[i];
      if (!hopLe(v) || !hopLe(th)) return THIEU;
      const khop = d.dk === "cat_len" ? vuaCat(r.macd, r.signal, x, true) : d.dk === "cat_xuong" ? vuaCat(r.macd, r.signal, x, false) : d.dk === "tren_th" ? v > th : d.dk === "duoi_th" ? v < th : d.dk === "tren_0" ? v > 0 : v < 0;
      return ketQuaSo(khop, v, { giaTri2: th });
    }
    case "adx": {
      const r = adx(bars, ts.n);
      const v = r.adx[i];
      if (!hopLe(v)) return THIEU;
      const khop = d.dk === "yeu" ? v < x : d.dk === "manh" ? v > x : v > x && (d.dk === "tang_manh" ? r.pdi[i] > r.mdi[i] : r.mdi[i] > r.pdi[i]);
      return ketQuaSo(khop, v);
    }
    case "kl": {
      if (bars.length < ts.n + 1) return THIEU;
      let tong = 0;
      for (let j = i - ts.n; j < i; j++) tong += bars[j].v || 0;
      if (tong <= 0) return THIEU;
      const v = (bars[i].v || 0) / (tong / ts.n);
      return ketQuaSo(d.dk === "lon" ? v >= x : v < x, v);
    }
    case "bien_dong": {
      if (bars.length < ts.n + 1) return THIEU;
      const v = (bars[i].c / bars[i - ts.n].c - 1) * 100;
      return ketQuaSo(d.dk === "tang" ? v >= x : v <= -x, v);
    }
    case "dinh_day": {
      if (bars.length < ts.n) return THIEU;
      let cao = -Infinity;
      let thap = Infinity;
      for (let j = i - ts.n + 1; j <= i; j++) {
        cao = Math.max(cao, bars[j].h);
        thap = Math.min(thap, bars[j].l);
      }
      const day = d.dk === "sat_day";
      const v = day ? (bars[i].c / thap - 1) * 100 : (bars[i].c / cao - 1) * 100;
      return ketQuaSo(day ? v <= x : d.dk === "sat_dinh" ? -v <= x : -v >= x, v);
    }
    default:
      return THIEU;
  }
}

// ---------- NHAN HIEN THI ----------
const soVN = (v, le = 1) => v.toLocaleString("vi-VN", { maximumFractionDigits: le, minimumFractionDigits: 0 });

// Ten cot tren bang: "Cân bằng · Tháng"
export const tenCot = (d) => `${LOAI[d.loai].ngan} · ${TEN_KHUNG[d.khung].nhan}`;

// Chuoi hien trong o bang -> { chinh, phu }
export function hienKetQua(d, kq) {
  if (!kq || kq.thieu) return { chinh: "—", phu: "" };
  if (LOAI[d.loai].nhom === "duong") {
    const c = kq.cach;
    return { chinh: soVN(kq.duong, 2), phu: `${c >= 0 ? "+" : "−"}${soVN(Math.abs(c))}%` };
  }
  if (d.loai === "kl") return { chinh: `${soVN(kq.giaTri)} lần`, phu: "" };
  if (d.loai === "bien_dong" || d.loai === "dinh_day") return { chinh: `${kq.giaTri >= 0 ? "+" : "−"}${soVN(Math.abs(kq.giaTri))}%`, phu: "" };
  if (d.loai === "macd") return { chinh: soVN(kq.giaTri, 2), phu: `tín hiệu ${soVN(kq.giaTri2, 2)}` };
  if (d.loai === "stoch") return { chinh: soVN(kq.giaTri, 0), phu: `%D ${soVN(kq.giaTri2, 0)}` };
  return { chinh: soVN(kq.giaTri, 1), phu: "" };
}

// Sap xep mac dinh khi chon 1 dieu kien: loai "duong" -> gan duong nhat len dau.
export const chieuSapXep = (d) => (LOAI[d.loai].nhom === "duong" || ["nho", "yeu", "sat_day"].includes(d.dk) ? "asc" : "desc");

// ---------- GHEP GIA HIEN TAI vao nen lich su (nen tu API duoc cache ~30 phut; gia tren bang cap nhat lien tuc) ----------
const ngayVN = (luc) => {
  const t = Date.parse(luc);
  return Number.isFinite(t) ? new Date(t + 7 * 3600e3).toISOString().slice(0, 10) : null;
};
function khoaKy(ngay, khung) {
  if (khung === "MO") return ngay.slice(0, 7);
  if (khung === "D") return ngay;
  const d = new Date(`${ngay}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7)); // thu Hai cua tuan
  return d.toISOString().slice(0, 10);
}
export const BIEN_DO_LECH_TOI_DA = 0.16; // lech hon bien do 1 phien (UPCOM +-15%) -> nhieu kha nang lich su chua dieu chinh quyen, khong ghep

// nen: { bars, cuoi: ngay phien cuoi co trong lich su }. Tra ve mang bars (khong sua mang goc).
export function ghepGiaHienTai(nen, gia, capNhatLuc, khung) {
  const bars = nen?.bars;
  if (!bars?.length || !(gia > 0)) return bars ?? null;
  const ngay = capNhatLuc ? ngayVN(capNhatLuc) : null;
  if (!ngay || !nen.cuoi || ngay < nen.cuoi) return bars;
  const thu = new Date(`${ngay}T00:00:00Z`).getUTCDay();
  if (ngay > nen.cuoi && (thu === 0 || thu === 6)) return bars; // cuoi tuan khong co phien moi
  const cuoi = bars[bars.length - 1];
  if (Math.abs(gia / cuoi.c - 1) > BIEN_DO_LECH_TOI_DA) return bars;
  const dungYen = Math.abs(gia - cuoi.c) < 0.005;
  // Sang phien / ky moi ma gia y het gia dong cua cuoi: thuong la ma KHONG khop lenh (bang van ghi gio cap nhat hom nay) -> khong tu them nen gia.
  if (dungYen) return bars;
  if (khoaKy(ngay, khung) === khoaKy(nen.cuoi, khung)) {
    return [...bars.slice(0, -1), { ...cuoi, c: gia, h: Math.max(cuoi.h, gia), l: Math.min(cuoi.l, gia) }];
  }
  return [...bars, { t: ngay, h: gia, l: gia, c: gia, v: 0 }];
}

// ---------- KICH BAN NHANH (1 cham ra danh sach) ----------
export const KICH_BAN = [
  { k: "ho_tro_thang", nhan: "Về sát hỗ trợ · Tháng", moTa: "Giá còn trên đường cân bằng dài hạn khung Tháng, cách không quá 5%", dk: { loai: "can_bang", khung: "MO", dk: "ve_ho_tro", x: 5 } },
  { k: "ho_tro_tuan", nhan: "Về sát hỗ trợ · Tuần", moTa: "Giá còn trên đường cân bằng dài hạn khung Tuần, cách không quá 5%", dk: { loai: "can_bang", khung: "W", dk: "ve_ho_tro", x: 5 } },
  { k: "cham_tuan", nhan: "Chạm hỗ trợ và giữ · Tuần", moTa: "Nến tuần này xuống sát đường cân bằng rồi vẫn đứng trên đường", dk: { loai: "can_bang", khung: "W", dk: "cham_giu", x: 2 } },
  { k: "kijun_tuan", nhan: "Về sát Kijun · Tuần", moTa: "Giá còn trên Kijun 17 tuần, cách không quá 3%", dk: { loai: "kijun", khung: "W", dk: "ve_ho_tro", x: 3 } },
  { k: "vuot_thang", nhan: "Vừa vượt cân bằng · Tháng", moTa: "Giá vừa vượt lên trên vùng cân bằng khung Tháng trong 3 nến", dk: { loai: "can_bang", khung: "MO", dk: "vuot_len", x: 3 } },
  { k: "rsi_tuan", nhan: "RSI tuần dưới 40", moTa: "RSI 14 khung Tuần đang dưới 40", dk: { loai: "rsi", khung: "W", dk: "nho", x: 40 } },
];

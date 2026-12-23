// LOC KY THUAT CO THONG SO + KHUNG THOI GIAN (02/12/2026) - vd "gia dang ve sat duong can bang dai han khung Thang", "RSI tuan < 40".
// Ham THUAN (import tuong doi de test bang node: engine/test/locKyThuat.test.mjs). Tinh o TRINH DUYET tren nen gon lay tu /api/nen-gon, dung DUNG cong thuc
// cua bieu do (lib/chiBaoKyThuat.js, lib/chiBaoPhu.js) de so loc khop voi duong nguoi dung thay tren bieu do. KHAC lib/boLocChiBao.js (chi bao tinh san o may chu: khung ngay, thong so co dinh).
// 1 dieu kien: { id, loai, khung: "D"|"W"|"MO", ts: { thong so }, dk: khoa dieu kien, x, y (nguong), dangGiam }.
// Loai co nguon "bang" (co ban, quy mo, thanh khoan, khoi ngoai) doc so lieu co san cua tung ma (danhGiaBang), khong can nen va khong co khung.
// bars: [{ t: "yyyy-mm-dd", h, l, c, v }] tang dan; nen cuoi = nen dang chay.

import { trungDiemCaoThap, trungBinhDon, tinhIchimoku } from "./chiBaoKyThuat.js";
import { ema, emaChuoi, wma, rsi, macd, bollinger, stochastic, mfi, adx, mcdx, cci, williamsR, stochRsi, cmf, obv, atr, parabolicSar, MCDX_BANKER } from "./chiBaoPhu.js";
import { adaptiveSuperTrend } from "./adaptiveSuperTrend.js";
import { phanKyRSI, phanKyRSISom, phanKyRSIXa } from "./phanKyRSI.js";
import { docWyckoff } from "./wyckoff.js";
import { nhomRong } from "./wyckoffTiLe.js";
import { vungCauDangCanh } from "./vungCauGoc.js";

export const KHUNG = [
  { k: "D", nhan: "Ngày", donVi: "phiên" },
  { k: "W", nhan: "Tuần", donVi: "tuần" },
  { k: "MO", nhan: "Tháng", donVi: "tháng" },
];
export const TEN_KHUNG = Object.fromEntries(KHUNG.map((k) => [k.k, k]));
export const SO_NEN_KHUNG = { D: 500, W: 320, MO: 200 }; // so nen toi da moi khung API tra ve
export const SO_DIEU_KIEN_TOI_DA = 8;
// Bieu do tuan gop tu 1000 phien ngay (~207 tuan): cat cung do dai thi vung Wyckoff tren bo loc khop bieu do (kiem 382/382 ma, 23/12/2026)
export const SO_TUAN_WYCKOFF = 207;
// Ket qua kiem dinh di kem dieu kien (engine/dich-vu/kiemWyckoffDauHieu.mjs, nghienCuuVungCauGoc.mjs)
const GHI_CHU_WK = "Kiểm khung ngày (khung tuần chưa kiểm riêng), 385 mã, 2014–2026, so với đường giá đi ngẫu nhiên cùng vị trí và cùng độ biến động: không dấu hiệu Wyckoff nào (kể cả pha A–D và cung cầu lấn) làm hướng thoát vùng lệch quá khoảng 6 điểm phần trăm ở cả hai giai đoạn. Dùng để gom mã mà xem, không phải tín hiệu mua.";
const GHI_CHU_CAU = "Kiểm khoảng 390 mã, 2013–2026: lần đầu về vùng, giá bật lên một đoạn trước khi giảm thêm đúng đoạn đó ở 54–55% số lần (2013–2021) và 43–45% (2022–2026); một mức giá bất kỳ là 55% và 46%. Tức không hơn mức bất kỳ. Dùng để gom mã mà canh.";
const SO_NEN_SO_SANH_GIAM = 3; // "dang giam ve duong": dong cua thap hon 3 nen truoc

const so = (k, nhan, mac, min, max, buoc = 1) => ({ k, nhan, loai: "so", mac, min, max, buoc });
const chon = (k, nhan, mac, ds) => ({ k, nhan, loai: "chon", mac, ds });
const nguong = (nhan, mac, donVi, min, max, buoc = 1, hayDung = null) => ({ nhan, mac, donVi, min, max, buoc, hayDung });
const dk = (k, nhan, o = {}) => ({ k, nhan, ...o });
const dkNhom = (nhom, k, nhan, o = {}) => ({ k, nhan, nhom, ...o }); // nhom: gom trong o chon dieu kien
const phanTram = (nhan, mac, max = 100, hayDung = null) => nguong(nhan, mac, "%", 0, max, 0.5, hayDung);
const nenGan = (mac = 3) => nguong("Trong", mac, "nến gần nhất", 1, 30);
const muc = (nhan, mac, hayDung = null) => nguong(nhan, mac, "", 0, 100, 1, hayDung);

// ---------- Gia so voi DUONG ho tro / khang cu (1 hoac 2 duong) ----------
export const DK_DUONG = [
  dk("ve_ho_tro", "Về sát hỗ trợ (giá còn trên đường)", { x: phanTram("Cách đường tối đa", 5, 100, [3, 5, 8]), dangGiam: true }),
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
  dk("nho", "Nhỏ hơn mức", { x: muc("Mức", thap, [20, 30, 40, 50]) }),
  dk("lon", "Lớn hơn mức", { x: muc("Mức", cao, [50, 60, 70, 80]) }),
  dk("khoang", "Nằm trong khoảng", { x: muc("Từ", 40), y: muc("Đến", 60) }),
  dk("vuot_len", "Vừa vượt lên trên mức (3 nến)", { x: muc("Mức", thap) }),
  dk("roi_xuong", "Vừa rơi xuống dưới mức (3 nến)", { x: muc("Mức", cao) }),
];

// Dieu kien theo muc cho chi bao co thang rieng (CCI, Williams %R, CMF): cung khoa voi DK_DAO_DONG nen dung chung phan danh gia.
const DK_MUC = ({ thap, cao, min, max, buoc = 1, hayThap, hayCao, giua = 0 }) => {
  const m = (nhan, mac, hay = null) => nguong(nhan, mac, "", min, max, buoc, hay);
  return [
    dk("nho", "Nhỏ hơn mức", { x: m("Mức", thap, hayThap) }),
    dk("lon", "Lớn hơn mức", { x: m("Mức", cao, hayCao) }),
    dk("khoang", "Nằm trong khoảng", { x: m("Từ", thap), y: m("Đến", cao) }),
    dk("vuot_len", "Vừa vượt lên trên mức (3 nến)", { x: m("Mức", giua, hayThap) }),
    dk("roi_xuong", "Vừa rơi xuống dưới mức (3 nến)", { x: m("Mức", giua, hayCao) }),
  ];
};
// Dieu kien "duong A cat duong B" (hai duong tren gia)
const DK_CAT = [
  dk("cat_len", "Đường nhanh vừa cắt lên đường chậm", { x: nenGan() }),
  dk("cat_xuong", "Đường nhanh vừa cắt xuống đường chậm", { x: nenGan() }),
  dk("tren", "Đường nhanh đang nằm trên"),
  dk("duoi", "Đường nhanh đang nằm dưới"),
];
const MUC_PCT = (nhan, mac, hayDung, max = 100) => nguong(nhan, mac, "%", 0, max, 0.5, hayDung);

// Bang chon dieu kien chia TAB (hoc FireAnt), moi tab gom vai nhom
export const TAB_LOAI = [
  { k: "kyThuat", nhan: "Kỹ thuật" },
  { k: "coBan", nhan: "Cơ bản" },
  { k: "dongTien", nhan: "Thanh khoản & khối ngoại" },
];
export const NHOM_LOAI = [
  { k: "duong", tab: "kyThuat", nhan: "Giá so với đường hỗ trợ / kháng cự" },
  { k: "wyckoff", tab: "kyThuat", nhan: "Wyckoff và vùng canh" },
  { k: "dongLuong", tab: "kyThuat", nhan: "Động lượng" },
  { k: "xuHuong", tab: "kyThuat", nhan: "Giao cắt và xu hướng" },
  { k: "klDongTien", tab: "kyThuat", nhan: "Khối lượng và dòng tiền" },
  { k: "khac", tab: "kyThuat", nhan: "Biến động và vùng giá" },
  { k: "dinhGia", tab: "coBan", nhan: "Định giá" },
  { k: "chatLuong", tab: "coBan", nhan: "Hiệu quả và chất lượng" },
  { k: "tangTruong", tab: "coBan", nhan: "Tăng trưởng và cổ tức" },
  { k: "thanhKhoan", tab: "dongTien", nhan: "Quy mô và thanh khoản" },
  { k: "khoiNgoai", tab: "dongTien", nhan: "Khối ngoại" },
];

// Cau giai thich ngan hien trong bang chon dieu kien
export const MO_TA_LOAI = {
  wyckoff: "Vùng đi ngang: lọc theo pha A–E, vị trí giá, Spring, SOS, LPS, UT, SOW, cung cầu, độ rộng.",
  cau_goc: "Giá quay về lần đầu ở chân nhịp tăng đã vượt đỉnh cũ. Đã kiểm: không hơn mức giá bất kỳ.",
  can_bang: "Hai đường trung điểm 65 và 129 nến, mốc hỗ trợ dài hạn.",
  kijun: "Trung điểm cao thấp 17 nến, hỗ trợ trung hạn.",
  tenkan: "Trung điểm cao thấp 9 nến, hỗ trợ ngắn hạn.",
  may: "Vùng giữa hai đường Senkou nằm ngay dưới hoặc trên giá.",
  ma: "Giá trung bình của N nến gần nhất.",
  ema: "Trung bình ưu tiên nến mới hơn.",
  boll: "Dải dao động quanh trung bình, theo độ lệch chuẩn.",
  rsi: "Đo đà tăng giảm, thang 0 đến 100.",
  mfi: "Giống RSI nhưng tính thêm khối lượng.",
  stoch: "Vị trí giá đóng cửa trong biên độ gần đây.",
  macd: "Chênh lệch hai đường EMA và đường tín hiệu.",
  adx: "Xu hướng mạnh hay đang đi ngang.",
  kl: "Khối lượng nến này gấp mấy lần trung bình.",
  bien_dong: "Giá tăng hoặc giảm bao nhiêu % qua N nến.",
  dinh_day: "Giá đang ở đâu so với đỉnh, đáy N nến.",
  supertrend: "Đường bám xu hướng theo biên độ. Giá trên đường là đang tăng.",
  sar: "Chấm đảo chiều Parabolic. Giá trên chấm là đang tăng.",
  cci: "Độ lệch của giá so với trung bình, thường dao động -100 đến 100.",
  willr: "Giá đóng cửa sát đỉnh hay sát đáy gần đây, thang -100 đến 0.",
  stochrsi: "Stochastic tính trên RSI, nhạy hơn RSI, thang 0 đến 100.",
  rsi_pk: "Giá lập đáy hoặc đỉnh mới nhưng RSI không theo.",
  rsi_cat: "Đường RSI, EMA 9 và WMA 45 của RSI cắt nhau, như trên khung RSI của biểu đồ.",
  cat_ma: "Đường trung bình ngắn cắt đường trung bình dài.",
  tk_kj: "Tenkan cắt Kijun của Ichimoku.",
  mcdx: "Phần dòng tiền Banker của MCDX, thang 0 đến 100%.",
  cmf: "Dòng tiền Chaikin: dương là đóng cửa nghiêng về phía cao kèm khối lượng.",
  obv: "Khối lượng cộng dồn theo phiên tăng, trừ theo phiên giảm.",
  atr: "Biên độ dao động trung bình mỗi nến, tính theo % giá.",
  boll_rong: "Dải Bollinger co hẹp hay mở rộng.",
};

// ---------- DIEU KIEN TREN BANG: so lieu co san cua tung ma (khong can nen) ----------
// Truong cb_* do gopCoBan gan tu phan tich co ban (bao cao quy moi nhat); von_hoa_ty, gtgd_tb20 co san trong bang tin hieu.
const nguongSo = (nhan, mac, donVi, hayDung) => nguong(nhan, mac, donVi, -1e7, 1e7, 0.01, hayDung);
// mac = dieu kien mac dinh ("tren" | "duoi"); muc = nguong mac dinh; khoang = [tu, den]
const bangSo = (nhom, nhan, ngan, truong, moTa, { mac = "tren", muc: m, khoang, donVi = "", hayDung, chiSoDuong = false, coBan = true, anCot = false, le = 1 }) => {
  const ds = [
    dk("tren", "Từ mức này trở lên", { x: nguongSo("Ít nhất", m, donVi, hayDung) }),
    dk("duoi", "Không quá mức này", { x: nguongSo("Không quá", m, donVi, hayDung) }),
    dk("khoang", "Nằm trong khoảng", { x: nguongSo("Từ", khoang[0], donVi), y: nguongSo("Đến", khoang[1], donVi) }),
  ];
  return { nguon: "bang", nhom, nhan, ngan, moTa, truong, donVi, chiSoDuong, canCoBan: coBan, anCot, le, thamSo: [], dieuKien: mac === "duoi" ? [ds[1], ds[0], ds[2]] : ds };
};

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

  // adaptiveSuperTrend: dung ham cua bieu do (chip "ML Adaptive SuperTrend"); chi can ~300 nen cuoi
  supertrend: duong("SuperTrend", "SuperTrend", [so("atrLen", "Chu kỳ ATR", 10, 2, 100), so("heSo", "Hệ số", 3, 0.5, 10, 0.1)], (b, p) => [adaptiveSuperTrend(b.map((x) => x.h), b.map((x) => x.l), dongCua(b), p).st], { cuaSo: () => 300 }),
  sar: duong("Parabolic SAR", "SAR", [so("buoc", "Bước", 0.02, 0.01, 0.2, 0.01), so("toiDa", "Tối đa", 0.2, 0.05, 1, 0.01)], (b, p) => [parabolicSar(b, p.buoc, p.toiDa)]),

  rsi: { nhom: "dongLuong", nhan: "RSI", ngan: "RSI", thamSo: [so("n", "Chu kỳ", 14, 2, 200)], dieuKien: DK_DAO_DONG(30, 70), chuoi: (b, p) => rsi(dongCua(b), p.n) },
  // bo "RSI + EMA 9 + WMA 45 tren khung RSI" cua bieu do (cung ham emaChuoi / wma); kiem 02/12/2026: cac diem cat khong hon ngau nhien
  rsi_cat: {
    nhom: "dongLuong",
    nhan: "RSI cắt EMA / WMA (trên khung RSI)",
    ngan: "RSI-EMA-WMA",
    thamSo: [so("n", "Chu kỳ RSI", 14, 2, 200), so("ema", "EMA của RSI", 9, 1, 200), so("wma", "WMA của RSI", 45, 1, 400)],
    dieuKien: [
      dk("ema_len", "EMA vừa cắt lên WMA", { x: nenGan() }),
      dk("ema_xuong", "EMA vừa cắt xuống WMA", { x: nenGan() }),
      dk("rsi_len_ema", "RSI vừa cắt lên EMA", { x: nenGan() }),
      dk("rsi_xuong_ema", "RSI vừa cắt xuống EMA", { x: nenGan() }),
      dk("rsi_len_wma", "RSI vừa cắt lên WMA", { x: nenGan() }),
      dk("rsi_xuong_wma", "RSI vừa cắt xuống WMA", { x: nenGan() }),
      dk("ema_tren", "EMA đang nằm trên WMA"),
      dk("ema_duoi", "EMA đang nằm dưới WMA"),
      dk("xep_tang", "Đang xếp tăng: RSI trên EMA, EMA trên WMA"),
      dk("xep_giam", "Đang xếp giảm: RSI dưới EMA, EMA dưới WMA"),
    ],
    baChuoi: (b, p) => {
      const r = rsi(dongCua(b), p.n);
      return [r, emaChuoi(r, p.ema), wma(r, p.wma)];
    },
  },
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
    nhom: "xuHuong",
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
    nhom: "klDongTien",
    nhan: "Khối lượng so với trung bình",
    ngan: "KL",
    thamSo: [so("n", "Số nến lấy trung bình", 20, 2, 200)],
    dieuKien: [dk("lon", "Gấp ít nhất", { x: nguong("Gấp ít nhất", 1.5, "lần", 0, 50, 0.1, [1.2, 1.5, 2, 3]) }), dk("nho", "Thấp hơn", { x: nguong("Dưới", 0.7, "lần", 0, 50, 0.1) })],
  },
  bien_dong: {
    nhom: "khac",
    nhan: "Giá thay đổi qua N nến",
    ngan: "Đổi giá",
    thamSo: [so("n", "Số nến", 3, 1, 200)],
    dieuKien: [dk("tang", "Tăng ít nhất", { x: nguong("Ít nhất", 10, "%", 0, 1000, 0.5) }), dk("giam", "Giảm ít nhất", { x: nguong("Ít nhất", 10, "%", 0, 100, 0.5) })],
  },
  cci: { nhom: "dongLuong", nhan: "CCI", ngan: "CCI", le: 0, thamSo: [so("n", "Chu kỳ", 20, 2, 200)], dieuKien: DK_MUC({ thap: -100, cao: 100, min: -1000, max: 1000, hayThap: [-200, -100, 0], hayCao: [0, 100, 200] }), chuoi: (b, p) => cci(b, p.n) },
  willr: { nhom: "dongLuong", nhan: "Williams %R", ngan: "Williams %R", le: 0, thamSo: [so("n", "Chu kỳ", 14, 2, 200)], dieuKien: DK_MUC({ thap: -80, cao: -20, min: -100, max: 0, hayThap: [-90, -80, -50], hayCao: [-50, -20, -10], giua: -80 }), chuoi: (b, p) => williamsR(b, p.n) },
  stochrsi: {
    nhom: "dongLuong",
    nhan: "Stochastic RSI",
    ngan: "StochRSI",
    thamSo: [so("rsi", "Chu kỳ RSI", 14, 2, 100), so("n", "Chu kỳ Stoch", 14, 2, 100), so("k", "Làm mượt %K", 3, 1, 50), so("d", "Làm mượt %D", 3, 1, 50)],
    dieuKien: [
      dk("nho", "%K nhỏ hơn mức", { x: muc("Mức", 20) }),
      dk("lon", "%K lớn hơn mức", { x: muc("Mức", 80) }),
      dk("cat_len", "%K vừa cắt lên %D", { x: nenGan() }),
      dk("cat_xuong", "%K vừa cắt xuống %D", { x: nenGan() }),
    ],
  },
  rsi_pk: {
    nhom: "dongLuong",
    nhan: "RSI phân kỳ",
    ngan: "Phân kỳ",
    thamSo: [chon("kieu", "Loại", "tat_ca", [["tat_ca", "Cả 3 loại"], ["chat", "Chặt"], ["som", "Sớm"], ["xa", "Xa"]])],
    dieuKien: [
      dk("tang", "Phân kỳ tăng (ở đáy) mới xuất hiện", { x: nguong("Đáy trong", 10, "nến gần nhất", 1, 60, 1, [3, 5, 10, 20]) }),
      dk("giam", "Phân kỳ giảm (ở đỉnh) mới xuất hiện", { x: nguong("Đỉnh trong", 10, "nến gần nhất", 1, 60, 1, [3, 5, 10, 20]) }),
    ],
  },
  cat_ma: {
    nhom: "xuHuong",
    nhan: "Hai đường MA / EMA cắt nhau",
    ngan: "Cắt MA",
    thamSo: [chon("kieu", "Loại đường", "ma", [["ma", "MA"], ["ema", "EMA"]]), so("nhanh", "Đường nhanh", 20, 2, 400), so("cham", "Đường chậm", 50, 2, 400)],
    dieuKien: DK_CAT,
    haiChuoi: (b, p) => (p.kieu === "ema" ? [ema(dongCua(b), p.nhanh), ema(dongCua(b), p.cham)] : [trungBinhDon(b, p.nhanh), trungBinhDon(b, p.cham)]),
  },
  tk_kj: {
    nhom: "xuHuong",
    nhan: "Tenkan cắt Kijun (Ichimoku)",
    ngan: "Tenkan/Kijun",
    thamSo: [so("tenkan", "Tenkan", 9, 2, 300), so("kijun", "Kijun", 17, 2, 300)],
    dieuKien: DK_CAT,
    haiChuoi: (b, p) => [trungDiemCaoThap(b, p.tenkan), trungDiemCaoThap(b, p.kijun)],
  },
  mcdx: {
    nhom: "klDongTien",
    nhan: "MCDX (dòng tiền Banker)",
    ngan: "Banker",
    le: 0,
    thamSo: [so("n", "Chu kỳ RSI", MCDX_BANKER.chuKy, 2, 200), so("goc", "Mức gốc", MCDX_BANKER.goc, 0, 100), so("nhay", "Độ nhạy", MCDX_BANKER.nhay, 0.1, 5, 0.1)],
    dieuKien: [
      dk("lon", "Banker từ mức này trở lên", { x: MUC_PCT("Ít nhất", 50, [25, 50, 75]) }),
      dk("nho", "Banker không quá mức này", { x: MUC_PCT("Không quá", 25, [0, 25, 50]) }),
      dk("xuat_hien", "Banker vừa xuất hiện (từ 0 đi lên)", { x: nenGan(5) }),
      dk("vuot_len", "Banker vừa vượt lên trên mức (3 nến)", { x: MUC_PCT("Mức", 50, [25, 50, 75]) }),
      dk("roi_xuong", "Banker vừa rơi xuống dưới mức (3 nến)", { x: MUC_PCT("Mức", 50, [25, 50, 75]) }),
    ],
    // thang goc 0..20 -> %
    chuoi: (b, p) => mcdx(dongCua(b), { chuKy: p.n, goc: p.goc, nhay: p.nhay }).map((v) => (v == null ? null : v * 5)),
  },
  cmf: { nhom: "klDongTien", nhan: "CMF (dòng tiền Chaikin)", ngan: "CMF", le: 2, thamSo: [so("n", "Chu kỳ", 20, 2, 200)], dieuKien: DK_MUC({ thap: -0.1, cao: 0.1, min: -1, max: 1, buoc: 0.01, hayThap: [-0.2, -0.1, 0], hayCao: [0, 0.1, 0.2] }), chuoi: (b, p) => cmf(b, p.n) },
  obv: {
    nhom: "klDongTien",
    nhan: "OBV (khối lượng cộng dồn)",
    ngan: "OBV",
    thamSo: [so("n", "Số nến", 20, 2, 300)],
    dieuKien: [
      dk("vuot_dinh", "OBV vượt đỉnh của N nến trước"),
      dk("truoc_gia", "OBV vượt đỉnh mà giá chưa vượt"),
      dk("thung_day", "OBV thủng đáy của N nến trước"),
      dk("tren_tb", "OBV trên trung bình N nến"),
      dk("duoi_tb", "OBV dưới trung bình N nến"),
    ],
  },
  atr: {
    nhom: "khac",
    nhan: "ATR (biên độ dao động)",
    ngan: "ATR",
    thamSo: [so("n", "Chu kỳ", 14, 2, 200)],
    dieuKien: [dk("lon", "Dao động từ mức này trở lên", { x: MUC_PCT("Ít nhất", 3, [2, 3, 5]) }), dk("nho", "Dao động không quá", { x: MUC_PCT("Không quá", 2, [1, 2, 3]) })],
  },
  boll_rong: {
    nhom: "khac",
    nhan: "Độ rộng Bollinger (thắt nút cổ chai)",
    ngan: "Độ rộng BB",
    thamSo: [so("n", "Chu kỳ", 20, 2, 300), so("k", "Độ lệch chuẩn", 2, 0.5, 5, 0.1)],
    dieuKien: [
      dk("hep_nhat", "Đang hẹp nhất trong N nến", { x: nguong("Trong", 60, "nến", 10, 300, 1, [20, 60, 120]) }),
      dk("nho", "Độ rộng không quá (đang thắt)", { x: MUC_PCT("Không quá", 8, [5, 8, 12], 500) }),
      dk("lon", "Độ rộng từ (đang mở)", { x: MUC_PCT("Ít nhất", 20, [15, 20, 30], 500) }),
    ],
  },
  dinh_day: {
    nhom: "khac",
    nhan: "Vị trí so với đỉnh / đáy N nến",
    ngan: "Đỉnh đáy",
    thamSo: [so("n", "Số nến", 52, 2, 400)],
    dieuKien: [
      dk("sat_dinh", "Sát đỉnh (thấp hơn đỉnh không quá)", { x: phanTram("Không quá", 5, 100, [3, 5, 10]) }),
      dk("vuot_dinh", "Đóng cửa vượt đỉnh của N nến trước"),
      dk("xa_dinh", "Đã giảm sâu (thấp hơn đỉnh ít nhất)", { x: phanTram("Ít nhất", 30) }),
      dk("sat_day", "Sát đáy (cao hơn đáy không quá)", { x: phanTram("Không quá", 10, 500) }),
    ],
  },
};

Object.assign(LOAI, {
  pe: bangSo("dinhGia", "P/E (giá trên lợi nhuận)", "P/E", "cb_pe", "Càng thấp càng rẻ so với lợi nhuận. Mã đang lỗ không được tính.", { mac: "duoi", muc: 10, khoang: [5, 15], hayDung: [8, 10, 12, 15], chiSoDuong: true }),
  pb: bangSo("dinhGia", "P/B (giá trên giá trị sổ sách)", "P/B", "cb_pb", "Càng thấp càng rẻ so với tài sản.", { mac: "duoi", muc: 1.5, khoang: [0.5, 2], hayDung: [1, 1.5, 2, 3], chiSoDuong: true, le: 2 }),
  roe: bangSo("chatLuong", "ROE (lãi trên vốn chủ)", "ROE", "cb_roe", "Mỗi 100 đồng vốn chủ làm ra bao nhiêu đồng lãi.", { muc: 12, khoang: [10, 25], donVi: "%", hayDung: [10, 12, 15, 20] }),
  diem_f: bangSo("chatLuong", "Điểm F (Piotroski, 0 đến 9)", "Điểm F", "cb_f", "Sức khoẻ tài chính. Không tính ngân hàng, chứng khoán, bảo hiểm.", { muc: 7, khoang: [5, 9], hayDung: [5, 6, 7, 8], le: 0 }),
  diem_360: bangSo("chatLuong", "Điểm đánh giá 360 (0 đến 10)", "Điểm 360", "cb_360", "Điểm tổng hợp định giá, tăng trưởng, hiệu quả, sức khoẻ, cổ tức.", { muc: 6, khoang: [5, 8], hayDung: [5, 6, 7], le: 1 }),
  bien_ln: bangSo("chatLuong", "Biên lợi nhuận ròng", "Biên LN", "cb_bien_ln", "Lợi nhuận sau thuế chia doanh thu. Càng cao càng có lời trên mỗi đồng bán ra.", { muc: 10, khoang: [5, 20], donVi: "%", hayDung: [5, 10, 15, 20] }),
  diem_z: bangSo("chatLuong", "Điểm Z″ (Altman, rủi ro phá sản)", "Điểm Z″", "cb_z2", "Từ 5,85: an toàn. 4,15 đến 5,85: vùng xám. Dưới 4,15: nguy cơ. Không tính ngân hàng, chứng khoán, bảo hiểm.", { muc: 5.85, khoang: [4.15, 5.85], hayDung: [4.15, 5.85, 8], le: 2 }),
  ln_quy: bangSo("tangTruong", "Tăng trưởng lợi nhuận quý gần nhất", "LN quý", "cb_ln_quy", "So với cùng quý năm trước.", { muc: 20, khoang: [0, 50], donVi: "%", hayDung: [0, 20, 30, 50] }),
  ln_4q: bangSo("tangTruong", "Tăng trưởng lợi nhuận 4 quý", "LN 4 quý", "cb_ln_4q", "Tổng 4 quý gần nhất so với 4 quý trước đó.", { muc: 15, khoang: [0, 50], donVi: "%", hayDung: [0, 15, 30, 50] }),
  dt_4q: bangSo("tangTruong", "Tăng trưởng doanh thu 4 quý", "DT 4 quý", "cb_dt_4q", "Tổng 4 quý gần nhất so với 4 quý trước đó.", { muc: 10, khoang: [0, 30], donVi: "%", hayDung: [0, 10, 20, 30] }),
  co_tuc: bangSo("tangTruong", "Tỷ suất cổ tức tiền mặt", "Cổ tức", "cb_cotuc", "Cổ tức 4 quý chia cho vốn hoá. Không tính ngân hàng, chứng khoán, bảo hiểm.", { muc: 5, khoang: [3, 10], donVi: "%", hayDung: [3, 5, 7, 10] }),
  von_hoa: bangSo("thanhKhoan", "Vốn hoá", "Vốn hoá", "von_hoa_ty", "Quy mô doanh nghiệp theo giá thị trường.", { muc: 1000, khoang: [500, 5000], donVi: "tỷ", hayDung: [500, 1000, 5000, 10000], coBan: false, anCot: true, le: 0 }),
  gtgd: bangSo("thanhKhoan", "Giá trị giao dịch TB 20 phiên", "GTGD TB20", "gtgd_tb20", "Thanh khoản. Mã quá thấp khó mua bán.", { muc: 5, khoang: [5, 50], donVi: "tỷ / phiên", hayDung: [1, 5, 10, 50], coBan: false, anCot: true }),
  nn_rong: {
    nguon: "bang",
    nhom: "khoiNgoai",
    nhan: "Khối ngoại mua / bán ròng",
    ngan: "Khối ngoại",
    moTa: "Giá trị khối ngoại mua trừ bán trong các phiên gần nhất.",
    canKhoiNgoai: true,
    thamSo: [chon("n", "Cộng dồn", "5", [["1", "1 phiên"], ["5", "5 phiên"], ["10", "10 phiên"]])],
    dieuKien: [
      dk("mua", "Mua ròng ít nhất", { x: nguong("Ít nhất", 20, "tỷ", 0, 1e6, 0.1, [5, 20, 50, 100]) }),
      dk("ban", "Bán ròng ít nhất", { x: nguong("Ít nhất", 20, "tỷ", 0, 1e6, 0.1, [5, 20, 50, 100]) }),
      dk("mua_lien", "Mua ròng liên tiếp", { x: nguong("Ít nhất", 3, "phiên", 1, 10, 1, [2, 3, 5]) }),
    ],
  },
});

Object.assign(LOAI, {
  wyckoff: {
    nhom: "wyckoff",
    nhan: "Vùng Wyckoff (đi ngang)",
    ngan: "Wyckoff",
    ghiChu: GHI_CHU_WK,
    khung: ["D", "W"],
    thamSo: [
      chon("vung", "Loại vùng", "ca", [["ca", "Cả hai"], ["tich", "Sau nhịp giảm"], ["phan", "Sau nhịp tăng"]]),
      chon("ben", "Cung cầu trong vùng", "ca", [["ca", "Không lọc"], ["cau", "Cầu đang lấn"], ["cung", "Cung đang lấn"], ["can", "Đang giằng co"]]),
      chon("rong", "Độ rộng vùng", "ca", [["ca", "Không lọc"], ["hep", "Hẹp, dưới 20%"], ["vua", "Vừa, 20–35%"], ["rong", "Rộng, từ 35%"]]),
      so("dai", "Vùng kéo dài ít nhất (nến)", 0, 0, 400, 5),
    ],
    dieuKien: [
      dkNhom("Theo vị trí giá", "gan_day", "Còn đi ngang, giá ở phần dưới vùng", { x: phanTram("Cách đáy vùng tối đa (theo bề cao)", 33, 100, [10, 20, 33]) }),
      dkNhom("Theo vị trí giá", "trong", "Đang đi ngang trong vùng (chỗ nào cũng được)"),
      dkNhom("Theo vị trí giá", "gan_dinh", "Còn đi ngang, giá ở phần trên vùng", { x: phanTram("Cách đỉnh vùng tối đa (theo bề cao)", 33, 100, [10, 20, 33]) }),
      dkNhom("Theo vị trí giá", "duoi_day", "Đang thủng đáy vùng, chưa xác nhận đã rời"),
      dkNhom("Theo pha", "pha_a", "Pha A: vừa chặn đà, chưa thử lại cao trào"),
      dkNhom("Theo pha", "pha_b", "Pha B: đã thử lại, đang đi ngang xây nguyên nhân"),
      dkNhom("Theo pha", "pha_c", "Pha C: đã thử biên (Spring, rũ, UT) và giữ được"),
      dkNhom("Theo pha", "pha_d", "Pha D: đã có phiên mạnh sau phép thử, chưa rời vùng"),
      dkNhom("Theo pha", "pha_e", "Pha E: đã rời vùng theo chiều chờ đợi", { x: nenGan(10) }),
      dkNhom("Theo sự kiện", "spring", "Vừa Spring / rũ bỏ, còn giữ được (vùng sau giảm)", { x: nenGan(10) }),
      dkNhom("Theo sự kiện", "sos", "Vừa có phiên mạnh SOS, chưa rời vùng (vùng sau giảm)", { x: nenGan(10) }),
      dkNhom("Theo sự kiện", "lps", "Vừa có điểm đỡ cuối LPS hoặc cung cuối LPSY", { x: nenGan(15) }),
      dkNhom("Theo sự kiện", "ut", "Vừa vượt giả phía đỉnh UT / UTAD, còn bị đẩy lại (vùng sau tăng)", { x: nenGan(10) }),
      dkNhom("Theo sự kiện", "sow", "Vừa có phiên giảm mạnh SOW, chưa rời vùng (vùng sau tăng)", { x: nenGan(10) }),
      dkNhom("Theo sự kiện", "thoat_len", "Vừa thoát lên khỏi vùng", { x: nenGan(10) }),
      dkNhom("Theo sự kiện", "thoat_xuong", "Vừa thủng xuống khỏi vùng", { x: nenGan(10) }),
    ],
  },
  cau_goc: {
    nhom: "wyckoff",
    nhan: "Về vùng cầu gốc nhịp tăng",
    ngan: "Vùng cầu gốc",
    ghiChu: GHI_CHU_CAU,
    khung: ["D"],
    thamSo: [chon("song", "Nhịp tính từ", "10", [["10", "Sóng từ 10%"], ["20", "Sóng từ 20%"]])],
    dieuKien: [
      dk("gan", "Giá đang về sát vùng", { x: phanTram("Cách mép trên vùng tối đa", 5, 30, [2, 5, 8]) }),
      dk("trong", "Giá đang nằm trong vùng"),
    ],
  },
});
for (const [k, v] of Object.entries(MO_TA_LOAI)) LOAI[k].moTa = v;

export const laBang = (d) => LOAI[d?.loai]?.nguon === "bang";

// gan so lieu co ban (lib/phanTichCoBanDb.js layBangCoBan) vao tung dong tin hieu
export function gopCoBan(ds, hang) {
  const theoMa = new Map((hang ?? []).map((h) => [h.ma, h]));
  return ds.map((r) => {
    const c = theoMa.get(r.ma);
    return c ? { ...r, cb_co: 1, cb_quy: c.quy, cb_pe: c.pe, cb_pb: c.pb, cb_roe: c.roe, cb_cotuc: c.coTuc, cb_ln_quy: c.lnQuyYoY, cb_ln_4q: c.lnYoY, cb_dt_4q: c.dtYoY, cb_f: c.f, cb_360: c.d360, cb_bien_ln: c.bienLN, cb_z2: c.z2 } : r;
  });
}

// 1 dong cua bang + 1 dieu kien tren bang. khoiNgoai = { MA: [rong phien moi nhat, ..., toi da 10 phien] } don vi ty dong.
export function danhGiaBang(r, d, khoiNgoai = null) {
  const def = LOAI[d.loai];
  if (!def || def.nguon !== "bang") return THIEU;
  const { x, y } = d;
  if (d.loai === "nn_rong") {
    const chuoi = khoiNgoai?.[r.ma];
    if (!chuoi?.length) return THIEU;
    if (d.dk === "mua_lien") {
      let dem = 0;
      while (dem < chuoi.length && chuoi[dem] > 0) dem++;
      return ketQuaSo(dem >= x, dem);
    }
    const n = Number(d.ts.n);
    if (chuoi.length < n) return THIEU;
    const tong = Math.round(chuoi.slice(0, n).reduce((a, b) => a + b, 0) * 100) / 100;
    return ketQuaSo(d.dk === "mua" ? tong > 0 && tong >= x : tong < 0 && -tong >= x, tong);
  }
  const tho = r[def.truong];
  const v = tho == null || tho === "" ? NaN : Number(tho);
  if (!Number.isFinite(v)) {
    // co bao cao ma khong co P/E, P/B = dang lo / von am: khong khop, khong phai "thieu so lieu"
    return def.chiSoDuong && r.cb_co ? { khop: false, thieu: false, giaTri: null, sapXep: null } : THIEU;
  }
  if (def.chiSoDuong && v <= 0) return ketQuaSo(false, v);
  const khop = d.dk === "tren" ? v >= x : d.dk === "duoi" ? v <= x : v >= Math.min(x, y) && v <= Math.max(x, y);
  return ketQuaSo(khop, v);
}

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
  // loai chi chay o vai khung (Wyckoff: Ngay / Tuan; vung cau goc: Ngay - dung khung da kiem)
  const khung = d.khung ? (d.khung.includes(raw.khung) ? raw.khung : d.khung[0]) : TEN_KHUNG[raw.khung] ? raw.khung : "D";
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

// ---------- WYCKOFF va VUNG CAU GOC ----------
const TEN_VUNG = { tich: "sau nhịp giảm", phan: "sau nhịp tăng" };
const KHONG_VUNG = { khop: false, thieu: false, giaTri: null, sapXep: 9999, chinh: "không có vùng", phu: "" };
const khoangGia = (a, b) => `${soVN(a, 2)} – ${soVN(b, 2)}`;

function danhGiaWyckoff(toanBo, d) {
  const bars = d.khung === "W" ? toanBo.slice(-SO_TUAN_WYCKOFF) : toanBo;
  if (bars.length < 120) return THIEU;
  const wk = docWyckoff(bars); // cung ham voi lop Wyckoff tren bieu do
  if (!wk) return KHONG_VUNG;
  const T = bars.length - 1, c = bars[T].c;
  const { lo, hi, viTri } = wk.vung;
  const { x, dk: k, ts } = d;
  const con = !wk.thoat;
  const cach = (i) => (i == null ? 9999 : T - i); // so nen tu su kien den nay
  const diemCuoi = (...ma) => wk.diem.findLast((p) => ma.includes(p.ma));
  let khop, sapXep = viTri, suKien = null;
  if (k === "gan_day") khop = con && c >= lo && viTri * 100 <= x;
  else if (k === "duoi_day") [khop, sapXep] = [con && c < lo, -viTri];
  else if (k === "gan_dinh") [khop, sapXep] = [con && c <= hi && (1 - viTri) * 100 <= x, 1 - viTri];
  else if (k === "trong") khop = con && c >= lo && c <= hi;
  else if (k === "pha_e") {
    suKien = sapXep = cach(wk.thoat?.i);
    khop = wk.pha === "E" && suKien < x && (wk.thoat.huong > 0 ? c > hi : c < lo);
  } else if (k.startsWith("pha_")) khop = con && wk.pha === k.slice(4).toUpperCase();
  else if (k === "spring") {
    const r = wk.ru;
    suKien = sapXep = cach(r?.i);
    khop = con && wk.loai === "tich" && !!r && suKien < x && c >= (r.p < lo ? lo : r.moc);
  } else if (k === "ut") {
    const r = wk.ru;
    suKien = sapXep = cach(r?.i);
    khop = con && wk.loai === "phan" && !!r && suKien < x && c <= (r.p > hi ? hi : r.moc);
  } else if (k === "sos" || k === "sow") {
    suKien = sapXep = cach(wk.iD);
    const tich = k === "sos";
    khop = con && wk.loai === (tich ? "tich" : "phan") && suKien < x && (tich ? c >= bars[wk.iD].l : c <= bars[wk.iD].h);
  } else if (k === "lps") {
    const p = diemCuoi("LPS", "LPSY");
    suKien = sapXep = cach(p?.i);
    khop = con && !!p && suKien < x && (p.ma === "LPS" ? c >= p.p : c <= p.p);
  } else {
    const len = k === "thoat_len";
    suKien = sapXep = cach(wk.thoat?.i);
    khop = !!wk.thoat && wk.thoat.huong > 0 === len && suKien < x && (len ? c > hi : c < lo);
  }
  // thong so loc them, ap cho moi dieu kien
  if (ts.vung !== "ca" && wk.loai !== ts.vung) khop = false;
  if (ts.ben !== "ca" && wk.ben !== ts.ben) khop = false;
  if (ts.rong !== "ca" && nhomRong(wk.vung.bienDo) !== ts.rong) khop = false;
  if (wk.vung.soNen < ts.dai) khop = false;
  const viTriChu = viTri < 0 ? "dưới đáy vùng" : viTri > 1 ? "trên đỉnh vùng" : `ở ${soVN(viTri * 100, 0)}% từ đáy`;
  const nenTruoc = suKien == null || suKien === 9999 ? viTriChu : suKien === 0 ? "nến này" : `${suKien} nến trước`;
  const pha = wk.pha === "vo" ? "vùng gãy" : `pha ${wk.pha}`;
  return { khop, thieu: false, giaTri: viTri, sapXep, chinh: khoangGia(lo, hi), phu: `${pha} · ${nenTruoc} · ${TEN_VUNG[wk.loai]}` };
}

function danhGiaCauGoc(bars, d) {
  if (bars.length < 120) return THIEU;
  const v = vungCauDangCanh(bars, Number(d.ts.song) / 100);
  if (!v) return KHONG_VUNG;
  const c = bars[bars.length - 1].c;
  const cach = (c / v.Z - 1) * 100;
  const khop = c >= v.L && (d.dk === "trong" ? c <= v.Z : cach <= d.x);
  return { khop, thieu: false, giaTri: cach, sapXep: Math.abs(cach), chinh: khoangGia(v.L, v.Z), phu: `${cach > 0 ? `trên vùng ${soVN(cach)}%` : "trong vùng"} · giảm ${soVN(v.giamTuDinh * 100, 0)}% từ đỉnh` };
}

// 1 ma + 1 dieu kien -> { khop, thieu (chua du lich su), sapXep, + duong/cach (loai duong) hoac giaTri (loai khac) }
export function danhGia(bars, d) {
  const def = LOAI[d.loai];
  if (!def || def.nguon === "bang" || !bars || bars.length < 2) return THIEU;
  if (def.nhom === "duong") return danhGiaDuong(bars, def, d);
  if (d.loai === "wyckoff") return danhGiaWyckoff(bars, d);
  if (d.loai === "cau_goc") return danhGiaCauGoc(bars, d);
  const i = bars.length - 1;
  const { x, y, ts } = d;
  switch (d.loai) {
    case "rsi":
    case "mfi":
    case "cci":
    case "willr":
    case "cmf": {
      const s = def.chuoi(bars, ts);
      const v = s[i];
      if (!hopLe(v)) return THIEU;
      const khop = d.dk === "nho" ? v < x : d.dk === "lon" ? v > x : d.dk === "khoang" ? v >= Math.min(x, y) && v <= Math.max(x, y) : vuaCat(s, x, 3, d.dk === "vuot_len");
      return ketQuaSo(khop, v);
    }
    case "stoch":
    case "stochrsi": {
      const r = d.loai === "stoch" ? stochastic(bars, ts.n, ts.k, ts.d) : stochRsi(dongCua(bars), ts.rsi, ts.n, ts.k, ts.d);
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
      if (d.dk === "vuot_dinh") {
        if (bars.length < ts.n + 1) return THIEU;
        let dinhTruoc = -Infinity;
        for (let j = i - ts.n; j < i; j++) dinhTruoc = Math.max(dinhTruoc, bars[j].h);
        const v = (bars[i].c / dinhTruoc - 1) * 100;
        return ketQuaSo(v > 0, v);
      }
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
    case "rsi_pk": {
      if (bars.length < 30) return THIEU;
      const r = rsi(dongCua(bars), 14);
      // cung ham + cung k = 2 voi bieu do; "cach" dem tu day / dinh MOI den nen cuoi (0 = chinh nen cuoi)
      const ham = { chat: [phanKyRSI], som: [phanKyRSISom], xa: [phanKyRSIXa], tat_ca: [phanKyRSI, phanKyRSISom, phanKyRSIXa] }[ts.kieu] ?? [phanKyRSI];
      let cach = null;
      for (const f of ham) {
        for (const e of f(bars, r, { k: 2 })) {
          if (e.loai === d.dk && (cach == null || i - e.i2 < cach)) cach = i - e.i2;
        }
      }
      return { khop: cach != null && cach < x, thieu: false, giaTri: cach, sapXep: cach ?? 9999 };
    }
    case "rsi_cat": {
      const [r, e, w] = def.baChuoi(bars, ts);
      if (!hopLe(r[i]) || !hopLe(e[i]) || !hopLe(w[i])) return THIEU;
      const cat = { ema_len: [e, w, true], ema_xuong: [e, w, false], rsi_len_ema: [r, e, true], rsi_xuong_ema: [r, e, false], rsi_len_wma: [r, w, true], rsi_xuong_wma: [r, w, false] }[d.dk];
      const khop = cat ? vuaCat(cat[0], cat[1], x, cat[2]) : d.dk === "ema_tren" ? e[i] > w[i] : d.dk === "ema_duoi" ? e[i] < w[i] : d.dk === "xep_tang" ? r[i] > e[i] && e[i] > w[i] : r[i] < e[i] && e[i] < w[i];
      return ketQuaSo(khop, r[i], { giaTri2: e[i], giaTri3: w[i] });
    }
    case "cat_ma":
    case "tk_kj": {
      const [a, b] = def.haiChuoi(bars, ts);
      if (!hopLe(a[i]) || !hopLe(b[i])) return THIEU;
      const v = (a[i] / b[i] - 1) * 100; // duong nhanh cach duong cham bao nhieu %
      const khop = d.dk === "tren" ? v > 0 : d.dk === "duoi" ? v < 0 : vuaCat(a, b, x, d.dk === "cat_len");
      return ketQuaSo(khop, v);
    }
    case "mcdx": {
      const s = def.chuoi(bars, ts);
      const v = s[i];
      if (!hopLe(v)) return THIEU;
      const khop = d.dk === "lon" ? v >= x : d.dk === "nho" ? v <= x : d.dk === "xuat_hien" ? vuaCat(s, 0, x, true) : vuaCat(s, x, 3, d.dk === "vuot_len");
      return ketQuaSo(khop, v);
    }
    case "obv": {
      if (bars.length < ts.n + 1) return THIEU;
      const s = obv(bars);
      let klTB = 0;
      for (let j = i - ts.n + 1; j <= i; j++) klTB += bars[j].v || 0;
      klTB /= ts.n;
      if (!(klTB > 0)) return THIEU;
      let caoObv = -Infinity, thapObv = Infinity, caoGia = -Infinity, tong = 0;
      for (let j = i - ts.n; j < i; j++) {
        caoObv = Math.max(caoObv, s[j]);
        thapObv = Math.min(thapObv, s[j]);
        caoGia = Math.max(caoGia, bars[j].h);
      }
      for (let j = i - ts.n + 1; j <= i; j++) tong += s[j];
      const tb = tong / ts.n;
      const khop = d.dk === "vuot_dinh" ? s[i] > caoObv : d.dk === "thung_day" ? s[i] < thapObv : d.dk === "truoc_gia" ? s[i] > caoObv && bars[i].c <= caoGia : d.dk === "tren_tb" ? s[i] > tb : s[i] < tb;
      // gia tri hien: KL rong n nen = may lan KL trung binh 1 nen
      return ketQuaSo(khop, (s[i] - s[i - ts.n]) / klTB);
    }
    case "atr": {
      if (bars.length < ts.n + 1) return THIEU;
      const v = (atr(bars, ts.n)[i] / bars[i].c) * 100;
      if (!hopLe(v)) return THIEU;
      return ketQuaSo(d.dk === "lon" ? v >= x : v <= x, v);
    }
    case "boll_rong": {
      const r = bollinger(dongCua(bars), ts.n, ts.k);
      const rong = (j) => (r.mid[j] > 0 ? ((r.tren[j] - r.duoi[j]) / r.mid[j]) * 100 : null);
      const v = rong(i);
      if (!hopLe(v)) return THIEU;
      if (d.dk === "hep_nhat") {
        if (bars.length < ts.n + x - 1) return THIEU;
        let khop = true;
        for (let j = i - x + 1; j < i && khop; j++) if (rong(j) != null && rong(j) < v) khop = false;
        return ketQuaSo(khop, v);
      }
      return ketQuaSo(d.dk === "nho" ? v <= x : v >= x, v);
    }
    default:
      return THIEU;
  }
}

// ---------- NHAN HIEN THI ----------
const soVN = (v, le = 1) => v.toLocaleString("vi-VN", { maximumFractionDigits: le, minimumFractionDigits: 0 });

// Ten cot tren bang: "Cân bằng · Tháng"
export const tenCot = (d) => {
  const def = LOAI[d.loai];
  if (d.loai === "nn_rong") return d.dk === "mua_lien" ? "NN mua liên tiếp" : `Khối ngoại ${d.ts.n} phiên`;
  return def.nguon === "bang" ? def.ngan : `${def.ngan} · ${TEN_KHUNG[d.khung].nhan}`;
};

// CHU NGAN tren nhan dieu kien (hang nhan o dau ket qua): "ROE ≥ 12%", "RSI · Tuần: dưới 40"
const NGAN_DUONG = { ve_ho_tro: "về sát hỗ trợ ≤", cham_giu: "chạm hỗ trợ và giữ ≤", quanh: "quanh đường ≤", trong_vung: "trong vùng hai đường", tren: "trên đường", duoi: "dưới đường", vuot_len: "vừa vượt lên", thung: "vừa thủng xuống", gan_khang_cu: "sắp tới kháng cự ≤" };
export function nhanNgan(d) {
  const def = LOAI[d.loai];
  const c = timDieuKien(d.loai, d.dk);
  const s = (v) => Number(v).toLocaleString("vi-VN", { maximumFractionDigits: 2 });
  if (def.nguon === "bang") {
    if (d.loai === "nn_rong") return d.dk === "mua_lien" ? `NN mua liên tiếp ≥ ${s(d.x)} phiên` : `NN ${d.dk === "mua" ? "mua" : "bán"} ròng ${d.ts.n} phiên ≥ ${s(d.x)} tỷ`;
    const dv = def.donVi === "%" ? "%" : def.donVi.startsWith("tỷ") ? " tỷ" : "";
    if (d.dk === "khoang") return `${def.ngan} ${s(Math.min(d.x, d.y))} – ${s(Math.max(d.x, d.y))}${dv}`;
    return `${def.ngan} ${d.dk === "tren" ? "≥" : "≤"} ${s(d.x)}${dv}`;
  }
  const dau = `${def.ngan} · ${TEN_KHUNG[d.khung].nhan}: `;
  if (def.nhom === "duong") {
    const chu = NGAN_DUONG[d.dk] ?? c.nhan.toLowerCase();
    if (!c.x) return dau + chu;
    return dau + (c.x.donVi === "%" ? `${chu} ${s(d.x)}%` : `${chu} trong ${s(d.x)} nến`);
  }
  const k = d.dk;
  switch (d.loai) {
    case "wyckoff": {
      const chu = {
        gan_day: `phần dưới vùng ≤ ${s(d.x)}%`, duoi_day: "đang thủng đáy vùng", gan_dinh: `phần trên vùng ≤ ${s(d.x)}%`, trong: "đang đi ngang",
        pha_a: "pha A", pha_b: "pha B", pha_c: "pha C", pha_d: "pha D", pha_e: `pha E trong ${s(d.x)} nến`,
        spring: `Spring trong ${s(d.x)} nến`, sos: `SOS trong ${s(d.x)} nến`, lps: `LPS / LPSY trong ${s(d.x)} nến`, ut: `UT trong ${s(d.x)} nến`, sow: `SOW trong ${s(d.x)} nến`,
        thoat_len: `thoát lên trong ${s(d.x)} nến`, thoat_xuong: `thủng xuống trong ${s(d.x)} nến`,
      }[k];
      const them = [
        d.ts.vung !== "ca" && TEN_VUNG[d.ts.vung],
        d.ts.ben !== "ca" && { cau: "cầu lấn", cung: "cung lấn", can: "giằng co" }[d.ts.ben],
        d.ts.rong !== "ca" && { hep: "vùng hẹp", vua: "vùng vừa", rong: "vùng rộng" }[d.ts.rong],
        d.ts.dai > 0 && `≥ ${s(d.ts.dai)} nến`,
      ].filter(Boolean);
      return dau + chu + (them.length ? ` (${them.join(", ")})` : "");
    }
    case "cau_goc":
      return dau + (k === "trong" ? "giá trong vùng" : `cách vùng ≤ ${s(d.x)}%`) + (d.ts.song === "10" ? "" : " (sóng 20%)");
    case "rsi":
    case "mfi":
    case "cci":
    case "willr":
    case "cmf":
      return dau + (k === "nho" ? `dưới ${s(d.x)}` : k === "lon" ? `trên ${s(d.x)}` : k === "khoang" ? `${s(Math.min(d.x, d.y))} – ${s(Math.max(d.x, d.y))}` : k === "vuot_len" ? `vượt lên ${s(d.x)}` : `rơi xuống ${s(d.x)}`);
    case "stoch":
    case "stochrsi":
      return dau + (k === "nho" ? `%K dưới ${s(d.x)}` : k === "lon" ? `%K trên ${s(d.x)}` : k === "cat_len" ? "%K cắt lên %D" : "%K cắt xuống %D");
    case "macd":
      return dau + { cat_len: "cắt lên tín hiệu", cat_xuong: "cắt xuống tín hiệu", tren_th: "trên tín hiệu", duoi_th: "dưới tín hiệu", tren_0: "trên 0", duoi_0: "dưới 0" }[k];
    case "adx":
      return dau + (k === "tang_manh" ? `tăng mạnh > ${s(d.x)}` : k === "giam_manh" ? `giảm mạnh > ${s(d.x)}` : k === "manh" ? `trên ${s(d.x)}` : `dưới ${s(d.x)}`);
    case "kl":
      return dau + (k === "lon" ? `gấp ≥ ${s(d.x)} lần` : `dưới ${s(d.x)} lần`);
    case "bien_dong":
      return dau + `${k === "tang" ? "tăng" : "giảm"} ≥ ${s(d.x)}% trong ${d.ts.n} nến`;
    case "dinh_day":
      return dau + (k === "vuot_dinh" ? `vượt đỉnh ${d.ts.n} nến` : k === "sat_dinh" ? `cách đỉnh ${d.ts.n} nến ≤ ${s(d.x)}%` : k === "xa_dinh" ? `dưới đỉnh ${d.ts.n} nến ≥ ${s(d.x)}%` : `cách đáy ${d.ts.n} nến ≤ ${s(d.x)}%`);
    case "rsi_pk":
      return dau + `${k === "tang" ? "tăng" : "giảm"} trong ${s(d.x)} nến${d.ts.kieu === "tat_ca" ? "" : ` (${{ chat: "chặt", som: "sớm", xa: "xa" }[d.ts.kieu]})`}`;
    case "rsi_cat": {
      const e = `EMA${d.ts.ema}`;
      const w = `WMA${d.ts.wma}`;
      return dau + { ema_len: `${e} cắt lên ${w}`, ema_xuong: `${e} cắt xuống ${w}`, rsi_len_ema: `RSI cắt lên ${e}`, rsi_xuong_ema: `RSI cắt xuống ${e}`, rsi_len_wma: `RSI cắt lên ${w}`, rsi_xuong_wma: `RSI cắt xuống ${w}`, ema_tren: `${e} trên ${w}`, ema_duoi: `${e} dưới ${w}`, xep_tang: "xếp tăng", xep_giam: "xếp giảm" }[k];
    }
    case "cat_ma":
    case "tk_kj": {
      const ten = d.loai === "tk_kj" ? "Tenkan" : `${d.ts.kieu === "ema" ? "EMA" : "MA"}${d.ts.nhanh}`;
      const kia = d.loai === "tk_kj" ? "Kijun" : `${d.ts.kieu === "ema" ? "EMA" : "MA"}${d.ts.cham}`;
      return `${TEN_KHUNG[d.khung].nhan}: ${ten} ${{ cat_len: "cắt lên", cat_xuong: "cắt xuống", tren: "nằm trên", duoi: "nằm dưới" }[k]} ${kia}`;
    }
    case "mcdx":
      return dau + (k === "lon" ? `≥ ${s(d.x)}%` : k === "nho" ? `≤ ${s(d.x)}%` : k === "xuat_hien" ? `vừa xuất hiện (${s(d.x)} nến)` : k === "vuot_len" ? `vượt lên ${s(d.x)}%` : `rơi xuống ${s(d.x)}%`);
    case "obv":
      return dau + { vuot_dinh: `vượt đỉnh ${d.ts.n} nến`, truoc_gia: `vượt đỉnh ${d.ts.n} nến trước giá`, thung_day: `thủng đáy ${d.ts.n} nến`, tren_tb: `trên trung bình ${d.ts.n}`, duoi_tb: `dưới trung bình ${d.ts.n}` }[k];
    case "atr":
      return dau + `${k === "lon" ? "≥" : "≤"} ${s(d.x)}%`;
    case "boll_rong":
      return dau + (k === "hep_nhat" ? `hẹp nhất ${s(d.x)} nến` : `${k === "nho" ? "≤" : "≥"} ${s(d.x)}%`);
    default:
      return dau + c.nhan;
  }
}

// Chuoi hien trong o bang -> { chinh, phu }
export function hienKetQua(d, kq) {
  if (!kq || kq.thieu) return { chinh: "—", phu: "" };
  const def = LOAI[d.loai];
  if (def.nguon === "bang") {
    const v = kq.giaTri;
    if (v == null) return { chinh: "—", phu: "" };
    if (d.loai === "nn_rong") return { chinh: d.dk === "mua_lien" ? `${v} phiên` : `${v >= 0 ? "+" : "−"}${soVN(Math.abs(v))} tỷ`, phu: "" };
    return { chinh: `${soVN(v, def.le)}${def.donVi === "%" ? "%" : def.donVi.startsWith("tỷ") ? " tỷ" : ""}`, phu: "" };
  }
  if (LOAI[d.loai].nhom === "duong") {
    const c = kq.cach;
    return { chinh: soVN(kq.duong, 2), phu: `${c >= 0 ? "+" : "−"}${soVN(Math.abs(c))}%` };
  }
  if (d.loai === "wyckoff" || d.loai === "cau_goc") return { chinh: kq.chinh, phu: kq.phu };
  if (d.loai === "kl") return { chinh: `${soVN(kq.giaTri)} lần`, phu: "" };
  if (d.loai === "bien_dong" || d.loai === "dinh_day") return { chinh: `${kq.giaTri >= 0 ? "+" : "−"}${soVN(Math.abs(kq.giaTri))}%`, phu: "" };
  if (d.loai === "macd") return { chinh: soVN(kq.giaTri, 2), phu: `tín hiệu ${soVN(kq.giaTri2, 2)}` };
  if (d.loai === "stoch" || d.loai === "stochrsi") return { chinh: soVN(kq.giaTri, 0), phu: `%D ${soVN(kq.giaTri2, 0)}` };
  if (d.loai === "rsi_cat") return { chinh: soVN(kq.giaTri, 0), phu: `EMA ${soVN(kq.giaTri2, 0)} · WMA ${soVN(kq.giaTri3, 0)}` };
  if (d.loai === "rsi_pk") return { chinh: kq.giaTri == null ? "không có" : kq.giaTri === 0 ? "nến này" : `cách ${kq.giaTri} nến`, phu: "" };
  if (d.loai === "cat_ma" || d.loai === "tk_kj" || d.loai === "obv") {
    const v = kq.giaTri;
    return { chinh: `${v >= 0 ? "+" : "−"}${soVN(Math.abs(v))}${d.loai === "obv" ? " lần" : "%"}`, phu: d.loai === "obv" ? "KL ròng / KL TB" : "" };
  }
  if (d.loai === "mcdx") return { chinh: `${soVN(kq.giaTri, 0)}%`, phu: "" };
  if (d.loai === "atr" || d.loai === "boll_rong") return { chinh: `${soVN(kq.giaTri)}%`, phu: "" };
  return { chinh: soVN(kq.giaTri, def.le ?? 1), phu: "" };
}

// Sap xep mac dinh khi chon 1 dieu kien: loai "duong" -> gan duong nhat len dau.
export const chieuSapXep = (d) => (LOAI[d.loai].nhom === "duong" || LOAI[d.loai].nhom === "wyckoff" || d.loai === "rsi_pk" || d.loai === "boll_rong" && d.dk !== "lon" || ["nho", "yeu", "sat_day", "duoi", "ban", "thung_day", "duoi_tb", "ema_len", "rsi_len_ema", "rsi_len_wma"].includes(d.dk) ? "asc" : "desc");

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
  return [...bars, { t: ngay, o: gia, h: gia, l: gia, c: gia, v: 0 }];
}

// ---------- MAU NOI BAT (1 cham ra danh sach, thay toan bo dieu kien dang chon) ----------
export const NHOM_MAU = [
  { k: "kyThuat", nhan: "Giá & kỹ thuật" },
  { k: "coBan", nhan: "Cơ bản" },
  { k: "dongTien", nhan: "Dòng tiền" },
];
const mau = (nhom, k, nhan, moTa, dks) => ({ nhom, k, nhan, moTa, dks });
export const MAU_NOI_BAT = [
  mau("kyThuat", "ho_tro_thang", "Về sát hỗ trợ · Tháng", "Giá còn trên đường cân bằng dài hạn khung Tháng, cách không quá 5%.", [{ loai: "can_bang", khung: "MO", dk: "ve_ho_tro", x: 5 }]),
  mau("kyThuat", "ho_tro_tuan", "Về sát hỗ trợ · Tuần", "Giá còn trên đường cân bằng dài hạn khung Tuần, cách không quá 5%.", [{ loai: "can_bang", khung: "W", dk: "ve_ho_tro", x: 5 }]),
  mau("kyThuat", "cham_tuan", "Chạm hỗ trợ và giữ · Tuần", "Nến tuần này xuống sát đường cân bằng rồi vẫn đứng trên đường.", [{ loai: "can_bang", khung: "W", dk: "cham_giu", x: 2 }]),
  mau("kyThuat", "kijun_tuan", "Về sát Kijun · Tuần", "Giá còn trên Kijun 17 tuần, cách không quá 3%.", [{ loai: "kijun", khung: "W", dk: "ve_ho_tro", x: 3 }]),
  mau("kyThuat", "vuot_thang", "Vừa vượt cân bằng · Tháng", "Giá vừa vượt lên trên vùng cân bằng khung Tháng trong 3 nến.", [{ loai: "can_bang", khung: "MO", dk: "vuot_len", x: 3 }]),
  mau("kyThuat", "wk_day", "Về phần dưới vùng Wyckoff", "Đang đi ngang sau nhịp giảm, giá ở 1/3 dưới của vùng, giao dịch từ 5 tỷ. Để canh, không phải tín hiệu mua.", [
    { loai: "wyckoff", khung: "D", dk: "gan_day", x: 33, ts: { vung: "tich" } },
    { loai: "gtgd", dk: "tren", x: 5 },
  ]),
  mau("kyThuat", "wk_spring", "Spring còn giữ · Wyckoff", "Trong 10 phiên có cú rũ xuống dưới hỗ trợ rồi kéo lại được, giao dịch từ 5 tỷ. Để canh, không phải tín hiệu mua.", [
    { loai: "wyckoff", khung: "D", dk: "spring", x: 10 },
    { loai: "gtgd", dk: "tren", x: 5 },
  ]),
  mau("kyThuat", "wk_pha_c", "Wyckoff pha C · đã thử đáy và giữ được", "Vùng sau nhịp giảm đã qua phép thử cuối (Spring hoặc rũ bỏ) và đang giữ được, giao dịch từ 5 tỷ. Để canh, không phải tín hiệu mua.", [
    { loai: "wyckoff", khung: "D", dk: "pha_c", ts: { vung: "tich" } },
    { loai: "gtgd", dk: "tren", x: 5 },
  ]),
  mau("kyThuat", "wk_pha_d", "Wyckoff pha D · đã có phiên mạnh", "Vùng sau nhịp giảm đã qua phép thử và có phiên tăng mạnh, chưa rời vùng, giao dịch từ 5 tỷ. Để canh, không phải tín hiệu mua.", [
    { loai: "wyckoff", khung: "D", dk: "pha_d", ts: { vung: "tich" } },
    { loai: "gtgd", dk: "tren", x: 5 },
  ]),
  mau("kyThuat", "wk_thoat", "Vừa thoát lên khỏi vùng Wyckoff", "Trong 10 phiên giá vừa rời vùng đi ngang về phía trên, giao dịch từ 5 tỷ.", [
    { loai: "wyckoff", khung: "D", dk: "thoat_len", x: 10 },
    { loai: "gtgd", dk: "tren", x: 5 },
  ]),
  mau("kyThuat", "cau_goc", "Về vùng cầu gốc nhịp tăng", "Lần đầu giá quay về chân nhịp tăng đã vượt đỉnh cũ, cách không quá 5%, giao dịch từ 5 tỷ. Đã kiểm: không hơn mức giá bất kỳ.", [
    { loai: "cau_goc", khung: "D", dk: "gan", x: 5 },
    { loai: "gtgd", dk: "tren", x: 5 },
  ]),
  mau("kyThuat", "but_pha", "Vượt đỉnh kèm khối lượng", "Hôm nay đóng cửa trên đỉnh 20 phiên trước, khối lượng từ 1,5 lần trung bình, giao dịch từ 5 tỷ.", [
    { loai: "dinh_day", khung: "D", dk: "vuot_dinh", ts: { n: 20 } },
    { loai: "kl", khung: "D", dk: "lon", x: 1.5 },
    { loai: "gtgd", dk: "tren", x: 5 },
  ]),
  mau("kyThuat", "rsi_tuan", "RSI tuần dưới 40", "RSI 14 khung Tuần đang dưới 40.", [{ loai: "rsi", khung: "W", dk: "nho", x: 40 }]),
  mau("kyThuat", "supertrend_len", "SuperTrend vừa đảo tăng", "Giá vừa vượt lên trên đường SuperTrend trong 3 phiên, giao dịch từ 5 tỷ.", [
    { loai: "supertrend", khung: "D", dk: "vuot_len", x: 3 },
    { loai: "gtgd", dk: "tren", x: 5 },
  ]),
  mau("kyThuat", "ma_cat", "MA20 vừa cắt lên MA50", "Đường 20 phiên vừa cắt lên đường 50 phiên trong 3 phiên, giao dịch từ 5 tỷ.", [
    { loai: "cat_ma", khung: "D", dk: "cat_len", x: 3 },
    { loai: "gtgd", dk: "tren", x: 5 },
  ]),
  mau("kyThuat", "pk_tang_tuan", "RSI phân kỳ tăng · Tuần", "Đáy giá mới trong 5 tuần gần nhất mà RSI không xuống theo, giao dịch từ 5 tỷ.", [
    { loai: "rsi_pk", khung: "W", dk: "tang", x: 5 },
    { loai: "gtgd", dk: "tren", x: 5 },
  ]),
  mau("kyThuat", "rsi_ema_wma", "EMA cắt lên WMA trên RSI", "Trên khung RSI ngày, EMA 9 vừa cắt lên WMA 45 trong 3 phiên, giao dịch từ 5 tỷ.", [
    { loai: "rsi_cat", khung: "D", dk: "ema_len", x: 3 },
    { loai: "gtgd", dk: "tren", x: 5 },
  ]),
  mau("kyThuat", "that_nut", "Thắt nút cổ chai", "Dải Bollinger đang hẹp nhất trong 60 phiên, giao dịch từ 5 tỷ.", [
    { loai: "boll_rong", khung: "D", dk: "hep_nhat", x: 60 },
    { loai: "gtgd", dk: "tren", x: 5 },
  ]),
  mau("coBan", "re_hieu_qua", "Rẻ mà làm ăn tốt", "P/E không quá 10, P/B không quá 1,5, ROE từ 12%, vốn hoá từ 500 tỷ.", [
    { loai: "pe", dk: "duoi", x: 10 },
    { loai: "pb", dk: "duoi", x: 1.5 },
    { loai: "roe", dk: "tren", x: 12 },
    { loai: "von_hoa", dk: "tren", x: 500 },
  ]),
  mau("coBan", "tang_truong", "Lợi nhuận tăng mạnh", "Lợi nhuận quý gần nhất tăng từ 25%, 4 quý tăng từ 15%, ROE từ 10%.", [
    { loai: "ln_quy", dk: "tren", x: 25 },
    { loai: "ln_4q", dk: "tren", x: 15 },
    { loai: "roe", dk: "tren", x: 10 },
  ]),
  mau("coBan", "chat_luong", "Tài chính khoẻ", "Điểm F từ 7, ROE từ 12%, lợi nhuận 4 quý không giảm. Chỉ gồm doanh nghiệp ngoài ngành tài chính.", [
    { loai: "diem_f", dk: "tren", x: 7 },
    { loai: "roe", dk: "tren", x: 12 },
    { loai: "ln_4q", dk: "tren", x: 0 },
  ]),
  mau("coBan", "co_tuc", "Cổ tức tiền mặt cao", "Tỷ suất cổ tức từ 6%, ROE từ 10%. Chỉ gồm doanh nghiệp ngoài ngành tài chính.", [
    { loai: "co_tuc", dk: "tren", x: 6 },
    { loai: "roe", dk: "tren", x: 10 },
  ]),
  mau("coBan", "canh_bao_tai_chinh", "Cảnh báo tài chính yếu", "Điểm Z″ dưới 4,15 (vùng nguy cơ phá sản). Chỉ gồm doanh nghiệp ngoài ngành tài chính.", [{ loai: "diem_z", dk: "duoi", x: 4.15 }]),
  mau("dongTien", "nn_mua", "Khối ngoại đang mua ròng", "Mua ròng từ 20 tỷ trong 5 phiên gần nhất, giao dịch từ 10 tỷ mỗi phiên.", [
    { loai: "nn_rong", dk: "mua", x: 20, ts: { n: "5" } },
    { loai: "gtgd", dk: "tren", x: 10 },
  ]),
  mau("dongTien", "nn_lien_tiep", "Khối ngoại mua liên tiếp", "Mua ròng ít nhất 3 phiên liền, giao dịch từ 10 tỷ mỗi phiên.", [
    { loai: "nn_rong", dk: "mua_lien", x: 3 },
    { loai: "gtgd", dk: "tren", x: 10 },
  ]),
];

export const taoTuMau = (m) => m.dks.map((d) => taoDKKyThuat(d.loai, d)).filter(Boolean);

// chu ky cua 1 dieu kien de so sanh voi mau (loai tren bang khong co khung)
const chuKy = (d) => JSON.stringify([d.loai, laBang(d) ? "" : d.khung, d.dk, d.x ?? null, d.y ?? null, d.ts, !!d.dangGiam]);
// cac dieu kien DANG BAT co dung bang mau khong (khong tinh thu tu)
export function trungMau(ds, m) {
  const a = ds.filter((d) => !d.tat).map(chuKy).sort();
  const b = taoTuMau(m).map(chuKy).sort();
  return a.length === b.length && a.every((v, i) => v === b[i]);
}

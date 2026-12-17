// Dieu chinh gia cho CHIA QUYEN ma DNSE chua tru kip (Hieu bao 17/12/2026: "may ma chia co tuc, chart lai bi sai").
//   17/12/2026 NLG / VNR / MSR / MPC / VNM / NAU / SJG / CX8 / CDR chia co tuc TIEN MAT (BVS ngay 11/12): DNSE van tra lich su gia THO cua cac ma nay (VNM 16/12 dong 53,8 - hom nay
//   gia khop 51,8 nen nen co khoang trong 3,7%), trong khi VNDirect adClose da tru ngay tu ngay chia quyen (VNM 16/12 = 52,299 = 53,8 x (1 - 1500 / 53800)). Truoc day DNSE chi tru kip co tuc co phieu / phat hanh
//   (HHP 08/2026, VPB 09/2026) - xem dau lib/lichSuGia.js. Hau qua: bieu do co khoang trong gia + Kijun / duong can bang dai han / may Ichimoku tinh lech tren cac ma nay den khi DNSE tru (BVS sau 6 ngay van chua).
//
// Cach lam (chi tac dung len ma CO su kien chia quyen trong SO_NGAY_XET ngay qua, nen khong them luot goi cho cac ma con lai):
//   1. 1 lan goi VNDirect finfo /v4/events cho ca thi truong (co tuc tien, co phieu thuong, KINDDIV, phat hanh) -> tap ma can xet (nho 10 phut).
//   2. Voi ma trong tap: lay ~70 nen VNDirect (close, adClose) -> he so tung ngay g = adClose / gia dong DNSE cung ngay. g < 0,996 -> DNSE chua tru phan do; nhan o/h/l/c cua ngay do voi g (KHONG dung khoi luong).
//      Ngay cu hon nen VNDirect lay he so cua nen cu nhat. DNSE da tru dung (hoac tru sau nay) -> g = 1 -> khong doi gi, tu het.
//   3. Moi loi (mang, du lieu la) -> tra nguyen nen goc, KHONG bao gio lam hong bieu do.
// Dung chung cho web (lib/lichSuGia.js, co bo nho dem cua Next) va engine (engine/loi/quetToanBo.js, fetch tran).

const FINFO_EVENTS = "https://api-finfo.vndirect.com.vn/v4/events";
const FINFO_PRICES = "https://api-finfo.vndirect.com.vn/v4/stock_prices";
export const SO_NGAY_XET_CHIA_QUYEN = 45;
const SO_NEN_VND = 70; // ~100 ngay lich, phu kin SO_NGAY_XET_CHIA_QUYEN
const NGUONG_HE_SO = 0.996; // chi tru khi VNDirect thap hon DNSE > 0,4% (nho hon la nhieu lam tron / lech phien)
const HE_SO_TOI_THIEU = 0.5; // thap hon nua la du lieu la, bo qua

const LOAI_SU_KIEN = "DIVIDEND,STOCKDIV,KINDDIV,ISSUE";

// Ngay theo gio Viet Nam (yyyy-mm-dd) tu thoi diem ms.
export function ngayVN(ms = Date.now()) {
  return new Date(ms + 7 * 3600 * 1000).toISOString().slice(0, 10);
}
const lui = (iso, soNgay) => new Date(Date.parse(`${iso}T00:00:00Z`) - soNgay * 86400000).toISOString().slice(0, 10);

export function urlSuKienChiaQuyen(homNay = ngayVN()) {
  const q = `type:${LOAI_SU_KIEN}~effectiveDate:gte:${lui(homNay, SO_NGAY_XET_CHIA_QUYEN)}~effectiveDate:lte:${homNay}~locale:VN`;
  return `${FINFO_EVENTS}?sort=effectiveDate:desc&size=1000&q=${q}`;
}

// Tap ma co su kien chia quyen trong khoang xet - tu phan hoi cua urlSuKienChiaQuyen().
export function tapMaChiaQuyen(phanHoi) {
  const ds = Array.isArray(phanHoi?.data) ? phanHoi.data : [];
  return new Set(ds.map((x) => String(x?.code || "").toUpperCase()).filter(Boolean));
}

// He so tru theo ngay: tra ve ham (ngay yyyy-mm-dd) => g (<= 1), hoac null neu khong ngay nao can tru.
// nen: nen ngay DNSE [{ t: "yyyy-mm-dd", c }]; hangVnd: du lieu VNDirect [{ date, adClose }].
export function heSoTheoNgay(nen, hangVnd) {
  const dong = new Map((nen || []).map((b) => [b.t, b.c]));
  const ds = [];
  for (const r of hangVnd || []) {
    const t = String(r?.date || "").slice(0, 10);
    const c = dong.get(t);
    if (!(c > 0) || !(r?.adClose > 0)) continue;
    let g = r.adClose / c;
    if (!(g < NGUONG_HE_SO && g >= HE_SO_TOI_THIEU)) g = 1;
    ds.push([t, g]);
  }
  if (ds.length === 0 || ds.every(([, g]) => g === 1)) return null;
  ds.sort((a, b) => (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0));
  const ngayMoiNhat = ds[ds.length - 1][0];
  return (t) => {
    // Moi hon nen VNDirect moi nhat: neu nen do co g < 1 thi su kien nam SAU no (chinh la hom nay), nen moi hon da o sau su kien -> khong tru.
    if (t > ngayMoiNhat) return 1;
    let g = ds[0][1]; // ngay cu hon nen VNDirect cu nhat: lay he so cua nen cu nhat
    for (const [d, v] of ds) {
      if (d <= t) g = v;
      else break;
    }
    return g;
  };
}

// Nhan o/h/l/c voi he so cua tung nen. ngayCuaNen: lay ngay yyyy-mm-dd cua 1 nen (mac dinh b.t; nen trong ngay dung ngay tu thoi gian da cong 7 gio).
export function apHeSo(nen, he, ngayCuaNen = (b) => b.t) {
  const lam = (x, g) => Math.round(x * g * 1000) / 1000;
  return nen.map((b) => {
    const g = he(ngayCuaNen(b));
    return g === 1 ? b : { ...b, o: lam(b.o, g), h: lam(b.h, g), l: lam(b.l, g), c: lam(b.c, g) };
  });
}

async function layJsonTran(url) {
  const r = await fetch(url, { signal: AbortSignal.timeout(20000) });
  if (!r.ok) throw new Error(`VNDirect HTTP ${r.status}`);
  return r.json();
}

let boNhoTap = { khoa: "", luc: 0, tap: null };
const TUOI_BO_NHO_MS = 10 * 60 * 1000;
async function layTapMa(layJson, homNay) {
  if (boNhoTap.tap && boNhoTap.khoa === homNay && Date.now() - boNhoTap.luc < TUOI_BO_NHO_MS) return boNhoTap.tap;
  const tap = tapMaChiaQuyen(await layJson(urlSuKienChiaQuyen(homNay), 3600));
  boNhoTap = { khoa: homNay, luc: Date.now(), tap };
  return tap;
}

// Ham he so cho 1 ma (null neu ma khong chia quyen gan day / DNSE da tru dung / loi). nenNgayDNSE: nen NGAY goc cua DNSE (de lay gia dong so voi adClose) -
// co the la ham (async) chi duoc goi khi ma that su co su kien, de ma khac khong ton them luot lay nen ngay.
export async function layHeSoChiaQuyen(ma, nenNgayDNSE, { layJson = layJsonTran, homNay = ngayVN() } = {}) {
  try {
    if (!(await layTapMa(layJson, homNay)).has(String(ma).toUpperCase())) return null;
    const j = await layJson(`${FINFO_PRICES}?sort=date:desc&q=code:${encodeURIComponent(ma)}&size=${SO_NEN_VND}&fields=date,close,adClose`, 600);
    const nenNgay = typeof nenNgayDNSE === "function" ? await nenNgayDNSE() : nenNgayDNSE;
    return heSoTheoNgay(nenNgay, j?.data);
  } catch {
    return null;
  }
}

// Tien loi: tra ve nen NGAY da dieu chinh (hoac nguyen nen goc).
export async function dieuChinhChiaQuyen(ma, nen, opts) {
  const he = await layHeSoChiaQuyen(ma, nen, opts);
  return he ? apHeSo(nen, he) : nen;
}

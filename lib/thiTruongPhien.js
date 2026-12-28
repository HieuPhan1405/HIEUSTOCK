// Thanh khoan tung chi so, hop dong tuong lai va chung quyen cho trang bang gia (28/12/2026). Nguon VNDirect finfo (cong khai).
// Don vi nguon: gia tri = dong; gia chung quyen = nghin dong; gia thuc hien = dong. Cac ham chon* la ham thuan (kiem o engine/test/thiTruongPhien.test.mjs).
const FINFO = "https://api-finfo.vndirect.com.vn/v4";
export const CHI_SO_PHIEN = ["VNINDEX", "VN30", "VN100", "UPCOM"];
const KY_HAN = ["F1M", "F2M", "F1Q", "F2Q"];
const SO_PHIEN_TB = 20;

const so = (v) => (v != null && v !== "" && Number.isFinite(Number(v)) ? Number(v) : null);
const ngayCuoi = (ds) => ds.reduce((m, x) => (String(x.date || "") > m ? x.date : m), "");

// ds: cac dong vnmarket_prices cua nhieu chi so, nhieu ngay. Tra { MA: so phien gan nhat + trung binh 20 phien truoc }.
export function chonChiSo(ds) {
  const kq = {};
  for (const ma of CHI_SO_PHIEN) {
    const dong = (ds || []).filter((x) => x.code === ma).sort((a, b) => String(b.date).localeCompare(String(a.date)));
    const x = dong[0];
    if (!x) continue;
    const truoc = dong.slice(1).filter((d) => so(d.nmValue) > 0).slice(0, SO_PHIEN_TB);
    const tb = (k) => (truoc.length >= 5 ? truoc.reduce((s, d) => s + (so(d[k]) || 0), 0) / truoc.length : null);
    kq[ma] = {
      ngay: x.date, gio: x.time ?? null,
      diem: so(x.close), doi: so(x.change), pct: so(x.pctChange),
      klKhop: so(x.nmVolume), gtKhop: so(x.nmValue), klTt: so(x.ptVolume), gtTt: so(x.ptValue),
      // nguon dem rieng ma tran / san, khong gom trong so tang / giam
      tang: so(x.advances), giam: so(x.declines), dung: so(x.noChange), tran: so(x.ceilingStocks), san: so(x.floorStocks),
      gtTb20: tb("nmValue"), klTb20: tb("nmVolume"),
    };
  }
  return kq;
}

// gia: derivative_prices type FU (co the gom nhieu ngay); hopDong: /derivatives cua cac ma do. Chi lay HDTL chi so VN30 / VN100.
export function chonPhaiSinh(gia, hopDong, chiSo = {}) {
  const ngay = ngayCuoi(gia || []);
  const thongTin = new Map((hopDong || []).filter((h) => !h.locale || h.locale === "VN").map((h) => [h.code, h]));
  const ds = (gia || [])
    .filter((x) => x.date === ngay && thongTin.has(x.code) && ["VN30", "VN100"].includes(thongTin.get(x.code).underlyingAsset))
    .map((x) => {
      const h = thongTin.get(x.code);
      const g = so(x.close), doi = so(x.change);
      const tc = g != null && doi != null ? g - doi : null;
      const nen = chiSo[h.underlyingAsset]?.diem;
      return {
        ma: x.code, coSo: h.underlyingAsset, gio: x.time ?? null, daoHan: h.expiryDate ?? null,
        gia: g, tc, doi, pct: tc ? (doi / tc) * 100 : null,
        mo: so(x.open), cao: so(x.high), thap: so(x.low),
        kl: so(x.nmVolume), oi: so(h.openInterest),
        chenh: g != null && nen != null ? g - nen : null,
      };
    })
    .sort((a, b) => (a.coSo === b.coSo ? String(a.daoHan).localeCompare(String(b.daoHan)) : a.coSo === "VN30" ? -1 : 1));
  // ten quen dung: hop dong dao han gan nhat = F1M, roi F2M, F1Q, F2Q
  const dem = {};
  for (const x of ds) {
    const i = (dem[x.coSo] = (dem[x.coSo] ?? -1) + 1);
    x.ten = KY_HAN[i] ? `${x.coSo}${KY_HAN[i]}` : x.ma;
  }
  return { ngay, ds };
}

const tyLeSo = (s) => {
  const [a, b] = String(s || "").split(":").map(Number);
  return a > 0 && b > 0 ? a / b : null;
};

export function chonChungQuyen(gia, hopDong) {
  const ngay = ngayCuoi(gia || []);
  const thongTin = new Map((hopDong || []).filter((h) => !h.locale || h.locale === "VN").map((h) => [h.code, h]));
  const ds = [];
  for (const x of gia || []) {
    const h = thongTin.get(x.code);
    if (x.date !== ngay || !h?.underlyingAsset) continue;
    const g = so(x.close), doi = so(x.change);
    const tc = g != null && doi != null ? Math.round((g - doi) * 100) / 100 : null;
    const giaTH = so(h.exercisePrice);
    ds.push({
      ma: x.code, coSo: h.underlyingAsset, tcph: h.issuerName || h.issuer || "",
      gia: g, tc, doi, pct: tc ? (doi / tc) * 100 : null,
      kl: so(x.nmVolume), gt: so(x.nmValue),
      giaTH: giaTH > 0 ? giaTH / 1000 : null, tyLe: tyLeSo(h.exerciseRatio),
      daoHan: h.expiryDate ?? null,
    });
  }
  return { ngay, ds };
}

async function lay(duong) {
  const r = await fetch(`${FINFO}/${duong}`, { headers: { "User-Agent": "Mozilla/5.0" }, cache: "no-store", signal: AbortSignal.timeout(15000) });
  if (!r.ok) throw new Error(`finfo ${r.status}`);
  return (await r.json()).data || [];
}

// nho trong bo nho may chu de nhieu nguoi mo cung luc chi goi nguon 1 lan
const kho = new Map();
function nho(khoa, ms, ham) {
  const cu = kho.get(khoa);
  if (cu && Date.now() - cu.luc < ms) return cu.hua;
  const hua = ham();
  kho.set(khoa, { luc: Date.now(), hua });
  hua.catch(() => kho.delete(khoa));
  return hua;
}

const truocDay = (soNgay) => new Date(Date.now() - soNgay * 86400_000).toISOString().slice(0, 10);

export const layChiSoPhien = () => nho("chi-so", 15_000, async () => chonChiSo(await lay(`vnmarket_prices?q=code:${CHI_SO_PHIEN.join(",")}~date:gte:${truocDay(45)}&sort=date:desc&size=200`)));

export const layPhaiSinhPhien = () =>
  nho("phai-sinh", 10_000, async () => {
    const [gia, chiSo] = await Promise.all([lay(`derivative_prices?q=type:FU~date:gte:${truocDay(12)}&sort=date:desc&size=200`), layChiSoPhien()]);
    const ngay = ngayCuoi(gia);
    const ma = gia.filter((x) => x.date === ngay).map((x) => x.code);
    const hopDong = ma.length ? await nho(`hd-${ma.sort().join(",")}`, 30 * 60_000, () => lay(`derivatives?q=code:${ma.join(",")}&size=100`)) : [];
    return chonPhaiSinh(gia, hopDong, chiSo);
  });

export const layChungQuyenPhien = () =>
  nho("chung-quyen", 15_000, async () => {
    const [moiNhat] = await lay("derivative_prices?q=type:CW&sort=date:desc&size=1");
    if (!moiNhat) return { ngay: "", ds: [] };
    const [gia, hopDong] = await Promise.all([
      lay(`derivative_prices?q=type:CW~date:${moiNhat.date}&size=2000`),
      nho("hd-cw", 3 * 3600_000, () => lay("derivatives?q=derType:CW~status:LISTED&size=3000")),
    ]);
    return chonChungQuyen(gia, hopDong);
  });

// ---- TOAN CANH: von hoa de uoc tinh diem keo / de, khoi ngoai, tu doanh, dinh gia VN-Index ----

// Von hoa (ty dong) va % doi cua tung co phieu HOSE. Ma chuyen tu HNX sang duoc tinh vao VN-Index ngay tu phien dau (28/12/2026) nen lay ca san.
export function chonVonHoa(gia, von) {
  const m = new Map((von || []).map((x) => [x.code, so(x.value)]));
  return (gia || []).filter((x) => /^[A-Z0-9]{3}$/.test(x.code) && m.get(x.code) > 0).map((x) => [x.code, Math.round(m.get(x.code) / 1e9), so(x.pctChange) ?? 0]);
}

// Top mua rong / ban rong tu 2 danh sach da xep theo netVal (giam dan / tang dan).
export function chonRong(giamDan, tangDan) {
  const rut = (ds, dau) => (ds || []).filter((x) => so(x.netVal) * dau > 0).map((x) => ({ ma: x.code, gt: so(x.netVal) }));
  return { mua: rut(giamDan, 1), ban: rut(tangDan, -1) };
}

// ds: cac phien (moi nhat truoc). reHon = % so phien co chi so CAO HON hien tai (cang lon = hien cang thap so voi lich su).
export function chonDinhGia(ds) {
  const gt = (ds || []).map((x) => so(x.value)).filter((v) => v > 0);
  if (gt.length < 100) return null;
  return { ngay: ds[0].reportDate, gt: gt[0], reHon: (gt.filter((v) => v > gt[0]).length / gt.length) * 100, soPhien: gt.length };
}

const layDinhGia = (maChiSo) => nho(`dg-${maChiSo}`, 3 * 3600_000, async () => chonDinhGia(await lay(`ratios?q=code:VNINDEX~ratioCode:${maChiSo}~reportDate:gte:${truocDay(5 * 366)}&sort=reportDate:desc&size=2000`)));

async function layRong(bang, truongNgay, ngay) {
  const q = `${bang}?q=type:STOCK~floor:HOSE~${truongNgay}:${ngay}&size=6&sort=netVal`;
  const [giamDan, tangDan] = await Promise.all([lay(`${q}:desc`), lay(`${q}:asc`)]);
  return chonRong(giamDan, tangDan);
}

async function layVonHoa() {
  const [moiNhat] = await lay("stock_prices?q=floor:HOSE~type:STOCK&sort=date:desc&size=1");
  if (!moiNhat) return null;
  const ngay = moiNhat.date;
  const ngayVon = await nho(`ngay-von-${ngay}`, 3600_000, async () => (await lay("ratios?q=code:VNINDEX~ratioCode:MARKETCAP&sort=reportDate:desc&size=3")).find((x) => x.reportDate < ngay)?.reportDate);
  if (!ngayVon) return null;
  const [gia, von] = await Promise.all([lay(`stock_prices?q=floor:HOSE~type:STOCK~date:${ngay}&size=2000`), nho(`von-${ngayVon}`, 6 * 3600_000, () => lay(`ratios?q=ratioCode:MARKETCAP~reportDate:${ngayVon}&size=3000`))]);
  return { ngay, ds: chonVonHoa(gia, von) };
}

async function layKhoiNgoai() {
  const [t] = await lay("foreigns?q=code:VNINDEX&sort=tradingDate:desc&size=1");
  if (!t) return null;
  return { ngay: t.tradingDate, rong: so(t.netVal), ...(await layRong("foreigns", "tradingDate", t.tradingDate)) };
}

async function layTuDoanh() {
  const [t] = await lay("proprietary_trading?q=code:VNINDEX&sort=date:desc&size=1");
  if (!t) return null;
  return { ngay: t.date, rong: so(t.netVal), ...(await layRong("proprietary_trading", "date", t.date)) };
}

// Tung phan loi rieng: phan nao loi thi de trong, khong lam mat ca khung.
export const layToanCanhPhien = () =>
  nho("toan-canh", 30_000, async () => {
    const kq = await Promise.allSettled([layVonHoa(), layKhoiNgoai(), layTuDoanh(), layDinhGia("PRICE_TO_EARNINGS"), layDinhGia("PRICE_TO_BOOK")]);
    if (kq.every((x) => x.status === "rejected")) throw new Error("finfo khong tra loi");
    const [vonHoa, khoiNgoai, tuDoanh, pe, pb] = kq.map((x) => (x.status === "fulfilled" ? x.value : null));
    return { vonHoa, khoiNgoai, tuDoanh, pe, pb };
  });

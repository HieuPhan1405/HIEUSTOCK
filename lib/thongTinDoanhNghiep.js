// Ho so doanh nghiep, co dong lon, lich quyen va tin theo ma cho trang chi tiet ma / khung chi tiet o bang gia (28/12/2026).
// Nguon: VNDirect finfo (cung nguon web da dung cho gia, BCTC) + RSS cong khai cua CafeF (lib/tinTuc.js). Tin chi giu TIEU DE + nguon + link ve bai goc, khong chep noi dung.
// Cac ham chon* la ham thuan (kiem o engine/test/thongTinDoanhNghiep.test.mjs).
import { layTinTucThiTruong } from "./tinTuc.js";

const FINFO = "https://api-finfo.vndirect.com.vn/v4";

const TEN_NGUON = { HOSE: "HOSE", HNX: "HNX", UPCOM: "UPCoM", VSD: "VSDC", VNDIRECT: "VNDIRECT", TAPCHICONGTHUONG: "Tạp chí Công Thương", VNECONOMY: "VnEconomy" };
const NHOM_CONG_BO = new Set(["disclosure", "rights_disclosure"]);
const lienKetHopLe = (u) => (typeof u === "string" && /^https?:\/\/[^\s"'<>]+/i.test(u.trim()) ? u.trim() : null);
const chuThuong = (s) => String(s || "").replace(/<[^>]+>/g, " ").replace(/&nbsp;/g, " ").replace(/\s+/g, " ").trim();

// ds: du lieu /v4/news cua 1 ma; tinBao: tin RSS CafeF [{ tieuDe, moTa, link, ngayISO }]. Tra ve [{ tieuDe, link, ngay, nguon, nhom: "bao" | "cong-bo" }] moi nhat truoc.
export function chonTin(ds, ma, tinBao = [], toiDa = 40) {
  const kq = [];
  for (const x of ds || []) {
    if (x.locale && x.locale !== "VN") continue;
    if (x.newsGroup === "daily_report") continue;
    const congBo = NHOM_CONG_BO.has(x.newsGroup);
    // bai gan cho qua nhieu ma la tin chung, khong phai tin cua ma nay
    if (!congBo && String(x.tagCodes || "").split(",").length > 4) continue;
    const link = lienKetHopLe(x.newsUrl) ?? lienKetHopLe(x.dstockUrl);
    const tieuDe = chuThuong(x.newsTitle);
    if (!link || !tieuDe || !x.newsDate) continue;
    kq.push({ tieuDe, link, ngay: x.newsDate, nguon: TEN_NGUON[x.newsSource] ?? x.newsSource ?? "", nhom: congBo ? "cong-bo" : "bao" });
  }
  // CafeF: chi nhan bai co dung ma (viet hoa, dung rieng mot tu) trong tieu de hoac tom tat
  const coMa = new RegExp(`(^|[^A-Za-z0-9])${ma}([^A-Za-z0-9]|$)`);
  for (const t of tinBao) {
    const link = lienKetHopLe(t.link);
    if (!link || !t.ngayISO || !(coMa.test(t.tieuDe || "") || coMa.test(t.moTa || ""))) continue;
    // doi ra ngay gio Viet Nam
    kq.push({ tieuDe: chuThuong(t.tieuDe), link, ngay: new Date(Date.parse(t.ngayISO) + 7 * 3600e3).toISOString().slice(0, 10), nguon: "CafeF", nhom: "bao" });
  }
  const daCo = new Set();
  return kq
    .sort((a, b) => b.ngay.localeCompare(a.ngay))
    .filter((t) => {
      const k = t.tieuDe.toLowerCase();
      if (daCo.has(k)) return false;
      daCo.add(k);
      return true;
    })
    .slice(0, toiDa);
}

// Co dong lon (tu 1% tro len). Nguon tra trung nhieu dong cung mot nguoi: giu dong co ngay moi nhat.
export function chonCoDong(ds, toiDa = 8) {
  const moi = new Map();
  for (const x of ds || []) {
    const ten = chuThuong(x.shareholderName);
    if (!ten) continue;
    const cu = moi.get(ten);
    if (!cu || String(x.effectiveDate || "") > cu.ngay) moi.set(ten, { ten, pct: Number(x.ownershipPct) || 0, ngay: String(x.effectiveDate || "") });
  }
  return [...moi.values()].filter((x) => x.pct >= 1).sort((a, b) => b.pct - a.pct).slice(0, toiDa);
}

// Lich quyen + canh bao. Bo "GD bo sung" (mo khoa co phieu, keo dai nhieu nam), ngay chot DHCD (trung voi ngay hop) va cac thong bao niem yet.
const LOAI_QUYEN = new Set(["DIVIDEND", "STOCKDIV", "KINDDIV", "ISSUE", "MEETING", "POLL", "ADPAYDATE", "CONVERT"]);
const LOAI_CANH_BAO = new Set(["alert", "control", "halt", "suspend", "nomargin", "delistedUpcom", "delistedHnx", "delistedHose"]);
export function chonSuKien(ds, toiDa = 12) {
  const kq = [];
  const daCo = new Set();
  for (const x of [...(ds || [])].sort((a, b) => String(b.effectiveDate || "").localeCompare(String(a.effectiveDate || "")))) {
    const canhBao = LOAI_CANH_BAO.has(x.type);
    if (!x.effectiveDate || (!canhBao && !LOAI_QUYEN.has(x.type))) continue;
    const loai = chuThuong(x.typeDesc) || x.type;
    const k = `${x.effectiveDate}|${loai}|${x.note}`;
    if (daCo.has(k)) continue;
    daCo.add(k);
    const tra = x.type === "DIVIDEND" && x.actualDate && x.actualDate > x.effectiveDate ? x.actualDate : null;
    kq.push({ ngay: x.effectiveDate, loai, ghiChu: chuThuong(x.note), canhBao, ngayTra: tra });
    if (kq.length >= toiDa) break;
  }
  return kq;
}

export function chonHoSo(hoSo, coPhieu) {
  if (!hoSo && !coPhieu) return null;
  const h = hoSo || {}, c = coPhieu || {};
  const web = lienKetHopLe(h.website);
  return {
    ten: chuThuong(c.companyName || h.vnName),
    tenTA: chuThuong(h.enName || c.companyNameEng),
    san: h.floor || c.floor || "",
    thanhLap: h.foundDate || null,
    niemYet: c.listedDate || null,
    nhanVien: Number(h.employees) > 0 ? Number(h.employees) : null,
    web,
    diaChi: chuThuong(h.vnAddress),
    dienThoai: chuThuong(h.phone),
    tomTat: chuThuong(h.vnSummary),
  };
}

async function lay(duong, giay) {
  const r = await fetch(`${FINFO}/${duong}`, { headers: { "User-Agent": "Mozilla/5.0" }, next: { revalidate: giay }, signal: AbortSignal.timeout(12000) });
  if (!r.ok) throw new Error(`finfo ${r.status}`);
  return (await r.json()).data || [];
}

// ma da duoc kiem hop le (chu in hoa / so). Tung phan loi rieng; loi = so phan khong tai duoc.
export async function layThongTinDN(ma) {
  const kq = await Promise.allSettled([
    lay(`company_profiles?q=code:${ma}`, 86400),
    lay(`stocks?q=code:${ma}`, 86400),
    lay(`shareholders?q=code:${ma}&sort=ownershipPct:desc&size=100`, 86400),
    lay(`events?q=code:${ma}~locale:VN&sort=effectiveDate:desc&size=100`, 3600),
    lay(`news?q=tagCodes:${ma}&sort=newsDate:desc&size=60&fields=newsGroup,tagCodes,newsTitle,newsDate,newsSource,newsUrl,dstockUrl,locale`, 600),
    layTinTucThiTruong().then((t) => [...(t.theoDanhMuc.chung_khoan || []), ...(t.theoDanhMuc.doanh_nghiep || [])]),
  ]);
  const [hoSo, coPhieu, coDong, suKien, tin, tinBao] = kq.map((x) => (x.status === "fulfilled" ? x.value : null));
  const loi = kq.slice(0, 5).filter((x) => x.status === "rejected").length;
  if (loi === 5) throw new Error("Không tải được thông tin doanh nghiệp.");
  return {
    hoSo: chonHoSo(hoSo?.[0], coPhieu?.[0]),
    coDong: chonCoDong(coDong),
    suKien: chonSuKien(suKien),
    tin: chonTin(tin, ma, tinBao || []),
    loi,
  };
}

// SO DO WYCKOFF (22/12/2026, Hieu gui anh mau VSC "kieu nay nay"): moc ghi gia + khoi luong, hai bien, dich, hai kich ban di ra phia truoc, tieu de ket luan.
// Ham THUAN: nhan nen + ket qua docWyckoff, tra ve du lieu de ve (khong biet gi ve canvas). Test: engine/test/wyckoffSoDo.test.mjs.
import { TI_LE_VI_TRI } from "./wyckoff.js";

// Sau khi gia VUA THOAT vung (da xac nhan), 389 ma khung ngay, [2014-2021, 2022-2026] xep tu thap den cao (engine/dich-vu/nghienCuuWyckoffSauThoat.mjs, 22/12/2026):
//   dich = cham dich 1 be cao vung trong 120 phien (truoc khi di nguoc het vung); quayLai = co it nhat 1 phien dong cua tro lai trong vung trong 60 phien.
export const SAU_THOAT = { len: { dich: [60, 77], quayLai: [55, 66] }, xuong: { dich: [41, 50], quayLai: [58, 72] } };

const XANH = "#16A34A", DO = "#DC2626", TIM = "#8B5CF6", LAM = "#3B82F6";
const gia = (x) => x.toLocaleString("vi-VN", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const so1 = (x) => x.toLocaleString("vi-VN", { maximumFractionDigits: 1 });
const kl = (v) => (v >= 1e6 ? `${so1(v / 1e6)} tr` : `${so1(v / 1e3)} nghìn`);
const ngayVN = (t) => (typeof t === "number" ? new Date(t * 1000).toISOString().slice(0, 10) : String(t).slice(0, 10)).split("-").reverse().join("/");

const MAU_MOC = { PS: XANH, SC: LAM, AR: DO, ST: TIM, Spring: XANH, "Rũ": TIM, SOS: XANH, LPS: XANH, PSY: DO, BC: DO, UT: DO, UTAD: DO, SOW: DO, LPSY: DO };

export function soDoWyckoff(nen, wk, { ma = "", coTiLe = false, chiSo = false, donViThoiGian = "phiên" } = {}) {
  if (!wk || !nen?.length) return null;
  const T = nen.length - 1;
  const { lo, hi, iSC, iAR, viTri } = wk.vung;
  const w = hi - lo;
  const day = wk.loai === "tich";
  const c = nen[T].c;
  const huongThoat = wk.thoat?.huong ?? 0;
  const conNgoai = huongThoat > 0 ? c > hi : huongThoat < 0 ? c < lo : false;

  // ---------- moc ----------
  const nhan = [];
  const them = (i, tren, mau, dong, khoa) => nhan.push({ i, p: tren ? nen[i].h : nen[i].l, tren, mau, dong, khoa });
  for (const d of wk.diem) {
    if (d.ma === "Thoát") continue; // thay bang nhan "Thung / Vuot" ngay tai phien dau tien ra khoi vung
    const b = nen[d.i];
    let phu = `KL ${kl(b.v)}`;
    if (d.ma === "SC" || d.ma === "BC") {
      const truoc = nen.slice(Math.max(0, d.i - 30), Math.max(1, d.i - 10));
      const tb = truoc.reduce((s, x) => s + x.v, 0) / (truoc.length || 1);
      if (tb > 0 && b.v / tb >= 1.3) phu += ` · gấp ${so1(b.v / tb)} lần`;
    }
    them(d.i, d.tren, MAU_MOC[d.ma] ?? TIM, [`${d.ma} ${gia(d.p)}`, phu], d.ma);
  }

  // dinh (vung sau giam) / day (vung sau tang) cao nhat trong pha B
  const iThoat = wk.thoat?.i ?? null;
  let iPha = null;
  if (iThoat != null) {
    iPha = iThoat;
    while (iPha - 1 > iAR && (huongThoat < 0 ? nen[iPha - 1].c < lo : nen[iPha - 1].c > hi)) iPha--;
  }
  if (wk.iB != null) {
    const het = (wk.iC ?? iPha ?? T + 1) - 1;
    let j = null;
    for (let i = wk.iB + 2; i <= het; i++) if (j == null || (day ? nen[i].h > nen[j].h : nen[i].l < nen[j].l)) j = i;
    const ro = j != null && (day ? nen[j].h >= lo + 0.6 * w : nen[j].l <= hi - 0.6 * w);
    if (ro && !wk.diem.some((d) => Math.abs(d.i - j) <= 3)) them(j, day, day ? DO : LAM, [`${day ? "Đỉnh" : "Đáy"} pha B ${gia(day ? nen[j].h : nen[j].l)}`, `KL ${kl(nen[j].v)}`], "B");
  }

  if (iPha != null) {
    const len = huongThoat > 0;
    let chuaLayLai = true;
    for (let i = iPha; i <= T; i++) if (len ? nen[i].c <= hi : nen[i].c >= lo) chuaLayLai = false;
    them(iPha, len, len ? XANH : DO, [len ? `Vượt kháng cự ${gia(hi)}` : `Thủng hỗ trợ ${gia(lo)}`, `KL ${kl(nen[iPha].v)} · ${chuaLayLai ? "chưa quay lại vùng" : "đã có phiên quay lại"}`], "thoat");
    // nen moi nhat lap cuc moi ke tu luc ra khoi vung
    let cuc = true;
    for (let i = iPha; i < T; i++) if (len ? nen[i].h > nen[T].h : nen[i].l < nen[T].l) cuc = false;
    if (cuc && T - iPha > 2) {
      const clv = nen[T].h > nen[T].l ? (c - nen[T].l) / (nen[T].h - nen[T].l) : 0.5;
      them(T, len, len ? XANH : DO, [`${len ? "Đỉnh" : "Đáy"} mới ${gia(len ? nen[T].h : nen[T].l)}`, clv <= 0.3 ? "đóng cửa sát đáy phiên" : clv >= 0.7 ? "đóng cửa gần đỉnh phiên" : clv >= 0.55 ? "đóng cửa ở nửa trên phiên" : clv <= 0.45 ? "đóng cửa ở nửa dưới phiên" : "đóng cửa giữa phiên"], "moi");
    }
  }

  // ---------- bien va dich ----------
  const bien = {
    hi: { p: hi, mau: DO, chu: `Kháng cự (${day ? "AR" : "BC"}) ${gia(hi)}` },
    lo: { p: lo, mau: LAM, chu: `Hỗ trợ (${day ? "SC" : "AR"}) ${gia(lo)}` },
  };
  const dichGia = huongThoat > 0 ? wk.moc.dichLen : huongThoat < 0 ? wk.moc.dichXuong : null;
  const dich = dichGia != null ? { p: dichGia, mau: huongThoat > 0 ? XANH : DO, chu: `Đích ${huongThoat > 0 ? "tăng" : "giảm"} theo bề cao vùng ≈ ${gia(dichGia)}` } : null;

  // ---------- kich ban: pts = [[so nen tinh tu nen cuoi, gia]] ----------
  const khoang = (a) => `${a[0]}–${a[1]}%`;
  const kichBan = [];
  if (wk.thoat) {
    const len = huongThoat > 0;
    const bienThoat = len ? hi : lo, bienKia = len ? lo : hi, s = len ? 1 : -1;
    const tk = coTiLe ? SAU_THOAT[len ? "len" : "xuong"] : null;
    const daToi = dichGia != null && (len ? c >= dichGia : c <= dichGia);
    if (dichGia != null && !daToi)
      kichBan.push({
        ma: "tiep", chinh: conNgoai, mau: len ? XANH : DO, tren: len,
        pts: [[0, c], [10, c + (dichGia - c) * 0.45], [17, c + (dichGia - c) * 0.28], [40, dichGia]],
        dong: [`KB1 · Tiếp tục ${len ? "tăng" : "giảm"} về ${gia(dichGia)}`, tk && conNgoai ? `Đã kiểm: ${khoang(tk.dich)} chạm đích trong 120 phiên` : ""],
      });
    kichBan.push({
      ma: "quayLai", chinh: false, mau: len ? DO : XANH, tren: !len,
      pts: conNgoai ? [[0, c], [9, bienThoat - s * 0.06 * w], [15, bienThoat + s * 0.12 * w], [23, bienThoat - s * 0.3 * w], [40, bienKia]] : [[0, c], [14, c + (bienKia - c) * 0.45], [22, c + (bienKia - c) * 0.3], [40, bienKia]],
      dong: conNgoai
        ? [`KB2 · ${len ? "Rơi" : "Lấy"} lại ${gia(bienThoat)} → quay vào vùng`, tk ? `Đã kiểm: ${khoang(tk.quayLai)} có đóng cửa lại trong vùng (60 phiên)` : ""]
        : [`KB2 · Đi về ${len ? "đáy" : "đỉnh"} vùng ${gia(bienKia)}`, "Giá đã quay lại trong vùng"],
    });
  } else if (wk.duong) {
    const tl = coTiLe ? TI_LE_VI_TRI[wk.loai][viTri < 1 / 3 ? "duoi" : viTri > 2 / 3 ? "tren" : "giua"] : null;
    for (const [k, m] of [["len", 0], ["xuong", 1]]) {
      const len = k === "len";
      const d = len ? wk.moc.dichLen : wk.moc.dichXuong;
      kichBan.push({
        ma: k, chinh: !!tl && tl[m] >= 60, mau: len ? XANH : DO, tren: len, pts: wk.duong[k],
        dong: [`${len ? "Lên: vượt" : "Xuống: thủng"} ${gia(len ? hi : lo)}${d != null ? ` → đích ${gia(d)}` : ""}`, tl ? `Đã kiểm ở vị trí này: ~${tl[m]}% thoát ${len ? "lên" : "xuống"} trước` : ""],
      });
    }
  }

  // ---------- tieu de ----------
  const trangThai = !wk.thoat
    ? `đang ở pha ${wk.pha}`
    : day
      ? huongThoat < 0 ? "đã thủng xuống – không phải pha C" : "đã thoát lên"
      : huongThoat < 0 ? "đã thủng xuống – phân phối" : "đã vượt lên – tái tích lũy";
  const tieuDe = [
    `${ma} · Wyckoff: vùng ${day ? "tích lũy" : "đi ngang sau đợt tăng"} ${gia(lo)} – ${gia(hi)} ${trangThai}`,
    `Dữ liệu đến ${donViThoiGian} ${ngayVN(nen[T].t)} · ${chiSo ? "điểm chỉ số" : "giá nghìn đồng"}`,
  ];

  return { nhan, bien, dich, kichBan, tieuDe, tuDau: Math.max(0, iSC - 45) };
}

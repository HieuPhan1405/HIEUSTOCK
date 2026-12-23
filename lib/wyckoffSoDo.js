// SO DO WYCKOFF (22/12/2026, Hieu gui anh mau VSC "kieu nay nay"): moc ghi gia + khoi luong, hai bien, dich, BA kich ban di ra phia truoc, tieu de ket luan.
// Ham THUAN: nhan nen + ket qua docWyckoff, tra ve du lieu de ve (khong biet gi ve canvas). Test: engine/test/wyckoffSoDo.test.mjs.
// TI LE BA KICH BAN (389 ma, khung ngay; moi khoang [thap, cao] = hai giai doan 2014-2021 va 2022-2026; engine/dich-vu/nghienCuuWyckoffKichBan.mjs, 23/12/2026).
// Ba duong LOAI TRU NHAU nen cong lai xap xi 100%. Tach theo loai vung vi khac nhau ro (vd thung xuong: tich luy toi dich 55-57%, vung sau tang 33-46%).
// Sau khi VUA THOAT vung, xet 120 phien: toi = cham dich 1 be cao truoc khi di nguoc het vung; gia = di nguoc het sang dau kia; lung = chua toi dau.
export const SAU_THOAT = {
  len: { tich: { toi: [56, 74], lung: [16, 32], gia: [10, 12] }, phan: { toi: [64, 79], lung: [10, 14], gia: [11, 22] } },
  xuong: { tich: { toi: [55, 57], lung: [24, 25], gia: [19, 21] }, phan: { toi: [33, 46], lung: [38, 39], gia: [15, 29] } },
};
// Gia con TRONG vung, theo vi tri 1/3, xet 60 phien.
export const TRONG_VUNG = {
  tich: { duoi: { len: [12, 17], ngang: [28, 29], xuong: [55, 60] }, giua: { len: [34, 39], ngang: [35, 36], xuong: [26, 31] }, tren: { len: [62, 65], ngang: [23, 24], xuong: [11, 15] } },
  phan: { duoi: { len: [13, 22], ngang: [20, 23], xuong: [55, 67] }, giua: { len: [27, 41], ngang: [31, 31], xuong: [28, 43] }, tren: { len: [55, 66], ngang: [22, 22], xuong: [13, 23] } },
};

const VANG = "#D97706";
const XANH = "#16A34A", DO = "#DC2626", TIM = "#8B5CF6", LAM = "#3B82F6";
const gia = (x) => x.toLocaleString("vi-VN", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const so1 = (x) => x.toLocaleString("vi-VN", { maximumFractionDigits: 1 });
const kl = (v) => (v >= 1e6 ? `${so1(v / 1e6)} tr` : `${so1(v / 1e3)} nghìn`);
const khoang = (a) => (a[0] === a[1] ? `${a[0]}%` : `${a[0]}–${a[1]}%`);
// chi mot kich ban duoc ve dam: tu 40% tro len va cao hon han hai kich ban kia o ca hai giai doan
const troi = (cua, khac) => !!cua && cua[0] >= 40 && khac.every((k) => cua[0] > k[1]);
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
  const kichBan = [];
  if (wk.thoat) {
    const len = huongThoat > 0;
    const bienThoat = len ? hi : lo, bienKia = len ? lo : hi, s = len ? 1 : -1;
    let daToi = false;
    if (dichGia != null) for (let i = wk.thoat.i; i <= T; i++) if (len ? nen[i].h >= dichGia : nen[i].l <= dichGia) daToi = true;
    const tk = coTiLe && conNgoai && !daToi && dichGia != null ? SAU_THOAT[len ? "len" : "xuong"][wk.loai] : null;
    const luc = len ? "vừa vượt" : "vừa thủng";
    const so = (a) => (tk ? `Đã kiểm lúc ${luc}: ${khoang(a)} (120 phiên)` : "");
    if (dichGia != null && !daToi)
      kichBan.push({
        ma: "tiep", chinh: troi(tk?.toi, tk ? [tk.lung, tk.gia] : []), mau: len ? XANH : DO, tren: len,
        pts: [[0, c], [10, c + (dichGia - c) * 0.45], [17, c + (dichGia - c) * 0.28], [40, dichGia]],
        dong: [`Tiếp tục ${len ? "tăng" : "giảm"} về ${gia(dichGia)}`, so(tk?.toi)],
      });
    // lung chung: di ngang quanh cho dang dung (moc vua bi vuot), khong toi dich cung khong sang dau kia
    const a = Math.min(Math.max(Math.abs(c - bienThoat), 0.15 * w), 0.3 * w);
    const tam = conNgoai ? c : Math.min(hi - 0.25 * w, Math.max(lo + 0.25 * w, c));
    kichBan.push({
      ma: "lung", chinh: troi(tk?.lung, tk ? [tk.toi, tk.gia] : []), mau: VANG, tren: true,
      pts: [[0, c], [10, tam - s * 0.7 * a], [20, tam + s * 0.5 * a], [30, tam - s * 0.5 * a], [40, tam]],
      dong: [conNgoai ? "Lưng chừng, chưa đi đâu" : "Đi ngang trong vùng", so(tk?.lung)],
      // nhan giua ba duong: ban ve tren bieu do phai ngan de khong de len duong khac (bang van ghi du)
      dongVe: [conNgoai ? "Lưng chừng" : "Đi ngang", tk ? `Đã kiểm: ${khoang(tk.lung)}` : ""],
    });
    kichBan.push({
      ma: "quayLai", chinh: troi(tk?.gia, tk ? [tk.toi, tk.lung] : []), mau: len ? DO : XANH, tren: !len,
      pts: conNgoai ? [[0, c], [9, bienThoat - s * 0.06 * w], [15, bienThoat + s * 0.12 * w], [23, bienThoat - s * 0.3 * w], [40, bienKia]] : [[0, c], [14, c + (bienKia - c) * 0.45], [22, c + (bienKia - c) * 0.3], [40, bienKia]],
      dong: conNgoai
        ? [`Thoát giả: quay vào vùng, ${len ? "xuống tới" : "lên tới"} ${gia(bienKia)}`, so(tk?.gia)]
        : [`Đi về ${len ? "đáy" : "đỉnh"} vùng ${gia(bienKia)}`, "Giá đã quay lại trong vùng"],
    });
    kichBan.forEach((k, i) => {
      k.dong[0] = `KB${i + 1} · ${k.dong[0]}`;
      if (k.dongVe) k.dongVe[0] = `KB${i + 1} · ${k.dongVe[0]}`;
    });
  } else if (wk.duong) {
    // chi ghi so khi gia dang nam trong vung (dang tho ra ngoai ma chua xac nhan thi khong thuoc mau da do)
    const tl = coTiLe && c >= lo && c <= hi ? TRONG_VUNG[wk.loai][viTri < 1 / 3 ? "duoi" : viTri > 2 / 3 ? "tren" : "giua"] : null;
    const so = (a) => (tl ? `Đã kiểm ở vị trí này: ${khoang(a)} (60 phiên)` : "");
    const m = Math.min(hi - 0.25 * w, Math.max(lo + 0.25 * w, c));
    for (const k of ["len", "ngang", "xuong"]) {
      const d = k === "len" ? wk.moc.dichLen : k === "xuong" ? wk.moc.dichXuong : null;
      kichBan.push({
        ma: k, chinh: troi(tl?.[k], tl ? ["len", "ngang", "xuong"].filter((x) => x !== k).map((x) => tl[x]) : []),
        mau: k === "len" ? XANH : k === "xuong" ? DO : VANG, tren: k !== "xuong",
        pts: k === "ngang" ? [[0, c], [9, m + 0.2 * w], [18, m - 0.15 * w], [28, m + 0.15 * w], [40, m]] : wk.duong[k],
        dong: [
          k === "ngang" ? "Ngang: còn loanh quanh trong vùng" : `${k === "len" ? "Lên: vượt" : "Xuống: thủng"} ${gia(k === "len" ? hi : lo)}${d != null ? ` → đích ${gia(d)}` : ""}`,
          so(tl?.[k]),
        ],
        ...(k === "ngang" && { dongVe: ["Còn đi ngang", tl ? `Đã kiểm: ${khoang(tl.ngang)}` : ""] }),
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

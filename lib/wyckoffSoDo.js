// SO DO WYCKOFF (22/12/2026, Hieu gui anh mau VSC "kieu nay nay"): moc ghi gia + khoi luong, hai bien, dich, BA kich ban di ra phia truoc, tieu de ket luan.
// Ham THUAN: nhan nen + ket qua docWyckoff, tra ve du lieu de ve (khong biet gi ve canvas). Test: engine/test/wyckoffSoDo.test.mjs.
// TI LE BA KICH BAN: bang sinh tu dong lib/wyckoffTiLe.js (tach theo loai vung, do rong vung, vi tri gia; engine/dich-vu/kiemWyckoffTiLe.mjs).
// Ba duong LOAI TRU NHAU nen cong lai xap xi 100%. Sau khi VUA THOAT: toi = cham dich 1 be cao truoc khi di nguoc het vung; gia = di nguoc het sang dau kia; lung = chua toi dau.
import { SAU_THOAT, TRONG_VUNG, nhomRong } from "./wyckoffTiLe.js";
import { uocBienDong } from "./wyckoffNgauNhien.js";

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

// THUOC NHAN QUA (23/12/2026, cach Duc Trong do): muc 1 / 2 / 3 lan be rong vung tinh tu bien, va gia da di duoc may lan.
// Da kiem 385 ma (engine/dich-vu/nghienCuuDucTrong.mjs): gia KHONG quay dau o dung 1-2-3 lan nhieu hon o boi le -> chi la thuoc de do, khong phai muc do / chan.
export const BOI_THUOC = [1, 2, 3];
export function thuocNhanQua(nen, wk) {
  if (!wk || !nen?.length) return null;
  const { lo, hi } = wk.vung;
  const w = hi - lo, T = nen.length - 1, c = nen[T].c;
  const muc = (huong) => BOI_THUOC.map((k) => ({ k, p: huong > 0 ? hi + k * w : lo - k * w })).filter((m) => m.p > 0);
  const huong = wk.thoat?.huong ?? 0;
  if (!huong) return { huong: 0, w, len: muc(1), xuong: muc(-1) };
  const len = huong > 0;
  let i = wk.thoat.i;
  while (i - 1 > wk.vung.iAR && (len ? nen[i - 1].c > hi : nen[i - 1].c < lo)) i--; // tu phien dau tien dong cua ngoai bien
  let cuc = len ? -Infinity : Infinity;
  for (; i <= T; i++) cuc = len ? Math.max(cuc, nen[i].h) : Math.min(cuc, nen[i].l);
  const soLan = (p) => (len ? p - hi : lo - p) / w;
  return { huong, w, muc: muc(huong).map((m) => ({ ...m, daCham: len ? cuc >= m.p : cuc <= m.p })), xaNhat: Math.max(0, soLan(cuc)), hienTai: soLan(c), cuc };
}

// MOC XAC NHAN va MOC SAI (27/12/2026): cach doc dang theo dung khi nao, hong khi nao. Chi la nguong de doc lai, KHONG du bao.
//   Chua roi vung: doc theo loai vung (sau dot giam = tich luy, cho vuot tran; sau dot tang = phan phoi, cho thung san);
//     moc sai = moc cua phep thu da giu duoc (nam trong vung), chua co thi la bien con lai.
//   Da roi vung va con o ngoai: xac nhan = dong cua vuot diem xa nhat tu luc roi; sai = dong cua tro vao vung.
//   "Roi vung" tinh theo thoatVung (lib/wyckoff.js): 5 phien lien dong ngoai bien, hoac 1 phien vuot 35% (len) / 25% (xuong) be rong.
export function mocXacNhan(nen, wk) {
  if (!wk || !nen?.length) return null;
  const T = nen.length - 1, c = nen[T].c;
  const { lo, hi, iAR } = wk.vung;
  const w = hi - lo;
  const lienTiep = (dk) => {
    let n = 0;
    while (n <= T && dk(nen[T - n].c)) n++;
    return n;
  };
  if (!wk.thoat) {
    const len = wk.loai === "tich";
    const bienSai = len ? lo : hi;
    const mucThu = wk.thuTu.tienDo[2].xong ? wk.ru?.muc : null;
    const pSai = mucThu != null && mucThu > lo && mucThu < hi ? mucThu : bienSai;
    return {
      trangThai: "trongVung", huong: len ? 1 : -1, ten: len ? "Tích lũy" : "Phân phối",
      xacNhan: { p: len ? hi : lo, xa: len ? hi + 0.35 * w : lo - 0.25 * w, dem: lienTiep((x) => (len ? x > hi : x < lo)) },
      sai: { p: pSai, trong: pSai !== bienSai, dem: lienTiep((x) => (len ? x < pSai : x > pSai)) },
    };
  }
  const len = wk.thoat.huong > 0;
  const bien = len ? hi : lo, kia = len ? lo : hi;
  const ten = wk.loai === "tich" ? (len ? "Tích lũy đã thoát lên" : "Vùng gãy xuống (tái phân phối)") : len ? "Tái tích lũy (vượt đỉnh)" : "Phân phối (thủng sàn)";
  const chung = { huong: len ? 1 : -1, ten };
  if (len ? c < kia : c > kia) return { ...chung, trangThai: "hong" };
  if (len ? c <= bien : c >= bien) return { ...chung, trangThai: "quayLai", xacNhan: { p: bien }, sai: { p: kia } };
  let i = wk.thoat.i;
  while (i - 1 > iAR && (len ? nen[i - 1].c > hi : nen[i - 1].c < lo)) i--;
  let cuc = len ? -Infinity : Infinity;
  for (; i <= T; i++) cuc = len ? Math.max(cuc, nen[i].h) : Math.min(cuc, nen[i].l);
  return { ...chung, trangThai: "ngoaiVung", xacNhan: { p: cuc }, sai: { p: bien } };
}

// Ghep moc vao so do: moi moc mot the chu ngan o DAU PHAI cua vach (ben trai la nhan hai bien, de bi chu giai che). vach: moc khong trung bien nao thi ve them vach.
// Mau tim = xac nhan, vang = sai: khong dung xanh / do de khoi hieu nham la tin hieu mua / ban.
function veMoc(moc, iTu) {
  if (!moc || moc.trangThai === "hong") return [];
  const len = moc.huong > 0;
  const ra = len ? "trên" : "dưới", vao = len ? "dưới" : "trên";
  const TEN = { trongVung: ["Xác nhận", "Sai"], ngoaiVung: ["Xác nhận", "Sai"], quayLai: ["Lấy lại", "Hỏng"] }[moc.trangThai];
  return [
    { ma: "xacNhan", p: moc.xacNhan.p, i: iTu.thoat, vach: moc.trangThai === "ngoaiVung", mau: TIM, tren: len, chu: `✓ ${TEN[0]}: đóng ${ra} ${gia(moc.xacNhan.p)}` },
    { ma: "sai", p: moc.sai.p, i: iTu.thu, vach: !!moc.sai.trong, mau: VANG, tren: !len, chu: `✗ ${TEN[1]}: đóng ${vao} ${gia(moc.sai.p)}` },
  ];
}

export function soDoWyckoff(nen, wk, { ma = "", coTiLe = false, coUoc = false, chiSo = false, donViThoiGian = "phiên" } = {}) {
  if (!wk || !nen?.length) return null;
  const T = nen.length - 1;
  const { lo, hi, iSC, iAR, viTri } = wk.vung;
  const w = hi - lo;
  const day = wk.loai === "tich";
  const c = nen[T].c;
  const huongThoat = wk.thoat?.huong ?? 0;
  const conNgoai = huongThoat > 0 ? c > hi : huongThoat < 0 ? c < lo : false;
  const nhom = nhomRong(wk.vung.bienDo); // vung rong hay hep lam ti le khac han nhau
  let tiLeDung = null; // { nhom, n: [so lan dem 2014-2021, 2022-2026], truoc: so phien tu luc thoat }

  let uocTinh = null; // chi so khung ngay: khong co bang dem, uoc theo do bien dong cua chinh no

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
  const moc = mocXacNhan(nen, wk);
  const duongMoc = veMoc(moc, { thu: wk.iC ?? iSC, thoat: wk.thoat?.i ?? iSC });

  // ---------- kich ban: pts = [[so nen tinh tu nen cuoi, gia]] ----------
  const kichBan = [];
  if (wk.thoat) {
    const len = huongThoat > 0;
    const bienThoat = len ? hi : lo, bienKia = len ? lo : hi, s = len ? 1 : -1;
    let daToi = false;
    if (dichGia != null) for (let i = wk.thoat.i; i <= T; i++) if (len ? nen[i].h >= dichGia : nen[i].l <= dichGia) daToi = true;
    const tk = coTiLe && conNgoai && !daToi && dichGia != null ? SAU_THOAT[len ? "len" : "xuong"][wk.loai][nhom] : null;
    if (tk) tiLeDung = { nhom, n: tk.n, truoc: T - wk.thoat.i };
    const luc = len ? "vừa vượt" : "vừa thủng";
    // ti le do tu LUC VUA THOAT: cu thoat cang cu thi cang chi la tham chieu -> ghi ro da bao nhieu phien
    const so = (a) => (!tk ? "" : tiLeDung.truoc > 10 ? `Đã kiểm lúc ${luc} (${tiLeDung.truoc} phiên trước): ${khoang(a)}` : `Đã kiểm lúc ${luc}: ${khoang(a)} (120 phiên)`);
    if (dichGia != null && !daToi)
      kichBan.push({
        ma: "tiep", chinh: troi(tk?.toi, tk ? [tk.lung, tk.gia] : []), mau: len ? XANH : DO, tren: len,
        pts: [[0, c], [10, c + (dichGia - c) * 0.45], [17, c + (dichGia - c) * 0.28], [40, dichGia]],
        dong: [`Tiếp tục ${len ? "tăng" : "giảm"} về ${gia(dichGia)}`, so(tk?.toi)],
      });
    // lung chung: di ngang quanh cho dang dung (moc vua bi vuot), khong toi dich cung khong sang dau kia
    const a = Math.min(Math.max(Math.abs(c - bienThoat), 0.15 * w), 0.3 * w, 0.25 * c); // vung rat rong so voi gia: khong de duong lac qua manh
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
    const tl = coTiLe && c >= lo && c <= hi ? TRONG_VUNG[wk.loai][viTri < 1 / 3 ? "duoi" : viTri > 2 / 3 ? "tren" : "giua"][nhom] : null;
    if (tl) tiLeDung = { nhom, n: tl.n, truoc: null };
    if (coUoc && !wk.thoat && c >= lo && c <= hi && T >= 120) uocTinh = uocBienDong(nen, T, c, lo, hi);
    const so = (a) => (tl ? `Đã kiểm ở vị trí này: ${khoang(a)} (60 phiên)` : "");
    const soUoc = (k) => (uocTinh ? `Ước theo biến động: ${uocTinh[k]}% (60 phiên)` : "");
    const hai = (k) => ["len", "ngang", "xuong"].filter((x) => x !== k);
    const m = Math.min(hi - 0.25 * w, Math.max(lo + 0.25 * w, c));
    for (const k of ["len", "ngang", "xuong"]) {
      const d = k === "len" ? wk.moc.dichLen : k === "xuong" ? wk.moc.dichXuong : null;
      kichBan.push({
        ma: k,
        chinh: uocTinh ? troi([uocTinh[k]], hai(k).map((x) => [0, uocTinh[x]])) : troi(tl?.[k], tl ? hai(k).map((x) => tl[x]) : []),
        mau: k === "len" ? XANH : k === "xuong" ? DO : VANG, tren: k !== "xuong",
        pts: k === "ngang" ? [[0, c], [9, m + 0.2 * w], [18, m - 0.15 * w], [28, m + 0.15 * w], [40, m]] : wk.duong[k],
        dong: [
          k === "ngang" ? "Ngang: còn loanh quanh trong vùng" : `${k === "len" ? "Lên: vượt" : "Xuống: thủng"} ${gia(k === "len" ? hi : lo)}${d != null ? ` → đích ${gia(d)}` : ""}`,
          uocTinh ? soUoc(k) : so(tl?.[k]),
        ],
        ...(k === "ngang" && { dongVe: ["Còn đi ngang", tl ? `Đã kiểm: ${khoang(tl.ngang)}` : uocTinh ? `Ước: ${uocTinh.ngang}%` : ""] }),
      });
    }
  }

  // vung rong gap nhieu lan gia (khung tuan) thi duong minh hoa co the tut xuong am -> chan lai
  const san = Math.min(c, lo) * 0.5;
  for (const k of kichBan) k.pts = k.pts.map(([x, p]) => [x, Math.max(p, san)]);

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

  return { nhan, bien, dich, moc, duongMoc, kichBan, tieuDe, tiLeDung, uocTinh, thuoc: thuocNhanQua(nen, wk), tuDau: Math.max(0, iSC - 45) };
}

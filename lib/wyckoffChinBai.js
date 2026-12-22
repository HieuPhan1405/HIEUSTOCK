// CHIN BAI KIEM cua Wyckoff (Pruden, "The Three Skills of Top Trading", tr.136-137; StockCharts ChartSchool): danh sach de xem vung di ngang da "chin" chua.
// Vung SAU DOT GIAM (loai "tich") -> 9 bai kiem MUA; vung SAU DOT TANG (loai "phan") -> 9 bai kiem BAN (gia thuyet phan phoi).
// Ham THUAN, chi dung du lieu toi nen cuoi. Bai 1 (dich do bang dem Point & Figure) khong do duoc tu nen: ghi ro la "chua do".
// Chi ap dung cho vung CHUA bi pha. Ket qua kiem 389 ma o nghienCuuWyckoffChinBai.mjs.
import { soVN } from "./soVN.js";

const gia = (v) => soVN(v, 2, true);
const lan = (v) => soVN(v, 2);
const tb = (a) => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : 0);

// Duong cung (mua) / duong cau (ban): TIEP TUYEN tu dinh cao nhat (day thap nhat) trong 120 nen truoc cao trao toi cac dinh (day) sau do, de gia khong cat qua duong
// truoc cao trao. Chon diem tiep xuc cach dinh goc >= 10 nen; duong phai doc xuong (mua) / doc len (ban).
function duongXuHuong(nen, sc, mua) {
  const tu = Math.max(0, sc - 120), den = sc - 5;
  if (den - tu < 15) return null;
  const val = (i) => (mua ? nen[i].h : nen[i].l);
  let i0 = tu;
  for (let i = tu + 1; i <= den; i++) if (mua ? val(i) > val(i0) : val(i) < val(i0)) i0 = i;
  const p0 = val(i0);
  let i1 = -1, doDoc = 0;
  for (let j = i0 + 10; j <= sc - 2; j++) {
    const d = (val(j) - p0) / (j - i0);
    if (i1 < 0 || (mua ? d > doDoc : d < doDoc)) [i1, doDoc] = [j, d];
  }
  if (i1 < 0 || (mua ? doDoc >= 0 : doDoc <= 0)) return null;
  return { i0, p0, i1, p1: val(i1), tai: (i) => p0 + doDoc * (i - i0) };
}

// wk: ket qua docWyckoff(nen) (chua thoat), rs: ket qua sucManhTuongDoi (hoac null)
export function chinBaiKiem(nen, wk, rs) {
  if (!wk || wk.thoat) return null;
  const mua = wk.loai === "tich";
  const T = nen.length - 1, c = nen[T].c;
  const { iSC, iAR, lo, hi, soNen } = wk.vung;
  const w = hi - lo;
  const bai = [];
  const them = (so, ten, ket, chu) => bai.push({ so, ten, ket, chu });
  const co = (ma) => wk.diem.some((d) => d.ma === ma);

  // 1. Dich da dat (can dem P&F)
  them(1, mua ? "Mục tiêu giảm đã đạt" : "Mục tiêu tăng đã đạt", "khong", "Cần đếm Point & Figure của đợt " + (mua ? "phân phối" : "tích lũy") + " trước; bản này chưa đếm.");

  // 2 / 3. Cao trao
  const can = mua ? [["PS", "Đỡ sơ bộ"], ["SC", "Cao trào bán"], ["ST", "Thử lại đáy"]] : [["PSY", "Chặn sơ bộ"], ["BC", "Cao trào mua"]];
  const thieu = can.filter(([ma]) => !co(ma)).map(([, ten]) => ten);
  const coSo = can.filter(([ma]) => co(ma)).map(([, ten]) => ten);
  const baiCaoTrao = [mua ? 2 : 3, mua ? "Đỡ sơ bộ, cao trào bán, thử lại" : "Chặn sơ bộ, cao trào mua", thieu.length ? "chua" : "dat", thieu.length ? `Đã thấy: ${coSo.join(", ") || "chưa mốc nào"}. Chưa thấy: ${thieu.join(", ")}.` : `Đã thấy đủ: ${coSo.join(", ")}.`];

  // Hoat dong khoi luong sau nhip hoi dau tien
  const tang = [], giam = [];
  for (let i = iAR + 1; i <= T; i++) (nen[i].c > nen[i - 1].c ? tang : nen[i].c < nen[i - 1].c ? giam : []).push(nen[i].v);
  let r = null, ketHD = "khong", chuHD = "Chưa đủ phiên tăng và giảm để so khối lượng.";
  if (tang.length >= 3 && giam.length >= 3) {
    r = tb(tang) / (tb(giam) || 1);
    ketHD = (mua ? r >= 1.15 : r <= 0.87) ? "dat" : "chua";
    chuHD = `Khối lượng trung bình phiên tăng bằng ${lan(r)} lần phiên giảm (từ sau nhịp ${mua ? "hồi" : "giảm"} đầu tiên). ${mua ? "Cầu mạnh khi giá lên, bán ít khi giá lùi cần từ 1,15 lần." : "Mua yếu khi giá lên, bán nhiều khi giá lùi cần từ 0,87 lần trở xuống."}`;
  }
  const baiHD = [mua ? 3 : 2, mua ? "Khối lượng tăng khi giá lên, giảm khi giá lùi" : "Khối lượng giảm khi giá lên, tăng khi giá lùi", ketHD, chuHD];

  // Duong cung / duong cau
  const dx = duongXuHuong(nen, iSC, mua);
  let baiDuong;
  if (!dx) baiDuong = [mua ? 4 : 5, mua ? "Phá đường cung (đà giảm)" : "Thủng đường cầu (đà tăng)", "chua", `Không dựng được đường nối ${mua ? "các đỉnh thấp dần" : "các đáy cao dần"} trước cao trào.`];
  else {
    const vuotAR = mua ? nen[iAR].h > dx.tai(iAR) : nen[iAR].l < dx.tai(iAR);
    const vuotNay = mua ? c > dx.tai(T) : c < dx.tai(T);
    baiDuong = [mua ? 4 : 5, mua ? "Phá đường cung (đà giảm)" : "Thủng đường cầu (đà tăng)", vuotAR && vuotNay ? "dat" : "chua",
      `Đường nối ${mua ? "đỉnh" : "đáy"} ${gia(dx.p0)} và ${gia(dx.p1)} trước cao trào. ${vuotAR ? `Nhịp ${mua ? "hồi" : "giảm"} đầu tiên đã ${mua ? "vượt" : "thủng"} đường này` : `Nhịp ${mua ? "hồi" : "giảm"} đầu tiên chưa ${mua ? "vượt" : "thủng"} được đường này`}${vuotNay ? ", giá hiện nay vẫn ở phía bên kia." : ", nhưng giá hiện nay đã quay lại phía cũ của đường."}`];
  }

  // Dinh / day
  const hai = (loai) => wk.cuc.filter((p) => p.loai === loai).slice(-2);
  const soCuc = (loai, tangLen) => {
    const h = hai(loai);
    if (h.length < 2) return ["chua", `Chưa có đủ hai ${loai === "day" ? "đáy" : "đỉnh"} sau nhịp ${mua ? "hồi" : "giảm"} đầu tiên để so.`];
    const rr = h[1].p / h[0].p - 1;
    const ok = tangLen ? rr >= 0.015 : rr <= -0.015;
    return [ok ? "dat" : "chua", `Hai ${loai === "day" ? "đáy" : "đỉnh"} gần nhất: ${gia(h[0].p)} → ${gia(h[1].p)} (${rr >= 0.015 ? "cao hơn" : rr <= -0.015 ? "thấp hơn" : "ngang"}).`];
  };
  const [kDay, cDay] = soCuc("day", mua);
  const [kDinh, cDinh] = soCuc("dinh", mua);
  const baiDay = [mua ? 5 : 7, mua ? "Đáy sau cao hơn đáy trước" : "Đáy sau thấp hơn đáy trước", kDay, cDay];
  const baiDinh = [6, mua ? "Đỉnh sau cao hơn đỉnh trước" : "Đỉnh sau thấp hơn đỉnh trước", kDinh, cDinh];

  // Manh / yeu hon thi truong
  let baiRS;
  const c60 = rs?.cuaSo?.find((x) => x.n === 60);
  if (!c60) baiRS = [mua ? 7 : 4, mua ? "Mạnh hơn thị trường" : "Yếu hơn thị trường", "khong", "Chưa so được với VNINDEX (mã này là chỉ số hoặc thiếu dữ liệu)."];
  else {
    const tv = rs.tuVung;
    const ok = mua ? c60.chenh > 0 && (!tv || tv.chenh > 0) : c60.chenh < 0 && (!tv || tv.chenh < 0);
    baiRS = [mua ? 7 : 4, mua ? "Mạnh hơn thị trường" : "Yếu hơn thị trường", ok ? "dat" : "chua",
      `60 phiên: ${c60.chenh >= 0 ? "hơn" : "kém"} VNINDEX ${soVN(Math.abs(c60.chenh), 1)} điểm %${tv ? `; từ đầu vùng: ${tv.chenh >= 0 ? "hơn" : "kém"} ${soVN(Math.abs(tv.chenh), 1)} điểm %` : ""}. Cần cả hai ${mua ? "hơn" : "kém"}.`];
  }

  // Nen / mai (di ngang)
  const sau = nen.slice(iAR + 1, T + 1).map((b) => b.c);
  const m = Math.min(20, Math.floor(sau.length / 2));
  let baiNen;
  if (m < 5) baiNen = [8, mua ? "Đã tạo nền (đi ngang)" : "Đã tạo mái (đi ngang)", "chua", "Vùng còn quá ngắn để nói là đã đi ngang."];
  else {
    const troi = Math.abs(tb(sau.slice(-m)) - tb(sau.slice(0, m))) / w;
    const ok = soNen >= 30 && troi <= 0.4;
    baiNen = [8, mua ? "Đã tạo nền (đi ngang)" : "Đã tạo mái (đi ngang)", ok ? "dat" : "chua", `Đã đi ngang ${soNen} phiên (cần từ 30); giá trung bình dịch ${soVN(troi * 100, 0)}% bề cao vùng giữa đầu và cuối vùng (cần không quá 40%).`];
  }

  // Loi / ro gap 3 lan
  const dich = mua ? wk.moc.dichLen : wk.moc.dichXuong ?? 0;
  const loiMax = mua ? dich - c : c - Math.max(dich, 0);
  const ro = Math.max(mua ? c - lo : hi - c, 0.01 * c);
  const ty = loiMax / ro;
  const baiTL = [9, "Lãi tiềm năng ít nhất 3 lần rủi ro", ty >= 3 ? "dat" : "chua",
    `Đích ${gia(dich)} (một bề cao vùng, không phải đếm Point & Figure), cắt lỗ ${gia(mua ? lo : hi)}: lãi gấp ${lan(Math.max(ty, 0))} lần rủi ro tính từ giá ${gia(c)}.`];

  const ds = mua ? [bai[0], baiCaoTrao, baiHD, baiDuong, baiDay, baiDinh, baiRS, baiNen, baiTL] : [bai[0], baiHD, baiCaoTrao, baiRS, baiDuong, baiDinh, baiDay, baiNen, baiTL];
  const dsBai = ds.map((x) => (Array.isArray(x) ? { so: x[0], ten: x[1], ket: x[2], chu: x[3] } : x));
  const doDuoc = dsBai.filter((x) => x.ket !== "khong").length;
  return {
    huong: mua ? "mua" : "ban",
    ten: mua ? "Chín bài kiểm mua" : "Chín bài kiểm bán",
    bai: dsBai,
    dat: dsBai.filter((x) => x.ket === "dat").length,
    doDuoc,
    duong: dx ? { i0: dx.i0, p0: dx.p0, i1: dx.i1, p1: dx.p1, iAR, pAR: dx.tai(iAR) } : null,
  };
}

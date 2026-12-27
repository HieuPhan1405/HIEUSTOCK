// WYCKOFF (21/12/2026) - doc vung di ngang theo CUNG CAU: tim cao trao (SC / BC) -> vung -> su kien -> pha -> 3 quy luat -> dien bien co the.
// Ban chat phuong phap (khong phai chi dan nhan):
//   1. Cung - cau: ai dang ep duoc ai, doc qua khoi luong phien tang / giam, vi tri dong cua o phien lon, day / dinh sau so voi truoc.
//   2. Nguyen nhan - ket qua: vung di ngang la nguyen nhan; be rong + thoi gian la thu tich lai cho nhip sau.
//   3. No luc - ket qua: khoi luong la no luc, do dai nhip gia la ket qua; lech nhau = co ben dang do hoac chan lai.
// Ham THUAN, chi dung du lieu toi nen cuoi truyen vao (khong nhin truoc) - kiem dinh: engine/dich-vu/nghienCuuWyckoffWeb.mjs. Test: engine/test/wyckoff.test.mjs.
import { soVN, pctVN } from "./soVN.js";

export const CUA_SO_WK = 500; // chi doc toi da 500 nen gan nhat
const NEN_TOI_THIEU = 120;

// Vung sau DOT TANG, lan dau thay vung: [% thoat len truoc, % thung xuong truoc]. Truoc 2022 hai ben ngang nhau (tai tich luy ~ phan phoi); tu 2022 lech xuong. (nghienCuuWyckoffWeb.mjs, 22/12/2026)
export const TI_LE_SAU_TANG = { truoc2022: [49, 49], tu2022: [30, 69] };

const gia = (v) => soVN(v, 2, true);
const lan = (v) => `${soVN(v, 1)} lần`;
const pt = (v) => `${Math.round(v * 100)}%`;
const tb = (a) => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : 0);
// vi tri dong cua trong than nen: 1 = dong o dinh, 0 = dong o day
const viTriDong = (b) => (b.h > b.l ? (b.c - b.l) / (b.h - b.l) : 0.5);

// bien do that trung binh 50 nen (ti le theo gia) va khoi luong trung binh 50 nen TRUOC do
function chuanBi(nen) {
  const atr = [], klTB = [];
  let sTr = 0, sV = 0;
  const tr = [];
  for (let i = 0; i < nen.length; i++) {
    const b = nen[i], truoc = i ? nen[i - 1].c : b.o || b.c;
    tr.push(Math.max(b.h - b.l, Math.abs(b.h - truoc), Math.abs(b.l - truoc)) / (truoc || 1));
    sTr += tr[i];
    if (i >= 50) sTr -= tr[i - 50];
    atr.push(sTr / Math.min(i + 1, 50));
    klTB.push(i ? sV / Math.min(i, 50) : b.v);
    sV += b.v;
    if (i >= 50) sV -= nen[i - 50].v;
  }
  return { atr, klTB };
}

// Dinh / day theo nhip dao chieu >= 2,5 lan bien do trung binh. Tra them diem cuc tri DANG hinh thanh (chua xac nhan).
function zigzag(nen, atr) {
  const pv = [];
  let chieu = 0, iMax = 0, iMin = 0;
  const thapNhat = (a, b) => {
    let k = a;
    for (let j = a + 1; j <= b; j++) if (nen[j].l < nen[k].l) k = j;
    return k;
  };
  const caoNhat = (a, b) => {
    let k = a;
    for (let j = a + 1; j <= b; j++) if (nen[j].h > nen[k].h) k = j;
    return k;
  };
  for (let i = 1; i < nen.length; i++) {
    const ng = Math.min(0.3, 2.5 * atr[i]);
    if (chieu >= 0 && nen[i].h > nen[iMax].h) iMax = i;
    if (chieu <= 0 && nen[i].l < nen[iMin].l) iMin = i;
    // chi xac nhan bang nen SAU cuc tri: trong cung 1 nen khong biet gia cham dinh hay day truoc
    if (chieu >= 0 && i > iMax && nen[i].l <= nen[iMax].h * (1 - ng)) {
      pv.push({ i: iMax, p: nen[iMax].h, loai: "dinh", biet: i });
      chieu = -1;
      iMin = iMax < i ? thapNhat(iMax + 1, i) : i;
    } else if (chieu <= 0 && i > iMin && nen[i].h >= nen[iMin].l * (1 + ng)) {
      pv.push({ i: iMin, p: nen[iMin].l, loai: "day", biet: i });
      chieu = 1;
      iMax = iMin < i ? caoNhat(iMin + 1, i) : i;
    }
  }
  return { pv, chieu, iMax, iMin };
}

// Gia roi vung: 5 phien lien dong ngoai bien, hoac 1 phien dong vuot xa (tren 35% / duoi 25% be rong)
export function thoatVung(nen, tu, lo, hi) {
  const w = hi - lo;
  let tren = 0, duoi = 0;
  for (let i = tu; i < nen.length; i++) {
    const c = nen[i].c;
    tren = c > hi ? tren + 1 : 0;
    duoi = c < lo ? duoi + 1 : 0;
    if (tren >= 5 || c > hi + 0.35 * w) return { huong: 1, i };
    if (duoi >= 5 || c < lo - 0.25 * w) return { huong: -1, i };
  }
  return null;
}

// Tim vung: cao trao ban (day sau nhip giam manh, khoi luong / bien do bung) hoac cao trao mua (nguoc lai)
// lichSu = true (22/12/2026, cho chu ky lon): liet ke MOI vung tu dau lich su, khong gioi han 400 nen gan nhat va khong bo vung da xong tu lau; khong chon vung nao.
function timVung(nen, atr, klTB, zz, lichSu = false) {
  const n = nen.length, T = n - 1;
  const ungVien = [];
  // nen trong ngay (t la so giay): bo cac nguong san kieu khung ngay, chi do theo bien do cua chinh khung do (chua kiem dinh)
  const trongNgay = typeof nen[0].t === "number";
  for (let k = 0; k < zz.pv.length; k++) {
    const P = zz.pv[k], i = P.i;
    if (i < 60 || (!lichSu && T - i > 400) || T - i < 15) continue;
    const day = P.loai === "day";
    let xa = P.p;
    for (let j = Math.max(0, i - 120); j < i; j++) xa = day ? Math.max(xa, nen[j].h) : Math.min(xa, nen[j].l);
    const dong = day ? 1 - P.p / xa : P.p / xa - 1; // do lon nhip truoc do
    if (dong < Math.max(trongNgay ? 0 : day ? 0.15 : 0.2, (day ? 5 : 6) * atr[i])) continue;
    // cao trao: khoi luong hoac bien do bung quanh diem cuc tri
    let klMax = 0, bdMax = 0, iKL = i;
    for (let j = Math.max(1, i - 10); j <= Math.min(T, i + 2); j++) {
      const kl = nen[j].v / (klTB[Math.max(1, i - 10)] || 1);
      if (kl > klMax) [klMax, iKL] = [kl, j];
      bdMax = Math.max(bdMax, (nen[j].h - nen[j].l) / (nen[j].c * atr[Math.max(0, i - 10)] || 1));
    }
    if (klMax < 1.5 && bdMax < 2) continue;
    // AR: dinh (day) xac nhan dau tien sau cao trao; chua co thi lay cuc tri dang hinh thanh
    const sau = zz.pv[k + 1];
    let iAR, tam = false;
    if (sau) iAR = sau.i;
    else {
      iAR = day ? zz.iMax : zz.iMin;
      tam = true;
    }
    if (iAR <= i) continue;
    const lo = day ? P.p : nen[iAR].l;
    const hi = day ? nen[iAR].h : P.p;
    // vung phai du rong; nhip hoi (giam) dau tien khong duoc vuot qua diem xuat phat cua nhip truoc qua 3% - vuot la xu huong moi, khong phai di ngang
    if (iAR - i < 3 || hi / lo - 1 < Math.max(trongNgay ? 0 : 0.07, 4 * atr[i]) || (day ? hi > xa * 1.03 : lo < xa * 0.97)) continue;
    const thoat = tam ? null : thoatVung(nen, iAR + 1, lo, hi);
    if (!lichSu && thoat && T - thoat.i > 40) continue; // vung da xong tu lau
    ungVien.push({ sc: i, iAR, arTam: tam, lo, hi, day, dong, klMax, iKL, thoat });
  }
  if (lichSu) return ungVien;
  if (!ungVien.length) return null;
  // uu tien vung CHUA bi pha, trong do vung bat dau SOM nhat (cau truc lon hon)
  const con = ungVien.filter((u) => !u.thoat);
  if (con.length) return con[0];
  // Tat ca da xong: cung nguyen tac - vung bat dau khi vung truoc CHUA xong chi la nhip con ben trong, khong phai cau truc moi (22/12/2026, VSC: vung 12,4-15,8 tu 28/07
  // vua thung thi may nhay sang vung con 12,7-15,5 tu 23/10).
  let chon = null;
  for (const u of ungVien) if (!chon || u.sc >= chon.thoat.i) chon = u;
  return chon;
}

// Liet ke moi vung (cao trao + hoi tu nhien + ket thuc) tren TOAN BO nen truyen vao, khong cat cua so. Dung cho chu ky lon (lib/wyckoffChuKy.js).
// Moi phan tu: { loai, iSC, iAR, lo, hi, arTam, dong, thoat: { huong, i } | null }. Chi so theo mang truyen vao. Dung du lieu toi nen cuoi (khong nhin truoc nen cuoi).
export function lietKeVung(nenDu) {
  if (!Array.isArray(nenDu) || nenDu.length < NEN_TOI_THIEU) return [];
  const { atr, klTB } = chuanBi(nenDu);
  const zz = zigzag(nenDu, atr);
  return timVung(nenDu, atr, klTB, zz, true).map((u) => ({ loai: u.day ? "tich" : "phan", iSC: u.sc, iAR: u.iAR, lo: u.lo, hi: u.hi, arTam: u.arTam, dong: u.dong, thoat: u.thoat }));
}

// phien "manh": bien do rong, khoi luong lon, dong cua ve phia cua nhip
function phienManh(nen, atr, klTB, j, len) {
  const b = nen[j];
  const clv = viTriDong(b);
  return (len ? b.c > b.o && clv >= 0.65 : b.c < b.o && clv <= 0.35) && b.h - b.l >= 1.3 * atr[j] * b.c && b.v >= 1.5 * klTB[j];
}

function suKienVung(nen, atr, klTB, zz, v) {
  const T = nen.length - 1;
  const { sc, iAR, lo, hi, day, thoat } = v;
  const w = hi - lo;
  const den = thoat ? thoat.i : T;
  const diem = [];
  const them = (ma, i, tren, ten, doc) => diem.push({ ma, i, p: tren ? nen[i].h : nen[i].l, tren, ten, doc });
  const klQuanh = (i) => tb(nen.slice(Math.max(0, i - 2), Math.min(T, i + 1) + 1).map((b) => b.v));
  const klSC = klQuanh(sc);

  // Do / chan so bo truoc cao trao
  for (let j = Math.max(1, sc - 30); j <= sc - 8; j++) {
    const b = nen[j], clv = viTriDong(b);
    if (b.v >= 1.8 * klTB[j] && (day ? clv >= 0.5 && b.l > nen[sc].l : clv <= 0.5 && b.h < nen[sc].h)) {
      them(day ? "PS" : "PSY", j, !day, day ? "Đỡ sơ bộ" : "Chặn sơ bộ",
        day ? `Khối lượng gấp ${lan(b.v / klTB[j])} mà giá đóng ở nửa trên: bên mua lớn bắt đầu xuất hiện, nhưng chưa đủ chặn đà giảm.`
          : `Khối lượng gấp ${lan(b.v / klTB[j])} mà giá đóng ở nửa dưới: đã có người bán lớn ra hàng, nhưng đà tăng chưa dừng.`);
      break;
    }
  }
  const clvSC = viTriDong(nen[v.iKL]);
  them(day ? "SC" : "BC", sc, !day, day ? "Cao trào bán" : "Cao trào mua",
    day ? `Sau khi giảm ${pt(v.dong)}, bán tháo: phiên lớn nhất khối lượng gấp ${lan(v.klMax)}, đóng cửa ở mức ${pt(clvSC)} biên độ phiên (0% là đáy, 100% là đỉnh). ${clvSC >= 0.5 ? "Lực bán hoảng loạn được mua đỡ ngay trong phiên." : "Đến cuối phiên bên bán vẫn mạnh, việc đỡ diễn ra ở các phiên quanh đó."}`
      : `Sau khi tăng ${pt(v.dong)}, mua đuổi: phiên lớn nhất khối lượng gấp ${lan(v.klMax)}, đóng cửa ở mức ${pt(clvSC)} biên độ phiên (0% là đáy, 100% là đỉnh). ${clvSC <= 0.5 ? "Lực mua hưng phấn bị bán ra ngay trong phiên." : "Đến cuối phiên bên mua vẫn mạnh, việc bán ra diễn ra ở các phiên quanh đó."}`);
  if (iAR > sc) {
    them("AR", iAR, day, day ? "Hồi tự nhiên" : "Giảm tự nhiên",
      day ? `Hết người bán gấp, giá bật ${pt(hi / lo - 1)} lên ${gia(hi)}. Mức này thành trần của vùng.` : `Hết người mua đuổi, giá rơi ${pt(1 - lo / hi)} về ${gia(lo)}. Mức này thành sàn của vùng.`);
  }

  // Cac diem cuc tri sau AR (ca diem dang hinh thanh)
  const sau = zz.pv.filter((p) => p.i > iAR && p.i <= den).map((p) => ({ i: p.i, p: p.p, loai: p.loai }));
  const tam = zz.chieu > 0 ? { i: zz.iMax, loai: "dinh" } : { i: zz.iMin, loai: "day" };
  if (tam.i > iAR && tam.i <= den && !sau.some((p) => p.i === tam.i)) sau.push({ ...tam, p: tam.loai === "dinh" ? nen[tam.i].h : nen[tam.i].l });
  const cung = sau.filter((p) => p.loai === (day ? "day" : "dinh")); // phia cao trao
  const st = cung.find((p) => p.i >= iAR + 3 && (day ? p.p <= lo + 0.5 * w : p.p >= hi - 0.5 * w));
  if (st) {
    const tl = klQuanh(st.i) / (klSC || 1);
    them("ST", st.i, !day, day ? "Thử lại đáy" : "Thử lại đỉnh",
      day ? `Giá quay về gần đáy với khối lượng bằng ${pt(tl)} lúc bán tháo: ${tl < 0.7 ? "người bán đã vơi đi rõ." : "lực bán vẫn còn nhiều, chưa hấp thụ xong."}`
        : `Giá quay lên gần đỉnh với khối lượng bằng ${pt(tl)} lúc mua đuổi: ${tl < 0.7 ? "người mua đã vơi đi rõ." : "lực mua vẫn còn, bên bán chưa xả xong."}`);
    if (day ? st.p < lo : st.p > hi) diem[diem.length - 1].doc += ` Nhịp này ${day ? "thủng đáy" : "vượt đỉnh"} vùng ${gia(day ? lo : hi)} trong phiên.`;
  }

  // Ru / Spring (vung sau giam) - Day gia / UTAD (vung sau tang): vuot qua ho tro / khang cu cu roi dong cua quay lai
  let ru = null, hoTroB = day ? lo : hi;
  if (st) {
    for (let k = 0; k < cung.length; k++) {
      const p = cung[k];
      if (p.i <= st.i) continue;
      const truoc = cung.slice(0, k).map((x) => x.p);
      const moc = day ? Math.min(...truoc) : Math.max(...truoc);
      if (!(day ? p.p < moc : p.p > moc)) continue;
      const lay = nen.slice(p.i, p.i + 4).some((b) => (day ? b.c > moc : b.c < moc));
      if (lay) ru = { ...p, moc };
    }
    if (ru) {
      const r = nen[ru.i].v / klTB[ru.i];
      const thung = day ? ru.p < lo : ru.p > hi; // vuot ca bien cua vung
      const muc = thung ? (day ? lo : hi) : ru.moc; // vuot bien vung thi moc so sanh la bien vung
      ru.muc = muc; // moc phep thu phai giu (27/12/2026: dung lam "moc sai" cua cach doc)
      const conGiu = day ? nen[T].c >= muc : nen[T].c <= muc;
      const ma = day ? (thung ? "Spring" : "Rũ") : thung ? "UTAD" : "UT";
      them(ma, ru.i, !day, day ? (thung ? "Spring (thủng giả)" : "Rũ xuống") : thung ? "Vượt giả đỉnh vùng" : "Đẩy giá rồi quay đầu",
        `${day ? "Đạp xuống dưới" : "Kéo lên trên"} ${thung ? (day ? "đáy vùng" : "đỉnh vùng") : day ? "hỗ trợ" : "kháng cự"} ${gia(muc)} rồi đóng cửa quay lại, khối lượng ${lan(r)} trung bình. ` +
        (r < 1 ? (day ? "Ít người bán theo: nguồn cung đang cạn." : "Ít người mua theo: lực cầu đang cạn.") : day ? "Có nhiều hàng bị ném ra và đã có người nhận, thường phải thử lại lần nữa." : "Có người mua đuổi và đã bị bán vào, thường phải thử lại lần nữa.") +
        (conGiu ? "" : ` Nhưng sau đó giá lại ${day ? "xuống dưới" : "lên trên"} ${gia(muc)}: phép thử chưa được xác nhận.`));
      ru.conGiu = conGiu;
    }
    const ds = cung.filter((p) => !ru || p.i < ru.i).map((p) => p.p);
    if (ds.length) hoTroB = day ? Math.min(...ds) : Math.max(...ds);
  }

  // SOS / SOW: phien manh theo chieu ky vong sau khi da thu lai; LPS / LPSY: nhip nguoc lai nong, it khoi luong
  let manh = null;
  if (st) {
    for (let j = den; j > st.i; j--) {
      if (phienManh(nen, atr, klTB, j, day) && (day ? nen[j].c > lo + 0.6 * w : nen[j].c < lo + 0.4 * w)) {
        manh = j;
        break;
      }
    }
  }
  if (manh != null) {
    them(day ? "SOS" : "SOW", manh, day, day ? "Dấu hiệu sức mạnh" : "Dấu hiệu suy yếu",
      (day ? `Biên độ rộng, khối lượng gấp ${lan(nen[manh].v / klTB[manh])}, đóng cửa gần đỉnh: bên mua chủ động trả giá cao hơn.` : `Biên độ rộng, khối lượng gấp ${lan(nen[manh].v / klTB[manh])}, đóng cửa gần đáy: bên bán chủ động hạ giá.`) +
        ((day ? nen[T].c < nen[manh].l : nen[T].c > nen[manh].h)
          ? " Nhưng sau đó giá đã trả lại hết phiên này: lực không được duy trì."
          : thoat ? "" : ` Đang chờ xác nhận: cần đóng cửa ${day ? "trên đỉnh" : "dưới đáy"} vùng ${gia(day ? hi : lo)}.`));
    const sauManh = sau.find((p) => p.i > manh + 1 && p.loai === (day ? "day" : "dinh"));
    if (sauManh && (day ? sauManh.p >= lo + 0.4 * w : sauManh.p <= lo + 0.6 * w)) {
      const tl = klQuanh(sauManh.i) / (nen[manh].v || 1);
      if (tl < 0.8) them(day ? "LPS" : "LPSY", sauManh.i, !day, day ? "Điểm đỡ cuối" : "Điểm cung cuối",
        day ? `Điều chỉnh nông, khối lượng chỉ bằng ${pt(tl)} phiên bùng nổ: bên bán không còn sức đẩy xuống.` : `Hồi yếu, khối lượng chỉ bằng ${pt(tl)} phiên lao dốc: bên mua không còn sức kéo lên.`);
    }
  }
  // Dau hieu NGUOC voi ky vong: phien manh theo chieu nguoc lai trong 40 phien gan nhat (SOW trong vung gom / SOS trong vung xa)
  if (st) {
    for (let j = den; j > Math.max(st.i, den - 40); j--) {
      if (j !== manh && phienManh(nen, atr, klTB, j, !day) && (day ? nen[j].c < lo + 0.4 * w && nen[j].c >= lo : nen[j].c > lo + 0.6 * w && nen[j].c <= hi)) {
        them(day ? "SOW" : "SOS", j, !day, day ? "Dấu hiệu suy yếu trong vùng" : "Dấu hiệu sức mạnh trong vùng",
          `Phiên ${day ? "giảm" : "tăng"} mạnh, khối lượng gấp ${lan(nen[j].v / klTB[j])}, đóng cửa gần ${day ? "đáy" : "đỉnh"}: ${day ? "còn người bán lớn, việc gom chưa xong" : "còn lực mua lớn, việc xả chưa xong"}.`);
        break;
      }
    }
  }
  if (thoat) {
    them("Thoát", thoat.i, thoat.huong > 0, thoat.huong > 0 ? "Thoát lên khỏi vùng" : "Thủng xuống khỏi vùng",
      `Giá rời vùng ${thoat.huong > 0 ? "phía trên" : "phía dưới"}, khối lượng phiên đó gấp ${lan(nen[thoat.i].v / klTB[thoat.i])} trung bình.`);
  }
  diem.sort((a, b) => a.i - b.i);
  return { diem, st, ru, manh, hoTroB, sau };
}

// Quy luat 1: CUNG - CAU trong vung
function cungCau(nen, klTB, v, sau) {
  const T = nen.length - 1;
  const tu = Math.max(v.iAR + 1, T - 39);
  const ds = nen.slice(tu, T + 1);
  const dong = [];
  let diem = 0;
  const tang = ds.filter((b, k) => b.c > (k ? ds[k - 1].c : nen[tu - 1].c)).map((b) => b.v);
  const giam = ds.filter((b, k) => b.c < (k ? ds[k - 1].c : nen[tu - 1].c)).map((b) => b.v);
  if (tang.length >= 3 && giam.length >= 3) {
    const r = tb(tang) / (tb(giam) || 1);
    const d = r >= 1.15 ? 1 : r <= 0.87 ? -1 : 0;
    diem += d;
    dong.push({ d, chu: `Khối lượng trung bình phiên tăng bằng ${soVN(r, 2)} lần phiên giảm (${ds.length} phiên gần nhất).` });
  }
  const lon = ds.filter((b, k) => b.v >= 1.3 * klTB[tu + k]);
  if (lon.length >= 3) {
    const tren = lon.filter((b) => viTriDong(b) >= 0.5).length;
    const r = tren / lon.length;
    const d = r >= 0.6 ? 1 : r <= 0.4 ? -1 : 0;
    diem += d;
    dong.push({ d, chu: `${tren}/${lon.length} phiên khối lượng lớn đóng cửa ở nửa trên.` });
  }
  for (const [loai, ten] of [["day", "Đáy"], ["dinh", "Đỉnh"]]) {
    const hai = sau.filter((p) => p.loai === loai).slice(-2);
    if (hai.length < 2) continue;
    const r = hai[1].p / hai[0].p - 1;
    const d = r >= 0.015 ? 1 : r <= -0.015 ? -1 : 0;
    diem += d;
    dong.push({ d, chu: `${ten} sau ${d > 0 ? "cao hơn" : d < 0 ? "thấp hơn" : "ngang"} ${loai === "day" ? "đáy" : "đỉnh"} trước (${gia(hai[0].p)} → ${gia(hai[1].p)}).` });
  }
  return { diem, ket: diem >= 2 ? "cau" : diem <= -2 ? "cung" : "can", dong };
}

// Quy luat 2: NO LUC - KET QUA. So nhip moi nhat voi nhip cung chieu lien truoc.
function noLuc(nen, klTB, atr, v, sau) {
  const T = nen.length - 1;
  const moc = [{ i: v.iAR, p: v.day ? v.hi : v.lo, loai: v.day ? "dinh" : "day" }, ...sau];
  if (moc[moc.length - 1].i < T - 2) {
    const cuoi = moc[moc.length - 1];
    moc.push({ i: T, p: nen[T].c, loai: cuoi.loai === "dinh" ? "day" : "dinh" });
  }
  const nhip = [];
  for (let k = 1; k < moc.length; k++) {
    const a = moc[k - 1], b = moc[k];
    if (b.i - a.i < 2) continue;
    nhip.push({ len: b.p > a.p, kl: tb(nen.slice(a.i + 1, b.i + 1).map((x) => x.v)), bd: Math.abs(b.p / a.p - 1), p: b.p });
  }
  const dong = [];
  let diem = 0;
  for (const len of [false, true]) {
    const hai = nhip.filter((x) => x.len === len).slice(-2);
    if (hai.length < 2) continue;
    const [truoc, moi] = hai;
    const kl = moi.kl / (truoc.kl || 1), bd = moi.bd / (truoc.bd || 1);
    const so = `khối lượng mỗi phiên bằng ${pt(kl)}, giá đi ${pctVN((len ? 1 : -1) * moi.bd * 100, 1)} (nhịp trước ${pctVN((len ? 1 : -1) * truoc.bd * 100, 1)})`;
    let d = 0, y;
    if (!len) {
      if (kl < 0.8) [d, y] = [1, "Bán ra ít hơn hẳn: lực cung đang yếu đi."];
      else if (kl > 1.2 && bd < 0.85) [d, y] = [1, "Bán nhiều hơn mà giá giảm ít hơn: có người đang đỡ và gom."];
      else if (kl > 1.2 && bd >= 1) [d, y] = [-1, "Bán nhiều hơn và giá giảm sâu hơn: lực cung đang mạnh lên."];
      else y = "Chưa lệch rõ giữa nỗ lực và kết quả.";
    } else if (kl < 0.8 && bd < 0.85) [d, y] = [-1, "Mua ít hơn và lên cũng ít hơn: lực cầu yếu."];
    else if (kl > 1.2 && bd < 0.85) [d, y] = [-1, "Mua nhiều hơn mà giá lên ít hơn: có người đang bán chặn."];
    else if (kl > 1.2 && bd >= 1) [d, y] = [1, "Mua nhiều hơn và giá lên xa hơn: lực cầu đang mạnh lên."];
    else if (kl < 0.8 && bd >= 1) [d, y] = [1, "Lên xa hơn mà tốn ít khối lượng: phía trên còn ít hàng bán."];
    else y = "Chưa lệch rõ giữa nỗ lực và kết quả.";
    diem += d;
    dong.push({ d, chu: `Nhịp ${len ? "tăng" : "giảm"} mới nhất: ${so}. ${y}` });
  }
  // phien khoi luong lon ma gia khong di duoc (hap thu) trong 10 phien gan nhat
  for (let j = T; j > Math.max(v.iAR, T - 10); j--) {
    const b = nen[j];
    if (b.v >= 1.5 * klTB[j] && b.h - b.l <= 0.8 * atr[j] * b.c) {
      const tren = viTriDong(b) >= 0.5;
      dong.push({ d: 0, chu: `Có phiên khối lượng ${lan(b.v / klTB[j])} mà biên độ hẹp, đóng cửa ở nửa ${tren ? "trên" : "dưới"}: hai bên đang trao tay nhiều mà giá không chạy.` });
      break;
    }
  }
  return { diem, ket: diem > 0 ? "cau" : diem < 0 ? "cung" : "can", dong };
}

const PHA = {
  tich: {
    A: ["Chặn đà giảm", "Người bán hoảng loạn bán ra và bắt đầu có tay to nhận hàng. Đà giảm dừng nhưng chưa có gì để tin là đã đảo chiều."],
    B: ["Xây nguyên nhân", "Giá đi ngang. Nếu là tích lũy, bên mua lớn gom dần nguồn cung trôi nổi mà không đẩy giá lên; nếu là tái phân phối, bên bán lớn xả tiếp trước nhịp giảm sau. Chưa đủ dấu hiệu để chọn."],
    C: ["Phép thử cuối", "Đạp xuống dưới hỗ trợ để xem còn bao nhiêu người muốn bán, đồng thời nhận nốt hàng cắt lỗ. Thử thành công là khi giá quay lên và không xuống lại."],
    D: ["Cầu lộ diện", "Giá tăng mạnh kèm khối lượng, các nhịp giảm nông và ít khối lượng: nguồn cung đã nằm phần lớn trong tay mạnh."],
    E: ["Đẩy giá", "Giá đã rời vùng đi ngang, xu hướng tăng bắt đầu."],
    vo: ["Vùng gãy xuống (tái phân phối)", "Đi ngang nhưng không gom được: cung thắng cầu và xu hướng giảm đi tiếp."],
  },
  phan: {
    A: ["Chặn đà tăng", "Người mua đuổi vào đông và bắt đầu có tay to bán ra. Đà tăng dừng nhưng chưa đủ để kết luận đảo chiều."],
    B: ["Xây nguyên nhân", "Giá đi ngang. Nếu là phân phối, bên bán lớn xả dần cho người đến sau mà không làm giá sập; nếu là tái tích lũy, bên mua lớn nhận thêm hàng trước nhịp tăng tiếp. Chưa đủ dấu hiệu để chọn."],
    C: ["Phép thử cuối", "Kéo vượt đỉnh để dụ nốt người mua và kiểm tra còn ai mua lên, rồi cho giá rơi lại vào vùng."],
    D: ["Cung lộ diện", "Giá giảm mạnh kèm khối lượng, các nhịp hồi yếu: lực đỡ đã cạn."],
    E: ["Đè giá", "Giá đã rời vùng đi ngang, xu hướng giảm bắt đầu."],
    vo: ["Vùng bật lên (tái tích lũy)", "Đi ngang rồi vượt đỉnh: nguồn cung đã được hấp thụ hết và xu hướng tăng đi tiếp."],
  },
};

// Duong minh hoa 2 dien bien tu gia hien tai: [so nen ke tu nen cuoi, gia]. Chi minh hoa HINH DANG (hoi - pha bien - thu lai - di tiep), khong du bao thoi gian.
function duongDienBien(lo, hi, c) {
  const w = hi - lo;
  const kep = (v) => Math.max(v, lo * 0.5); // khong ve xuong qua sau khi vung qua rong
  return {
    len: [[0, c], [7, Math.min(hi - 0.05 * w, c + 0.45 * w)], [13, Math.min(hi - 0.15 * w, c + 0.2 * w)], [24, hi + 0.06 * w], [30, hi - 0.04 * w], [40, hi + 0.25 * w]],
    xuong: [[0, c], [5, Math.min(hi - 0.05 * w, c + 0.12 * w)], [14, lo - 0.06 * w], [19, lo + 0.04 * w], [30, kep(lo - 0.25 * w)]],
  };
}

export function docWyckoff(nenDu) {
  if (!Array.isArray(nenDu) || nenDu.length < NEN_TOI_THIEU) return null;
  const lech = Math.max(0, nenDu.length - CUA_SO_WK);
  const nen = lech ? nenDu.slice(lech) : nenDu;
  const { atr, klTB } = chuanBi(nen);
  const zz = zigzag(nen, atr);
  const v = timVung(nen, atr, klTB, zz);
  if (!v) return null;
  const T = nen.length - 1;
  const { lo, hi, day, thoat, sc, iAR } = v;
  const w = hi - lo, giua = (lo + hi) / 2, c = nen[T].c;
  const { diem, st, ru, manh, hoTroB, sau } = suKienVung(nen, atr, klTB, zz, v);
  const loai = day ? "tich" : "phan";

  // THU TU PHA (Hieu, 22/12/2026): chi tinh sang pha sau khi pha truoc da XONG, khong nhay coc.
  //   A xong = co cao trao + hoi tu nhien + da thu lai gan cao trao (ST: theo sach, ST ket thuc pha A va mo pha B). B tinh tu ST. C xong = phep thu (Spring / Ru / UT) da quay lai va giu duoc.
  //   D = phien manh (SOS / SOW) xuat hien SAU phep thu C va gia da qua giua vung. Phien manh khi chua qua C chi ghi nhan la "som", chua tinh pha D.
  const bXong = !!st;
  const cXong = !!(bXong && ru && ru.conGiu);
  const dXong = !!(cXong && manh != null && manh > ru.i);
  let pha;
  if (thoat) pha = (thoat.huong > 0) === day ? "E" : "vo";
  else if (dXong && (day ? c > giua : c < giua)) pha = "D";
  else if (cXong) pha = "C";
  else if (bXong) pha = "B";
  else pha = "A";
  const dangThu = pha === "B" && ru && T - ru.i <= 25; // co phep thu gan day nhung chua giu duoc
  const thuTu = {
    tienDo: [{ pha: "A", xong: bXong }, { pha: "B", xong: bXong }, { pha: "C", xong: cXong }, { pha: "D", xong: dXong }],
    sosSom: manh != null && !cXong, // co phien manh nhung chua qua phep thu C
    thieu: thoat ? [!bXong && "nhịp thử lại cao trào (A)", bXong && !cXong && "phép thử cuối (C)", !dXong && "phiên mạnh sau phép thử (D)"].filter(Boolean) : [], // buoc chua thay truoc khi gia roi vung
  };

  const l1 = cungCau(nen, klTB, v, sau);
  const l2 = noLuc(nen, klTB, atr, v, sau);
  const soNen = (thoat ? thoat.i : T) - sc;
  const dichLen = hi + w, dichXuong = lo - w > 0 ? lo - w : null;
  const viTri = (c - lo) / w;

  // Dien bien co the: dieu kien can thay + y nghia. Moc phu chi dung khi nam TRONG vung.
  const mocPhu = st && hoTroB > lo + 0.02 * w && hoTroB < hi - 0.02 * w ? hoTroB : null;
  // Phep thu (Spring / Ru / UT) da giu duoc nam ben TRONG vung: thung moc do la phep thu hong truoc khi vo vung
  const mocThu = cXong && ru.muc > lo && ru.muc < hi ? ru.muc : null;
  const lenLai = day ? mocPhu ?? giua : giua;
  const kichBan = thoat
    ? [
        { ma: "giu", ten: "Giữ được phía ngoài vùng", sai: thoat.huong > 0 ? `Đóng cửa trở lại dưới ${gia(hi)}.` : `Đóng cửa trở lại trên ${gia(lo)}.`, can: thoat.huong > 0 ? `Điều chỉnh về gần ${gia(hi)} với khối lượng thấp rồi đi lên lại.` : `Hồi về gần ${gia(lo)} với khối lượng thấp rồi giảm tiếp.`, nghia: thoat.huong > 0 ? "Trần cũ thành sàn mới, xu hướng tăng được xác nhận." : "Sàn cũ thành trần mới, xu hướng giảm được xác nhận.", dich: thoat.huong > 0 ? dichLen : dichXuong },
        {
          ma: "lung", ten: "Lưng chừng, chưa đi đâu",
          sai: thoat.huong > 0 ? `Chạm ${gia(dichLen)}, hoặc đóng cửa dưới ${gia(lo)}.` : `${dichXuong != null ? `Chạm ${gia(dichXuong)}, hoặc đ` : "Đ"}óng cửa trên ${gia(hi)}.`,
          can: thoat.huong > 0 ? `Giá loanh quanh ${gia(hi)}, chưa chạm ${gia(dichLen)}, cũng chưa rơi xuống dưới ${gia(lo)}.` : `Giá loanh quanh ${gia(lo)}, ${dichXuong != null ? `chưa chạm ${gia(dichXuong)}, ` : ""}cũng chưa vượt lại ${gia(hi)}.`,
          nghia: "Cú thoát hết đà mà bên kia cũng chưa lật được thế.",
        },
        { ma: "quayLai", ten: "Thoát giả, đi sang đầu kia", sai: thoat.huong > 0 ? `Giữ được trên ${gia(hi)} rồi lập đỉnh mới.` : `Giữ được dưới ${gia(lo)} rồi lập đáy mới.`, can: thoat.huong > 0 ? `Đóng cửa trở lại dưới ${gia(hi)} rồi mất luôn ${gia(lo)}.` : `Đóng cửa trở lại trên ${gia(lo)} rồi vượt được ${gia(hi)}.`, nghia: "Cú thoát không có người theo, bên kia giành lại thế." },
      ]
    : [
        {
          ma: "len", ten: day ? "Tích lũy thành công" : "Vượt đỉnh, tái tích lũy",
          can: `${c < lenLai ? `Lấy lại ${gia(lenLai)}, sau đó ` : ""}vượt ${gia(hi)} bằng phiên biên độ rộng, khối lượng từ 1,5 lần trung bình; nhịp chỉnh sau đó ít khối lượng.`,
          nghia: "Bên mua đã hấp thụ hết hàng bán trong vùng.", dich: dichLen,
          sai: day && mocThu != null ? `Đóng cửa dưới ${gia(mocThu)} là phép thử đã hỏng; dưới ${gia(lo)} là vỡ vùng.` : `Đóng cửa dưới ${gia(lo)}.`,
        },
        {
          ma: "ngang", ten: "Đi ngang tiếp",
          can: `Đóng cửa vẫn nằm trong ${gia(lo)} – ${gia(hi)}, khối lượng thấp dần.`,
          nghia: "Nguyên nhân còn đang được xây, chưa bên nào thắng.",
          sai: `Giá đóng ngoài ${gia(lo)} – ${gia(hi)} đủ 5 phiên liền, hoặc vượt xa trong một phiên.`,
        },
        {
          ma: "xuong", ten: day ? "Gãy vùng, tái phân phối" : "Phân phối hoàn tất",
          can: `Đóng cửa dưới ${gia(lo)} và không lấy lại được trong vài phiên, khối lượng tăng.${day ? " Nếu thủng rồi kéo lại ngay thì đó là Spring." : ""}`,
          nghia: "Hàng bán nhiều hơn sức mua trong cả vùng.", dich: dichXuong,
          sai: !day && mocThu != null ? `Đóng cửa trên ${gia(mocThu)} là phép thử đã hỏng; trên ${gia(hi)} là vượt đỉnh.` : `Đóng cửa trên ${gia(hi)}.`,
        },
      ];

  const ben = l1.diem + l2.diem;
  const lan2 = ben >= 2 ? "cau" : ben <= -2 ? "cung" : "can";
  const [tenPha, nghiaPha] = PHA[loai][pha];
  const ketLuan = thoat
    ? `Giá đã ${thoat.huong > 0 ? "thoát lên khỏi" : "thủng xuống dưới"} vùng ${gia(lo)} – ${gia(hi)}.`
    : `Đi ngang ${soNen} phiên trong ${gia(lo)} – ${gia(hi)} sau đợt ${day ? "giảm" : "tăng"} ${pt(v.dong)}. ` +
      (c < lo ? "Giá đang ở dưới vùng nhưng chưa đủ xác nhận đã rời. " : c > hi ? "Giá đang ở trên vùng nhưng chưa đủ xác nhận đã rời. " : "") +
      (day ? "Chưa phân biệt được tích lũy hay tái phân phối. " : "Chưa phân biệt được phân phối hay tái tích lũy. ") +
      (lan2 === "cau" ? "Cầu đang lấn." : lan2 === "cung" ? "Cung đang lấn." : "Cung cầu đang giằng co.") +
      (pha === "D" ? " Đã có phiên bùng nổ theo chiều chờ đợi." : day ? " Chưa có xác nhận gom xong." : " Chưa có xác nhận xả xong.");

  // tra chi so theo mang goc
  const d = (i) => i + lech;
  return {
    loai, pha, tenPha, nghiaPha, dangThu, thuTu, ben: lan2, ketLuan,
    vung: { iSC: d(sc), iAR: d(iAR), iCuoi: d(thoat ? thoat.i : T), lo, hi, arTam: v.arTam, soNen, bienDo: w / lo, dong: v.dong, viTri },
    moc: { hoTroB: mocPhu, dichLen, dichXuong },
    ru: ru ? { i: d(ru.i), p: ru.p, moc: ru.moc, muc: ru.muc } : null,
    duong: thoat ? null : duongDienBien(lo, hi, c),
    diem: diem.map((x) => ({ ...x, i: d(x.i) })),
    iC: ru ? d(ru.i) : null,
    iD: manh != null ? d(manh) : null,
    iB: st ? d(st.i) : null,
    cuc: sau.map((p) => ({ i: d(p.i), p: p.p, loai: p.loai })), // cac dinh / day sau AR (ke ca diem dang hinh thanh), dung cho 9 bai kiem
    luat: { cungCau: l1, noLuc: l2 },
    kichBan,
    thoat: thoat ? { huong: thoat.huong, i: d(thoat.i) } : null,
  };
}

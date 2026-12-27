// CHU KY WYCKOFF (22/12/2026) - "nhin tong the, khong gioi han": noi cac vung di ngang thanh chuoi giai doan lon.
//   Tich luy -> Tang gia -> Phan phoi -> Giam gia -> Tich luy ...
// NGUYEN TAC (Hieu, 22/12): giai doan sau CHI duoc goi khi giai doan truoc da xong, tuc la gia da roi vung truoc va duoc xac nhan (thoatVung: 5 phien dong cua ngoai bien).
//   Vi vay khi mot vung chua xong thi khong xet vung nao sau no; mot vung "sau dot giam" nam giua dot TANG lon chua ket thuc khong duoc goi la "tich luy" moi.
// Ham THUAN, doc het lich su truyen vao (khong cat 500 nen). Dung khung TUAN. Test: engine/test/wyckoffChuKy.test.mjs; kiem dinh: engine/dich-vu/nghienCuuWyckoffChuKy.mjs.
import { lietKeVung } from "./wyckoff.js";

const MIN_NEN = 140;
const TOI_THIEU_NEN = 10; // vung phai keo dai it nhat ngan nay nen (tuan) tinh tu cao trao moi tinh la da co thoi gian xay nguyen nhan

// Gop nen ngay (cu -> moi) thanh nen tuan (tuan bat dau thu Hai). t la chuoi ngay.
export function gopNenTuan(nenNgay) {
  const out = [];
  let khoaCu = null;
  for (const b of nenNgay) {
    const d = new Date(String(b.t).slice(0, 10) + "T00:00:00Z");
    d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7));
    const khoa = d.toISOString().slice(0, 10);
    if (khoa === khoaCu) {
      const c = out[out.length - 1];
      c.h = Math.max(c.h, b.h);
      c.l = Math.min(c.l, b.l);
      c.c = b.c;
      c.v += b.v;
    } else {
      out.push({ t: b.t, o: b.o, h: b.h, l: b.l, c: b.c, v: b.v });
      khoaCu = khoa;
    }
  }
  return out;
}

// Ten giai doan cua MOT vung, tuy giai doan truoc do da xong theo huong nao.
//   truoc: "tang" | "giam" | null (chua biet)   loai: "tich" (sau dot giam) | "phan" (sau dot tang)   huong: huong thoat (1 len, -1 xuong, 0 chua thoat)
export function tenGiaiDoan(loai, truoc, huong) {
  if (loai === "tich") {
    if (truoc === "tang") return huong > 0 ? "Tái tích lũy" : huong < 0 ? "Phân phối" : "Tái tích lũy hay phân phối";
    return huong > 0 ? "Tích lũy" : huong < 0 ? "Tích lũy thất bại (tái phân phối)" : "Tích lũy";
  }
  if (truoc === "giam") return huong > 0 ? "Đảo chiều lên" : huong < 0 ? "Tái phân phối" : "Tái phân phối hay đảo chiều";
  return huong > 0 ? "Tái tích lũy" : huong < 0 ? "Phân phối" : "Phân phối hay tái tích lũy";
}

// Doan giua hai vung (hoac sau vung cuoi): gia di tu `iTu` den `iDen`.
//   Doan GIUA hai vung (xong = true): ten theo bien dong that (gia tang hay giam tu luc thoat vung truoc den cao trao cua vung sau) - vi co khi thoat len roi giam, hoac thoat xuong roi hoi.
//   Doan CUOI (dang chay): ten theo huong thoat cua vung truoc, kem bien dong that de nguoi xem tu danh gia.
function doanGia(nen, iTu, iDen, huongThoat, xong) {
  const giaTu = nen[iTu].c, giaDen = nen[iDen].c, doi = giaDen / giaTu - 1;
  const tang = xong ? doi >= 0 : huongThoat > 0;
  let cuc = tang ? -Infinity : Infinity, iCuc = iTu;
  for (let i = iTu; i <= iDen; i++) {
    if (tang ? nen[i].h > cuc : nen[i].l < cuc) {
      cuc = tang ? nen[i].h : nen[i].l;
      iCuc = i;
    }
  }
  return { loai: tang ? "tang" : "giam", ten: tang ? "Tăng giá" : "Giảm giá", tuI: iTu, denI: iDen, giaTu, giaDen, cuc, iCuc, doi, xong, dangChay: !xong, nguocThoat: huongThoat > 0 !== tang };
}

// "Nguyen nhan nay da cho ket qua bao xa": tu luc roi vung, gia di xa nhat may lan be rong, tinh den khi dong cua sang han dau kia cua vung (luc do nguyen nhan coi nhu het tac dung).
export function ketQuaVung(nen, r) {
  const len = r.thoat.huong > 0;
  const w = r.hi - r.lo;
  let i = r.thoat.i;
  while (i - 1 > r.iAR && (len ? nen[i - 1].c > r.hi : nen[i - 1].c < r.lo)) i--;
  let cuc = len ? r.hi : r.lo;
  for (; i < nen.length; i++) {
    if (len ? nen[i].c < r.lo : nen[i].c > r.hi) break;
    cuc = len ? Math.max(cuc, nen[i].h) : Math.min(cuc, nen[i].l);
  }
  return Math.max(0, (len ? cuc - r.hi : r.lo - cuc) / w);
}

// nen: nen cu -> moi (khung tuan). Tra ve chuoi giai doan tu dau lich su toi nen cuoi.
export function docChuKy(nen) {
  if (!Array.isArray(nen) || nen.length < MIN_NEN) return null;
  const N = nen.length;
  const ds = lietKeVung(nen).sort((a, b) => a.iSC - b.iSC);
  const giu = [];
  let hetDen = 0;
  for (const r of ds) {
    if (r.iSC < hetDen) continue; // bat dau khi vung truoc CHUA xong: bo
    const iCuoi = r.thoat ? r.thoat.i : N - 1;
    if (iCuoi - r.iSC < TOI_THIEU_NEN) continue; // qua ngan
    giu.push({ ...r, iCuoi });
    hetDen = iCuoi;
    if (!r.thoat) break; // vung chua xong: khong xet gi sau no
  }

  const gd = [];
  let truoc = null;
  for (let k = 0; k < giu.length; k++) {
    const r = giu[k];
    if (k > 0) {
      const p = giu[k - 1];
      if (p.iCuoi < r.iSC) {
        const doan = doanGia(nen, p.iCuoi, r.iSC, p.thoat.huong, true);
        gd.push({ ...doan, ngan: r.iSC - p.iCuoi < 4 || Math.abs(doan.doi) < 0.03 }); // doan noi qua ngan hoac gia gan nhu khong doi: khong phai mot giai doan that, bang an di
        const dich = r.loai === "tich" ? r.lo : r.hi;
        const doi = dich / doan.giaTu - 1;
        truoc = Math.abs(doi) >= 0.05 ? (doi > 0 ? "tang" : "giam") : p.thoat.huong > 0 ? "tang" : "giam";
      }
    }
    const huong = r.thoat ? r.thoat.huong : 0;
    gd.push({
      loai: r.loai, ten: tenGiaiDoan(r.loai, truoc, huong), tuI: r.iSC, denI: r.iCuoi, lo: r.lo, hi: r.hi,
      xong: !!r.thoat, huong, truoc, dangChay: !r.thoat, soNen: r.iCuoi - r.iSC, ...(r.thoat && { daDi: ketQuaVung(nen, r) }),
    });
    if (k === giu.length - 1 && r.thoat) {
      const doan = doanGia(nen, r.iCuoi, N - 1, r.thoat.huong, false);
      gd.push({ ...doan, ngan: false });
    }
    if (!r.thoat) truoc = null;
  }
  for (const g of gd) {
    g.ngayTu = String(nen[g.tuI].t).slice(0, 10);
    g.ngayDen = String(nen[g.denI].t).slice(0, 10);
  }
  return { giaiDoan: gd, hienTai: gd.length ? gd[gd.length - 1] : null, soVung: giu.length, soNen: N, giaCuoi: nen[N - 1].c };
}

// CAC VUNG CU cua chu ky lon (khung tuan) dat len bieu do NGAY (27/12/2026): tra chi so nen ngay de ve hop.
// Bo vung dang chay (da co "Tran / San vung tuan"), vung nam truoc du lieu ngay dang co va vung con chong len vung dang doc (bat dau tu iToi).
export function vungCuTrenNen(ck, nen, iToi = null) {
  if (!ck?.giaiDoan || !nen?.length) return [];
  const ngay = nen.map((b) => String(b.t).slice(0, 10));
  const sauTuan = (d) => new Date(Date.parse(`${d}T00:00:00Z`) + 7 * 86400e3).toISOString().slice(0, 10); // nen tuan mang ngay DAU tuan
  const out = [];
  for (const g of ck.giaiDoan) {
    if (g.ngan || g.lo == null || g.dangChay) continue;
    const het = sauTuan(g.ngayDen);
    if (het <= ngay[0]) continue;
    const iTu = Math.max(0, ngay.findIndex((d) => d >= g.ngayTu));
    let iDen = iTu;
    while (iDen + 1 < ngay.length && ngay[iDen + 1] < het) iDen++;
    if (iDen - iTu < 5 || (iToi != null && iDen > iToi + 10)) continue;
    out.push({ ten: g.ten, lo: g.lo, hi: g.hi, huong: g.huong, iTu, iDen, ngayTu: g.ngayTu, ngayDen: g.ngayDen });
  }
  return out;
}

// Doi chieu vung dang xem (wk = docWyckoff cua khung chinh) voi chu ky lon (ck = docChuKy cua khung tuan).
// Tra ve { ma, chu } hoac null (khong lien quan hoac cung la mot cau truc).
export function doiChieuChuKy(wk, nenChinh, ck, nenCK) {
  if (!wk || !ck?.hienTai || !nenChinh || !nenCK) return null;
  const h = ck.hienTai;
  const ngayBD = String(nenChinh[wk.vung.iSC]?.t).slice(0, 10);
  const ngayHT = String(nenCK[h.tuI]?.t).slice(0, 10);
  if (ngayBD < ngayHT) return null; // vung dang xem co tu truoc giai doan lon hien tai
  const tich = wk.loai === "tich";
  if (h.loai === "tich" || h.loai === "phan") {
    // vung lon chua xong: vung nho nam trong no
    if (h.dangChay) {
      if (ngayBD === ngayHT) return null; // chinh la cau truc nay
      return {
        ma: "trongVungLon",
        chu: `Vùng này nằm trong một vùng lớn hơn của khung tuần, chưa kết thúc (${h.ten.toLowerCase()}). Chưa thể sang giai đoạn sau, nên coi đây là nhịp con bên trong.` +
          (tich && h.truoc === "tang" ? " Dù có cao trào bán, chưa thể gọi là tích lũy mới: giai đoạn tăng giá trước đó chưa đóng lại bằng một đợt phân phối xong." : ""),
      };
    }
    return null;
  }
  // doan tang / giam dang chay
  if (h.loai === "tang") {
    return tich
      ? { ma: "nhipDieuChinh", chu: "Vùng này mở đầu bằng cao trào bán, nhưng nằm giữa một giai đoạn tăng giá lớn chưa kết thúc. Theo đúng trình tự, chưa thể gọi là tích lũy mới: nhiều khả năng chỉ là nhịp điều chỉnh, tái tích lũy hoặc phân phối." }
      : { ma: "dinhCoThe", chu: "Vùng này mở đầu bằng cao trào mua, sau giai đoạn tăng giá lớn: hợp với phân phối hoặc tái tích lũy, chưa phân biệt được." };
  }
  return tich
    ? { ma: "daySauGiam", chu: "Vùng này mở đầu bằng cao trào bán, giữa một giai đoạn giảm giá lớn đang chạy: hợp với việc đáy của đợt giảm đang được dựng (tích lũy), nhưng khung tuần chưa có vùng nào được xác nhận nên chưa thể coi đợt giảm đã xong." }
    : { ma: "nhipHoi", chu: "Vùng này mở đầu bằng cao trào mua, nhưng nằm giữa một giai đoạn giảm giá lớn chưa kết thúc: nhiều khả năng chỉ là nhịp hồi trong đà giảm, chưa thể gọi là phân phối mới." };
}

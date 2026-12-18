// BO LOC BEN CANH BIEU DO (18/12/2026): phan THUAN dung chung cho trang Bo loc (components/BangBoLoc.js) va tab "Bo loc" o khung ben phai trang Bieu do
// (components/BoLocBenBieuDo.js) de 2 noi ra CUNG ket qua. Test: engine/test/boLocBieuDo.test.mjs.
import { LOAI, laBang, danhGia, danhGiaBang, ghepGiaHienTai, taoTuMau, chieuSapXep } from "./locKyThuat.js";

export const KHOA_DANG_LOC = "cs_loc_dang_dung"; // {ten, dinhNghia}: bo loc dang chon o trang Bo loc
export const KHOA_CHON_BIEU_DO = "cs_bd_bo_loc"; // bo loc dang xem o khung bieu do: "dang" | "luu:<id>" | "mau:<k>"
export const KHOA_TAB_BIEU_DO = "cs_bd_tab_phai";

// localStorage co the bi chan (che do an danh, het cho): doc / ghi loi thi coi nhu khong co.
export function docNho(khoa) {
  try {
    return localStorage.getItem(khoa);
  } catch {
    return null;
  }
}
export function ghiNho(khoa, giaTri) {
  try {
    if (giaTri == null) localStorage.removeItem(khoa);
    else localStorage.setItem(khoa, giaTri);
  } catch {}
}
export function docDangLoc() {
  try {
    const x = JSON.parse(docNho(KHOA_DANG_LOC));
    return x && typeof x.ten === "string" && x.dinhNghia && typeof x.dinhNghia === "object" ? x : null;
  } catch {
    return null;
  }
}
export const ghiDangLoc = (ten, dinhNghia) => ghiNho(KHOA_DANG_LOC, JSON.stringify({ ten, dinhNghia }));

// 1 dong + 1 dieu kien -> ket qua; undefined = so lieu can (nen gia / khoi ngoai) chua tai xong.
export function danhGiaMotDong(r, d, { layNen, khoiNgoai }) {
  if (laBang(d)) return LOAI[d.loai].canKhoiNgoai && !khoiNgoai ? undefined : danhGiaBang(r, d, khoiNgoai);
  const nen = layNen(d.khung, r.ma);
  return nen ? danhGia(ghepGiaHienTai(nen, r.gia, r.cap_nhat_luc, d.khung), d) : undefined;
}

// Mau co san -> dinh nghia bo loc, kem thu tu sap: mau co ban xep von hoa lon len dau, mau khac theo dieu kien dau tien co cot.
export function dinhNghiaTuMau(mau) {
  const locKyThuat = taoTuMau(mau);
  const dau = locKyThuat.find((d) => !LOAI[d.loai].anCot) ?? locKyThuat[0];
  const sapXep = mau.nhom === "coBan" ? { khoa: "von_hoa_ty", chieu: "desc" } : { khoa: `kt_${dau.id}`, chieu: chieuSapXep(dau) };
  return { loc: {}, locChiBao: [], locKyThuat, sapXep };
}

export function sapXepDong(ds, lay, chieu) {
  return [...ds].sort((a, b) => {
    const va = lay(a);
    const vb = lay(b);
    const so = typeof va === "string" || typeof vb === "string" ? String(va ?? "").localeCompare(String(vb ?? "")) : (va ?? -Infinity) - (vb ?? -Infinity);
    return chieu === "asc" ? so : -so;
  });
}

// dsSoBo = cac dong DA qua o loc nhanh / chi bao co san (locTheoDinhNghia). Ham nay ap tiep cac dieu kien theo khung / thong so roi sap xep.
// layCot(khoa) -> ham lay gia tri cot de sap, hoac undefined. Tra [{ r, kq: [ket qua tung dieu kien dang bat] }]; ma chua du so lieu thi CHUA hien.
export function chayBoLoc(dsSoBo, dinhNghia, { danhGiaDong, layCot }) {
  const dk = (dinhNghia?.locKyThuat ?? []).filter((d) => !d.tat);
  const dong = [];
  for (const r of dsSoBo) {
    const kq = [];
    for (const d of dk) {
      const k = danhGiaDong(r, d);
      if (!k?.khop) break;
      kq.push(k);
    }
    if (kq.length === dk.length) dong.push({ r, kq });
  }
  const sx = dinhNghia?.sapXep;
  const iKT = dk.findIndex((d) => `kt_${d.id}` === sx?.khoa);
  if (iKT >= 0) return sapXepDong(dong, (x) => x.kq[iKT].sapXep ?? null, sx.chieu);
  const lay = sx?.khoa ? layCot(sx.khoa) : undefined;
  // cot khong con / khong biet: sap theo diem giam dan nhu bang o trang Bo loc
  return lay ? sapXepDong(dong, (x) => lay(x.r), sx.chieu) : sapXepDong(dong, (x) => x.r.diem, "desc");
}

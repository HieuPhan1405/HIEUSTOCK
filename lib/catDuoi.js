// CAT DUOI 15% (Hieu 24/12/2026: "ve duong cat duoi 15% len bieu do") - ham THUAN de ve va test (engine/test/catDuoi.test.mjs).
// Dung luat da thu o engine/dich-vu/timA_sim.mjs (moPhong voi duoi { pct: 15 }, tp: [] = khong chot loi tung phan):
//   - vao = nen ke sau nen tin hieu mua; chi ban duoc tu nen vao + 2 (T+2,5);
//   - muc ban trong 1 nen = max(cat lo cua he, dinh cao nhat CAC NEN TRUOC x 0,85, gia mua neu gia da tung cham TP2);
//   - gia thap nhat <= muc ban thi ban o min(gia mo cua, muc ban).
// CHI hien thi de tham khao: khong doi tin hieu MUA / BAN cua he. Tin hieu BAN cua he van ap dung (lenh bien mat khoi bieu do khi he ban).
import { NGUONG_VI_TRI_CAO } from "./nhanTinHieu.js";

export const CAT_DUOI_PCT = 15;

const so = (v) => (v != null && Number.isFinite(Number(v)) && Number(v) > 0 ? Number(v) : 0);

// nen: [{ t, o, h, l, c }] khung NGAY, tang dan. iMua = chi so nen tin hieu mua.
// Tra ve { diem: [{ t, v }], mucToi, theo, dinh, ban: null | { i, t, gia }, choBanSom } hoac null.
//   diem = muc ban co hieu luc o tung nen; mucToi = muc cho phien ke tiep (null neu da ban);
//   choBanSom = gia da cham cat lo khi hang chua ve: ban o gia mo cua phien ban duoc dau tien.
export function tinhCatDuoi(nen, iMua, { catLo = null, giaMua = null, tp2 = null } = {}, pct = CAT_DUOI_PCT) {
  if (!Array.isArray(nen) || !Number.isInteger(iMua) || iMua < 0 || iMua >= nen.length) return null;
  const S = so(catLo), vaoGia = so(giaMua), moc2 = so(tp2);
  if (!S && !vaoGia) return null; // khong co cat lo lan gia mua: khong phai lenh
  const vao = iMua + 1, banTu = vao + 2;
  const mucTheoDinh = (dinh) => Math.max(S, dinh > 0 ? dinh * (1 - pct / 100) : 0, moc2 && vaoGia && dinh >= moc2 ? vaoGia : 0);
  const diem = [];
  let dinh = 0, choBanSom = false, ban = null;
  for (let i = vao; i < nen.length; i++) {
    const muc = mucTheoDinh(dinh);
    if (muc > 0) diem.push({ t: nen[i].t, v: muc });
    if (i < banTu) {
      if (S && nen[i].l <= S) choBanSom = true;
    } else if (i === banTu && choBanSom) {
      ban = { i, t: nen[i].t, gia: nen[i].o };
      break;
    } else if (muc > 0 && nen[i].l <= muc) {
      ban = { i, t: nen[i].t, gia: Math.min(nen[i].o, muc) };
      break;
    }
    dinh = Math.max(dinh, nen[i].h);
  }
  const mucToi = ban ? null : mucTheoDinh(dinh) || null;
  // theo = muc phien toi dang do cai gi quyet: "duoi" (15% duoi dinh) | "hoaVon" (gia mua, sau khi cham TP2) | "catLo" (cat lo cua he)
  const duoi = dinh > 0 ? dinh * (1 - pct / 100) : 0;
  const theo = !mucToi ? null : mucToi === duoi ? "duoi" : mucToi === vaoGia && mucToi > S ? "hoaVon" : "catLo";
  return { diem, mucToi, theo, dinh: dinh || null, ban, choBanSom: !ban && choBanSom };
}

// Luc mua, gia co o vung cao bien do 120 phien khong (nhan ★ cua he, lib/nhanTinHieu.js). null = chua du 120 nen.
export function muaOVungCao(nen, iMua) {
  if (!Array.isArray(nen) || !(iMua >= 119) || iMua >= nen.length) return null;
  let cao = -Infinity, thap = Infinity;
  for (let i = iMua - 119; i <= iMua; i++) {
    if (nen[i].h > cao) cao = nen[i].h;
    if (nen[i].l < thap) thap = nen[i].l;
  }
  return cao > thap ? (nen[iMua].c - thap) / (cao - thap) >= NGUONG_VI_TRI_CAO : null;
}

// CANH BAO DINH tren bieu do gia (khung Ngay): phien "BUNG NO KHI DA TANG NONG" - gia TANG, khoi luong > 2 lan TB 20 phien, bien do nen (cao - thap) > 1,5 lan TB 20 phien truoc, luc gia da cao hon day 252 phien tu 50% tro len.
// Ham THUAN, chi dung du lieu den nen i (khong nhin tuong lai) nen dung duoc ca khi tua lai bieu do. Cach nhau it nhat 10 nen moi lan bao.
// KIEM CHUNG (engine/dich-vu/nghienCuuCanhBaoDinh2.mjs, 391 ma, 2014-2026, vao mo cua phien sau): 20 phien sau gia thay doi -0,29% so voi ma CUNG NHOM BIEN DONG cung nam (+0,12% ... +0,98% o cac dinh nghia khac), xac suat giam >= 8% trong 20 phien la 40% (ma cung bien dong: 31%), am o 8/13 nam.
// Day la tin hieu yeu DUY NHAT nghieng ve giam trong 10 dinh nghia da thu; checklist doi xung bat day (qua mua, tang nong...) thi 20 phien sau con TANG nhieu hon muc nen nen KHONG dung. Chi la canh bao rui ro, khong phai lenh ban.
// Loc thanh khoan: GTGD TB 20 phien >= 3 ty (gia nghin dong x KL / 1 trieu) - giong vu tru kiem chung (VN100 duoc mien loc o kiem chung, o day ap chung cho don gian: ma VN100 hau nhu deu qua).
export const CANH_BAO_DINH = { tangTuDay252Pct: 50, klGap: 2, bienDoGap: 1.5, cachNhauNen: 10, gtgdToiThieuTy: 3, soNenToiThieu: 260 };

// nen: [{ t, o, h, l, c, v }] tang dan (nen cu nhat truoc). Tra ve [{ t, tang, kl, bienDo }]: tang = % cao hon day 252 phien, kl = KL / TB 20 phien, bienDo = bien do / TB 20 phien truoc.
export function suKienCanhBaoDinh(nen, c = CANH_BAO_DINH) {
  const n = nen?.length ?? 0;
  const kq = [];
  if (n < c.soNenToiThieu) return kq;
  let ultimo = -Infinity;
  for (let i = 252; i < n; i++) {
    if (i - ultimo < c.cachNhauNen) continue;
    const b = nen[i];
    const truoc = nen[i - 1];
    if (!(b.c > truoc.c)) continue; // chi phien TANG
    // TB 20 phien: KL gom ca nen i; bien do chi gom 20 nen TRUOC nen i (giong cach kiem chung)
    let tongKl = 0;
    let tongGt = 0;
    for (let j = i - 19; j <= i; j++) {
      tongKl += nen[j].v ?? 0;
      tongGt += (nen[j].c * (nen[j].v ?? 0)) / 1e6;
    }
    const tbKl = tongKl / 20;
    if (!(tbKl > 0) || !((b.v ?? 0) > c.klGap * tbKl)) continue;
    if (tongGt / 20 < c.gtgdToiThieuTy) continue;
    let tongBd = 0;
    for (let j = i - 20; j < i; j++) tongBd += nen[j].h - nen[j].l;
    const tbBd = tongBd / 20;
    const bienDo = b.h - b.l;
    if (!(tbBd > 0) || !(bienDo > c.bienDoGap * tbBd)) continue;
    let day = Infinity;
    for (let j = i - 251; j <= i; j++) if (nen[j].l < day) day = nen[j].l;
    if (!(day > 0)) continue;
    const tang = (b.c / day - 1) * 100;
    if (tang < c.tangTuDay252Pct) continue;
    ultimo = i;
    kq.push({ t: b.t, tang, kl: (b.v ?? 0) / tbKl, bienDo: bienDo / tbBd });
  }
  return kq;
}

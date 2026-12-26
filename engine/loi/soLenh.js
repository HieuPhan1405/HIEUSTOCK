// SO LENH 3 BUOC + GIA TRAN / SAN / THAM CHIEU cho khoi "Bang gia" tren web (26/12/2026). Ham khong tu mo ket noi (md truyen vao), test: engine/test/soLenh.test.mjs.
// DNSE: khoi luong so lenh tinh theo LO 10 CO PHIEU (doi chieu bang gia FireAnt phien 25/12, ma ACB: khop ca 3 buoc mua, 3 buoc ban), gia don vi nghin dong.
export const HE_SO_LO = 10;

// WebSocket "top_price" dung qtty, REST "quotes" dung quantity. Bo buoc khong co gia (0) hoac khong con khoi luong.
const cacBuoc = (ds) =>
  (Array.isArray(ds) ? ds : [])
    .slice(0, 3)
    .map((x) => [Number(x?.price), Number(x?.qtty ?? x?.quantity) * HE_SO_LO])
    .filter(([gia, kl]) => gia > 0 && kl > 0);

// Ban tin so lenh -> { mua: [[gia, kl], ...], ban: [...] } (buoc gia tot nhat dung dau) hoac null.
export function docSoLenh(msg) {
  const mua = cacBuoc(msg?.bid);
  const ban = cacBuoc(msg?.offer);
  return mua.length || ban.length ? { mua, ban } : null;
}

// Phan hoi GET /price/{ma}/secdef -> { tc, tran, san } cua bang lo chan (G1) hoac null.
export function docGiaTranSan(ds) {
  const x = (Array.isArray(ds) ? ds : []).find((d) => d?.boardId === "G1");
  const tc = Number(x?.basicPrice);
  const tran = Number(x?.ceilingPrice);
  const san = Number(x?.floorPrice);
  return tc > 0 && tran >= tc && san > 0 && san <= tc ? { tc, tran, san } : null;
}

// Tai tran / san / tham chieu cho ca danh sach (moi ngay 1 lan), ghi vao Map "dich". Loi lien tiep nhieu lan (het han muc, mat mang) thi dung, khong goi mai.
export async function taiGiaTranSan(md, dsMa, dich, { songSong = 4, dungSauLoi = 20 } = {}) {
  let i = 0;
  let loiLienTiep = 0;
  const tho = async () => {
    while (i < dsMa.length && loiLienTiep < dungSauLoi) {
      const ma = dsMa[i++];
      try {
        const r = await md.thongTinMa(ma);
        if (r.status !== 200) {
          loiLienTiep++;
          continue;
        }
        loiLienTiep = 0;
        const g = docGiaTranSan(r.json);
        if (g) dich.set(ma, g);
      } catch {
        loiLienTiep++;
      }
    }
  };
  await Promise.all(Array.from({ length: songSong }, tho));
  return dich.size;
}

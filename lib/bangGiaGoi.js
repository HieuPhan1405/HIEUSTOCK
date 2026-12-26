// GOI DU LIEU BANG GIA TOAN THI TRUONG (ham THUAN, dung chung engine va web - import tuong doi de test tay: engine/test/bangGiaGoi.test.mjs).
// Moi ma 1 mang theo thu tu COT_BANG_GIA de goi gon (~390 ma ~ 15 KB nen). Don vi: gia = nghin dong, khoi luong = co phieu.
export const COT_BANG_GIA = [
  "ma", "san", "vn30", "tc", "tran", "gsan", "kl", "tb20",
  "mg1", "mk1", "mg2", "mk2", "mg3", "mk3",
  "gia", "klk",
  "bg1", "bk1", "bg2", "bk2", "bg3", "bk3",
  "cao", "tb", "thap", "nnm", "nnb", "nnr",
];

const so = (v) => (Number.isFinite(Number(v)) && Number(v) > 0 ? Number(v) : null);
const baBuoc = (ds) => [0, 1, 2].flatMap((i) => [so(ds?.[i]?.[0]), so(ds?.[i]?.[1])]);

// nen: cac nen ngay cua ma (tang dan); ngay: ngay dang giao dich. Ma chua khop hom nay thi gia / cao / thap de trong, kl = 0.
export function dongBangGia({ ma, san, vn30, ngay, bienDo, nen, soLenh, khop }) {
  const cuoi = nen?.[nen.length - 1];
  const homNay = cuoi?.t === ngay ? cuoi : null;
  const truoc = (homNay ? nen.slice(-21, -1) : (nen ?? []).slice(-20)).map((n) => Number(n.v) || 0);
  const tb20 = truoc.length ? Math.round(truoc.reduce((s, v) => s + v, 0) / truoc.length) : null;
  const nn = khop?.nn;
  return [
    ma,
    san ?? null,
    vn30 ? 1 : 0,
    so(bienDo?.tc),
    so(bienDo?.tran),
    so(bienDo?.san),
    homNay ? Number(homNay.v) || 0 : 0,
    tb20,
    ...baBuoc(soLenh?.mua),
    homNay ? so(homNay.c) : null,
    homNay ? so(khop?.klCuoi) : null,
    ...baBuoc(soLenh?.ban),
    homNay ? so(homNay.h) : null,
    homNay ? so(khop?.tb) : null,
    homNay ? so(homNay.l) : null,
    so(nn?.klMua),
    so(nn?.klBan),
    // khoi ngoai mua rong theo GIA TRI, trieu dong (co the am)
    nn && Number.isFinite(nn.mua - nn.ban) ? Math.round(nn.mua - nn.ban) : null,
  ];
}

export function goiBangGia({ ngay, dsMa, sanTheoMa, vn30, bienDoTheoMa, nenTheoMa, soLenhTheoMa, bo, luc = new Date() }) {
  // bo (dong tien) co the con giu so cua phien truoc (truoc lenh khop dau tien hom nay) -> khong lay
  const boHomNay = bo && bo.ngay === ngay ? bo : null;
  const ma = dsMa
    .filter((m) => m !== "VNINDEX")
    .map((m) => dongBangGia({ ma: m, san: sanTheoMa?.get(m), vn30: vn30?.has(m), ngay, bienDo: bienDoTheoMa?.get(m), nen: nenTheoMa?.get(m), soLenh: soLenhTheoMa?.get(m), khop: boHomNay?.ma.get(m) }));
  return { ngay, luc: luc.toISOString(), cot: COT_BANG_GIA, ma, chiSo: boHomNay ? Object.fromEntries(boHomNay.chiSo) : {} };
}

// Doc than yeu cau engine gui len: nen gzip hoac JSON thuong (nhan biet theo 2 byte dau, khong tin tieu de - may chu trung gian co the da giai nen san).
export async function docJsonCoTheNen(request) {
  const byte = new Uint8Array(await request.arrayBuffer());
  if (byte[0] !== 0x1f || byte[1] !== 0x8b) return JSON.parse(new TextDecoder().decode(byte));
  return JSON.parse(await new Response(new Blob([byte]).stream().pipeThrough(new DecompressionStream("gzip"))).text());
}

// Kiem goi nhan o may chu web truoc khi luu: dung ngay, dung danh sach cot, moi dong la mang du cot voi ma hop le.
export function kiemGoiBangGia(goi) {
  if (!goi || typeof goi.ngay !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(goi.ngay)) return null;
  if (!Array.isArray(goi.cot) || goi.cot.join() !== COT_BANG_GIA.join() || !Array.isArray(goi.ma)) return null;
  const ma = goi.ma.filter((d) => Array.isArray(d) && d.length === COT_BANG_GIA.length && /^[A-Z0-9]{2,12}$/.test(d[0])).slice(0, 1000);
  if (!ma.length) return null;
  return { ngay: goi.ngay, luc: typeof goi.luc === "string" ? goi.luc : null, cot: COT_BANG_GIA, ma, chiSo: goi.chiSo && typeof goi.chiSo === "object" ? goi.chiSo : {} };
}

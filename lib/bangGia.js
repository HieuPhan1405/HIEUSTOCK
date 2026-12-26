// Ham THUAN cho khoi "Bang gia" (tran / tham chieu / san + so lenh 3 buoc). Test tay: engine/test/bangGia.test.mjs.

// Gia dang o dau so voi bien do phien: "tran" | "san" | "tang" | "giam" | "tc" | null (chua co tham chieu).
export function loaiGia(gia, { tc, tran, san } = {}) {
  const g = Number(gia);
  if (!(g > 0) || !(tc > 0)) return null;
  if (tran > 0 && g >= tran - 1e-6) return "tran";
  if (san > 0 && g <= san + 1e-6) return "san";
  if (g > tc + 1e-6) return "tang";
  if (g < tc - 1e-6) return "giam";
  return "tc";
}

// { mua: [[gia, kl]], ban: [[gia, kl]] } -> 3 dong { mua, ban } de ve, tong khoi luong moi ben va khoi luong lon nhat (de ve thanh nen). null neu khong co lenh nao.
export function xepSoLenh(so) {
  const mua = Array.isArray(so?.mua) ? so.mua : [];
  const ban = Array.isArray(so?.ban) ? so.ban : [];
  if (!mua.length && !ban.length) return null;
  const tong = (ds) => ds.reduce((s, x) => s + (Number(x?.[1]) || 0), 0);
  return {
    dong: [0, 1, 2].map((i) => ({ mua: mua[i] ?? null, ban: ban[i] ?? null })),
    tongMua: tong(mua),
    tongBan: tong(ban),
    lonNhat: Math.max(1, ...mua.map((x) => Number(x[1]) || 0), ...ban.map((x) => Number(x[1]) || 0)),
  };
}

// Mau gia theo quy uoc bang dien Viet Nam: tim = tran, xanh lam = san, vang = tham chieu, xanh = tang, do = giam.
export const MAU = { tran: "#A855F7", san: "#0891B2", tc: "var(--vang)", tang: "var(--xanh)", giam: "var(--do)" };
export const mauLoai = (loai) => MAU[loai] ?? "var(--chu)";
export const mauDau = (v) => (v == null || v === 0 ? "var(--mo)" : v > 0 ? "var(--xanh)" : "var(--do)");

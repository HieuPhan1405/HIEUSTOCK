// This Source Code Form is subject to the terms of the Mozilla Public License, v. 2.0.
// If a copy of the MPL was not distributed with this file, You can obtain one at https://mozilla.org/MPL/2.0/.
//
// Mã gốc (Pine): © ChartPrime — "Support and Resistance (High Volume Boxes)". Đây là BẢN SỬA ĐỔI, viết lại bằng JavaScript.
//
// Hộp hỗ trợ / kháng cự KHỐI LƯỢNG LỚN, bản trung thực:
//  - Đỉnh / đáy theo giá ĐÓNG CỬA, k nến mỗi bên. Hộp chỉ bắt đầu từ NẾN XÁC NHẬN (k nến sau đỉnh / đáy), không vẽ lùi.
//  - Lọc khối lượng đo tại CHÍNH nến đỉnh / đáy so với trung bình soTB nến trước nó (bản gốc đo nến xác nhận, gần như chỉ phụ thuộc màu nến).
//  - Bề rộng hộp = ATR 200 (như ta.atr của Pine) tại nến xác nhận.
//  - Tín hiệu "giữ" / "phá vỡ" chỉ tính khi mức không đổi so với nến trước. Không dùng dữ liệu tương lai.
// Kiểm định 29/11/2026 (cổ phiếu Việt Nam): giá KHÔNG bật ở mức này tốt hơn vạch bất kỳ và không hơn đỉnh / đáy khối lượng thấp. Chỉ để đánh dấu vùng giá.

export const CAI_DAT_HOP = { k: 20, heSo: 1.5, soTB: 20, doRong: 1, doDaiATR: 200 };

// ATR kiểu Pine: RMA của biên độ thực, khởi đầu bằng trung bình cộng n giá trị đầu; trước đó là null
export function atrPine(h, l, c, n = 200) {
  const ra = new Array(c.length).fill(null);
  let tong = 0, truoc = null;
  for (let i = 0; i < c.length; i++) {
    const tr = i ? Math.max(h[i] - l[i], Math.abs(h[i] - c[i - 1]), Math.abs(l[i] - c[i - 1])) : h[i] - l[i];
    if (i < n) {
      tong += tr;
      if (i === n - 1) truoc = tong / n;
    } else truoc = (truoc * (n - 1) + tr) / n;
    ra[i] = truoc;
  }
  return ra;
}

// loai 1 = đỉnh, -1 = đáy, tại nến p; chỉ gọi khi đã có đủ k nến bên phải
function laCuc(c, p, k, loai) {
  const x = c[p] * loai;
  for (let j = p - k; j < p; j++) if (c[j] * loai >= x) return false;
  for (let j = p + 1; j <= p + k; j++) if (c[j] * loai > x) return false;
  return true;
}

function tiLeKhoiLuong(v, p, soTB) {
  if (p < soTB) return null;
  let tong = 0;
  for (let j = p - soTB; j < p; j++) tong += v[j] || 0;
  return tong > 0 ? (v[p] || 0) / (tong / soTB) : null;
}

/**
 * -> null nếu chưa đủ nến cho ATR 200; ngược lại:
 *  hop: [{ loai: "ht"|"kc", xGoc (nến đỉnh/đáy), x0 (nến xác nhận), x1 (nến bị hộp mới cùng loại thay; null = đang dùng), gia, giaKia (mép kia), tiLeKL, doiVai (đang bị xuyên qua) }]
 *  tinHieu: [{ i, loai: "htGiu"|"kcGiu"|"phaKC"|"phaHT"|"kcThanhHT"|"htThanhKC" }]
 *  ht, kc: hộp đang dùng (hoặc null)
 *  muc: mảng theo nến { ht, htDay, kc, kcDinh }
 */
export function hopKhoiLuongLon(h, l, c, v, caiDat = {}) {
  const { k, heSo, soTB, doRong, doDaiATR } = { ...CAI_DAT_HOP, ...caiDat };
  const n = c.length;
  if (n < doDaiATR) return null;
  const atr = atrPine(h, l, c, doDaiATR);
  const hop = [], tinHieu = [];
  const muc = { ht: new Array(n).fill(null), htDay: new Array(n).fill(null), kc: new Array(n).fill(null), kcDinh: new Array(n).fill(null) };
  let ht = null, kc = null, kcThanhHT = false, htThanhKC = false;

  for (let i = 0; i < n; i++) {
    const p = i - k;
    if (p >= k && atr[i] != null) {
      for (const [loai, ten] of [[-1, "ht"], [1, "kc"]]) {
        if (!laCuc(c, p, k, loai)) continue;
        const tl = tiLeKhoiLuong(v, p, soTB);
        if (tl == null || tl < heSo) continue;
        const moi = { loai: ten, xGoc: p, x0: i, x1: null, gia: c[p], giaKia: c[p] + loai * atr[i] * doRong, tiLeKL: tl, doiVai: false };
        const cu = ten === "ht" ? ht : kc;
        if (cu) cu.x1 = i;
        if (ten === "ht") ht = moi;
        else kc = moi;
        hop.push(moi);
      }
    }
    if (ht) {
      muc.ht[i] = ht.gia;
      muc.htDay[i] = ht.giaKia;
    }
    if (kc) {
      muc.kc[i] = kc.gia;
      muc.kcDinh[i] = kc.giaKia;
    }
    if (i === 0) continue;

    // mức phải không đổi so với nến trước thì "cắt qua" mới có nghĩa
    const cungHT = ht != null && muc.ht[i - 1] === muc.ht[i];
    const cungKC = kc != null && muc.kc[i - 1] === muc.kc[i];
    const phaKC = cungKC && l[i] > muc.kcDinh[i] && l[i - 1] <= muc.kcDinh[i - 1];
    const kcGiu = cungKC && h[i] < muc.kc[i] && h[i - 1] >= muc.kc[i - 1];
    const htGiu = cungHT && l[i] > muc.ht[i] && l[i - 1] <= muc.ht[i - 1];
    const phaHT = cungHT && h[i] < muc.htDay[i] && h[i - 1] >= muc.htDay[i - 1];

    const kcTruoc = kcThanhHT, htTruoc = htThanhKC;
    if (phaKC) kcThanhHT = true;
    else if (kcGiu) kcThanhHT = false;
    if (phaHT) htThanhKC = true;
    else if (htGiu) htThanhKC = false;

    if (phaHT && ht) ht.doiVai = true;
    if (htGiu && ht) ht.doiVai = false;
    if (phaKC && kc) kc.doiVai = true;
    if (kcGiu && kc) kc.doiVai = false;

    if (htGiu) tinHieu.push({ i, loai: "htGiu" });
    if (kcGiu) tinHieu.push({ i, loai: "kcGiu" });
    if (phaKC) tinHieu.push({ i, loai: kcTruoc ? "kcThanhHT" : "phaKC" });
    if (phaHT) tinHieu.push({ i, loai: htTruoc ? "htThanhKC" : "phaHT" });
  }
  return { hop, tinHieu, ht, kc, muc };
}

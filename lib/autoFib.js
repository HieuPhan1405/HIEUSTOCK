// AUTO FIB EXTENSION - mo phong chi bao TradingView "Auto fib extension" (Hieu dan script 16/11/2026), Depth mac dinh 10.
// 1) Pivot cao / thap: nen i la pivot khi cao (thap) nhat trong [i - depth/2, i + depth/2]; chi BIET sau depth/2 nen. Hai pivot cung loai lien tiep -> giu cai cuc doan hon.
// 2) Lay 3 pivot cuoi A - B - C xen ke (C moi nhat). Hop le khi C hoi ve [0,236 ; 1,0] cua doan AB (C la day: A <= C <= B - 0,236.AB; C la dinh: B + 0,236.AB <= C <= A);
//    khong hop le thi bo pivot moi nhat va thu lai (nhu script goc di lui).
// 3) Cac muc = C + m.|AB| theo huong AB (C la day -> muc LEN; C la dinh -> muc XUONG).
// CHI LA CONG CU VE THAM KHAO: kiem dinh 16/11/2026 (engine/dich-vu/nghienCuuAutoFibMoRong.mjs) - dinh ke tiep nam gan mot muc 80,5% so voi 79,2% khi dat muc ngau nhien, mua tai C chot o muc: lo -0,3..-0,5%/lenh. Khong phai tin hieu.
export const MUC_FIB_MAC_DINH = [0, 0.236, 0.382, 0.5, 0.618, 0.786, 1, 1.272, 1.618, 2.618, 3.618, 4.236];

export function timPivot(high, low, depth = 10) {
  const half = Math.max(1, Math.floor(depth / 2));
  const n = high.length, pivs = [];
  for (let j = 2 * half; j < n; j++) {
    const i = j - half;
    let isH = true, isL = true;
    for (let q = i - half; q <= j; q++) {
      if (high[q] > high[i]) isH = false;
      if (low[q] < low[i]) isL = false;
    }
    for (const [la, v, t] of [[isH, high[i], "H"], [isL, low[i], "L"]]) {
      if (!la) continue;
      const cuoi = pivs[pivs.length - 1];
      if (cuoi && cuoi.t === t) {
        if ((t === "H" && v > cuoi.v) || (t === "L" && v < cuoi.v)) { cuoi.v = v; cuoi.i = i; cuoi.conf = j; }
      } else pivs.push({ t, v, i, conf: j });
    }
  }
  return pivs;
}

// Tra ve null neu khong du pivot. { huong: 1 (muc LEN) | -1 (muc XUONG), A, B, C: {i, v}, doAB, muc: [{ m, gia }], pivots }
// locSong (04/12/2026, Hieu: them nut chon "song nho (nhu TradingView) / song lon"): true + co close -> lay dinh / day tu zigzagDoLech (bo nhip nho hon deviation x ATR10, nhu Auto Fib Retracement)
// thay vi moi pivot Depth 10 - VD VHM 03/12/2026: song nho chon hop di ngang thang 11 (64,9 - 60,4 - 63,8), song lon chon nhip giam 79,5 - 57,6 - 65,3.
export function autoFibExt(high, low, { depth = 10, muc = MUC_FIB_MAC_DINH, close = null, locSong = false, deviation = 3 } = {}) {
  if (!high || high.length < depth * 3) return null;
  const pivs = locSong && close ? zigzagDoLech(high, low, close, { depth, deviation }) : timPivot(high, low, depth);
  for (let k = pivs.length; k >= 3; k--) {
    const C = pivs[k - 1], B = pivs[k - 2], A = pivs[k - 3];
    const ab = Math.abs(A.v - B.v);
    if (!(ab > 0)) continue;
    const len = C.t === "L"; // C la day -> AB la nhip tang (A day, B dinh)
    const hopLe = len ? C.v >= A.v && C.v <= B.v - 0.236 * ab : C.v <= A.v && C.v >= B.v + 0.236 * ab;
    if (!hopLe) continue;
    const huong = len ? 1 : -1;
    return {
      huong,
      A: { i: A.i, v: A.v },
      B: { i: B.i, v: B.v },
      C: { i: C.i, v: C.v, conf: C.conf },
      doAB: ab,
      muc: muc.map((m) => ({ m, gia: C.v + huong * m * ab })),
    };
  }
  return null;
}

// AUTO FIB RETRACEMENT (29/11/2026, Hieu: "them ca auto fibo retracement") - theo cach tinh cua chi bao cung ten tren TradingView (Depth 10, Deviation 3), CHUA doi chieu tung diem voi TradingView.
// ZigZag: pivot nhu timPivot (biet sau depth/2 nen). Pivot cung loai cuc doan hon -> doi dau mut; pivot nguoc loai chi mo nhip moi khi di du xa: |% chenh| >= deviation x ATR10 / gia dong cua x 100.
// Chi dau mut MOI NHAT con co the doi; cac pivot truoc do giu nguyen. Muc 0 o dau mut moi nhat B, muc 1 o pivot truoc A: gia = B + m x (A - B).
// CHI LA CONG CU VE THAM KHAO: kiem dinh 16/11 va 29/11/2026 (zigzag 10%) - ti le Fibonacci khong hon ti le bat ky, mua tai muc hoi khong co lai.
export function zigzagDoLech(high, low, close, { depth = 10, deviation = 3 } = {}) {
  const half = Math.max(1, Math.floor(depth / 2));
  const n = high.length, pivs = [];
  let atr = null, tong = 0;
  for (let j = 0; j < n; j++) {
    const tr = j ? Math.max(high[j] - low[j], Math.abs(high[j] - close[j - 1]), Math.abs(low[j] - close[j - 1])) : high[j] - low[j];
    if (j < 10) {
      tong += tr;
      if (j === 9) atr = tong / 10;
    } else atr = (atr * 9 + tr) / 10;
    if (j < 2 * half || atr == null) continue;
    const i = j - half;
    let isH = true, isL = true;
    for (let q = i - half; q <= j; q++) {
      if (high[q] > high[i]) isH = false;
      if (low[q] < low[i]) isL = false;
    }
    const nguong = (atr / close[j]) * 100 * deviation;
    for (const [la, v, t] of [[isH, high[i], "H"], [isL, low[i], "L"]]) {
      if (!la) continue;
      const cuoi = pivs[pivs.length - 1];
      if (!cuoi) pivs.push({ t, v, i, conf: j });
      else if (cuoi.t === t) {
        if ((t === "H" && v > cuoi.v) || (t === "L" && v < cuoi.v)) { cuoi.v = v; cuoi.i = i; cuoi.conf = j; }
      } else {
        const lech = ((v - cuoi.v) / cuoi.v) * 100 * (t === "H" ? 1 : -1);
        if (lech >= nguong) pivs.push({ t, v, i, conf: j });
      }
    }
  }
  return pivs;
}

// Tra ve null neu chua co du 2 pivot. { huong: 1 (nhip vua roi TANG) | -1 (GIAM), A, B: {i, v}, muc: [{ m, gia }], pivots }
export function autoFibHoi(high, low, close, { depth = 10, deviation = 3, muc = MUC_FIB_MAC_DINH } = {}) {
  if (!high || high.length < depth * 3) return null;
  const pivs = zigzagDoLech(high, low, close, { depth, deviation });
  if (pivs.length < 2) return null;
  const A = pivs[pivs.length - 2], B = pivs[pivs.length - 1];
  if (A.v === B.v) return null;
  return {
    huong: B.v > A.v ? 1 : -1,
    A: { i: A.i, v: A.v },
    B: { i: B.i, v: B.v, conf: B.conf },
    muc: muc.map((m) => ({ m, gia: B.v + m * (A.v - B.v) })),
    pivots: pivs,
  };
}

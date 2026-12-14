// ML ADAPTIVE SUPERTREND (mo phong chi bao "Machine Learning Adaptive SuperTrend" cua AlgoAlpha tren TradingView):
//   ATR(10) cua 100 nen gan nhat chia 3 cum bang K-means 1 chieu (tam ban dau = thap nhat + (cao nhat - thap nhat) x 0,75 / 0,5 / 0,25);
//   SuperTrend (he so 3) dung TAM CUM cua ATR hien tai thay vi ATR. So tren nen: 3 = bien dong cao, 2 = vua, 1 = thap.
// Kiem dinh 17/11/2026 (engine/dich-vu/nghienCuuAdaptiveSuperTrend.mjs): mua / ban theo doi chieu KHONG hon SuperTrend thuong; chot khi 3 -> 2 lam te hon.
// Diem A roi vao luc "so 3" tot hon ~+1,1%/lenh ca 2 giai doan, nhung tuong duong "ATR dang no" (hang ATR 100 phien >= 2/3) - chi la tham khao.
const TRAIN = 100;

function rma(x, n) {
  const o = new Array(x.length).fill(null);
  let s = 0, k = 0;
  for (let i = 0; i < x.length; i++) {
    if (k < n) {
      s += x[i];
      k++;
      if (k === n) o[i] = s / n;
    } else o[i] = (o[i - 1] * (n - 1) + x[i]) / n;
  }
  return o;
}

function atr(high, low, close, n) {
  const tr = high.map((h, i) => (i === 0 ? h - low[i] : Math.max(h - low[i], Math.abs(h - close[i - 1]), Math.abs(low[i] - close[i - 1]))));
  return rma(tr, n);
}

// K-means 1 chieu nhu ban Pine: gan theo khoang cach NHO HON HAN (bang nhau thi bo qua), lap toi khi tam khong doi.
// Viet khong cap phat mang trong vong lap (14/12/2026) vi bo loc ky thuat chay ham nay cho ca thi truong trong trinh duyet; ket qua y het ban cu (NaN: cum rong).
function kmeans(vol, t) {
  let up = -Infinity, lo = Infinity;
  for (let q = t - TRAIN + 1; q <= t; q++) {
    const v = +vol[q];
    if (v > up) up = v;
    if (v < lo) lo = v;
  }
  let m0 = lo + (up - lo) * 0.75, m1 = lo + (up - lo) * 0.5, m2 = lo + (up - lo) * 0.25;
  let k0 = 0, k1 = 0, k2 = 0;
  for (let it = 0; it < 100; it++) {
    let s0 = 0, s1 = 0, s2 = 0;
    k0 = 0; k1 = 0; k2 = 0;
    for (let q = t - TRAIN + 1; q <= t; q++) {
      const v = vol[q];
      const d0 = Math.abs(v - m0), d1 = Math.abs(v - m1), d2 = Math.abs(v - m2); // tam NaN -> d = NaN: moi phep so sanh ">=" deu sai
      if (Number.isFinite(d0) && !(d0 >= d1) && !(d0 >= d2)) { s0 += v; k0++; }
      if (Number.isFinite(d1) && !(d1 >= d2) && !(d1 >= d0)) { s1 += v; k1++; }
      if (Number.isFinite(d2) && !(d2 >= d0) && !(d2 >= d1)) { s2 += v; k2++; }
    }
    const n0 = k0 ? s0 / k0 : NaN, n1 = k1 ? s1 / k1 : NaN, n2 = k2 ? s2 / k2 : NaN;
    const xong = Object.is(n0, m0) && Object.is(n1, m1) && Object.is(n2, m2);
    m0 = n0; m1 = n1; m2 = n2;
    if (xong) break;
  }
  return { m: [m0, m1, m2], sz: [k0, k1, k2] };
}

// Tra ve theo tung nen: st (gia duong SuperTrend), huong (1 = tang, -1 = giam), so (3 / 2 / 1), tam [cao, vua, thap], co [so diem cum cao, vua, thap], atr.
export function adaptiveSuperTrend(high, low, close, { atrLen = 10, heSo = 3 } = {}) {
  const N = close.length;
  const vol = atr(high, low, close, atrLen);
  const st = new Array(N).fill(null), huong = new Array(N).fill(null), so = new Array(N).fill(null), tam = new Array(N).fill(null), co = new Array(N).fill(null);
  let pU = null, pL = null, truocCoAtr = false;
  for (let t = 0; t < N; t++) {
    let a = null;
    if (t >= TRAIN - 1 && vol[t] > 0 && vol[t - TRAIN + 1] != null) {
      const { m, sz } = kmeans(vol, t);
      const d = m.map((x) => (Number.isFinite(x) ? Math.abs(vol[t] - x) : Infinity));
      const j = d.indexOf(Math.min(...d));
      a = m[j];
      so[t] = 3 - j;
      tam[t] = m;
      co[t] = sz;
    }
    if (a == null) {
      truocCoAtr = false;
      continue;
    }
    const src = (high[t] + low[t]) / 2;
    let U = src + heSo * a, L = src - heSo * a;
    const prevL = pL ?? 0, prevU = pU ?? 0;
    L = L > prevL || close[t - 1] < prevL ? L : prevL;
    U = U < prevU || close[t - 1] > prevU ? U : prevU;
    let d;
    if (!truocCoAtr) d = 1;
    else if (st[t - 1] === pU) d = close[t] > U ? -1 : 1;
    else d = close[t] < L ? 1 : -1;
    st[t] = d === -1 ? L : U;
    huong[t] = -d; // Pine: -1 = tang -> doi sang 1 = tang cho de doc
    pU = U;
    pL = L;
    truocCoAtr = true;
  }
  return { st, huong, so, tam, co, atr: vol };
}

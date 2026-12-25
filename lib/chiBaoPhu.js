// CHI BAO PHU cho bieu do (2026-10-13): EMA, RSI (Wilder), MACD, Bollinger, Stochastic (cham); 14/11/2026 them MFI, ADX/DI, VWAP trong ngay - ham THUAN, test tay: engine/test/chiBaoPhu.test.mjs.
// bars: [{ h, l, c }] tang dan theo thoi gian. Gia tri chua du du nen la null. Khong anh huong chi bao Ichimoku/can bang cua he thong (lib/chiBaoKyThuat.js).

// EMA (he so 2/(n+1)), nen dau = trung binh don n nen dau tien.
export function ema(gia, n) {
  const kq = new Array(gia.length).fill(null);
  if (gia.length < n || n < 1) return kq;
  let s = 0;
  for (let i = 0; i < n; i++) s += gia[i];
  let e = s / n;
  kq[n - 1] = e;
  const k = 2 / (n + 1);
  for (let i = n; i < gia.length; i++) {
    e = gia[i] * k + e * (1 - k);
    kq[i] = e;
  }
  return kq;
}

// RSI Wilder (n mac dinh 14): trung binh tang/giam lam tron kieu Wilder; = 100 khi khong co phien giam.
export function rsi(dong, n = 14) {
  const kq = new Array(dong.length).fill(null);
  if (dong.length <= n) return kq;
  let tang = 0;
  let giam = 0;
  for (let i = 1; i <= n; i++) {
    const d = dong[i] - dong[i - 1];
    if (d >= 0) tang += d;
    else giam -= d;
  }
  tang /= n;
  giam /= n;
  const gt = () => (giam === 0 ? (tang === 0 ? 50 : 100) : 100 - 100 / (1 + tang / giam));
  kq[n] = gt();
  for (let i = n + 1; i < dong.length; i++) {
    const d = dong[i] - dong[i - 1];
    tang = (tang * (n - 1) + (d > 0 ? d : 0)) / n;
    giam = (giam * (n - 1) + (d < 0 ? -d : 0)) / n;
    kq[i] = gt();
  }
  return kq;
}

// EMA cua 1 CHUOI CO NULL O DAU (vd duong RSI): bat dau tu gia tri khac null dau tien (giong cach MACD tinh duong tin hieu).
export function emaChuoi(a, n) {
  const kq = new Array(a.length).fill(null);
  const bd = a.findIndex((v) => v != null);
  if (bd < 0) return kq;
  ema(a.slice(bd), n).forEach((v, i) => (kq[bd + i] = v));
  return kq;
}

// WMA (trung binh co trong so tuyen tinh, nen moi nhat trong so n): null neu trong n nen co gia tri null.
export function wma(a, n) {
  const kq = new Array(a.length).fill(null);
  if (n < 1) return kq;
  const mau = (n * (n + 1)) / 2;
  for (let i = n - 1; i < a.length; i++) {
    let s = 0;
    let du = true;
    for (let j = 0; j < n; j++) {
      const v = a[i - j];
      if (v == null) {
        du = false;
        break;
      }
      s += v * (n - j);
    }
    if (du) kq[i] = s / mau;
  }
  return kq;
}

// MACD (12, 26, 9): macd = EMA12 - EMA26; signal = EMA9 cua macd; hist = macd - signal.
export function macd(dong, nhanh = 12, cham = 26, tinHieu = 9) {
  const n = dong.length;
  const e1 = ema(dong, nhanh);
  const e2 = ema(dong, cham);
  const m = dong.map((_, i) => (e1[i] != null && e2[i] != null ? e1[i] - e2[i] : null));
  const bd = m.findIndex((v) => v != null);
  const sig = new Array(n).fill(null);
  if (bd >= 0) {
    const e = ema(m.slice(bd), tinHieu);
    e.forEach((v, i) => (sig[bd + i] = v));
  }
  const hist = m.map((v, i) => (v != null && sig[i] != null ? v - sig[i] : null));
  return { macd: m, signal: sig, hist };
}

// Bollinger (20, 2 do lech chuan tong the).
export function bollinger(dong, n = 20, k = 2) {
  const mid = new Array(dong.length).fill(null);
  const tren = new Array(dong.length).fill(null);
  const duoi = new Array(dong.length).fill(null);
  for (let i = n - 1; i < dong.length; i++) {
    let s = 0;
    for (let j = i - n + 1; j <= i; j++) s += dong[j];
    const tb = s / n;
    let v = 0;
    for (let j = i - n + 1; j <= i; j++) v += (dong[j] - tb) ** 2;
    const sd = Math.sqrt(v / n);
    mid[i] = tb;
    tren[i] = tb + k * sd;
    duoi[i] = tb - k * sd;
  }
  return { mid, tren, duoi };
}

// MCDX (Multi Color Dragon Extended, 15/11/2026; code AmiBroker FireAnt FA_MCDX): moi "tay" = RSI Wilder theo chu ky rieng, tru muc goc, nhan do nhay, KEP vao [0, 20]. Retailer la hang so 20.
//   Banker (do): RSI 50, goc 50, nhay 1,5 - chi sang khi suc manh dai han ben bi. Hot Money (vang): RSI 40, goc 30, nhay 0,7 - nhanh, nhieu.
//   Doc: Banker vang bong (0) -> dung ngoai; xuat hien -> tham gia; 25% / 50% / 75% (= 5 / 10 / 15 tren thang 0-20) la cac moc gom hang -> tang toc -> phi ma (cach goi cua FireAnt, khong phai ket luan kiem chung).
export const MCDX_BANKER = { chuKy: 50, goc: 50, nhay: 1.5 };
export const MCDX_HOT = { chuKy: 40, goc: 30, nhay: 0.7 };
export function mcdx(dong, { chuKy, goc, nhay }) {
  return rsi(dong, chuKy).map((r) => (r == null ? null : Math.min(20, Math.max(0, nhay * (r - goc)))));
}

// MFI (14) - Money Flow Index: gia dien hinh (H+L+C)/3 x khoi luong, tong dong tien duong / am n nen; = 100 khi khong co dong tien am, 50 khi ca hai = 0.
// bars: [{ h, l, c, v }].
export function mfi(bars, n = 14) {
  const len = bars.length;
  const kq = new Array(len).fill(null);
  const tp = bars.map((b) => (b.h + b.l + b.c) / 3);
  const duong = new Array(len).fill(0);
  const am = new Array(len).fill(0);
  for (let i = 1; i < len; i++) {
    const dt = tp[i] * (bars[i].v || 0);
    if (tp[i] > tp[i - 1]) duong[i] = dt;
    else if (tp[i] < tp[i - 1]) am[i] = dt;
  }
  let sD = 0;
  let sA = 0;
  for (let i = 1; i < len; i++) {
    sD += duong[i];
    sA += am[i];
    if (i > n) {
      sD -= duong[i - n];
      sA -= am[i - n];
    }
    if (i >= n) kq[i] = sA === 0 ? (sD === 0 ? 50 : 100) : 100 - 100 / (1 + sD / sA);
  }
  return kq;
}

// ADX (14) kieu Wilder + DI+ / DI-. bars: [{ h, l, c }]. Tra ve { adx, pdi, mdi } (null khi chua du nen).
export function adx(bars, n = 14) {
  const len = bars.length;
  const adxKq = new Array(len).fill(null);
  const pdiKq = new Array(len).fill(null);
  const mdiKq = new Array(len).fill(null);
  if (len <= 2 * n) return { adx: adxKq, pdi: pdiKq, mdi: mdiKq };
  let tr = 0;
  let pdm = 0;
  let mdm = 0;
  let dxTong = 0;
  let a = null;
  for (let i = 1; i < len; i++) {
    const b = bars[i];
    const t = bars[i - 1];
    const len_ = b.h - t.h; // dinh di len
    const xuong = t.l - b.l; // day di xuong
    const p = len_ > xuong && len_ > 0 ? len_ : 0;
    const m = xuong > len_ && xuong > 0 ? xuong : 0;
    const r = Math.max(b.h - b.l, Math.abs(b.h - t.c), Math.abs(b.l - t.c));
    if (i <= n) {
      tr += r;
      pdm += p;
      mdm += m;
    } else {
      tr = tr - tr / n + r;
      pdm = pdm - pdm / n + p;
      mdm = mdm - mdm / n + m;
    }
    if (i < n) continue;
    const pdi = tr === 0 ? 0 : (100 * pdm) / tr;
    const mdi = tr === 0 ? 0 : (100 * mdm) / tr;
    pdiKq[i] = pdi;
    mdiKq[i] = mdi;
    const dx = pdi + mdi === 0 ? 0 : (100 * Math.abs(pdi - mdi)) / (pdi + mdi);
    if (i < 2 * n - 1) dxTong += dx;
    else if (i === 2 * n - 1) {
      a = (dxTong + dx) / n;
      adxKq[i] = a;
    } else {
      a = (a * (n - 1) + dx) / n;
      adxKq[i] = a;
    }
  }
  return { adx: adxKq, pdi: pdiKq, mdi: mdiKq };
}

// VWAP TRONG NGAY (bat dau lai moi phien): tong (gia dien hinh x KL) / tong KL tu dau phien. bars: [{ t (giay, gio VN da cong 7h), h, l, c, v }].
// Nen chua co khoi luong nao trong phien -> null.
export function vwapTrongNgay(bars) {
  const kq = new Array(bars.length).fill(null);
  let ngay = null;
  let sPV = 0;
  let sV = 0;
  for (let i = 0; i < bars.length; i++) {
    const b = bars[i];
    const d = Math.floor(b.t / 86400);
    if (d !== ngay) {
      ngay = d;
      sPV = 0;
      sV = 0;
    }
    const v = b.v || 0;
    sPV += ((b.h + b.l + b.c) / 3) * v;
    sV += v;
    if (sV > 0) kq[i] = sPV / sV;
  }
  return kq;
}

// Stochastic cham (14, 3, 3): %K nhanh = (C - LLV) / (HHV - LLV) * 100, lam tron 3 = K; D = trung binh 3 cua K.
export function stochastic(bars, n = 14, lamTronK = 3, lamTronD = 3) {
  const len = bars.length;
  const nhanh = new Array(len).fill(null);
  for (let i = n - 1; i < len; i++) {
    let hh = -Infinity;
    let ll = Infinity;
    for (let j = i - n + 1; j <= i; j++) {
      if (bars[j].h > hh) hh = bars[j].h;
      if (bars[j].l < ll) ll = bars[j].l;
    }
    nhanh[i] = hh === ll ? 50 : ((bars[i].c - ll) / (hh - ll)) * 100;
  }
  const tbDon = (mang, m) => {
    const kq = new Array(mang.length).fill(null);
    for (let i = 0; i < mang.length; i++) {
      if (i < m - 1) continue;
      let s = 0;
      let ok = true;
      for (let j = i - m + 1; j <= i; j++) {
        if (mang[j] == null) {
          ok = false;
          break;
        }
        s += mang[j];
      }
      if (ok) kq[i] = s / m;
    }
    return kq;
  };
  const k = tbDon(nhanh, lamTronK);
  const d = tbDon(k, lamTronD);
  return { k, d };
}

// CVD (Cumulative Volume Delta - delta khoi luong luy ke) UOC LUONG tu nen: khong co du lieu tung lenh khop (ben mua / ben ban chu dong) nen delta moi nen = V x (2C - H - L) / (H - L)
// (= +V khi dong cua o dinh nen, -V khi dong cua o day, 0 o giua); nen H = L (tran / san, 1 gia) lay dau cua (C - dong cua nen truoc) x V. Xap xi: CVD that tu tick (VN30F1M, ngay 07/11/2026) tuong quan duong CVD trong ngay ~0,73
// va cung dau cuoi ngay ~75% so voi ban xap xi nay. bars: [{ h, l, c, v }]; khoaNgay: mang khoa phien cua tung nen (de DAT LAI CVD moi phien o khung trong ngay) hoac null (cong don lien tuc);
// duong tin hieu = trung binh n gia tri CVD gan nhat TRONG CUNG PHIEN (chua du n nen thi trung binh so da co). deltaGoc: mang delta that cho tung nen (null = dung xap xi), vd tu footprint VN30F1M. Tra ve { delta, cvd, tb }.
export function cvd(bars, { khoaNgay = null, n = 20, deltaGoc = null } = {}) {
  const len = bars.length;
  const delta = new Array(len).fill(0);
  const kq = new Array(len).fill(0);
  const tb = new Array(len).fill(null);
  let tich = 0;
  let batDau = 0;
  for (let i = 0; i < len; i++) {
    const b = bars[i];
    const v = b.v || 0;
    const r = b.h - b.l;
    if (deltaGoc && deltaGoc[i] != null) delta[i] = deltaGoc[i]; // delta THAT (mua chu dong - ban chu dong tu tick) thay cho xap xi o nhung nen co du lieu
    else if (r > 0) delta[i] = (v * (2 * b.c - b.h - b.l)) / r;
    else if (i > 0) delta[i] = v * Math.sign(b.c - bars[i - 1].c);
    if (khoaNgay && i > 0 && khoaNgay[i] !== khoaNgay[i - 1]) {
      tich = 0;
      batDau = i;
    }
    tich += delta[i];
    kq[i] = tich;
    const tu = Math.max(batDau, i - Math.max(1, Math.floor(n)) + 1);
    let tong = 0;
    for (let q = tu; q <= i; q++) tong += kq[q];
    tb[i] = tong / (i - tu + 1);
  }
  return { delta, cvd: kq, tb };
}

// ---------- THEM CHO BO LOC KY THUAT (14/12/2026): CCI, Williams %R, Stochastic RSI, CMF, OBV, ATR, Parabolic SAR ----------
// bars: [{ h, l, c, v }] tang dan. Gia tri chua du du lieu la null. Test: engine/test/chiBaoPhu.test.mjs.

// CCI (20): (gia dien hinh - trung binh) / (0,015 x do lech tuyet doi trung binh).
export function cci(bars, n = 20) {
  const tp = bars.map((b) => (b.h + b.l + b.c) / 3);
  const kq = new Array(bars.length).fill(null);
  for (let i = n - 1; i < bars.length; i++) {
    let tb = 0;
    for (let j = i - n + 1; j <= i; j++) tb += tp[j];
    tb /= n;
    let lech = 0;
    for (let j = i - n + 1; j <= i; j++) lech += Math.abs(tp[j] - tb);
    lech /= n;
    kq[i] = lech > 1e-12 ? (tp[i] - tb) / (0.015 * lech) : 0;
  }
  return kq;
}

// Williams %R (14): -(dinh n nen - gia) / (dinh - day) x 100, thang -100 (sat day) .. 0 (sat dinh).
export function williamsR(bars, n = 14) {
  const kq = new Array(bars.length).fill(null);
  for (let i = n - 1; i < bars.length; i++) {
    let hh = -Infinity;
    let ll = Infinity;
    for (let j = i - n + 1; j <= i; j++) {
      if (bars[j].h > hh) hh = bars[j].h;
      if (bars[j].l < ll) ll = bars[j].l;
    }
    kq[i] = hh === ll ? -50 : ((bars[i].c - hh) / (hh - ll)) * 100;
  }
  return kq;
}

// Trung binh n gia tri gan nhat, null neu cua so con gia tri null.
function tbDonDuSo(mang, n) {
  const kq = new Array(mang.length).fill(null);
  let tong = 0;
  let dem = 0;
  for (let i = 0; i < mang.length; i++) {
    if (mang[i] != null) {
      tong += mang[i];
      dem++;
    }
    if (i >= n && mang[i - n] != null) {
      tong -= mang[i - n];
      dem--;
    }
    if (dem === n) kq[i] = tong / n;
  }
  return kq;
}

// Stochastic RSI (14, 14, 3, 3): vi tri cua RSI trong bien do RSI cua n nen, lam muot %K, %D.
export function stochRsi(dong, chuKyRSI = 14, n = 14, lamTronK = 3, lamTronD = 3) {
  const r = rsi(dong, chuKyRSI);
  const tho = new Array(dong.length).fill(null);
  for (let i = n - 1; i < dong.length; i++) {
    if (r[i - n + 1] == null) continue;
    let cao = -Infinity;
    let thap = Infinity;
    for (let j = i - n + 1; j <= i; j++) {
      if (r[j] > cao) cao = r[j];
      if (r[j] < thap) thap = r[j];
    }
    tho[i] = cao - thap < 1e-9 ? 50 : ((r[i] - thap) / (cao - thap)) * 100;
  }
  const k = tbDonDuSo(tho, lamTronK);
  return { k, d: tbDonDuSo(k, lamTronD) };
}

// Chaikin Money Flow (20): tong (vi tri dong cua trong nen -1..1) x KL / tong KL. Duong = dong tien vao, am = dong tien ra.
export function cmf(bars, n = 20) {
  const kq = new Array(bars.length).fill(null);
  const mfv = bars.map((b) => (b.h > b.l ? ((b.c - b.l - (b.h - b.c)) / (b.h - b.l)) * (b.v || 0) : 0));
  for (let i = n - 1; i < bars.length; i++) {
    let tu = 0;
    let mau = 0;
    for (let j = i - n + 1; j <= i; j++) {
      tu += mfv[j];
      mau += bars[j].v || 0;
    }
    if (mau > 0) kq[i] = tu / mau;
  }
  return kq;
}

// OBV (On Balance Volume): cong KL khi dong cua tang, tru khi giam.
export function obv(bars) {
  const kq = new Array(bars.length).fill(0);
  for (let i = 1; i < bars.length; i++) {
    const d = bars[i].c - bars[i - 1].c;
    kq[i] = kq[i - 1] + (d > 0 ? bars[i].v || 0 : d < 0 ? -(bars[i].v || 0) : 0);
  }
  return kq;
}

// ATR (14) kieu Wilder.
export function atr(bars, n = 14) {
  const kq = new Array(bars.length).fill(null);
  let tong = 0;
  let a = null;
  for (let i = 0; i < bars.length; i++) {
    const b = bars[i];
    const t = i > 0 ? Math.max(b.h - b.l, Math.abs(b.h - bars[i - 1].c), Math.abs(b.l - bars[i - 1].c)) : b.h - b.l;
    if (a == null) {
      tong += t;
      if (i === n - 1) a = tong / n;
    } else a = (a * (n - 1) + t) / n;
    if (a != null) kq[i] = a;
  }
  return kq;
}

// Parabolic SAR: dung cong thuc ta.sar trong tai lieu TradingView (25/12/2026; ban cu theo Wilder: luc dao chieu khong tinh dinh / day cua chinh nen dao chieu).
// buoc 0,02, toi da 0,2. SAR nam duoi gia khi dang tang, tren gia khi dang giam.
export function parabolicSar(bars, buoc = 0.02, toiDa = 0.2) {
  const kq = new Array(bars.length).fill(null);
  if (bars.length < 2) return kq;
  let tang = bars[1].c > bars[0].c;
  let ep = tang ? bars[1].h : bars[1].l; // diem cuc tri cua nhip dang chay
  let sar = tang ? bars[0].l : bars[0].h;
  let af = buoc;
  for (let i = 1; i < bars.length; i++) {
    const b = bars[i];
    let nhipMoi = i === 1;
    sar += af * (ep - sar);
    if (tang ? sar > b.l : sar < b.h) {
      // dao chieu
      nhipMoi = true;
      tang = !tang;
      sar = tang ? Math.min(b.l, ep) : Math.max(b.h, ep);
      ep = tang ? b.h : b.l;
      af = buoc;
    }
    if (!nhipMoi && (tang ? b.h > ep : b.l < ep)) {
      ep = tang ? b.h : b.l;
      af = Math.min(toiDa, af + buoc);
    }
    // SAR khong duoc lan vao bien do 2 nen truoc
    if (tang) sar = Math.min(sar, bars[i - 1].l, bars[Math.max(0, i - 2)].l);
    else sar = Math.max(sar, bars[i - 1].h, bars[Math.max(0, i - 2)].h);
    kq[i] = sar;
  }
  return kq;
}

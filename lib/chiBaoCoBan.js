// BO CHI BAO CO BAN (25/12/2026, Hieu: "toi can bo chi bao co ban chuan"): 11 chi bao quen thuoc ma bieu do chua co, cong thuc va thong so mac dinh theo TradingView.
// HAM THUAN, test tay: engine/test/chiBaoCoBan.test.mjs. CCI, Williams %R, Stochastic RSI, CMF, OBV, ATR, Parabolic SAR dung CHUNG ham voi bo loc (lib/chiBaoPhu.js)
// de so tren bieu do va so trong bo loc khong lech nhau. Thong so + mau net: lib/caiDatChiBao.js.
// bars: [{ h, l, c, v }] tang dan theo thoi gian. Gia tri chua du du lieu la null.
import { ema, atr, cci, williamsR, stochRsi, cmf, obv, parabolicSar } from "./chiBaoPhu.js";

export const CO_BAN_GIA = [
  { khoa: "superTrend", nhan: "SuperTrend", mau: "#089981" },
  { khoa: "psar", nhan: "Parabolic SAR", mau: "#2962FF" },
  { khoa: "donchian", nhan: "Donchian Channels", mau: "#3B82F6" },
  { khoa: "keltner", nhan: "Keltner Channels", mau: "#14B8A6" },
];

export const CO_BAN_PHU = [
  { khoa: "stochRsi", nhan: "Stochastic RSI", mau: "#2962FF" },
  { khoa: "cci", nhan: "CCI 20", mau: "#38BDF8" },
  { khoa: "williamsR", nhan: "Williams %R 14", mau: "#C084FC" },
  { khoa: "roc", nhan: "ROC 9", mau: "#60A5FA" },
  { khoa: "atr", nhan: "ATR 14", mau: "#F87171" },
  { khoa: "obv", nhan: "OBV", mau: "#3B82F6" },
  { khoa: "cmf", nhan: "CMF 20", mau: "#22C55E" },
];

// SuperTrend (ta.supertrend cua TradingView): duong = (cao + thap) / 2 -/+ he so x ATR; dai chi duoc siet lai, khong noi ra, tru khi gia dong cua phien truoc da pha qua.
// tang[i] = true khi dang tang (duong nam duoi gia). Nen dau tien co ATR: tinh la dang giam (giong TradingView).
export function superTrend(bars, chuKy = 10, heSo = 3) {
  const a = atr(bars, chuKy);
  const st = new Array(bars.length).fill(null);
  const tang = new Array(bars.length).fill(null);
  let tren = null;
  let duoi = null;
  let dangTang = false;
  for (let i = 0; i < bars.length; i++) {
    if (a[i] == null) continue;
    const giua = (bars[i].h + bars[i].l) / 2;
    let u = giua + heSo * a[i];
    let d = giua - heSo * a[i];
    if (tren != null) {
      const truoc = bars[i - 1].c;
      if (!(d > duoi || truoc < duoi)) d = duoi;
      if (!(u < tren || truoc > tren)) u = tren;
      dangTang = dangTang ? !(bars[i].c < d) : bars[i].c > u;
    }
    tren = u;
    duoi = d;
    st[i] = dangTang ? d : u;
    tang[i] = dangTang;
  }
  return { st, tang };
}

// Donchian (20): dinh cao nhat / day thap nhat cua n nen (tinh ca nen hien tai) va duong giua.
export function donchian(bars, n = 20) {
  const tren = new Array(bars.length).fill(null);
  const duoi = new Array(bars.length).fill(null);
  const giua = new Array(bars.length).fill(null);
  for (let i = n - 1; i < bars.length; i++) {
    let hh = -Infinity;
    let ll = Infinity;
    for (let j = i - n + 1; j <= i; j++) {
      if (bars[j].h > hh) hh = bars[j].h;
      if (bars[j].l < ll) ll = bars[j].l;
    }
    tren[i] = hh;
    duoi[i] = ll;
    giua[i] = (hh + ll) / 2;
  }
  return { tren, giua, duoi };
}

// Keltner (20, 2, ATR 10): duong giua = EMA gia dong cua, hai dai = giua +/- he so x ATR.
export function keltner(bars, n = 20, heSo = 2, atrN = 10) {
  const giua = ema(bars.map((b) => b.c), n);
  const a = atr(bars, atrN);
  const dai = (dau) => giua.map((g, i) => (g == null || a[i] == null ? null : g + dau * heSo * a[i]));
  return { tren: dai(1), giua, duoi: dai(-1) };
}

// ROC (9): phan tram thay doi so voi gia dong cua n nen truoc.
export function roc(dong, n = 9) {
  return dong.map((c, i) => (i < n || !dong[i - n] ? null : (c / dong[i - n] - 1) * 100));
}

// Gom ve 1 dang de bieu do ve chung: duong = [{ net (khoa net trong cai dat), so: [number | null], cham?: true, tang?: [bool], netGiam?: khoa net khi giam }],
// vach = cac muc ke ngang, khoang = [day, dinh] co dinh cua truc, khoiLuong = so lon (hien dang k / tr / ty). t = thamSo(caiDat, khoa).
export function tinhCoBan(khoa, bars, t) {
  const dong = () => bars.map((b) => b.c);
  const mot = (net, so, them = {}) => ({ duong: [{ net, so }], ...them });
  const ba = (d) => ({ duong: ["tren", "giua", "duoi"].map((net) => ({ net, so: d[net] })) });
  switch (khoa) {
    case "superTrend": {
      const { st, tang } = superTrend(bars, t.chuKy, t.he);
      return { duong: [{ net: "tang", netGiam: "giam", so: st, tang }] };
    }
    case "psar":
      return { duong: [{ net: "sar", so: parabolicSar(bars, t.buoc, t.toiDa), cham: true }] };
    case "donchian":
      return ba(donchian(bars, t.n));
    case "keltner":
      return ba(keltner(bars, t.n, t.he, t.atrN));
    case "stochRsi": {
      const s = stochRsi(dong(), t.rsiN, t.n, t.k, t.d);
      return { duong: [{ net: "k", so: s.k }, { net: "d", so: s.d }], vach: [80, 20], khoang: [0, 100] };
    }
    case "cci":
      return mot("cci", cci(bars, t.n), { vach: [100, -100] });
    case "williamsR":
      return mot("r", williamsR(bars, t.n), { vach: [-20, -80], khoang: [-100, 0] });
    case "roc":
      return mot("roc", roc(dong(), t.n), { vach: [0] });
    case "atr":
      return mot("atr", atr(bars, t.n));
    case "obv":
      return mot("obv", obv(bars), { khoiLuong: true });
    case "cmf":
      return mot("cmf", cmf(bars, t.n), { vach: [0] });
    default:
      return { duong: [] };
  }
}

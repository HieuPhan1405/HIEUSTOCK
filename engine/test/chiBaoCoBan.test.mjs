// Test tay cho lib/chiBaoCoBan.js. Chay: node engine/test/chiBaoCoBan.test.mjs
import { superTrend, donchian, keltner, roc, tinhCoBan, CO_BAN_GIA, CO_BAN_PHU } from "../../lib/chiBaoCoBan.js";
import { atr, ema } from "../../lib/chiBaoPhu.js";
import { DINH_NGHIA, thamSo, kieuNet, nhanDong } from "../../lib/caiDatChiBao.js";

let loi = 0;
const ok = (ten, dk, them = "") => {
  if (!dk) {
    loi++;
    console.log("SAI:", ten, them);
  } else console.log("ok:", ten);
};
const gan = (a, b, e = 1e-9) => a != null && b != null && Math.abs(a - b) < e;

// du lieu gia ngau nhien co hat giong co dinh
let hat = 7;
const nn = () => (hat = (hat * 48271) % 2147483647) / 2147483647;
const bars = [];
let c = 100;
for (let i = 0; i < 600; i++) {
  const o = c;
  c = Math.max(5, c * (1 + (nn() - 0.49) * 0.06));
  bars.push({ h: Math.max(o, c) * (1 + nn() * 0.02), l: Math.min(o, c) * (1 - nn() * 0.02), c, v: Math.round(1e5 + nn() * 9e5) });
}

// SuperTrend: chep lai dung thu tu cac dong cua ham pine_supertrend trong tai lieu TradingView (direction 1 = giam, -1 = tang)
function stPine(b, factor, period) {
  const a = atr(b, period);
  const kq = [];
  let lower1 = 0, upper1 = 0, st1 = null;
  for (let i = 0; i < b.length; i++) {
    if (a[i] == null) {
      kq.push(null);
      continue;
    }
    const src = (b[i].h + b[i].l) / 2;
    let upper = src + factor * a[i];
    let lower = src - factor * a[i];
    const close1 = i ? b[i - 1].c : 0;
    lower = lower > lower1 || close1 < lower1 ? lower : lower1;
    upper = upper < upper1 || close1 > upper1 ? upper : upper1;
    let dir;
    if (i === 0 || a[i - 1] == null) dir = 1;
    else if (st1 === upper1) dir = b[i].c > upper ? -1 : 1;
    else dir = b[i].c < lower ? 1 : -1;
    const st = dir === -1 ? lower : upper;
    kq.push({ st, tang: dir === -1 });
    lower1 = lower;
    upper1 = upper;
    st1 = st;
  }
  return kq;
}
for (const [chuKy, heSo] of [[10, 3], [7, 2], [14, 1.5]]) {
  const a = superTrend(bars, chuKy, heSo);
  const b = stPine(bars, heSo, chuKy);
  ok(`SuperTrend ${chuKy},${heSo} khop cong thuc Pine o moi nen`, b.every((x, i) => (x == null ? a.st[i] == null : gan(a.st[i], x.st) && a.tang[i] === x.tang)));
  ok(`SuperTrend ${chuKy},${heSo}: tang thi duong nam duoi gia dong cua, giam thi nam tren`, a.st.every((v, i) => v == null || i < chuKy || (a.tang[i] ? v <= bars[i].c : v >= bars[i].c)));
  ok(`SuperTrend ${chuKy},${heSo} co ca doan tang lan doan giam`, a.tang.includes(true) && a.tang.includes(false));
}

// Donchian: vi du tinh tay
const nho = [{ h: 5, l: 1, c: 3 }, { h: 7, l: 4, c: 6 }, { h: 6, l: 2, c: 4 }, { h: 9, l: 5, c: 8 }];
const dc = donchian(nho, 3);
ok("Donchian 3: chua du nen la null", dc.tren[1] === null && dc.duoi[1] === null);
ok("Donchian 3 nen 3: 7 / 4 / 1", dc.tren[2] === 7 && dc.duoi[2] === 1 && dc.giua[2] === 4);
ok("Donchian 3 nen 4: 9 / 5,5 / 2", dc.tren[3] === 9 && dc.duoi[3] === 2 && dc.giua[3] === 5.5);

// Keltner: giua = EMA, dai = giua +/- 2 x ATR(10)
const kc = keltner(bars, 20, 2, 10);
const e20 = ema(bars.map((b) => b.c), 20);
const a10 = atr(bars, 10);
ok("Keltner: duong giua = EMA 20", kc.giua.every((v, i) => v === e20[i]));
ok("Keltner: dai tren - giua = 2 x ATR 10", kc.tren.every((v, i) => v == null || gan(v - kc.giua[i], 2 * a10[i])));
ok("Keltner: giua - dai duoi = 2 x ATR 10", kc.duoi.every((v, i) => v == null || gan(kc.giua[i] - v, 2 * a10[i])));
ok("Keltner: chua du 20 nen la null", kc.tren[18] === null && kc.tren[19] != null);

// ROC
const r = roc([10, 11, 12, 15], 2);
ok("ROC 2: hai nen dau null", r[0] === null && r[1] === null);
ok("ROC 2: 12/10 = +20%, 15/11 = +36,36%", gan(r[2], 20) && gan(r[3], (15 / 11 - 1) * 100));

// Parabolic SAR: chep lai ham pine_sar trong tai lieu TradingView
function sarPine(b, start = 0.02, inc = 0.02, max = 0.2) {
  const kq = [null];
  let result = null, maxMin = null, acc = null, below = false;
  for (let i = 1; i < b.length; i++) {
    let first = false;
    if (i === 1) {
      if (b[i].c > b[i - 1].c) {
        below = true;
        maxMin = b[i].h;
        result = b[i - 1].l;
      } else {
        below = false;
        maxMin = b[i].l;
        result = b[i - 1].h;
      }
      first = true;
      acc = start;
    }
    result += acc * (maxMin - result);
    if (below) {
      if (result > b[i].l) {
        first = true;
        below = false;
        result = Math.max(b[i].h, maxMin);
        maxMin = b[i].l;
        acc = start;
      }
    } else if (result < b[i].h) {
      first = true;
      below = true;
      result = Math.min(b[i].l, maxMin);
      maxMin = b[i].h;
      acc = start;
    }
    if (!first) {
      if (below) {
        if (b[i].h > maxMin) {
          maxMin = b[i].h;
          acc = Math.min(acc + inc, max);
        }
      } else if (b[i].l < maxMin) {
        maxMin = b[i].l;
        acc = Math.min(acc + inc, max);
      }
    }
    if (below) {
      result = Math.min(result, b[i - 1].l);
      if (i > 1) result = Math.min(result, b[i - 2].l);
    } else {
      result = Math.max(result, b[i - 1].h);
      if (i > 1) result = Math.max(result, b[i - 2].h);
    }
    kq.push(result);
  }
  return kq;
}
const sarWeb = tinhCoBan("psar", bars, thamSo(null, "psar")).duong[0].so;
const sarTV = sarPine(bars);
ok("Parabolic SAR khop cong thuc Pine o moi nen", sarTV.every((v, i) => (v == null ? sarWeb[i] == null : gan(sarWeb[i], v))));

// moi chi bao trong danh sach: co dinh nghia thong so, mau net, va tinh ra so o nen cuoi
for (const { khoa, nhan } of [...CO_BAN_GIA, ...CO_BAN_PHU]) {
  const kq = tinhCoBan(khoa, bars, thamSo(null, khoa));
  const du = kq.duong.every((d) => d.so.length === bars.length && Number.isFinite(d.so[bars.length - 1]) && DINH_NGHIA[khoa].kieu.some((n) => n.k === d.net) && (!d.netGiam || DINH_NGHIA[khoa].kieu.some((n) => n.k === d.netGiam)));
  ok(`${khoa}: co so o nen cuoi va co mau net`, kq.duong.length > 0 && du && kieuNet(null, khoa, kq.duong[0].net).hien && !!nhanDong(khoa, null, nhan));
}
ok("du lieu 1 nen khong gay loi", [...CO_BAN_GIA, ...CO_BAN_PHU].every(({ khoa }) => tinhCoBan(khoa, bars.slice(0, 1), thamSo(null, khoa)).duong.length > 0));

if (loi) {
  console.log(`\n${loi} loi`);
  process.exit(1);
}
console.log("\nTat ca dat");

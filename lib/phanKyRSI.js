// RSI PHAN KY (2026-10-16) - ham THUAN, dung chung cho bieu do web va nghien cuu (engine/dich-vu/nghienCuuPhanKyRSI.mjs).
// Phan ky TANG (canh dao chieu bat day): hai day gia lien tiep, day sau THAP HON day truoc nhung RSI day sau CAO HON RSI day truoc, va RSI o day truoc da o vung thap.
// Phan ky GIAM (canh dinh): doi xung. Day / dinh la pivot +-k nen (nen o giua la thap nhat / cao nhat trong 2k+1 nen), chi XAC NHAN sau k nen => tin hieu o nen i2+k, KHONG nhin truoc.
// nen: [{ h, l, c }] tang dan theo thoi gian; rsiArr: mang RSI cung do dai (null khi chua du nen).
// Tra ve [{ loai: "tang" | "giam", i1, i2, j1, j2, xacNhan, gia1, gia2, rsi1, rsi2 }] (i = nen day / dinh GIA, j = nen day / dinh RSI quanh do, xem viTriRSI).
// 03/12/2026 (Hieu chi ra STB 20/11 -> 01/12: "RSI noi dinh, gia noi day"): RSI so sanh KHONG lay dung nen day / dinh GIA ma lay RSI THAP NHAT (day) /
// CAO NHAT (dinh) trong +-k nen quanh no. Nen day gia hay la nen bua / nen tang manh co bong duoi dai, dong cua cao -> RSI nen do lai cao, day RSI that nam
// o nen truoc -> neu lay RSI dung nen day gia se ra "phan ky" gia (duong noi tren khung RSI noi 2 dinh RSI). Cua so toi da i + k (= nen xac nhan), khong nhin truoc.
function viTriRSI(rsiArr, i, k, laDay) {
  let tot = null;
  for (let j = Math.max(0, i - k); j <= Math.min(rsiArr.length - 1, i + k); j++) {
    const v = rsiArr[j];
    if (v == null) continue;
    if (tot == null || (laDay ? v < rsiArr[tot] : v > rsiArr[tot])) tot = j;
  }
  return tot ?? i;
}

export function phanKyRSI(nen, rsiArr, { k = 3, toiDa = 60, toiThieu = 5, rsiDay = 40, rsiDinh = 60, chenhRSI = 2, chenhGiaPct = 0.5 } = {}) {
  const n = nen.length;
  const kq = [];
  const laDay = (i) => {
    if (i < k || i + k >= n) return false;
    for (let j = i - k; j <= i + k; j++) if (j !== i && nen[j].l < nen[i].l) return false;
    for (let j = i - k; j < i; j++) if (nen[j].l === nen[i].l) return false; // bang nhau thi lay nen dau lam day
    return true;
  };
  const laDinh = (i) => {
    if (i < k || i + k >= n) return false;
    for (let j = i - k; j <= i + k; j++) if (j !== i && nen[j].h > nen[i].h) return false;
    for (let j = i - k; j < i; j++) if (nen[j].h === nen[i].h) return false;
    return true;
  };
  let dayTruoc = null;
  let dinhTruoc = null;
  for (let i = k; i + k < n; i++) {
    if (laDay(i) && rsiArr[i] != null) {
      const t = dayTruoc;
      const j = viTriRSI(rsiArr, i, k, true);
      if (t && i - t.i >= toiThieu && i - t.i <= toiDa && j > t.j && nen[i].l < nen[t.i].l * (1 - chenhGiaPct / 100) && rsiArr[j] >= rsiArr[t.j] + chenhRSI && rsiArr[t.j] <= rsiDay) {
        kq.push({ loai: "tang", i1: t.i, i2: i, j1: t.j, j2: j, xacNhan: i + k, gia1: nen[t.i].l, gia2: nen[i].l, rsi1: rsiArr[t.j], rsi2: rsiArr[j] });
      }
      dayTruoc = { i, j };
    }
    if (laDinh(i) && rsiArr[i] != null) {
      const t = dinhTruoc;
      const j = viTriRSI(rsiArr, i, k, false);
      if (t && i - t.i >= toiThieu && i - t.i <= toiDa && j > t.j && nen[i].h > nen[t.i].h * (1 + chenhGiaPct / 100) && rsiArr[j] <= rsiArr[t.j] - chenhRSI && rsiArr[t.j] >= rsiDinh) {
        kq.push({ loai: "giam", i1: t.i, i2: i, j1: t.j, j2: j, xacNhan: i + k, gia1: nen[t.i].h, gia2: nen[i].h, rsi1: rsiArr[t.j], rsi2: rsiArr[j] });
      }
      dinhTruoc = { i, j };
    }
  }
  return kq;
}

// PHAN KY SOM (04/11/2026, MAU VANG tren bieu do): cung y tuong nhung it dieu kien hon + cho phep day / dinh CHUA XAC NHAN du k nen (day moi nhat dang hinh thanh, vd moi co 1-2 nen sau).
// Bo: RSI day truoc <= 40, RSI cao hon >= 2 diem (chi can RSI day sau cao hon day truoc, gia thap hon >= 0,1%), khoang cach toi thieu 3 nen. Chi la canh bao SOM, de bi bao sai hon ban chat (phanKyRSI).
// So voi day / dinh da xac nhan GAN NHAT truoc no. Bo cac cap da la phan ky chat (trung i1, i2). Tra ve [{ loai, i1, i2, xacNhan, choXacNhan, gia1, gia2, rsi1, rsi2 }].
export function phanKyRSISom(nen, rsiArr, { k = 2, toiDa = 60, toiThieu = 3, chenhGiaPct = 0.1 } = {}) {
  const n = nen.length;
  const chat = new Set(phanKyRSI(nen, rsiArr, { k }).map((e) => `${e.loai}|${e.i1}|${e.i2}`));
  const kq = [];
  const laDay = (i) => {
    if (i < k) return false;
    for (let j = i - k; j <= Math.min(n - 1, i + k); j++) if (j !== i && nen[j].l < nen[i].l) return false;
    for (let j = i - k; j < i; j++) if (nen[j].l === nen[i].l) return false;
    return true;
  };
  const laDinh = (i) => {
    if (i < k) return false;
    for (let j = i - k; j <= Math.min(n - 1, i + k); j++) if (j !== i && nen[j].h > nen[i].h) return false;
    for (let j = i - k; j < i; j++) if (nen[j].h === nen[i].h) return false;
    return true;
  };
  let dayTruoc = null;
  let dinhTruoc = null;
  for (let i = k; i < n; i++) {
    if (rsiArr[i] == null) continue;
    const daXacNhan = i + k < n;
    if (laDay(i)) {
      const t = dayTruoc;
      const j = viTriRSI(rsiArr, i, k, true);
      if (t && i - t.i >= toiThieu && i - t.i <= toiDa && j > t.j && nen[i].l < nen[t.i].l * (1 - chenhGiaPct / 100) && rsiArr[j] > rsiArr[t.j] && !chat.has(`tang|${t.i}|${i}`)) {
        kq.push({ loai: "tang", i1: t.i, i2: i, j1: t.j, j2: j, xacNhan: i + k, choXacNhan: !daXacNhan, gia1: nen[t.i].l, gia2: nen[i].l, rsi1: rsiArr[t.j], rsi2: rsiArr[j] });
      }
      if (daXacNhan) dayTruoc = { i, j };
    }
    if (laDinh(i)) {
      const t = dinhTruoc;
      const j = viTriRSI(rsiArr, i, k, false);
      if (t && i - t.i >= toiThieu && i - t.i <= toiDa && j > t.j && nen[i].h > nen[t.i].h * (1 + chenhGiaPct / 100) && rsiArr[j] < rsiArr[t.j] && !chat.has(`giam|${t.i}|${i}`)) {
        kq.push({ loai: "giam", i1: t.i, i2: i, j1: t.j, j2: j, xacNhan: i + k, choXacNhan: !daXacNhan, gia1: nen[t.i].h, gia2: nen[i].h, rsi1: rsiArr[t.j], rsi2: rsiArr[j] });
      }
      if (daXacNhan) dinhTruoc = { i, j };
    }
  }
  return kq;
}

// PHAN KY XA (02/12/2026, loai thu 3): hai day KHONG LIEN KE. Hieu chi ra ACB: day 09/10 (gia 20,15, RSI 26,4) -> day 26/11 (gia 19,35, RSI 32,0) la phan ky ro, nhung giua co day 02/11 (RSI 37,2) lam dut chuoi
// "so day sat truoc" cua phanKyRSI / phanKyRSISom. Day: so moi day pivot da xac nhan voi MOI day pivot truoc no trong khoang [toiThieu, toiDa] nen; cap hop le khi
//   - gia day sau thap hon day truoc >= chenhGiaPct %, va la day THAP NHAT tu day truoc toi gio (khong nen nao o giua thung xuong), RSI day sau >= RSI day truoc + chenhRSI, RSI day truoc <= rsiDay (doi xung cho phan ky giam).
// Moi day sau chi lay 1 cap (cap co RSI lech lon nhat), bo cac day da la phan ky chat / som cung chieu, cach nhau >= cachNhau nen. Tra ve [{ loai, i1, i2, xacNhan, gia1, gia2, rsi1, rsi2 }].
export function phanKyRSIXa(nen, rsiArr, { k = 2, toiDa = 60, toiThieu = 15, rsiDay = 40, rsiDinh = 60, chenhRSI = 3, chenhGiaPct = 2, cachNhau = 10 } = {}) {
  const n = nen.length;
  const daCo = new Set();
  for (const e of phanKyRSI(nen, rsiArr, { k })) daCo.add(`${e.loai}|${e.i2}`);
  for (const e of phanKyRSISom(nen, rsiArr, { k })) daCo.add(`${e.loai}|${e.i2}`);
  const laDay = (i) => {
    if (i < k || i + k >= n) return false;
    for (let j = i - k; j <= i + k; j++) if (j !== i && nen[j].l < nen[i].l) return false;
    for (let j = i - k; j < i; j++) if (nen[j].l === nen[i].l) return false;
    return true;
  };
  const laDinh = (i) => {
    if (i < k || i + k >= n) return false;
    for (let j = i - k; j <= i + k; j++) if (j !== i && nen[j].h > nen[i].h) return false;
    for (let j = i - k; j < i; j++) if (nen[j].h === nen[i].h) return false;
    return true;
  };
  const days = [];
  const dinhs = [];
  const kq = [];
  let cuoiTang = -1e9;
  let cuoiGiam = -1e9;
  for (let i = k; i + k < n; i++) {
    if (rsiArr[i] == null) continue;
    if (laDay(i)) {
      let tot = null;
      const jR = viTriRSI(rsiArr, i, k, true);
      if (!daCo.has(`tang|${i}`) && i - cuoiTang >= cachNhau) {
        for (let a = days.length - 1; a >= 0; a--) {
          const { i: i1, j: j1 } = days[a];
          if (i - i1 > toiDa) break;
          if (i - i1 < toiThieu || !(jR > j1)) continue;
          if (!(nen[i].l < nen[i1].l * (1 - chenhGiaPct / 100)) || !(rsiArr[jR] >= rsiArr[j1] + chenhRSI) || !(rsiArr[j1] <= rsiDay)) continue;
          let gua = true;
          for (let j = i1; j < i; j++) if (nen[j].l <= nen[i].l) { gua = false; break; }
          if (!gua) continue;
          if (tot == null || rsiArr[j1] < rsiArr[tot.j]) tot = days[a];
        }
      }
      if (tot != null) {
        kq.push({ loai: "tang", i1: tot.i, i2: i, j1: tot.j, j2: jR, xacNhan: i + k, gia1: nen[tot.i].l, gia2: nen[i].l, rsi1: rsiArr[tot.j], rsi2: rsiArr[jR] });
        cuoiTang = i;
      }
      days.push({ i, j: jR });
    }
    if (laDinh(i)) {
      let tot = null;
      const jR = viTriRSI(rsiArr, i, k, false);
      if (!daCo.has(`giam|${i}`) && i - cuoiGiam >= cachNhau) {
        for (let a = dinhs.length - 1; a >= 0; a--) {
          const { i: i1, j: j1 } = dinhs[a];
          if (i - i1 > toiDa) break;
          if (i - i1 < toiThieu || !(jR > j1)) continue;
          if (!(nen[i].h > nen[i1].h * (1 + chenhGiaPct / 100)) || !(rsiArr[jR] <= rsiArr[j1] - chenhRSI) || !(rsiArr[j1] >= rsiDinh)) continue;
          let gua = true;
          for (let j = i1; j < i; j++) if (nen[j].h >= nen[i].h) { gua = false; break; }
          if (!gua) continue;
          if (tot == null || rsiArr[j1] > rsiArr[tot.j]) tot = dinhs[a];
        }
      }
      if (tot != null) {
        kq.push({ loai: "giam", i1: tot.i, i2: i, j1: tot.j, j2: jR, xacNhan: i + k, gia1: nen[tot.i].h, gia2: nen[i].h, rsi1: rsiArr[tot.j], rsi2: rsiArr[jR] });
        cuoiGiam = i;
      }
      dinhs.push({ i, j: jR });
    }
  }
  return kq;
}

// Gop nen ngay thanh nen tuan (tuan ISO, thu hai la dau tuan): { t: ngay cuoi tuan, o, h, l, c, v }.
export function gopNenTuan(nenNgay) {
  const kq = [];
  let khoa = null;
  for (const b of nenNgay) {
    const d = new Date(b.t + "T00:00:00Z");
    const thu = (d.getUTCDay() + 6) % 7; // 0 = thu hai
    const dauTuan = new Date(d.getTime() - thu * 86400000).toISOString().slice(0, 10);
    if (dauTuan !== khoa) {
      kq.push({ t: b.t, o: b.o, h: b.h, l: b.l, c: b.c, v: b.v || 0 });
      khoa = dauTuan;
    } else {
      const w = kq[kq.length - 1];
      w.t = b.t;
      w.h = Math.max(w.h, b.h);
      w.l = Math.min(w.l, b.l);
      w.c = b.c;
      w.v += b.v || 0;
    }
  }
  return kq;
}

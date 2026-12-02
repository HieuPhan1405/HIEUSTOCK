// Test tay cho lib/phanKyRSI.js. Chay: node engine/test/phanKyRSI.test.mjs
import { phanKyRSI, phanKyRSISom, phanKyRSIXa, gopNenTuan } from "../../lib/phanKyRSI.js";

let loi = 0;
const ok = (ten, dk, them = "") => {
  if (!dk) {
    loi++;
    console.log("SAI:", ten, them);
  } else console.log("ok:", ten);
};

// Phan ky TANG: day 1 (i=5, gia 10, RSI 25), day 2 (i=15, gia 9, RSI 32)
const nen = [];
const rsiArr = [];
for (let i = 0; i < 25; i++) {
  let l = 12, rs = 50;
  if (i === 5) { l = 10; rs = 25; }
  else if (i === 15) { l = 9; rs = 32; }
  nen.push({ h: l + 1, l, c: l + 0.5 });
  rsiArr.push(rs);
}
const ev = phanKyRSI(nen, rsiArr, { k: 3 });
const tang = ev.filter((e) => e.loai === "tang");
ok("phat hien 1 phan ky tang", tang.length === 1, JSON.stringify(ev));
ok("day 1 = nen 5, day 2 = nen 15, xac nhan sau k = 3 nen", tang[0] && tang[0].i1 === 5 && tang[0].i2 === 15 && tang[0].xacNhan === 18);

// RSI khong cao hon -> khong co phan ky
const rsi2 = rsiArr.map((v, i) => (i === 15 ? 24 : v));
ok("RSI day sau thap hon -> khong phan ky tang", phanKyRSI(nen, rsi2, { k: 3 }).filter((e) => e.loai === "tang").length === 0);

// RSI day truoc cao hon nguong (rsiDay 40) -> khong tinh
const rsi3 = rsiArr.map((v, i) => (i === 5 ? 45 : i === 15 ? 50 : v));
ok("RSI day truoc > 40 -> khong tinh", phanKyRSI(nen, rsi3, { k: 3 }).filter((e) => e.loai === "tang").length === 0);

// PHAN KY SOM: RSI day sau cao hon day truoc chi 0,3 diem (khong du 2 diem) -> khong phai phan ky chat, nhung la phan ky som da xac nhan
const rsiYeu = rsiArr.map((v, i) => (i === 15 ? 25.3 : v));
ok("RSI cao hon 0,3 -> khong phan ky chat", phanKyRSI(nen, rsiYeu, { k: 3 }).filter((e) => e.loai === "tang").length === 0);
const somYeu = phanKyRSISom(nen, rsiYeu, { k: 3 }).filter((e) => e.loai === "tang");
ok("... nhung co phan ky SOM (i1=5, i2=15, da xac nhan)", somYeu.length === 1 && somYeu[0].i1 === 5 && somYeu[0].i2 === 15 && somYeu[0].choXacNhan === false, JSON.stringify(somYeu));
ok("phan ky chat khong bi lap trong danh sach som", phanKyRSISom(nen, rsiArr, { k: 3 }).filter((e) => e.loai === "tang").length === 0);
// day moi nhat CHUA xac nhan: nen 15 la day nhung chi moi co 2 nen sau (cat nen con 18 nen), k = 3
const nenCho = nen.slice(0, 18);
const rsiCho = rsiArr.slice(0, 18);
ok("day moi nhat chua du k nen -> khong phan ky chat", phanKyRSI(nenCho, rsiCho, { k: 3 }).filter((e) => e.loai === "tang").length === 0);
const somCho = phanKyRSISom(nenCho, rsiCho, { k: 3 }).filter((e) => e.loai === "tang");
ok("... nhung co phan ky SOM dang cho xac nhan", somCho.length === 1 && somCho[0].i2 === 15 && somCho[0].choXacNhan === true, JSON.stringify(somCho));


// PHAN KY XA (02/12/2026): ca ACB — day 1 (i=10, gia 20,15, RSI 26) -> day nho giua (i=30, gia 20,05, RSI 37) -> day 2 (i=45, gia 19,35, RSI 32).
// So voi day SAT TRUOC (i=30) thi RSI thap hon -> chat / som khong bat; so voi day 1 (cach 35 nen) la phan ky xa.
const nenXa = [], rsiXa = [];
for (let i = 0; i < 60; i++) {
  let l = 21, rs = 50;
  if (i === 10) { l = 20.15; rs = 26; }
  else if (i === 30) { l = 20.05; rs = 37; }
  else if (i === 45) { l = 19.35; rs = 32; }
  nenXa.push({ h: l + 0.4, l, c: l + 0.2 });
  rsiXa.push(rs);
}
const xa = phanKyRSIXa(nenXa, rsiXa, { k: 2 }).filter((e) => e.loai === "tang");
ok("phan ky xa: bat duoc cap day 10 -> day 45 (cach 35 nen)", xa.length === 1 && xa[0].i1 === 10 && xa[0].i2 === 45 && xa[0].xacNhan === 47, JSON.stringify(xa));
ok("... trong khi phan ky chat khong bat (day sat truoc co RSI cao hon)", phanKyRSI(nenXa, rsiXa, { k: 2 }).filter((e) => e.loai === "tang").length === 0);
ok("... va phan ky som cung khong bat", phanKyRSISom(nenXa, rsiXa, { k: 2 }).filter((e) => e.loai === "tang" && e.i2 === 45).length === 0);
// co nen o giua thung xuong duoi day 2 -> day 2 khong con la day thap nhat tu day 1 -> khong tinh
const nenThung = nenXa.map((b, i) => (i === 38 ? { h: 19.5, l: 19.0, c: 19.2 } : b));
const rsiThung = rsiXa.map((v, i) => (i === 38 ? 20 : v));
ok("nen giua thung xuong duoi day 2 -> khong phan ky xa 10 -> 45", phanKyRSIXa(nenThung, rsiThung, { k: 2 }).filter((e) => e.loai === "tang" && e.i1 === 10 && e.i2 === 45).length === 0);
// gia chenh qua it (< 2%) -> khong tinh
const nenIt = nenXa.map((b, i) => (i === 45 ? { h: 20.4, l: 20.0, c: 20.2 } : b));
ok("gia chenh < 2% -> khong phan ky xa", phanKyRSIXa(nenIt, rsiXa, { k: 2 }).filter((e) => e.loai === "tang").length === 0);
// RSI chenh < 3 diem -> khong tinh
const rsiIt = rsiXa.map((v, i) => (i === 45 ? 28 : v));
ok("RSI chenh < 3 diem -> khong phan ky xa", phanKyRSIXa(nenXa, rsiIt, { k: 2 }).filter((e) => e.loai === "tang").length === 0);
// cach nhau < 15 nen -> khong tinh (2 day cach 10 nen)
const nenGan = [], rsiGan = [];
for (let i = 0; i < 40; i++) {
  let l = 21, rs = 50;
  if (i === 10) { l = 20.15; rs = 26; }
  else if (i === 20) { l = 19.35; rs = 32; }
  nenGan.push({ h: l + 0.4, l, c: l + 0.2 });
  rsiGan.push(rs);
}
ok("hai day cach 10 nen (< 15) -> khong phan ky xa", phanKyRSIXa(nenGan, rsiGan, { k: 2 }).filter((e) => e.loai === "tang").length === 0);
// day 2 da la phan ky chat (hai day lien ke) -> khong lap lai o loai xa
ok("cap lien ke da la phan ky chat -> khong lap o loai xa", phanKyRSIXa(nen, rsiArr, { k: 3 }).filter((e) => e.loai === "tang").length === 0);
// Doi xung: phan ky GIAM xa — dinh 1 (i=10, 22, RSI 78) -> dinh nho giua (i=30, 21.5, RSI 65) -> dinh 2 (i=45, 23, RSI 70)
const nenDinh = [], rsiDinh = [];
for (let i = 0; i < 60; i++) {
  let h = 20, rs = 50;
  if (i === 10) { h = 22; rs = 78; }
  else if (i === 30) { h = 21.9; rs = 65; }
  else if (i === 45) { h = 23; rs = 70; }
  nenDinh.push({ h, l: h - 0.4, c: h - 0.2 });
  rsiDinh.push(rs);
}
const xaG = phanKyRSIXa(nenDinh, rsiDinh, { k: 2 }).filter((e) => e.loai === "giam");
ok("phan ky xa GIAM: dinh 10 -> dinh 45", xaG.length === 1 && xaG[0].i1 === 10 && xaG[0].i2 === 45, JSON.stringify(xaG));

// 03/12/2026 - ca STB 20/11 -> 01/12: day gia o NEN BUA (bong duoi dai, dong cua cao) nen RSI dung nen day gia CAO, day RSI that o nen TRUOC.
// Day 1: nen 9 RSI 50 (day RSI), nen 10 (day gia, l 68,2) RSI 55,8. Day 2: nen 19 RSI 47,9 (day RSI), nen 20 (day gia, l 67,6) RSI 57,7.
// Cu: so RSI dung nen day gia (55,8 -> 57,7) => bao phan ky tang SAI. Moi: so day RSI quanh day gia (50 -> 47,9, RSI cung thap hon) => khong phan ky.
{
  const nenB = [], rsiB = [];
  for (let i = 0; i < 26; i++) {
    let l = 69.5, rs = 52;
    if (i === 9) { l = 69; rs = 50; }
    else if (i === 10) { l = 68.2; rs = 55.8; }
    else if (i === 19) { l = 68.5; rs = 47.9; }
    else if (i === 20) { l = 67.6; rs = 57.7; }
    nenB.push({ h: l + 1.5, l, c: l + 1 });
    rsiB.push(rs);
  }
  ok("nen bua: KHONG bao phan ky som tang (day RSI that thap hon)", phanKyRSISom(nenB, rsiB, { k: 2 }).filter((e) => e.loai === "tang").length === 0, JSON.stringify(phanKyRSISom(nenB, rsiB, { k: 2 })));
  // Doi lai: day RSI thu 2 cao hon (52,5) -> co phan ky, va duong RSI noi dung 2 day RSI (nen 9 -> nen 19), duong gia noi 2 day gia (10 -> 20)
  const rsiB2 = rsiB.map((v, i) => (i === 19 ? 51 : v));
  const sB = phanKyRSISom(nenB, rsiB2, { k: 2 }).filter((e) => e.loai === "tang");
  ok("... day RSI 2 cao hon -> co phan ky, gia noi 10 -> 20, RSI noi 9 -> 19 (50 -> 51)", sB.length === 1 && sB[0].i1 === 10 && sB[0].i2 === 20 && sB[0].j1 === 9 && sB[0].j2 === 19 && sB[0].rsi1 === 50 && sB[0].rsi2 === 51, JSON.stringify(sB));
}

// Gop tuan: 2026-10-12 (thu hai) .. 2026-10-16 (thu sau) la 1 tuan; 2026-10-19 la tuan sau
const w = gopNenTuan([
  { t: "2026-10-12", o: 1, h: 3, l: 1, c: 2, v: 10 },
  { t: "2026-10-16", o: 2, h: 5, l: 2, c: 4, v: 20 },
  { t: "2026-10-19", o: 4, h: 6, l: 3, c: 5, v: 5 },
]);
ok("gop tuan: 2 tuan", w.length === 2);
ok("tuan 1: o=1 h=5 l=1 c=4 v=30, t = cuoi tuan", w[0].o === 1 && w[0].h === 5 && w[0].l === 1 && w[0].c === 4 && w[0].v === 30 && w[0].t === "2026-10-16");

console.log(loi ? `${loi} LOI` : "TAT CA DUNG");
process.exit(loi ? 1 : 0);

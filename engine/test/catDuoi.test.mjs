// Test tay: node engine/test/catDuoi.test.mjs
import { tinhCatDuoi, muaOVungCao, CAT_DUOI_PCT } from "../../lib/catDuoi.js";

let loi = 0;
const dat = (ten, dk) => {
  if (dk) console.log("ok:", ten);
  else { console.log("SAI:", ten); loi++; }
};
const gan = (a, b) => Math.abs(a - b) < 1e-9;
// nen [mo, cao, thap, dong]
const tao = (ds) => ds.map(([o, h, l, c], i) => ({ t: `n${i}`, o, h, l, c }));

dat("muc cat duoi la 15%", CAT_DUOI_PCT === 15);

// mua o nen 0; vao nen 1; dinh 24 -> 20,4; dinh 30 -> 25,5
const tang = tao([[20, 20, 20, 20], [20, 21, 19.8, 21], [21, 24, 21, 24], [24, 26, 23, 26], [26, 30, 26, 30], [30, 30, 27, 28], [28, 28, 25, 25.2]]);
const a = tinhCatDuoi(tang, 0, { catLo: 18, giaMua: 20 });
dat("nen dau chi co cat lo cua he", gan(a.diem[0].v, 18));
dat("dinh 21 (x0,85 = 17,85) chua cao hon cat lo 18", gan(a.diem[1].v, 18));
dat("dinh 24 -> 20,4", gan(a.diem[2].v, 24 * 0.85));
dat("dinh 30 -> 25,5 (dung dinh CAC NEN TRUOC)", gan(a.diem[3].v, 26 * 0.85) && gan(a.diem[4].v, 30 * 0.85));
dat("cham 25,5 -> ban o muc do", a.ban && a.ban.i === 6 && gan(a.ban.gia, 25.5) && a.mucToi === null);
dat("duong chi di len", a.diem.every((p, i) => i === 0 || p.v >= a.diem[i - 1].v));

// mo cua thung duoi muc -> ban o gia mo cua
const gap = tinhCatDuoi(tao([[20, 20, 20, 20], [20, 30, 20, 30], [30, 30, 29, 30], [24, 24, 23, 23]]), 0, { catLo: 18, giaMua: 20 });
dat("mo cua duoi muc -> ban o gia mo cua", gap.ban.i === 3 && gan(gap.ban.gia, 24));

// hang chua ve: thung cat lo o 2 nen dau -> ban o mo cua nen thu 3
const som = tinhCatDuoi(tao([[20, 20, 20, 20], [20, 20, 17, 17.5], [17.5, 18, 17, 17.8], [16, 19, 16, 19]]), 0, { catLo: 18, giaMua: 20 });
dat("thung khi hang chua ve -> ban o mo cua phien ban duoc", som.ban.i === 3 && gan(som.ban.gia, 16));
const cho = tinhCatDuoi(tao([[20, 20, 20, 20], [20, 20, 17, 17.5]]), 0, { catLo: 18, giaMua: 20 });
dat("chua den phien ban duoc -> bao cho ban", cho.ban === null && cho.choBanSom === true);

// chua cham: muc cho phien ke tiep tinh ca dinh cua nen cuoi
const giu = tinhCatDuoi(tao([[20, 20, 20, 20], [20, 22, 20, 22], [22, 24, 22, 24], [24, 28, 24, 27]]), 0, { catLo: 18, giaMua: 20 });
dat("muc phien toi = dinh ke ca nen cuoi x 0,85", giu.ban === null && gan(giu.mucToi, 28 * 0.85));
dat("vua mua (chua co nen sau) -> muc phien toi = cat lo", gan(tinhCatDuoi(tao([[20, 20, 20, 20]]), 0, { catLo: 18, giaMua: 20 }).mucToi, 18));

// da cham TP2 -> khong ban duoi gia mua
const hv = tinhCatDuoi(tao([[20, 20, 20, 20], [20, 23, 20, 23], [23, 23, 22, 22], [22, 22, 21, 21]]), 0, { catLo: 18, giaMua: 20, tp2: 22.5 });
dat("sau khi cham TP2 muc ban khong thap hon gia mua", gan(hv.diem[2].v, 20) && hv.ban === null);

dat("dau vao sai -> null", tinhCatDuoi([], 0, { catLo: 1 }) === null && tinhCatDuoi(tang, -1, { catLo: 18 }) === null && tinhCatDuoi(tang, 0, {}) === null);

dat("noi dung muc dang do cai gi", a.theo === null && giu.theo === "duoi" && hv.theo === "hoaVon" && tinhCatDuoi(tao([[20, 20, 20, 20]]), 0, { catLo: 18, giaMua: 20 }).theo === "catLo" && giu.dinh === 28);

// muaOVungCao
const day = (cuoi) => tao(Array.from({ length: 120 }, (_, i) => (i === 119 ? [cuoi, cuoi, cuoi, cuoi] : [15, 20, 10, 15])));
dat("dong cua 19 trong bien 10-20 -> vung cao", muaOVungCao(day(19), 119) === true);
dat("dong cua 14 -> khong", muaOVungCao(day(14), 119) === false);
dat("chua du 120 nen -> null", muaOVungCao(day(19), 50) === null);

console.log(loi === 0 ? "TAT CA DAT" : `${loi} loi`);
process.exit(loi ? 1 : 0);

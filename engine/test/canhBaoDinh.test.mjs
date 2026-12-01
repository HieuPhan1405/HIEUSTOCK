// Test tay cho lib/canhBaoDinh.js (nhan "Dinh" tren bieu do gia): phien tang + KL > 2x + bien do > 1,5x khi gia da cao hon day 252 phien >= 50%.
// Chay: node engine/test/canhBaoDinh.test.mjs
import { suKienCanhBaoDinh } from "../../lib/canhBaoDinh.js";

let loi = 0;
const ok = (ten, dk, them = "") => {
  if (!dk) {
    loi++;
    console.log("SAI:", ten, them);
  } else console.log("ok:", ten);
};
const ngay = (i) => new Date(Date.UTC(2024, 0, 1 + i)).toISOString().slice(0, 10);

// 300 phien: 252 phien dau di ngang quanh 10 (day ~9,9), 48 phien sau tang deu len ~16 (cao hon day ~60%), KL 2 trieu/phien (GTGD ~20-30 ty), bien do 0,2.
function sinhNen(giaCuoi = 16) {
  const nen = [];
  for (let i = 0; i < 300; i++) {
    const gia = i < 252 ? 10 : 10 + ((i - 251) / 48) * (giaCuoi - 10);
    nen.push({ t: ngay(i), o: gia - 0.05, h: gia + 0.1, l: gia - 0.1, c: gia, v: 2_000_000 });
  }
  return nen;
}
// Phien bung no: gia dong cua nhich len nhe, bien do dung bang `bienDo` (nen thuong rong 0,2), KL nhan `heSoKl`.
const bungNo = (b, heSoKl = 4, bienDo = 1) => ({ ...b, c: b.c + 0.05, h: b.c + 0.05 + bienDo / 2, l: b.c + 0.05 - bienDo / 2, v: b.v * heSoKl });

{
  const nen = sinhNen();
  ok("khong co phien bung no -> khong co su kien", suKienCanhBaoDinh(nen).length === 0);
  nen[290] = bungNo(nen[290]);
  const kq = suKienCanhBaoDinh(nen);
  ok("1 phien bung no khi da tang >= 50% -> 1 su kien dung ngay", kq.length === 1 && kq[0].t === ngay(290), JSON.stringify(kq));
  ok("so lieu di kem: tang >= 50%, KL > 2x, bien do > 1,5x", kq[0] && kq[0].tang >= 50 && kq[0].kl > 2 && kq[0].bienDo > 1.5, JSON.stringify(kq[0]));
}
{
  const nen = sinhNen(20); // tang nhanh hon: tu nen 275 tro di da cao hon day 252 phien >= 50%
  nen[280] = bungNo(nen[280]);
  nen[284] = bungNo(nen[284]);
  ok("2 phien bung no cach nhau 4 nen -> chi 1 su kien (cach nhau >= 10 nen)", suKienCanhBaoDinh(nen).length === 1 && suKienCanhBaoDinh(nen)[0].t === ngay(280));
  nen[290] = bungNo(nen[290]);
  ok("phien thu 3 cach 10 nen tro len -> them 1 su kien", suKienCanhBaoDinh(nen).length === 2);
}
{
  const nen = sinhNen();
  nen[290] = bungNo(nen[290], 1.8);
  ok("KL chi 1,8x TB -> khong bao", suKienCanhBaoDinh(nen).length === 0);
  const nen2 = sinhNen();
  nen2[290] = bungNo(nen2[290], 4, 0.25);
  ok("bien do khong dot bien -> khong bao", suKienCanhBaoDinh(nen2).length === 0);
  const nen3 = sinhNen();
  nen3[290] = { ...bungNo(nen3[290]), c: nen3[289].c - 0.05 };
  ok("phien GIAM (dong cua thap hon hom truoc) -> khong bao", suKienCanhBaoDinh(nen3).length === 0);
}
{
  // gia moi tang ~30% so voi day 252 phien (khong du 50%) -> chua nong
  const nen = sinhNen(13.5);
  nen[290] = bungNo(nen[290]);
  ok("moi tang < 50% so voi day 252 phien -> khong bao", suKienCanhBaoDinh(nen).length === 0, JSON.stringify(suKienCanhBaoDinh(nen)));
}
{
  const nen = sinhNen().map((b) => ({ ...b, v: 20_000 })); // GTGD ~0,2-0,3 ty
  nen[290] = bungNo(nen[290]);
  ok("GTGD TB20 < 3 ty -> khong bao", suKienCanhBaoDinh(nen).length === 0);
}
ok("it hon 260 nen -> khong bao, khong loi", suKienCanhBaoDinh(sinhNen().slice(0, 200)).length === 0 && suKienCanhBaoDinh(null).length === 0 && suKienCanhBaoDinh([]).length === 0);

console.log(loi === 0 ? "TAT CA DAT" : `${loi} LOI`);
process.exit(loi === 0 ? 0 : 1);

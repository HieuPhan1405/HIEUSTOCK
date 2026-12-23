// BANG MUC NGAU NHIEN cho So kich ban (23/12/2026): mua o gia dong cua bat ky, ti le cham DICH (gia cao nhat >= gia x (1+u)) TRUOC khi DONG CUA duoi
// muc sai (gia x (1-d)), trong toi da 250 phien. Lay moi 10 phien cua ~390 ma, GTGD >= 1 ty. Ket qua chep vao lib/kichBanThuan.js (BANG_NGAU_NHIEN).
// Chay: node engine/dich-vu/nghienCuuMucNgauNhien.mjs
import fs from "node:fs";

const U = [0.05, 0.1, 0.15, 0.2, 0.3, 0.5];
const D = [0.03, 0.05, 0.08, 0.12, 0.2];
const nenDai = JSON.parse(fs.readFileSync(new URL("../output/nen_dai.json", import.meta.url)));
const dem = U.map(() => D.map(() => ({ dich: 0, sai: 0 })));
let soDiem = 0;
for (const [ma, b] of Object.entries(nenDai)) {
  if (ma === "VNINDEX" || b.length < 300) continue;
  for (let t = 20; t < b.length - 1; t += 10) {
    let gt = 0;
    for (let i = t - 20; i < t; i++) gt += b[i].c * b[i].v;
    if (gt / 20 < 1e6) continue;
    soDiem++;
    const c = b[t].c;
    U.forEach((u, x) =>
      D.forEach((d, y) => {
        for (let i = t + 1; i < Math.min(b.length, t + 251); i++) {
          if (b[i].c < c * (1 - d)) return void dem[x][y].sai++;
          if (b[i].h >= c * (1 + u)) return void dem[x][y].dich++;
        }
      })
    );
  }
}
console.log("so diem mua:", soDiem);
console.log("U (dich):", U.join(", "), "| D (muc sai):", D.join(", "));
console.log(JSON.stringify(dem.map((h) => h.map((o) => Math.round((o.dich / (o.dich + o.sai)) * 100)))));

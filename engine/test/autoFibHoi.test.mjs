// Chay: node engine/test/autoFibHoi.test.mjs
// Auto Fib Retracement (lib/autoFib.js autoFibHoi): dinh - day xen ke, cong thuc muc, va chi DAU MUT MOI NHAT duoc doi khi co them nen.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { autoFibHoi, autoFibExt, timPivot, zigzagDoLech, MUC_FIB_MAC_DINH } from "../../lib/autoFib.js";

const MAU = JSON.parse(readFileSync(new URL("./fixtures/hopKhoiLuongLon.json", import.meta.url), "utf8"));
let soNhip = 0;
for (const [ma, m] of Object.entries(MAU)) {
  const h = m.nen.map((r) => r[1]), l = m.nen.map((r) => r[2]), c = m.nen.map((r) => r[3]);
  const n = c.length;
  const pv = zigzagDoLech(h, l, c);
  assert.ok(pv.length >= 10, `${ma}: qua it pivot (${pv.length})`);
  pv.forEach((p, k) => {
    assert.equal(p.v, p.t === "H" ? h[p.i] : l[p.i], `${ma} gia pivot ${k}`);
    assert.ok(p.conf - p.i === 5, `${ma} pivot ${k} chi biet sau 5 nen`);
    if (k) {
      assert.notEqual(p.t, pv[k - 1].t, `${ma} pivot ${k} phai xen ke`);
      assert.ok(p.t === "H" ? p.v > pv[k - 1].v : p.v < pv[k - 1].v, `${ma} pivot ${k} nguoc chieu`);
    }
  });
  soNhip += pv.length - 1;

  const r = autoFibHoi(h, l, c);
  assert.deepEqual(r.muc.map((x) => x.m), MUC_FIB_MAC_DINH);
  const gia = (muc) => r.muc.find((x) => x.m === muc).gia;
  assert.ok(Math.abs(gia(0) - r.B.v) < 1e-9, `${ma} muc 0 o dau mut moi nhat`);
  assert.ok(Math.abs(gia(1) - r.A.v) < 1e-9, `${ma} muc 1 o pivot truoc`);
  assert.ok(Math.abs(gia(0.5) - (r.A.v + r.B.v) / 2) < 1e-9);
  assert.equal(r.huong, r.B.v > r.A.v ? 1 : -1);

  // them nen khong duoc sua cac pivot cu (tru dau mut cuoi cua luc do)
  for (const cat of [n - 400, n - 150, n - 31, n - 3]) {
    const truoc = zigzagDoLech(h.slice(0, cat), l.slice(0, cat), c.slice(0, cat));
    assert.deepEqual(truoc.slice(0, -1), pv.slice(0, truoc.length - 1), `${ma} pivot cu bi sua o ${cat}`);
  }
}
assert.equal(autoFibHoi([1, 2], [1, 2], [1, 2]), null);
console.log(`OK autoFibHoi: ${soNhip} nhip tren ${Object.keys(MAU).length} ma, pivot cu khong bi sua`);

// AUTO FIB EXTENSION "song lon" (locSong, 04/12/2026): A-B-C la 3 pivot LIEN TIEP cua zigzagDoLech, C hoi 0,236-1 cua AB; "song nho" giu nguyen nhu cu (timPivot).
const khop = (pivs, r) => {
  const k = pivs.findIndex((p) => p.i === r.C.i);
  return k >= 2 && pivs[k - 1].i === r.B.i && pivs[k - 2].i === r.A.i;
};
let soLon = 0, soKhac = 0;
for (const [ma, m] of Object.entries(MAU)) {
  const h = m.nen.map((r) => r[1]), l = m.nen.map((r) => r[2]), c = m.nen.map((r) => r[3]);
  const nho = autoFibExt(h, l, { depth: 10 });
  assert.deepEqual(autoFibExt(h, l, { depth: 10, close: c, locSong: false }), nho, `${ma} song nho phai nhu cu`);
  assert.deepEqual(autoFibExt(h, l, { depth: 10, locSong: true }), nho, `${ma} thieu gia dong cua -> song nho`);
  assert.ok(khop(timPivot(h, l, 10), nho), `${ma} song nho: A-B-C la pivot lien tiep`);
  const lon = autoFibExt(h, l, { depth: 10, close: c, locSong: true });
  if (!lon) continue;
  soLon++;
  assert.ok(khop(zigzagDoLech(h, l, c), lon), `${ma} song lon: A-B-C la pivot zigzag lien tiep`);
  const hoi = lon.huong === 1 ? (lon.B.v - lon.C.v) / lon.doAB : (lon.C.v - lon.B.v) / lon.doAB;
  assert.ok(hoi >= 0.236 - 1e-9 && hoi <= 1 + 1e-9, `${ma} song lon: C hoi ${hoi}`);
  assert.ok(Math.abs(lon.muc.find((x) => x.m === 1).gia - (lon.C.v + lon.huong * lon.doAB)) < 1e-9);
  assert.ok(lon.doAB >= nho.doAB || lon.C.i !== nho.C.i, `${ma} song lon khong nho hon song nho cung diem`);
  if (lon.C.i !== nho.C.i || lon.A.i !== nho.A.i) soKhac++;
}
assert.ok(soLon > 0, "song lon phai ve duoc it nhat 1 ma");
console.log(`OK autoFibExt song lon: ${soLon} ma, ${soKhac} ma chon dinh / day khac song nho`);

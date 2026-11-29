// Chay: node engine/test/hopKhoiLuongLon.test.mjs
// So lib/hopKhoiLuongLon.js voi ban Python da kiem dinh (fixtures tao boi engine/dich-vu/taoMauHopKL.py) va kiem tra KHONG VE LAI khi them nen.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { hopKhoiLuongLon } from "../../lib/hopKhoiLuongLon.js";

const MAU = JSON.parse(readFileSync(new URL("./fixtures/hopKhoiLuongLon.json", import.meta.url), "utf8"));
// ten tin hieu: Python (theo ma goc) -> JS
const TEN = { SH: "htGiu", RH: "kcGiu", BR: "phaKC", RaS: "kcThanhHT", BS: "phaHT", SaR: "htThanhKC" };
let soPhep = 0, soHop = 0;
for (const [ma, m] of Object.entries(MAU)) {
  const cot = (k) => m.nen.map((r) => r[k]);
  const [h, l, c, v] = [cot(1), cot(2), cot(3), cot(4)];
  const n = c.length;
  const r = hopKhoiLuongLon(h, l, c, v);
  soHop += r.hop.length;
  ["ht", "htDay", "kc", "kcDinh"].forEach((ten, k) => {
    for (let i = 0; i < n; i++) {
      const a = r.muc[ten][i], b = m.muc[i][k];
      if (a == null || b == null) assert.equal(a ?? null, b ?? null, `${ma} ${ten} tai ${i}`);
      else assert.ok(Math.abs(a - b) < 1e-4, `${ma} ${ten} tai ${i}: JS ${a} khac Python ${b}`);
      soPhep++;
    }
  });
  for (const [py, js] of Object.entries(TEN)) {
    assert.deepEqual(r.tinHieu.filter((t) => t.loai === js).map((t) => t.i), m.tin[py], `${ma} tin hieu ${js}`);
    soPhep += m.tin[py].length;
  }
  // hop: chi bat dau tu nen xac nhan (20 nen sau dinh/day), khoi luong tai dinh/day >= 1,5 lan
  for (const z of r.hop) {
    assert.equal(z.x0 - z.xGoc, 20, `${ma} hop ve lui`);
    assert.ok(z.tiLeKL >= 1.5, `${ma} hop khong qua loc khoi luong`);
    assert.equal(z.gia, c[z.xGoc]);
    assert.ok(z.loai === "ht" ? z.giaKia < z.gia : z.giaKia > z.gia, `${ma} mep hop`);
  }
  // KHONG VE LAI
  for (const cat of [n - 300, n - 57, n - 3]) {
    const p = hopKhoiLuongLon(h.slice(0, cat), l.slice(0, cat), c.slice(0, cat), v.slice(0, cat));
    assert.deepEqual(p.tinHieu, r.tinHieu.filter((t) => t.i < cat), `${ma} tin hieu ve lai o ${cat}`);
    assert.deepEqual(p.hop.map((z) => [z.loai, z.x0, z.gia, z.giaKia]), r.hop.filter((z) => z.x0 < cat).map((z) => [z.loai, z.x0, z.gia, z.giaKia]), `${ma} hop ve lai o ${cat}`);
  }
}
assert.equal(hopKhoiLuongLon([1, 2], [1, 2], [1, 2], [1, 1]), null);
assert.ok(soHop > 10);
console.log(`OK hopKhoiLuongLon: ${soPhep} phep so khop ban Python, ${soHop} hop, khong ve lai`);

// Test chi so "tru" (lib/chiSoNhom.js ghepChiSoTru). Chay: node engine/test/chiSoTru.test.mjs
import assert from "node:assert/strict";
import { ghepChiSoTru } from "../../lib/chiSoNhom.js";

const b = (t, c, v = 100) => ({ t, o: c, h: c, l: c, c, v });
const ngay = ["2024-12-30", "2024-12-31", "2025-01-02", "2025-01-03", "2025-01-06"];
// ca san = 1 ma lon (ty trong 0,2) + phan con lai; chi so = 0,2 x ma lon + 0,8 x phan con lai (theo ty trong phien truoc)
const lon = [10, 10, 11, 11, 11], conLai = [1000, 1000, 1000, 1010, 1010];
const goc = [1000, 1000, 1020, 0, 0];
const vonLon = {}, vonGoc = {};
for (let i = 0; i < ngay.length; i++) {
  vonGoc[ngay[i]] = 1000;
  vonLon[ngay[i]] = 200;
}
goc[3] = goc[2] * (1 + 0.8 * 0.01); // phan con lai +1%, ma lon dung
goc[4] = goc[3];
const nenGoc = ngay.map((t, i) => b(t, goc[i], 1000));
const nenLon = ngay.map((t, i) => b(t, lon[i], 50));
let r = ghepChiSoTru(nenGoc, [nenLon], vonGoc, [vonLon], "2024-12-31");
assert.deepEqual(r.map((x) => x.t), ngay.slice(1));
assert.equal(r[0].c, 1000); // moc: bang chi so goc
assert.equal(r[1].c, 1000); // chi so +2% hoan toan do ma lon +10% x 0,2
assert.equal(r[2].c, 1010); // phan con lai +1%
assert.equal(r[1].v, 950); // tru khoi luong ma bi loai
assert.ok(r.every((x) => x.h >= Math.max(x.o, x.c) && x.l <= Math.min(x.o, x.c)));
assert.equal(lon.length, conLai.length);
// von hoa ca san loi (qua nho -> ty trong > 0,6): giu ty trong phien truoc
r = ghepChiSoTru(nenGoc, [nenLon], { ...vonGoc, "2025-01-02": 210 }, [vonLon], "2024-12-31");
assert.equal(r[2].c, 1010);
// ma bi loai nghi 1 phien: coi nhu khong doi; phien sau so voi gia dong gan nhat
const nghi = nenLon.filter((x) => x.t !== "2025-01-02");
r = ghepChiSoTru(ngay.map((t, i) => b(t, [1000, 1000, 1000, 1020, 1020][i])), [nghi], vonGoc, [vonLon], "2024-12-31");
assert.deepEqual(r.map((x) => x.c), [1000, 1000, 1000, 1000]);
assert.deepEqual(ghepChiSoTru([], [[]], {}, [{}], "2024-12-31"), []);
console.log("chiSoTru OK");

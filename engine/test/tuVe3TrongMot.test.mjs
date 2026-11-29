// Chay: node engine/test/tuVe3TrongMot.test.mjs
// So TUNG SO cua lib/tuVe3TrongMot.js voi ban Python da kiem dinh (fixtures tao boi engine/dich-vu/taoBangXacSuatWeb.py), va kiem tra KHONG VE LAI khi them nen.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { atrRma, zigzag, duongXuHuong, vachDoiVai, fiboHaiChieu, xacSuatCham, laCoPhieu } from "../../lib/tuVe3TrongMot.js";

const MAU = JSON.parse(readFileSync(new URL("./fixtures/tuVe3TrongMot.json", import.meta.url), "utf8"));
const gan = (a, b, ten, sai = 1e-4) => {
  if (a == null || b == null) return assert.equal(a ?? null, b ?? null, ten);
  assert.ok(Math.abs(a - b) <= sai, `${ten}: JS ${a} khac Python ${b}`);
};
let soPhep = 0;
const so = (a, b, ten, sai) => {
  gan(a, b, ten, sai);
  soPhep++;
};

for (const [ma, m] of Object.entries(MAU)) {
  const h = m.nen.map((r) => r[2]), l = m.nen.map((r) => r[3]), c = m.nen.map((r) => r[4]);
  const n = c.length;
  atrRma(h, l, c).slice(-5).forEach((v, i) => so(v, m.atr[i], `${ma} atr ${i}`));

  const pv = zigzag(h, l, c);
  assert.equal(pv.length, m.pivot.length, `${ma} so pivot`);
  pv.forEach((p, i) => {
    const [xn, vt, gia, loai] = m.pivot[i];
    assert.deepEqual([p.xacNhan, p.i, p.loai], [xn, vt, loai], `${ma} pivot ${i}`);
    so(p.gia, gia, `${ma} gia pivot ${i}`);
  });

  for (const [ten, huong] of [["tang", 1], ["giam", -1]]) {
    const r = duongXuHuong(h, l, c, huong);
    const py = m.trendline[ten];
    assert.deepEqual(r.gay, py.gay, `${ma} ${ten}: nen lam gay`);
    r.vach.forEach((v, i) => so(v, py.vach[i], `${ma} duong ${ten} tai ${i}`));
    assert.equal(r.lichSu.length, py.duong.length, `${ma} ${ten}: so duong`);
    r.lichSu.forEach((d, i) => {
      const [lap, x1, y1, x2, y2, cham, het] = py.duong[i];
      assert.deepEqual([d.lap, d.x1, d.x2, d.cham, d.het], [lap, x1, x2, cham, het], `${ma} ${ten} duong ${i}`);
      so(d.y1, y1, `${ma} ${ten} y1`);
      so(d.y2, y2, `${ma} ${ten} y2`);
    });
  }

  const dv = vachDoiVai(h, l, c);
  assert.equal(dv.dinh.length, n + 1);
  dv.dinh.forEach((v, i) => so(v, m.doiVai.dinh[i], `${ma} doi vai dinh ${i}`));
  dv.day.forEach((v, i) => so(v, m.doiVai.day[i], `${ma} doi vai day ${i}`));

  const f = fiboHaiChieu(h, l, c);
  assert.deepEqual([f.trangThai, f.x0, f.x1], [m.fib.trangThai, m.fib.x0, m.fib.x1], `${ma} fib trang thai`);
  so(f.P0, m.fib.P0, `${ma} P0`);
  so(f.P1, m.fib.P1, `${ma} P1`);
  for (const chieu of ["tang", "giam"]) {
    assert.equal(f[chieu].length, m.fib[chieu].length, `${ma} so muc ${chieu}`);
    f[chieu].forEach((d, i) => {
      so(d.gia, m.fib[chieu][i].gia, `${ma} ${chieu} gia ${i}`);
      so(d.p20, m.fib[chieu][i].p20, `${ma} ${chieu} p20 ${i}`, 1e-3);
      so(d.p60, m.fib[chieu][i].p60, `${ma} ${chieu} p60 ${i}`, 1e-3);
    });
  }

  // KHONG VE LAI: cat bot nen, moi gia tri o qua khu phai y nguyen
  for (const cat of [n - 200, n - 41, n - 3]) {
    const [hc, lc, cc] = [h.slice(0, cat), l.slice(0, cat), c.slice(0, cat)];
    assert.deepEqual(zigzag(hc, lc, cc), pv.filter((p) => p.xacNhan < cat), `${ma} zigzag ve lai o ${cat}`);
    for (const huong of [1, -1]) {
      const a = duongXuHuong(hc, lc, cc, huong), b = duongXuHuong(h, l, c, huong);
      assert.deepEqual(a.vach, b.vach.slice(0, cat), `${ma} trendline ve lai o ${cat}`);
      assert.deepEqual(a.gay, b.gay.filter((i) => i < cat), `${ma} diem gay ve lai o ${cat}`);
    }
    assert.deepEqual(vachDoiVai(hc, lc, cc).dinh, dv.dinh.slice(0, cat + 1), `${ma} doi vai ve lai o ${cat}`);
  }
}

// xac suat: gan 0 thi gan 100%, xa dan thi giam, khong am
for (const tt of [0, 1, 2, 3]) {
  for (const han of [20, 60]) {
    for (const chieu of [1, -1]) {
      let truoc = 100.0001;
      for (const k of [0, 0.25, 0.5, 1, 2.5, 4, 7, 12, 16, 30]) {
        const p = xacSuatCham(tt, han, chieu, k);
        assert.ok(p >= 0 && p <= truoc, `xac suat khong giam dan tt=${tt} han=${han} k=${k}`);
        truoc = p;
      }
    }
  }
}
assert.equal(xacSuatCham(9, 20, 1, 1), null);
assert.deepEqual(["FPT", "HPG", "A32", "VNINDEX", "VN30", "VN30F1M", "HNX", "E1VFVN30"].map(laCoPhieu), [true, true, true, false, false, false, false, false]);
assert.equal(fiboHaiChieu([1, 2], [1, 2], [1, 2]), null);
console.log(`OK tuVe3TrongMot: ${soPhep} so khop ban Python, khong ve lai`);

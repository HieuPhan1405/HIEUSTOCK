// Test cac ham chon so phien o lib/thiTruongPhien.js va lib/chungQuyenTinh.js. Chay: node engine/test/thiTruongPhien.test.mjs
import assert from "node:assert/strict";
import { chonChiSo, chonPhaiSinh, chonChungQuyen } from "../../lib/thiTruongPhien.js";
import { themSoCoSo } from "../../lib/chungQuyenTinh.js";

const cs = (ngay, gt) => ({ code: "VN30", date: ngay, time: "09:30:00", close: 1600, nmValue: gt, nmVolume: 1, ptValue: 2, advances: 3, declines: 4, noChange: 5, ceilingStocks: 1, floorStocks: 0 });
const chi = chonChiSo([cs("2026-12-01", 10), cs("2026-12-08", 100), cs("2026-12-02", 20), cs("2026-12-03", 30), cs("2026-12-04", 40), cs("2026-12-07", 50), cs("2026-11-30", 0)]);
assert.equal(chi.VN30.gtKhop, 100);
assert.equal(chi.VN30.gtTb20, 30); // bo phien gia tri 0
assert.equal(chi.VNINDEX, undefined);

const gia = (code, ngay, them) => ({ code, date: ngay, close: 1610, change: -10, nmVolume: 5, ...them });
const hd = (code, coSo, daoHan) => ({ code, underlyingAsset: coSo, expiryDate: daoHan, locale: "VN", openInterest: 7 });
const ps = chonPhaiSinh(
  [gia("B", "2026-12-08"), gia("A", "2026-12-08"), gia("T", "2026-12-08"), gia("C", "2026-12-08"), gia("A", "2026-12-07")],
  [hd("A", "VN30", "2027-01-21"), hd("B", "VN30", "2027-02-18"), hd("C", "VN100", "2027-01-21"), hd("T", "VGB5", "2027-03-01")],
  chi
);
assert.deepEqual(ps.ds.map((x) => x.ten), ["VN30F1M", "VN30F2M", "VN100F1M"]);
assert.equal(ps.ds[0].tc, 1620);
assert.equal(ps.ds[0].chenh, 10);

const cq = chonChungQuyen(
  [{ code: "CAAA", date: "2026-12-08", close: 1.2, change: 0.1, nmVolume: 100, nmValue: 120000 }, { code: "CBBB", date: "2026-12-07", close: 1 }],
  [{ code: "CAAA", underlyingAsset: "AAA", exercisePrice: 50000, exerciseRatio: "4:1", expiryDate: "2027-01-07", issuer: "X", locale: "VN" }]
);
assert.equal(cq.ds.length, 1);
assert.deepEqual([cq.ds[0].giaTH, cq.ds[0].tyLe, cq.ds[0].tc], [50, 4, 1.1]);
const [d] = themSoCoSo(cq, [{ ma: "AAA", gia: null, tc: 50 }]);
assert.equal(d.hoaVon, 54.8);
assert.ok(Math.abs(d.canTang - 9.6) < 1e-9);
assert.equal(d.conLai, 30);
console.log("thiTruongPhien OK");

// ---- toan canh ----
const { chonVonHoa, chonRong, chonDinhGia } = await import("../../lib/thiTruongPhien.js");
const { dongGopChiSo, noiBat } = await import("../../lib/toanCanhTinh.js");
const von = chonVonHoa([{ code: "AAA", pctChange: 2 }, { code: "BBB", pctChange: -1 }, { code: "CCC", pctChange: 5 }], [{ code: "AAA", value: 300e9 }, { code: "BBB", value: 100e9 }]);
assert.deepEqual(von, [["AAA", 300, 2], ["BBB", 100, -1]]); // ma khong co von hoa bi bo
const g = dongGopChiSo(von, 1000, [{ ma: "BBB", pct: -4 }]); // so tren bang thay cho nguon
assert.deepEqual([g.keo.map((x) => [x.ma, x.diem]), g.de.map((x) => [x.ma, x.diem])], [[["AAA", 15]], [["BBB", -10]]]);
assert.equal(dongGopChiSo(von, null, []), null);
assert.deepEqual(chonRong([{ code: "A", netVal: 5 }, { code: "B", netVal: -1 }], [{ code: "B", netVal: -1 }]), { mua: [{ ma: "A", gt: 5 }], ban: [{ ma: "B", gt: -1 }] });
const lichSu = Array.from({ length: 200 }, (_, i) => ({ reportDate: "2026-12-08", value: i < 50 ? 10 : 20 }));
assert.equal(chonDinhGia(lichSu).reHon, 75);
assert.equal(chonDinhGia(lichSu.slice(0, 10)), null);
const n = noiBat([{ ma: "A", pct: 3, tb20: 5e5, klDk: 2 }, { ma: "B", pct: -2, tb20: 5e5, klDk: null }, { ma: "C", pct: 7, tb20: 1000, klDk: 9 }]);
assert.deepEqual([n.tang.map((r) => r.ma), n.giam.map((r) => r.ma), n.dotBien.map((r) => r.ma)], [["A"], ["B"], ["A"]]);
console.log("toanCanh OK");

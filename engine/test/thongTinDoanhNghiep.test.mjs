// Test cac ham chon du lieu o lib/thongTinDoanhNghiep.js. Chay: node engine/test/thongTinDoanhNghiep.test.mjs
import assert from "node:assert/strict";
import { chonTin, chonCoDong, chonSuKien, chonHoSo } from "../../lib/thongTinDoanhNghiep.js";

const tin = (them) => ({ locale: "VN", newsGroup: "company_news", tagCodes: "BSR", newsTitle: "A", newsDate: "2026-12-01", newsSource: "HOSE", newsUrl: "https://a.vn/1", ...them });
const r = chonTin(
  [
    tin({}),
    tin({ newsTitle: "B", newsDate: "2026-12-05", newsGroup: "disclosure", tagCodes: "BSR,A,B,C,D,E" }), // cong bo gan nhieu ma van giu
    tin({ newsTitle: "Tin chung", tagCodes: "BSR,A,B,C,D" }), // bai gan > 4 ma: bo
    tin({ newsTitle: "EN", locale: "EN_GB" }),
    tin({ newsTitle: "Ban tin ngay", newsGroup: "daily_report" }),
    tin({ newsTitle: "Link la", newsUrl: "javascript:alert(1)", dstockUrl: "" }),
    tin({ newsTitle: "a" }), // trung tieu de
  ],
  "BSR",
  [
    { tieuDe: "Cổ phiếu BSR tăng", moTa: "", link: "https://cafef.vn/x", ngayISO: "2026-12-06T18:30:00.000Z" },
    { tieuDe: "BSRX không phải", moTa: "bsr viết thường", link: "https://cafef.vn/y", ngayISO: "2026-12-06T01:00:00.000Z" },
  ]
);
assert.deepEqual(r.map((x) => x.tieuDe), ["Cổ phiếu BSR tăng", "B", "A"]);
assert.equal(r[0].ngay, "2026-12-07"); // doi sang gio Viet Nam
assert.equal(r[1].nhom, "cong-bo");

const cd = (ten, pct, ngay) => ({ shareholderName: ten, ownershipPct: pct, effectiveDate: ngay });
assert.deepEqual(
  chonCoDong([cd("X", 5, "2022-01-01"), cd("X", 4, "2024-01-01"), cd("Y", 0.5, "2025-01-01"), cd("Z", 92, "2025-01-01")]),
  [{ ten: "Z", pct: 92, ngay: "2025-01-01" }, { ten: "X", pct: 4, ngay: "2024-01-01" }]
);

const sk = (type, ngay, them = {}) => ({ type, effectiveDate: ngay, typeDesc: type, note: "n", ...them });
const s = chonSuKien([sk("LISTED", "2036-01-01"), sk("meetingRight", "2026-03-01"), sk("DIVIDEND", "2026-08-11", { actualDate: "2026-09-11" }), sk("halt", "2026-09-01"), sk("halt", "2026-09-01")]);
assert.deepEqual(s.map((x) => [x.loai, x.canhBao, x.ngayTra]), [["halt", true, null], ["DIVIDEND", false, "2026-09-11"]]);

assert.equal(chonHoSo(null, null), null);
const h = chonHoSo({ vnName: "Cty", website: "bsr.com.vn", vnSummary: "<p>Tom&nbsp;tat</p>", employees: 0 }, {});
assert.deepEqual([h.web, h.tomTat, h.nhanVien], [null, "Tom tat", null]);
console.log("thongTinDoanhNghiep OK");

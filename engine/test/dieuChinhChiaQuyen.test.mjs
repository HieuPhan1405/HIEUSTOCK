// Test tay cho lib/dieuChinhChiaQuyen.js: co tuc TIEN MAT DNSE chua tru (VNM 17/12/2026, BVS 11/12/2026). Chay: node engine/test/dieuChinhChiaQuyen.test.mjs
import { heSoTheoNgay, apHeSo, tapMaChiaQuyen, urlSuKienChiaQuyen, layHeSoChiaQuyen, dieuChinhChiaQuyen, ngayVN } from "../../lib/dieuChinhChiaQuyen.js";

let loi = 0;
const ok = (ten, dk) => {
  if (!dk) { loi++; console.log("SAI:", ten); } else console.log("ok:", ten);
};
const gan = (a, b, dung = 0.0006) => Math.abs(a - b) <= dung;

// VNM: DNSE gia tho (chua tru co tuc 1.500d, ngay chia quyen 17/12); VNDirect adClose da tru (so that kiem 17/12/2026).
const nenVNM = [
  { t: "2026-12-14", o: 54.4, h: 54.9, l: 54.2, c: 54.6, v: 1000 },
  { t: "2026-12-15", o: 54.6, h: 55.0, l: 54.4, c: 54.7, v: 1100 },
  { t: "2026-12-16", o: 54.7, h: 54.8, l: 53.6, c: 53.8, v: 1200 },
  { t: "2026-12-17", o: 52.3, h: 52.4, l: 51.5, c: 51.8, v: 1300 },
];
const vnd = [
  { date: "2026-12-17", close: 51.8, adClose: 51.8 },
  { date: "2026-12-16", close: 53.8, adClose: 52.299 },
  { date: "2026-12-15", close: 54.7, adClose: 53.174 },
  { date: "2026-12-14", close: 54.6, adClose: 53.077 },
];
const he = heSoTheoNgay(nenVNM, vnd);
ok("ma chia co tuc tien: co ham he so", typeof he === "function");
ok("he so ngay 16/12 = 0,9721 (= (53,8 - 1,5) / 53,8)", gan(he("2026-12-16"), 0.9721));
ok("ngay chia quyen 17/12: he so 1 (khong tru)", he("2026-12-17") === 1);
ok("ngay cu hon nen VNDirect cu nhat: lay he so cua nen cu nhat", gan(he("2026-06-01"), 0.9721));
ok("nen MOI HON dong VNDirect moi nhat: khong tru", he("2026-12-18") === 1);

const sau = apHeSo(nenVNM, he);
ok("nen 16/12 dong 53,8 -> 52,3 (khop gia VNDirect adClose 52,299)", gan(sau[2].c, 52.3, 0.002));
ok("o/h/l cung duoc nhan he so", gan(sau[2].h, 54.8 * he("2026-12-16"), 0.002) && gan(sau[2].l, 53.6 * he("2026-12-16"), 0.002));
ok("khoi luong khong doi", sau.every((b, i) => b.v === nenVNM[i].v));
ok("nen ngay chia quyen khong doi (cung doi tuong)", sau[3] === nenVNM[3]);
ok("khong con khoang trong: dong 16/12 sau khi tru gan mo 17/12 hon truoc", Math.abs(sau[3].o / sau[2].c - 1) < Math.abs(nenVNM[3].o / nenVNM[2].c - 1) / 3);
ok("khong sua mang goc", nenVNM[2].c === 53.8);

// DNSE da tru dung (gia dong bang adClose) -> khong lam gi
const daTru = nenVNM.map((b, i) => ({ ...b, c: vnd[3 - i].adClose }));
ok("DNSE da tru dung: null", heSoTheoNgay(daTru, vnd) === null);
// Lech nho (lam tron) khong bi coi la chia quyen
ok("lech 0,2% (nhieu): null", heSoTheoNgay([{ t: "2026-12-16", c: 10 }], [{ date: "2026-12-16", adClose: 9.98 }]) === null);
ok("VNDirect CAO hon DNSE (khong phai chia quyen): null", heSoTheoNgay([{ t: "2026-12-16", c: 12.43 }], [{ date: "2026-12-16", adClose: 12.485 }]) === null);
ok("he so qua la (<0,5): bo qua", heSoTheoNgay([{ t: "2026-12-16", c: 10 }], [{ date: "2026-12-16", adClose: 3 }]) === null);
ok("khong co du lieu VNDirect: null", heSoTheoNgay(nenVNM, []) === null && heSoTheoNgay(nenVNM, undefined) === null);

// BVS: chia 1.000d ngay 11/12, he so 0,96 den het ngay 10/12 roi 1
const nenBVS = [
  { t: "2026-12-09", o: 25.2, h: 25.6, l: 25.0, c: 25.4, v: 10 },
  { t: "2026-12-10", o: 25.4, h: 25.4, l: 24.8, c: 25, v: 10 },
  { t: "2026-12-11", o: 23.9, h: 23.9, l: 23.5, c: 23.7, v: 10 },
];
const heB = heSoTheoNgay(nenBVS, [
  { date: "2026-12-11", adClose: 23.7 },
  { date: "2026-12-10", adClose: 24 },
  { date: "2026-12-09", adClose: 24.384 },
]);
const bvs = apHeSo(nenBVS, heB);
ok("BVS: 10/12 dong 25 -> 24 (VNDirect adClose 24)", gan(bvs[1].c, 24, 0.002));
ok("BVS: 11/12 khong doi", bvs[2] === nenBVS[2]);

// Nen trong ngay: ngay lay tu thoi gian da cong 7 gio
const trongNgay = [
  { t: Date.parse("2026-12-16T09:00:00Z") / 1000 + 7 * 3600, o: 54, h: 54, l: 54, c: 54, v: 1 },
  { t: Date.parse("2026-12-17T09:00:00Z") / 1000 + 7 * 3600, o: 52, h: 52, l: 52, c: 52, v: 1 },
];
const tn = apHeSo(trongNgay, he, (b) => new Date(b.t * 1000).toISOString().slice(0, 10));
ok("nen trong ngay 16/12 duoc tru, 17/12 khong", gan(tn[0].c, 54 * he("2026-12-16"), 0.002) && tn[1].c === 52);

// Su kien
const pht = { data: [{ code: "vnm", type: "DIVIDEND" }, { code: "BVS" }, { code: "NLG" }, { type: "DIVIDEND" }] };
const tap = tapMaChiaQuyen(pht);
ok("tap ma: viet hoa, bo dong thieu ma", tap.has("VNM") && tap.has("BVS") && tap.has("NLG") && tap.size === 3);
ok("phan hoi loi -> tap rong", tapMaChiaQuyen(null).size === 0 && tapMaChiaQuyen({}).size === 0);
const url = urlSuKienChiaQuyen("2026-12-17");
ok("url su kien: cua so 45 ngay den hom nay, loai co tuc / thuong / phat hanh", url.includes("effectiveDate:gte:2026-11-02") && url.includes("effectiveDate:lte:2026-12-17") && url.includes("DIVIDEND,STOCKDIV,KINDDIV,ISSUE"));
ok("ngayVN: 18h UTC ngay 16 = sang ngay 17 gio Viet Nam", ngayVN(Date.parse("2026-12-16T18:00:00Z")) === "2026-12-17");

// layHeSoChiaQuyen voi nguon gia lap
const goi = [];
const layJsonGia = async (u) => {
  goi.push(u);
  if (u.includes("/events")) return pht;
  if (u.includes("code:VNM")) return { data: vnd };
  throw new Error("khong mong doi: " + u);
};
let nenNgayGoi = 0;
const lazyNen = async () => { nenNgayGoi++; return nenVNM; };
const heVNM = await layHeSoChiaQuyen("VNM", lazyNen, { layJson: layJsonGia, homNay: "2026-12-17" });
ok("layHeSoChiaQuyen: ma co su kien -> co he so", typeof heVNM === "function" && gan(heVNM("2026-12-16"), 0.9721));
const tuKhac = await layHeSoChiaQuyen("FPT", lazyNen, { layJson: layJsonGia, homNay: "2026-12-17" });
ok("ma khong co su kien -> null va KHONG lay nen ngay / VNDirect", tuKhac === null && nenNgayGoi === 1 && goi.filter((u) => u.includes("code:FPT")).length === 0);
ok("danh sach su kien chi goi 1 lan (nho dem)", goi.filter((u) => u.includes("/events")).length === 1);

// Loi mang -> tra nguyen nen, khong nem loi
const nenLoi = await dieuChinhChiaQuyen("VNM", nenVNM, { layJson: async () => { throw new Error("mang"); }, homNay: "2026-12-18" });
ok("loi nguon: tra nguyen nen goc", nenLoi === nenVNM);
const nenDC = await dieuChinhChiaQuyen("VNM", nenVNM, { layJson: layJsonGia, homNay: "2026-12-17" });
ok("dieuChinhChiaQuyen: nen 16/12 da tru", gan(nenDC[2].c, 52.3, 0.002) && nenDC[3].c === 51.8);

console.log(loi ? `\n${loi} LOI` : "\nTat ca dung.");
process.exit(loi ? 1 : 0);

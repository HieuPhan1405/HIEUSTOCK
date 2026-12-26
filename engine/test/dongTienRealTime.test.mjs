// Test tay cho engine/dich-vu/dongTienRealTime.mjs bang ket noi GIA (khong mang that) + may chu HTTP gia nhan upload. Chay: node engine/test/dongTienRealTime.test.mjs
import http from "node:http";
import { gunzipSync } from "node:zlib";
import { khoiDongDongTien } from "../dich-vu/dongTienRealTime.mjs";

let loi = 0;
const ok = (ten, dk, them = "") => {
  if (!dk) {
    loi++;
    console.log("SAI:", ten, them);
  } else console.log("ok:", ten);
};

const nhan = [];
const may = http.createServer((req, res) => {
  const bufs = [];
  req.on("data", (d) => bufs.push(d));
  req.on("end", () => {
    const raw = Buffer.concat(bufs);
    const goi = JSON.parse((req.headers["content-encoding"] === "gzip" ? gunzipSync(raw) : raw).toString());
    nhan.push({ headers: req.headers, goi });
    res.writeHead(200, { "Content-Type": "application/json" });
    res.end('{"trangThai":"ok"}');
  });
});
await new Promise((r) => may.listen(0, r));
const port = may.address().port;

// ket noi gia: ghi lai kenh + cho phep ban du lieu vao onData
const kenhDangKy = [];
const onDataTheoKetNoi = [];
const ketNoiGia = (_cred, { kenh = [], onData }) => {
  kenhDangKy.push(...kenh);
  onDataTheoKetNoi.push(onData);
  return { subscribe() {}, dong() {} };
};

const dsMa = Array.from({ length: 391 }, (_, i) => `M${String(i).padStart(3, "0")}`);
const logs = [];
const dv = khoiDongDongTien({ apiKey: "k", apiSecret: "s", dsMa, upload: { goc: `http://localhost:${port}`, key: "khoa-thu" }, ketNoi: ketNoiGia, chiTrongGio: false, log: (s) => logs.push(s), themVaoMa: (ma) => (ma === "M001" ? { tc: 24, tran: 25.65, san: 22.35, so: { mua: [[23.95, 1000]], ban: [] } } : null) });

const soKetNoi = onDataTheoKetNoi.length;
ok("so ket noi: 391 ma / 196 = 2 nhom x (tick + khoi ngoai) + 1 chi so = 5", soKetNoi === 5, soKetNoi);
ok("kenh: tick_extra.G1.json, foreign.G1.json va 6 kenh market_index", kenhDangKy.filter((k) => k.name === "tick_extra.G1.json").length === 2 && kenhDangKy.filter((k) => k.name === "foreign.G1.json").length === 2 && kenhDangKy.filter((k) => k.name.startsWith("market_index.")).length === 6);
ok("moi ket noi <= 196 ma + chi so rieng", kenhDangKy.every((k) => k.symbols.length <= 196));
const tongTick = kenhDangKy.filter((k) => k.name === "tick_extra.G1.json").reduce((s, k) => s + k.symbols.length, 0);
ok("tick_extra phu du 391 ma", tongTick === 391);

const phat = (loai, doi) => onDataTheoKetNoi[0](loai, doi);
phat("te", { symbol: "M001", boardId: "G1", matchPrice: 24, matchQtty: 30000, side: "BUY", time: "2026-10-23 10:00:00.100" });
phat("te", { symbol: "M001", boardId: "G1", matchPrice: 24, matchQtty: 1000, side: "SELL", time: "2026-10-23 10:00:05.000" });
phat("f", { symbol: "M001", boardId: "G1", totalBuyTradedAmount: 5e9, totalSellTradedAmount: 2e9, totalBuyVolume: 200000, totalSellVolume: 80000, transactTime: "2026-10-23 10:00:06.000" });
phat("mi", { indexName: "VNINDEX", valueIndexes: 1774.15, changedValue: 13.5, changedRatio: 0.77, fluctuationUpIssueCount: 137, fluctuationDownIssueCount: 153, transactTime: "2026-10-23 10:00:06.000" });
ok("dem ban tin theo loai", dv.demLoai.te === 2 && dv.demLoai.f === 1 && dv.demLoai.mi === 1);

await dv.chotCuoiNgay();
ok("da upload 1 goi", nhan.length === 1);
const g = nhan[0].goi;
ok("header: x-api-key va gzip", nhan[0].headers["x-api-key"] === "khoa-thu" && nhan[0].headers["content-encoding"] === "gzip");
ok("goi: ngay, chiTiet = true, nguong, thiTruong, ma", g.ngay === "2026-10-23" && g.chiTiet === true && g.nguong.lonTrieu === 500 && g.thiTruong.tong && g.ma.M001);
ok("ma M001 (matchQtty theo don vi 10 cp): mua 7.200 tr (lon, 1 lenh), ban 240 tr, khoi ngoai ron 3 ty = 3.000 tr", Math.abs(g.ma.M001.mua - 7200) < 0.1 && Math.abs(g.ma.M001.ban - 240) < 0.1 && g.ma.M001.lon.soLenh === 1 && Math.abs(g.ma.M001.nn.rong - 3000) < 0.1, JSON.stringify(g.ma.M001));
ok("chi tiet: chuoi theo phut + volume profile", g.ma.M001.chiTiet.phut.length === 1 && g.ma.M001.chiTiet.profile.length === 1);
ok("thiTruong co top mua, theo nganh (mang) va chi so", Array.isArray(g.thiTruong.topMua) && g.thiTruong.topMua[0].ma === "M001" && Array.isArray(g.thiTruong.nganh) && g.thiTruong.chiSo.VNINDEX.tang === 137);
ok("goi co kem so lenh + tran / san theo ma, khong lot vao so toan thi truong", g.ma.M001.tc === 24 && g.ma.M001.tran === 25.65 && g.ma.M001.so.mua[0][1] === 1000 && !JSON.stringify(g.thiTruong).includes('"so":'));

dv.dong();

// ===== BU DU LIEU TU REST (02/12/2026): engine khoi dong lai giua phien khong duoc mat phan da khop =====
const { khoiDongDongTien: khoiDong2, layTickPhienREST, trongKhungBuDuLieu } = await import("../dich-vu/dongTienRealTime.mjs");
const NG = "2026-10-23";
const ngu = (ms) => new Promise((r) => setTimeout(r, ms));
const doi = async (dk, ms = 5000) => {
  const t0 = Date.now();
  while (!dk() && Date.now() - t0 < ms) await ngu(5);
  return dk();
};
const tsCua = (t) => Date.parse(`${t.replace(" ", "T")}+07:00`) / 1000;
const mkTick = (symbol, gio, side, q = 1000, gia = 10, tong = 0) => ({ symbol, boardId: "G1", matchPrice: gia, matchQtty: q, side, time: `${NG} ${gio}`, totalVolumeTraded: tong });
// REST gia: toi da `limit` ban ghi / lan, MOI NHAT TRUOC, loc theo [from, to] (giay)
const taoMdGia = (tickTheoMa, { tre = 0, hong = false } = {}) => ({
  soGoi: 0,
  async trades(ma, from, to, { limit = 1000 } = {}) {
    this.soGoi++;
    if (tre) await ngu(tre);
    if (hong) return { status: 500, json: null };
    const ds = (tickTheoMa[ma] ?? []).filter((x) => tsCua(x.time) >= from && tsCua(x.time) <= to).sort((a, b) => (a.time < b.time ? 1 : -1)).slice(0, limit);
    return { status: 200, json: { trades: ds } };
  },
  async nuocNgoai(ma) {
    if (hong) return { status: 500, json: null };
    return { status: 200, json: { foreigners: ma === "AAA" ? [{ boardId: "G1", totalBuyTradedAmount: 5e9, totalSellTradedAmount: 1e9, totalBuyVolume: 1, totalSellVolume: 1, transactTime: `${NG} 10:00:00.000` }] : [] } };
  },
  async chiSo(ten) {
    if (hong) return { status: 500, json: null };
    return { status: 200, json: { marketIndices: ten === "VNINDEX" ? [{ indexName: "VNINDEX", valueIndexes: 1700, changedValue: 5, transactTime: `${NG} 10:00:00.000` }] : [] } };
  },
});

// 1) phan trang: 2300 tick moi giay 1 tick -> du 2300, sap theo thu tu khop
{
  const nhieu = Array.from({ length: 2300 }, (_, i) => {
    const s = 9 * 3600 + 20 * 60 + i;
    const g = `${String(Math.floor(s / 3600)).padStart(2, "0")}:${String(Math.floor((s % 3600) / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}.000`;
    return mkTick("AAA", g, i % 2 ? "SELL" : "BUY", 1000, 10, i + 1);
  });
  const md = taoMdGia({ AAA: nhieu });
  const { ds, ok: xong } = await layTickPhienREST(md, "AAA", NG, { denTs: tsCua(`${NG} 12:00:00`), cho: 1 });
  ok("layTickPhienREST: phan trang 2300 tick (REST chi tra toi da 1000 / lan)", xong && ds.length === 2300 && md.soGoi >= 3, `${ds.length} tick, ${md.soGoi} goi`);
  ok("layTickPhienREST: sap tang theo thu tu khop", ds.every((x, i) => i === 0 || ds[i - 1].time <= x.time));
}

// 2) khoi dong lai giua phien: bo dang rong -> nap REST, ban tin WebSocket den TRONG luc bu: tick trung (<= tick REST cuoi) bi bo, tick moi duoc tinh
{
  const goiTruoc = nhan.length;
  const md = taoMdGia({ AAA: [mkTick("AAA", "09:20:00.000", "BUY", 1000, 10, 1000), mkTick("AAA", "09:30:00.000", "SELL", 1000, 10, 2000), mkTick("AAA", "10:00:00.000", "BUY", 1000, 10, 3000)] }, { tre: 120 });
  const ketNoiGia2 = [];
  const kn = (_c, { onData, onKetNoiLai }) => {
    ketNoiGia2.push({ onData, onKetNoiLai });
    return { subscribe() {}, dong() {} };
  };
  const logs2 = [];
  const dv2 = khoiDong2({ apiKey: "k", apiSecret: "s", dsMa: ["AAA", "BBB"], upload: { goc: `http://localhost:${port}`, key: "khoa-thu" }, ketNoi: kn, chiTrongGio: false, log: (s) => logs2.push(s), rest: md, doiBuKhoiDongMs: 0, choThuLaiMs: 1, homNay: () => ({ ngay: NG, thu: 5, phut: 700 }) });
  const phat2 = (loai, d) => ketNoiGia2[0].onData(loai, d);
  ok("bu REST: da bat dau (dangBu)", await doi(() => dv2.dangBu));
  // trong luc bu: tick TRUNG voi tick REST cuoi (10:00:00.000), tick MOI cua AAA, tick cua BBB (REST khong co)
  phat2("te", mkTick("AAA", "10:00:00.000", "BUY", 1000, 10, 3000));
  phat2("te", mkTick("AAA", "10:05:00.000", "SELL", 1000, 10, 4000));
  phat2("te", mkTick("BBB", "10:06:00.000", "BUY", 2000, 10, 2000));
  await ngu(150);
  ok("dang bu: chua day goi nao len web (tranh ghi de du lieu cu bang so tu luc khoi dong)", nhan.length === goiTruoc, `${nhan.length - goiTruoc} goi`);
  ok("bu REST: da xong", await doi(() => !dv2.dangBu, 8000), logs2.join(" | "));
  const a = dv2.bo.ma.get("AAA"), b = dv2.bo.ma.get("BBB");
  ok("AAA: 3 tick REST + 1 tick moi, tick trung KHONG dem hai lan (4 x 10.000 cp)", a?.kl === 40000, a?.kl);
  ok("AAA: mua chu dong 200 tr, ban chu dong 200 tr", Math.abs(a.mua - 200) < 0.01 && Math.abs(a.ban - 200) < 0.01, `${a?.mua} / ${a?.ban}`);
  ok("AAA: khoi ngoai tu REST (mua 5.000 tr, ban 1.000 tr)", Math.abs(a.nn?.mua - 5000) < 0.01 && Math.abs(a.nn?.ban - 1000) < 0.01, JSON.stringify(a.nn));
  ok("BBB (REST khong co tick): giu tick WebSocket den trong luc bu", b?.kl === 20000, b?.kl);
  ok("chi so VNINDEX tu REST", dv2.bo.chiSo.get("VNINDEX")?.gt === 1700);
  ok("bo cu pha lai: bo moi la bo dang dung (khong con 2 ban)", dv2.bo.ngay === NG);
  ok("bu xong day NGAY 1 goi chi tiet len web", await doi(() => nhan.length > goiTruoc), `${nhan.length - goiTruoc}`);
  const gm = nhan[nhan.length - 1].goi;
  ok("goi sau bu: AAA da du so tu REST (mua 200 tr)", Math.abs(gm.ma.AAA.mua - 200) < 0.01 && gm.chiTiet === true, JSON.stringify(gm.ma.AAA?.mua));
  // ban tin sau khi bu xong van vao binh thuong
  phat2("te", mkTick("AAA", "10:07:00.000", "BUY", 1000, 10, 5000));
  ok("sau khi bu: tick WebSocket moi van duoc tinh", dv2.bo.ma.get("AAA").kl === 50000);
  // rot ket noi tick roi noi lai -> hen bu lai (>= 10 giay) - chi kiem tra da len lich, khong cho het
  ketNoiGia2[0].onKetNoiLai?.();
  ok("noi lai ket noi tick: len lich bu lai tu REST", logs2.some((s) => s.includes("noi lai sau khi rot ket noi") && s.includes("se bu lai tu REST")), logs2.slice(-3).join(" | "));
  dv2.dong();
}

// 3) REST hong: bo cuoc, giu du lieu WebSocket dang co va KHONG chan upload
{
  const goiTruoc = nhan.length;
  const dsMa20 = Array.from({ length: 20 }, (_, i) => `H${String(i).padStart(2, "0")}`);
  const ketNoiGia3 = [];
  const kn = (_c, { onData }) => {
    ketNoiGia3.push(onData);
    return { subscribe() {}, dong() {} };
  };
  const logs3 = [];
  const dv3 = khoiDong2({ apiKey: "k", apiSecret: "s", dsMa: dsMa20, upload: { goc: `http://localhost:${port}`, key: "khoa-thu" }, ketNoi: kn, chiTrongGio: false, log: (s) => logs3.push(s), rest: taoMdGia({}, { hong: true }), doiBuKhoiDongMs: 0, choThuLaiMs: 1, songSongBu: 1, homNay: () => ({ ngay: NG, thu: 5, phut: 700 }) });
  ketNoiGia3[0]("te", mkTick("H00", "10:00:00.000", "BUY", 1000, 10, 1000));
  ok("REST hong: bo cuoc sau chuoi loi (khong treo)", await doi(() => logs3.some((s) => s.includes("BO CUOC")), 15000) && !dv3.dangBu, logs3.join(" | "));
  ok("REST hong: giu tick WebSocket dang co", dv3.bo.ma.get("H00")?.kl === 10000);
  await dv3.chotCuoiNgay();
  ok("REST hong: van upload duoc (khong bi chan)", await doi(() => nhan.length > goiTruoc));
  dv3.dong();
}

ok("khung gio bu: thu Sau 10:00 gio VN co, Chu Nhat khong, 16:00 khong", trongKhungBuDuLieu(new Date("2026-12-04T03:00:00Z")) && !trongKhungBuDuLieu(new Date("2026-12-06T03:00:00Z")) && !trongKhungBuDuLieu(new Date("2026-12-04T09:00:00Z")));

may.close();
if (loi) {
  console.log(`\n${loi} loi`);
  process.exit(1);
}
console.log("\nTat ca dat");
process.exit(0);

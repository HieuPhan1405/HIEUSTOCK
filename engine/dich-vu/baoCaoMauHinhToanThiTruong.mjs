// Tao bang HTML tu mh_quet.json: node baoCaoMH.mjs <mh_quet.json> <tkDang.json> <out.html>
import { readFileSync, writeFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
const [, , IN, TKD, OUT] = process.argv;
const M = await import(pathToFileURL("C:/Users/hieu/web/lib/mauHinh.js").href);
const TK = M.THONG_KE_MAU_HINH;
const TKD_ = JSON.parse(readFileSync(TKD, "utf8"));
const j = JSON.parse(readFileSync(IN, "utf8"));
const NGAY_CUOI = "2026-12-04";
const kq = j.kq.filter((x) => x.tCuoi >= "2026-11-27");
const soMaXet = j.soMa;

const so = (x, d = 2) => (Number.isFinite(x) ? x.toLocaleString("vi-VN", { minimumFractionDigits: d, maximumFractionDigits: d }) : "–");
const pct = (x, d = 1) => (Number.isFinite(x) ? (x > 0 ? "+" : "") + so(x, d) + "%" : "–");
const ngay = (t) => (t ? t.slice(8, 10) + "/" + t.slice(5, 7) + "/" + t.slice(0, 4) : "–");
const esc = (s) => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const uuTien = (x) => x.gia >= 10 && x.gtgd >= 10 && x.klTB >= 500000;
const tenGoc = (x) => (x.hai ? x.ten.replace(/ – phá (lên|xuống)$/, "") : x.ten);
const tenHien = (x) => (x.hai ? `${tenGoc(x)} (nếu phá ${x.huong > 0 ? "lên" : "xuống"})` : x.ten);
const huongO = (h) => (h > 0 ? `<span class="len">▲ Tăng</span>` : `<span class="xuong">▼ Giảm</span>`);
const diemStr = (x) => (x.diem || []).filter((d) => d.nhan).map((d) => `${esc(d.nhan)} ${so(d.gia)} (${ngay(d.t).slice(0, 5)})`).join(" · ");
const KQ_TEN = { dat: "Đạt mục tiêu", that_bai: "Thất bại", het_han: "Hết hạn", dang_chay: "Đang chạy" };
const link = (ma) => `<a href="https://www.cloudstock.id.vn/bieu-do?ma=${ma}" target="_blank" rel="noopener">${ma}</a>`;
const tkPha = (x) => (x.khung === "ngay" && TK[x.khoa] ? `${so(TK[x.khoa].tc, 1)}% / ${so(TK[x.khoa].nn, 1)}%` : "–");
const tkPhaHon = (x) => (x.khung === "ngay" && TK[x.khoa] ? TK[x.khoa].tc - TK[x.khoa].nn : null);
const tkDang = (x) => {
  const k = x.hai ? `${x.khoa}|hai` : x.khoa;
  const t = TKD_[k];
  if (x.khung !== "ngay" || !t) return "–";
  return x.hai ? `lên ${so(t.len, 0)}% / xuống ${so(t.xuong, 0)}%` : `đúng hướng ${so(t.pha, 0)}% · hỏng ${so(t.hong, 0)}%`;
};

// A. Da pha vo, dang chay
const A = kq.filter((x) => x.loai === "da_pha_vo" && x.ketQua === "dang_chay").map((x) => {
  const len = x.huong > 0;
  const toiMT = (x.mucTieu / x.gia - 1) * 100, toiCL = (x.catLo / x.gia - 1) * 100;
  const rr = len ? (x.mucTieu - x.gia) / (x.gia - x.catLo) : (x.gia - x.mucTieu) / (x.catLo - x.gia);
  const tienDo = (x.gia - x.giaPhaVo) / (x.mucTieu - x.giaPhaVo) * 100;
  return { ...x, toiMT, toiCL, rr, tienDo };
}).sort((a, b) => a.cach - b.cach || b.gtgd - a.gtgd);
// B. Dang hinh thanh
const vuaPha = new Set(kq.filter((x) => x.loai === "da_pha_vo" && x.cach === 0).map((x) => x.ma + x.khung + x.khoa));
const B = kq.filter((x) => x.loai === "dang_hinh_thanh" && !vuaPha.has(x.ma + x.khung + x.khoa)).map((x) => {
  const len = x.huong > 0;
  const rr = len ? (x.mucTieu - x.mucPhaVo) / (x.mucPhaVo - x.catLo) : (x.mucPhaVo - x.mucTieu) / (x.catLo - x.mucPhaVo);
  return { ...x, rr, mtPct: (x.mucTieu / x.mucPhaVo - 1) * 100, clPct: (x.catLo / x.mucPhaVo - 1) * 100 };
}).sort((a, b) => Math.abs(a.cachPhaVoPct) - Math.abs(b.cachPhaVoPct));
// C. Da co ket qua trong 10 phien / 6 tuan
const C = kq.filter((x) => x.loai === "da_pha_vo" && x.ketQua !== "dang_chay").sort((a, b) => (b.tKQ || "").localeCompare(a.tKQ || ""));

const dongA = A.map((x) => `<tr data-ut="${uuTien(x) ? 1 : 0}" data-h="${x.huong}" data-k="${x.khung}">
<td>${link(x.ma)}</td><td>${x.khung === "ngay" ? "Ngày" : "Tuần"}</td><td>${esc(x.ten)}</td><td>${huongO(x.huong)}</td>
<td data-v="${x.tPhaVo}">${x.khung === "tuan" ? "tuần " + ngay(x.tPhaVo).slice(0, 5) : ngay(x.tPhaVo)}<br><small>${x.cach === 0 ? "nến cuối" : `${x.cach} ${x.khung === "ngay" ? "phiên" : "tuần"} trước`}</small></td>
<td data-v="${x.giaPhaVo}"><b>${so(x.giaPhaVo)}</b></td><td data-v="${x.gia}">${so(x.gia)}</td>
<td data-v="${x.mucTieu}" class="len">${so(x.mucTieu)}<br><small>${pct(x.toiMT)}</small></td>
<td data-v="${x.catLo}" class="xuong">${so(x.catLo)}<br><small>${pct(x.toiCL)}</small></td>
<td data-v="${x.tienDo}">${so(x.tienDo, 0)}%</td><td data-v="${x.rr}">${so(x.rr, 1)}</td>
<td data-v="${tkPhaHon(x) ?? -99}">${tkPha(x)}</td><td data-v="${x.gtgd}">${so(x.gtgd, 1)}</td>
<td class="diem">${diemStr(x)}</td></tr>`).join("\n");
const dongB = B.map((x) => `<tr data-ut="${uuTien(x) ? 1 : 0}" data-h="${x.huong}" data-k="${x.khung}">
<td>${link(x.ma)}</td><td>${x.khung === "ngay" ? "Ngày" : "Tuần"}</td><td>${esc(tenHien(x))}</td><td>${huongO(x.huong)}</td>
<td data-v="${x.gia}">${so(x.gia)}</td>
<td data-v="${x.mucPhaVo}"><b>${x.huong > 0 ? "Đóng cửa trên" : "Đóng cửa dưới"} ${so(x.mucPhaVo)}</b><br><small>cách ${pct(x.cachPhaVoPct)}</small></td>
<td data-v="${x.mucTieu}" class="len">${so(x.mucTieu)}<br><small>${pct(x.mtPct)} từ điểm vào</small></td>
<td data-v="${x.catLo}" class="xuong">${so(x.catLo)}<br><small>${pct(x.clPct)} từ điểm vào</small></td>
<td data-v="${x.rr}">${so(x.rr, 1)}</td><td>${tkDang(x)}</td><td data-v="${x.gtgd}">${so(x.gtgd, 1)}</td>
<td class="diem">${diemStr(x)}</td></tr>`).join("\n");
const dongC = C.map((x) => `<tr data-ut="${uuTien(x) ? 1 : 0}" data-h="${x.huong}" data-k="${x.khung}">
<td>${link(x.ma)}</td><td>${x.khung === "ngay" ? "Ngày" : "Tuần"}</td><td>${esc(x.ten)}</td><td>${huongO(x.huong)}</td>
<td data-v="${x.tPhaVo}">${ngay(x.tPhaVo)}</td><td data-v="${x.giaPhaVo}">${so(x.giaPhaVo)}</td><td>${so(x.mucTieu)}</td><td>${so(x.catLo)}</td>
<td class="${x.ketQua === "dat" ? "len" : "xuong"}">${KQ_TEN[x.ketQua]}<br><small>${ngay(x.tKQ)}</small></td><td data-v="${x.gia}">${so(x.gia)}</td><td data-v="${x.gtgd}">${so(x.gtgd, 1)}</td></tr>`).join("\n");

const html = `<!DOCTYPE html><html lang="vi"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Mẫu hình giá toàn thị trường – phiên ${ngay(NGAY_CUOI)}</title>
<style>
:root{--nen:#0f1117;--the:#171a23;--vien:#2a2f3d;--chu:#e7e9ee;--mo:#9aa3b2;--tim:#6C5CE7;--xanh:#22C55E;--do:#EF4444;--vang:#F6C544}
*{box-sizing:border-box}body{margin:0;background:var(--nen);color:var(--chu);font:14px/1.5 "Open Sans",system-ui,sans-serif}
.khung{max-width:1500px;margin:0 auto;padding:20px}h1{font-size:22px;margin:0 0 4px}h2{font-size:17px;margin:28px 0 6px}
.mo{color:var(--mo)}.len{color:var(--xanh)}.xuong{color:var(--do)}small{color:var(--mo);font-size:11.5px}
.tom{background:var(--the);border:1px solid var(--vien);border-radius:10px;padding:14px 16px;margin:14px 0}
.tom li{margin:3px 0}.loc{display:flex;flex-wrap:wrap;gap:14px;align-items:center;margin:10px 0;position:sticky;top:0;background:var(--nen);padding:8px 0;z-index:2}
.loc label{display:flex;gap:6px;align-items:center;cursor:pointer}.loc input[type=search]{background:var(--the);border:1px solid var(--vien);color:var(--chu);border-radius:6px;padding:5px 9px}
select{background:var(--the);color:var(--chu);border:1px solid var(--vien);border-radius:6px;padding:4px 6px}
.bang{overflow-x:auto;border:1px solid var(--vien);border-radius:10px}table{border-collapse:collapse;width:100%;min-width:1100px}
th,td{padding:7px 9px;border-bottom:1px solid var(--vien);text-align:left;vertical-align:top;white-space:nowrap}
th{background:var(--the);position:sticky;top:0;cursor:pointer;font-size:12.5px;color:var(--mo);user-select:none}th:hover{color:var(--chu)}
td.diem{white-space:normal;min-width:260px;font-size:12px;color:var(--mo)}tr:hover td{background:rgba(108,92,231,.07)}
a{color:#a99cff;font-weight:700;text-decoration:none}a:hover{text-decoration:underline}.dem{color:var(--mo);font-size:13px}
</style></head><body><div class="khung">
<h1>Mẫu hình giá toàn thị trường</h1>
<div class="mo">Dữ liệu đóng cửa phiên ${ngay(NGAY_CUOI)} (giá điều chỉnh, nghìn đồng) · quét ${soMaXet} mã · cùng bộ nhận diện với chip "Mẫu hình giá" trên /bieu-do · khung ngày và khung tuần</div>
<div class="tom"><b>Đọc trước khi dùng</b><ul>
<li><b>Điểm vào</b> của mẫu hình chưa phá vỡ = giá <b>đóng cửa</b> vượt mức phá vỡ (không phải chạm trong phiên). Mẫu hình đã phá vỡ thì điểm vào chuẩn là giá đóng cửa nến phá vỡ; nếu mua bây giờ thì tính lời/lỗ từ giá hiện tại (cột “Còn tới mục tiêu / vô hiệu”).</li>
<li><b>Mục tiêu</b> = đo theo chiều cao mẫu hình. <b>Mức vô hiệu</b> = cắt lỗ theo mẫu hình; chạm là mẫu hình hỏng.</li>
<li><b>Thống kê lịch sử</b> (390 mã, 11 năm, khung ngày): gần như mọi mẫu hình chạm mục tiêu <b>không nhiều hơn</b> một đường giá ngẫu nhiên có cùng mục tiêu / cắt lỗ. Mẫu hình chưa phá vỡ chỉ phá đúng hướng trong 20 phiên khoảng 30–55%. Xem đây là bản đồ các mức giá, không phải tín hiệu mua bán.</li>
<li>Mẫu hình <span class="xuong">▼ Giảm</span>: thị trường cơ sở không bán khống được → đọc là “đang cầm thì cân nhắc hạ tỷ trọng / chưa nên mua”.</li>
<li>“Mã ưu tiên” = giá ≥ 10, GTGD TB20 ≥ 10 tỷ, KL TB20 ≥ 500 nghìn cp (giống bộ lọc web).</li></ul></div>
<div class="loc"><label><input type="checkbox" id="ut"> Chỉ mã ưu tiên (thanh khoản tốt)</label>
<label>Hướng <select id="h"><option value="">Tất cả</option><option value="1">▲ Tăng</option><option value="-1">▼ Giảm</option></select></label>
<label>Khung <select id="k"><option value="">Ngày + Tuần</option><option value="ngay">Ngày</option><option value="tuan">Tuần</option></select></label>
<input type="search" id="tim" placeholder="Tìm mã / mẫu hình…"></div>

<h2>A. Đã phá vỡ, còn hiệu lực (chưa chạm mục tiêu, chưa chạm mức vô hiệu) <span class="dem" data-dem="A"></span></h2>
<div class="mo">Phá vỡ trong 10 phiên (ngày) / 6 tuần (tuần) gần nhất. Tiến độ = % quãng từ giá phá vỡ tới mục tiêu mà giá hiện tại đã đi. R:R tính từ giá hiện tại.</div>
<div class="bang"><table id="A"><thead><tr><th>Mã</th><th>Khung</th><th>Mẫu hình</th><th>Hướng</th><th>Ngày phá vỡ</th><th>Điểm vào (giá phá vỡ)</th><th>Giá hiện tại</th><th>Mục tiêu (còn %)</th><th>Mức vô hiệu (còn %)</th><th>Tiến độ</th><th>R:R từ giá hiện tại</th><th>Lịch sử đạt / ngẫu nhiên</th><th>GTGD TB20 (tỷ)</th><th>Các điểm chính</th></tr></thead><tbody>
${dongA}</tbody></table></div>

<h2>B. Đang hình thành, chờ phá vỡ <span class="dem" data-dem="B"></span></h2>
<div class="mo">Xếp theo khoảng cách tới mức phá vỡ (gần nhất trước). Hộp đi ngang / tam giác cân chưa biết phía nào nên có 2 dòng (phá lên / phá xuống). R:R tính từ điểm vào.</div>
<div class="bang"><table id="B"><thead><tr><th>Mã</th><th>Khung</th><th>Mẫu hình</th><th>Hướng</th><th>Giá hiện tại</th><th>Điểm vào (mức phá vỡ)</th><th>Mục tiêu</th><th>Mức vô hiệu / cắt lỗ</th><th>R:R</th><th>Lịch sử 20 phiên sau (khung ngày)</th><th>GTGD TB20 (tỷ)</th><th>Các điểm chính</th></tr></thead><tbody>
${dongB}</tbody></table></div>

<h2>C. Đã có kết quả gần đây (phá vỡ trong 10 phiên / 6 tuần) <span class="dem" data-dem="C"></span></h2>
<div class="bang"><table id="C"><thead><tr><th>Mã</th><th>Khung</th><th>Mẫu hình</th><th>Hướng</th><th>Ngày phá vỡ</th><th>Giá phá vỡ</th><th>Mục tiêu</th><th>Mức vô hiệu</th><th>Kết quả</th><th>Giá hiện tại</th><th>GTGD TB20 (tỷ)</th></tr></thead><tbody>
${dongC}</tbody></table></div>
<p class="mo" style="margin-top:24px">Tham khảo kỹ thuật, không phải khuyến nghị mua bán. Bấm mã để mở biểu đồ CloudStock; bật “Mẫu hình giá” để xem hình vẽ.</p>
</div><script>
const $=(s)=>document.querySelector(s);
function loc(){const ut=$("#ut").checked,h=$("#h").value,k=$("#k").value,q=$("#tim").value.trim().toLowerCase();
for(const id of ["A","B","C"]){let n=0;for(const tr of document.querySelectorAll("#"+id+" tbody tr")){const ok=(!ut||tr.dataset.ut==="1")&&(!h||tr.dataset.h===h)&&(!k||tr.dataset.k===k)&&(!q||tr.textContent.toLowerCase().includes(q));tr.style.display=ok?"":"none";if(ok)n++;}
document.querySelector('[data-dem="'+id+'"]').textContent="("+n+" dòng)";}}
for(const el of ["#ut","#h","#k","#tim"])$(el).addEventListener("input",loc);
for(const th of document.querySelectorAll("th")){th.addEventListener("click",()=>{const tb=th.closest("table").tBodies[0],i=[...th.parentNode.children].indexOf(th),tang=th.dataset.s!=="1";th.dataset.s=tang?"1":"0";
const v=(tr)=>{const td=tr.children[i];const d=td?.dataset.v;return d!=null&&d!==""&&!isNaN(+d)?+d:(td?.textContent||"")};
[...tb.rows].sort((a,b)=>{const x=v(a),y=v(b);const r=typeof x==="number"&&typeof y==="number"?x-y:String(x).localeCompare(String(y),"vi");return tang?r:-r}).forEach(r=>tb.appendChild(r));});}
loc();
</script></body></html>`;
writeFileSync(OUT, html);
console.log("A", A.length, "B", B.length, "C", C.length, "uu tien A", A.filter(uuTien).length, "B", B.filter(uuTien).length);

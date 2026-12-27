"use client";

import { useState } from "react";
import { soVN } from "@/lib/soVN";

// BIEU DO TAI CHINH THEO QUY cua 1 ma (27/12/2026): 4 bieu do cot nho, moi bieu do 1 truc. chuoi = lib/chuoiBctc.js ([quy, doanhThu, lnst, taiSan, no, dongTienKD], ty dong).
// Re chuot / cham vao cot de xem so cua quy do + so voi cung ky nam truoc.
const MUTED = "var(--mo)";
const TIM = "var(--tim-nhat)";
const sans = { fontFamily: "var(--font-chu)" };

const tenQuy = (q) => `Q${Math.ceil(Number(q.slice(5, 7)) / 3)}/${q.slice(2, 4)}`;
const so = (v) => (v == null ? "—" : `${soVN(v, Math.abs(v) >= 100 ? 0 : 1)} tỷ`);
// cung quy nam truoc (khong lay theo vi tri vi co ma thieu quy)
const cungKy = (chuoi, i, cot) => {
  const q = chuoi[i][0];
  const truoc = chuoi.find((d) => d[0] === `${Number(q.slice(0, 4)) - 1}${q.slice(4)}`);
  const a = chuoi[i][cot], b = truoc?.[cot];
  return a == null || !(b > 0) ? null : (a / b - 1) * 100;
};
// cot bo tron 2 goc o dau so lieu, day vuong sat duong 0
const hinhCot = (x, y0, y1, rong) => {
  const cao = Math.abs(y1 - y0);
  const r = Math.min(4, rong / 2, cao);
  const h = y1 < y0 ? 1 : -1; // 1: cot di len
  return `M${x},${y0} V${y1 + h * r} Q${x},${y1} ${x + r},${y1} H${x + rong - r} Q${x + rong},${y1} ${x + rong},${y1 + h * r} V${y0} Z`;
};

function BieuDo({ ten, chuoi, loat }) {
  const [chon, setChon] = useState(null);
  const tatCa = chuoi.flatMap((d) => loat.map((l) => d[l.cot])).filter((v) => v != null);
  if (!tatCa.length) return null;
  const i = chon ?? chuoi.length - 1;
  const W = 320, H = 128, T = 6, B = 18;
  const hi = Math.max(0, ...tatCa), lo = Math.min(0, ...tatCa);
  const y = (v) => T + ((hi - v) / (hi - lo || 1)) * (H - T - B);
  const buoc = W / chuoi.length;
  const rong = Math.min(22, (buoc - 8 - (loat.length - 1) * 2) / loat.length);
  const cach = chuoi.length > 6 ? 2 : 1;
  return (
    <div className="rounded-xl border p-3 min-w-0" style={{ borderColor: "var(--vien)" }}>
      <p className="text-xs" style={{ ...sans, fontWeight: 700 }}>
        {ten}
      </p>
      <p className="text-[11px] leading-snug mb-1 min-h-[2.75em] tabular-nums" style={{ color: MUTED }} aria-live="polite">
        {tenQuy(chuoi[i][0])}:{" "}
        {loat.map((l, k) => {
          const v = chuoi[i][l.cot];
          const doi = cungKy(chuoi, i, l.cot);
          return (
            <span key={l.cot}>
              {k > 0 && " · "}
              {loat.length > 1 && (
                <>
                  <span className="inline-block w-2 h-2 rounded-sm mr-1" style={{ background: l.mau(1) }} />
                  {l.ten}{" "}
                </>
              )}
              <b style={{ color: "var(--chu)" }}>{so(v)}</b>
              {doi != null && ` (${doi > 0 ? "+" : ""}${soVN(doi, 0)}% so cùng kỳ)`}
            </span>
          );
        })}
      </p>
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-auto" role="img" aria-label={`${ten} theo quý: ${chuoi.map((d) => `${tenQuy(d[0])} ${loat.map((l) => so(d[l.cot])).join(", ")}`).join("; ")}`} onPointerLeave={() => setChon(null)}>
        {chuoi.map((d, k) => {
          const x0 = k * buoc + (buoc - rong * loat.length - (loat.length - 1) * 2) / 2;
          return (
            <g key={d[0]} opacity={chon == null || chon === k ? 1 : 0.45}>
              {loat.map((l, j) => (d[l.cot] == null ? null : <path key={l.cot} d={hinhCot(x0 + j * (rong + 2), y(0), y(d[l.cot]), rong)} fill={l.mau(d[l.cot])} />))}
              {(chuoi.length - 1 - k) % cach === 0 && (
                <text x={k * buoc + buoc / 2} y={H - 4} fontSize="11" textAnchor="middle" fill={MUTED}>
                  {tenQuy(d[0])}
                </text>
              )}
              <rect x={k * buoc} y="0" width={buoc} height={H} fill="transparent" onPointerEnter={() => setChon(k)} onPointerDown={() => setChon(k)} />
            </g>
          );
        })}
        <line x1="0" x2={W} y1={y(0)} y2={y(0)} stroke="var(--vien)" />
      </svg>
    </div>
  );
}

export default function BieuDoTaiChinh({ chuoi, loai }) {
  if (!chuoi || chuoi.length < 2) return null;
  const mot = (cot, mau) => [{ cot, ten: "", mau }];
  const theoDau = (v) => (v >= 0 ? "var(--xanh)" : "var(--do)");
  return (
    <div className="mb-4" data-may="ptcb-bieu-do">
      <h3 className="text-sm mb-2" style={{ ...sans, fontWeight: 700 }}>
        Kết quả kinh doanh theo quý
      </h3>
      <div className="grid gap-3 sm:grid-cols-2">
        <BieuDo ten={loai === "nh" ? "Tổng thu nhập hoạt động" : loai === "ck" ? "Doanh thu hoạt động" : "Doanh thu thuần"} chuoi={chuoi} loat={mot(1, () => TIM)} />
        <BieuDo ten="Lợi nhuận sau thuế (cổ đông công ty mẹ)" chuoi={chuoi} loat={mot(2, theoDau)} />
        <BieuDo
          ten="Tổng tài sản và nợ phải trả"
          chuoi={chuoi}
          loat={[
            { cot: 3, ten: "Tài sản", mau: () => TIM },
            { cot: 4, ten: "Nợ", mau: () => "var(--vang)" },
          ]}
        />
        <BieuDo ten="Dòng tiền từ kinh doanh" chuoi={chuoi} loat={mot(5, theoDau)} />
      </div>
      <p className="text-[11px] mt-1.5" style={{ color: MUTED }}>
        Số hợp nhất từng quý. Biểu đồ lợi nhuận chỉ tính phần của cổ đông công ty mẹ; các ô và bảng khác trong mục này tính cả tập đoàn (gồm cổ đông thiểu số) nên tỷ lệ tăng giảm có thể khác. Doanh nghiệp bán bớt hoặc ngừng hợp nhất công ty con thì doanh thu, tài sản có thể giảm đột ngột dù hoạt động còn lại không đổi.
      </p>
    </div>
  );
}

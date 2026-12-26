"use client";

// HANG LOC NHANH THEO DIEN BIEN PHIEN (26/12/2026, hoc theo thanh "Loc nhanh" cua bang gia FireAnt): Tang / Giam / Tran / San / KL dot bien / khoi ngoai.
// Chon 1 nut, bam lai de bo. So tren moi nut dem tren danh sach SAU cac bo loc khac, TRUOC nut dang chon. Cach tinh: lib/phienNay.js.
import { LOC_PHIEN } from "@/lib/phienNay";
import { soVN } from "@/lib/soVN";

const VIEN = "var(--vien)";
const NEN_CARD = "var(--card)";
const MUTED = "var(--mo)";
const MAU = { xanh: "var(--xanh)", do: "var(--do)" };
const PRIMARY = "#6C5CE7";

export default function LocPhien({ ngay, dang, onChon, dem, nnRong }) {
  return (
    <div className="flex items-center gap-1.5 overflow-x-auto px-3 pb-2 [scrollbar-width:none]" role="toolbar" aria-label="Lọc nhanh theo diễn biến phiên">
      <span className="shrink-0 text-[12px]" style={{ color: MUTED }}>
        {ngay ? `Phiên ${ngay}` : "Phiên gần nhất"}
      </span>
      {LOC_PHIEN.map((m) => {
        const chon = dang === m.k;
        return (
          <button
            key={m.k}
            type="button"
            aria-pressed={chon}
            onClick={() => onChon(chon ? null : m.k)}
            title={m.moTa}
            className="shrink-0 h-7 px-2.5 rounded-full border inline-flex items-center gap-1.5 text-[12px] whitespace-nowrap"
            style={chon ? { background: PRIMARY, borderColor: PRIMARY, color: "#fff", fontWeight: 700 } : { borderColor: VIEN, background: NEN_CARD }}
          >
            {m.nhan}
            <b className="tabular-nums" style={chon ? undefined : { color: dem[m.k] ? (MAU[m.mau] ?? "var(--chu)") : MUTED }}>
              {dem[m.k] ?? "…"}
            </b>
          </button>
        );
      })}
      {nnRong != null && (
        <span className="shrink-0 pl-1 text-[12px] whitespace-nowrap" style={{ color: MUTED }} title="Tổng mua ròng trừ bán ròng của khối ngoại, cộng trên các mã đang hiện">
          Khối ngoại ròng cả danh sách:{" "}
          <b className="tabular-nums" style={{ color: nnRong > 0 ? MAU.xanh : nnRong < 0 ? MAU.do : "var(--chu)" }}>
            {nnRong > 0 ? "+" : nnRong < 0 ? "−" : ""}
            {soVN(Math.abs(nnRong), 0)} tỷ
          </b>
        </span>
      )}
    </div>
  );
}

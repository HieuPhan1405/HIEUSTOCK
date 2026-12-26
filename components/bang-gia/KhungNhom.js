"use client";

import { useMemo } from "react";
import { soVN } from "@/lib/soVN";
import { klGon, nhomTheoNganh } from "@/lib/bangGiaBang";
import { NGANH_NHAN } from "@/lib/nganh";
import { mauDau, mauLoai } from "@/components/bang-gia/mau";

// GOC NHIN "NHOM": moi nhom 1 cot (VN30 roi den cac nganh theo gia tri giao dich), ma tang manh xep tren.
export default function KhungNhom({ ds, chon, onChon }) {
  const nhom = useMemo(() => nhomTheoNganh(ds), [ds]);
  if (!nhom.length) return <p className="p-4 text-sm" style={{ color: "var(--mo)" }}>Không có mã nào khớp bộ lọc.</p>;
  return (
    <div className="flex gap-2 h-full overflow-x-auto p-2" data-may="bang-gia-nhom">
      {nhom.map((n) => (
        <section key={n.khoa} className="flex flex-col flex-none w-[212px] min-h-0 rounded-lg border" style={{ borderColor: "var(--vien)", background: "var(--card)" }} aria-label={NGANH_NHAN[n.khoa] ?? n.khoa}>
          <h2 className="flex justify-between gap-2 px-2 py-1.5 text-xs font-bold border-b" style={{ borderColor: "var(--vien)" }}>
            <span className="truncate">{NGANH_NHAN[n.khoa] ?? n.khoa}</span>
            {n.pct != null && (
              <span className="tabular-nums" style={{ color: mauDau(n.pct) }} title="Trung bình % đổi giá của các mã trong cột">
                {n.pct > 0 ? "+" : ""}
                {soVN(n.pct, 2, true)}%
              </span>
            )}
          </h2>
          <ul className="flex-1 min-h-0 overflow-y-auto text-xs tabular-nums">
            {n.ds.map((r) => (
              <li key={r.ma}>
                <button type="button" onClick={() => onChon(r.ma)} aria-pressed={chon === r.ma} className="grid grid-cols-[1fr_auto_56px_52px] gap-1.5 w-full px-2 py-1 text-right hover:bg-[color:var(--hover-nhe)]" style={{ color: mauLoai(r.loai), background: chon === r.ma ? "var(--hover-dam)" : undefined }}>
                  <span className="text-left font-bold">{r.ma}</span>
                  <span>{r.gia == null ? "—" : soVN(r.gia, 2, true)}</span>
                  <span>{r.pct == null ? "" : `${r.pct > 0 ? "+" : ""}${soVN(r.pct, 2, true)}%`}</span>
                  <span style={{ color: "var(--mo)" }}>{klGon(r.kl)}</span>
                </button>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}

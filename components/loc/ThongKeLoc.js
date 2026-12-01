"use client";

// TAB "THONG KE" cua ket qua loc: vai con so chung + chia theo nganh (bam ten nganh de loc theo nganh do). Tinh o lib/thongKeLoc.js.
import { useMemo } from "react";
import { thongKeKetQua } from "@/lib/thongKeLoc";
import { soVN, pctVN } from "@/lib/soVN";

const VIEN = "var(--vien)";
const MUTED = "var(--mo)";
const TEXT = "var(--chu)";
const XANH = "var(--xanh)";
const DO = "var(--do)";
const PRIMARY = "#6C5CE7";
const FONT = "var(--font-chu)";

const mauDoi = (v) => (v > 0 ? XANH : v < 0 ? DO : TEXT);

export default function ThongKeLoc({ ds, nhanNganh, onChonNganh }) {
  const t = useMemo(() => thongKeKetQua(ds), [ds]);
  if (!t.so)
    return (
      <p className="px-3 py-8 text-sm text-center" style={{ color: MUTED }}>
        Chưa có mã nào khớp để thống kê.
      </p>
    );
  const oSo = [
    ["Số mã", soVN(t.so, 0)],
    ["Tăng · giảm · đứng", null],
    ["% hôm nay, trung bình", t.doiTB == null ? "—" : pctVN(t.doiTB, 2), mauDoi(t.doiTB)],
    ["GTGD TB20 cộng lại", `${soVN(t.gtgd, 0)} tỷ`],
    ["P/E trung vị", t.peTrungVi == null ? "—" : soVN(t.peTrungVi, 1)],
    ["P/B trung vị", t.pbTrungVi == null ? "—" : soVN(t.pbTrungVi, 2)],
    ["ROE trung vị", t.roeTrungVi == null ? "—" : `${soVN(t.roeTrungVi, 1)}%`],
  ];
  const nhieuNhat = t.nganh[0]?.so ?? 1;
  const th = "sticky top-0 py-1.5 px-2.5 text-[12px] font-semibold border-b whitespace-nowrap";
  const td = "py-1.5 px-2.5 text-[13px] tabular-nums whitespace-nowrap border-b";
  return (
    <div>
      <dl className="grid grid-cols-2 sm:grid-cols-4 2xl:grid-cols-7 gap-px border-b" style={{ background: VIEN, borderColor: VIEN }}>
        {oSo.map(([nhan, gia, mau]) => (
          <div key={nhan} className="px-3 py-2" style={{ background: "var(--nen)" }}>
            <dt className="text-[11px]" style={{ color: MUTED }}>
              {nhan}
            </dt>
            <dd className="text-[18px] font-bold tabular-nums" style={{ color: mau ?? TEXT, fontFamily: FONT }}>
              {gia ?? (
                <>
                  <span style={{ color: XANH }}>{t.tang}</span> · <span style={{ color: DO }}>{t.giam}</span> · {t.dung}
                </>
              )}
            </dd>
          </div>
        ))}
      </dl>
      <table className="w-full" style={{ fontFamily: FONT }}>
        <thead>
          <tr style={{ color: MUTED }}>
            {["Ngành", "Số mã", "Tăng", "Giảm", "% hôm nay TB", "Vốn hoá (tỷ)"].map((n, i) => (
              <th key={n} className={`${th} ${i ? "text-right" : "text-left"}`} style={{ background: "var(--nen)", borderColor: VIEN }}>
                {n}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {t.nganh.map((n) => (
            <tr key={n.ma || "khac"} className="hover:bg-[color:var(--hover-nhe)]">
              <td className={`${td} w-full`} style={{ borderColor: "var(--vien-nhe)" }}>
                <span className="flex items-center gap-3">
                  {n.ma ? (
                    <button type="button" onClick={() => onChonNganh(n.ma)} className="w-[220px] max-w-[46vw] truncate text-left hover:underline" style={{ color: TEXT }} title="Chỉ lọc ngành này">
                      {nhanNganh[n.ma] ?? n.ma}
                    </button>
                  ) : (
                    <span className="w-[220px] max-w-[46vw]" style={{ color: MUTED }}>
                      Chưa phân ngành
                    </span>
                  )}
                  <span className="hidden md:block flex-1 h-2" aria-hidden="true">
                    <span className="block h-full rounded-sm" style={{ width: `${(n.so / nhieuNhat) * 100}%`, background: PRIMARY }} />
                  </span>
                </span>
              </td>
              <td className={`${td} text-right font-bold`} style={{ borderColor: "var(--vien-nhe)" }}>
                {n.so}
              </td>
              <td className={`${td} text-right`} style={{ borderColor: "var(--vien-nhe)", color: n.tang ? XANH : MUTED }}>
                {n.tang}
              </td>
              <td className={`${td} text-right`} style={{ borderColor: "var(--vien-nhe)", color: n.giam ? DO : MUTED }}>
                {n.giam}
              </td>
              <td className={`${td} text-right`} style={{ borderColor: "var(--vien-nhe)", color: mauDoi(n.doiTB) }}>
                {n.doiTB == null ? "—" : pctVN(n.doiTB, 2)}
              </td>
              <td className={`${td} text-right`} style={{ borderColor: "var(--vien-nhe)" }}>
                {soVN(n.vonHoa, 0)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

"use client";

import { soVN } from "@/lib/soVN";
import { loaiGia, xepSoLenh } from "@/lib/bangGia";

// KHOI "BANG GIA" cua 1 ma (26/12/2026): tran / tham chieu / san + so lenh 3 buoc gia tot nhat.
// Du lieu nam san trong tom tat dong tien (tomTat.tc / tran / san / so), engine gui khoang 1 phut / lan: la ANH CHUP, khong phai bang gia truc tiep. Ma chua co du lieu thi khong hien gi.
const MUTED = "var(--mo)";
const TEXT = "var(--chu)";
const sans = { fontFamily: "var(--font-chu)" };
const MAU = { tran: "#A855F7", san: "#0891B2", tc: "var(--vang)", tang: "var(--xanh)", giam: "var(--do)" };
const gia2 = (x) => soVN(x, 2, true);
const nenKL = (mau, tiLe, huong) => ({ background: `linear-gradient(to ${huong}, color-mix(in srgb, ${mau} 18%, transparent) ${tiLe}%, transparent ${tiLe}%)` });

export default function BangGiaMa({ t, luc = "", className = "", ghiChu = "Sổ lệnh là ảnh chụp, làm mới khoảng mỗi phút; không dùng để đặt lệnh." }) {
  const so = xepSoLenh(t?.so);
  const coBienDo = t?.tc > 0;
  if (!so && !coBienDo) return null;
  const mauGia = (g) => MAU[loaiGia(g, t)] ?? TEXT;
  // ty le du mua / du ban cua 3 buoc gia tot nhat
  const tongCho = so ? so.tongMua + so.tongBan : 0;
  const pctMua = tongCho > 0 ? Math.round((so.tongMua / tongCho) * 100) : null;
  const oKL = (buoc, mau, huong, canh) => (
    <td className={`py-0.5 px-1 ${canh}`} style={buoc ? nenKL(mau, Math.round((buoc[1] / so.lonNhat) * 100), huong) : undefined}>
      {buoc ? soVN(buoc[1], 0) : "—"}
    </td>
  );
  const oGia = (buoc, canh) => (
    <td className={`py-0.5 px-1 font-bold ${canh}`} style={{ color: buoc ? mauGia(buoc[0]) : MUTED }}>
      {buoc ? gia2(buoc[0]) : "—"}
    </td>
  );
  return (
    <div className={className} data-may="bang-gia" style={sans}>
      <div className="flex items-baseline justify-between gap-2 mb-1.5">
        <p className="text-[11px] font-semibold" style={{ color: MUTED }}>Bảng giá</p>
        {luc && <span className="text-[11px]" style={{ color: MUTED }}>{luc}</span>}
      </div>
      {coBienDo && (
        <dl className="grid grid-cols-3 gap-1 text-center text-xs tabular-nums">
          {[["Trần", t.tran, MAU.tran], ["Tham chiếu", t.tc, MAU.tc], ["Sàn", t.san, MAU.san]].map(([ten, g, mau]) => (
            <div key={ten} className="rounded-md border py-1" style={{ borderColor: "var(--vien)" }}>
              <dt className="text-[11px]" style={{ color: MUTED }}>{ten}</dt>
              <dd className="font-bold" style={{ color: mau }}>{gia2(g)}</dd>
            </div>
          ))}
        </dl>
      )}
      {so && (
        <>
          {pctMua != null && (
            <div className="mt-1.5" title="Tính trên khối lượng chờ ở 3 bước giá tốt nhất">
              <div className="flex h-1.5 rounded-full overflow-hidden" aria-hidden="true">
                <div style={{ width: `${pctMua}%`, background: MAU.tang }} />
                <div style={{ width: `${100 - pctMua}%`, background: MAU.giam }} />
              </div>
              <div className="flex justify-between text-[11px] tabular-nums mt-0.5">
                <span style={{ color: MAU.tang }}>Dư mua {pctMua}%</span>
                <span style={{ color: MAU.giam }}>Dư bán {100 - pctMua}%</span>
              </div>
            </div>
          )}
          <table className="w-full text-xs tabular-nums mt-1.5" aria-label="Sổ lệnh 3 bước giá">
            <thead>
              <tr className="text-[11px]" style={{ color: MUTED }}>
                <th className="py-0.5 px-1 font-normal text-left">KL mua</th>
                <th className="py-0.5 px-1 font-normal text-right">Giá mua</th>
                <th className="py-0.5 px-1 font-normal text-left">Giá bán</th>
                <th className="py-0.5 px-1 font-normal text-right">KL bán</th>
              </tr>
            </thead>
            <tbody>
              {so.dong.map((d, i) => (
                <tr key={i} style={{ color: TEXT }}>
                  {oKL(d.mua, MAU.tang, "left", "text-left")}
                  {oGia(d.mua, "text-right")}
                  {oGia(d.ban, "text-left")}
                  {oKL(d.ban, MAU.giam, "right", "text-right")}
                </tr>
              ))}
              <tr className="text-[11px] border-t" style={{ color: MUTED, borderColor: "var(--vien)" }}>
                <td className="py-0.5 px-1" colSpan={2}>Tổng {soVN(so.tongMua, 0)}</td>
                <td className="py-0.5 px-1 text-right" colSpan={2}>Tổng {soVN(so.tongBan, 0)}</td>
              </tr>
            </tbody>
          </table>
          <p className="text-[11px] leading-snug mt-0.5" style={{ color: MUTED }}>
            {ghiChu}
          </p>
        </>
      )}
    </div>
  );
}

"use client";

import { useState } from "react";
import { soVN } from "@/lib/soVN";
import { mauDau } from "@/components/bang-gia/mau";
import { sapXep } from "@/lib/bangGiaBang";

// Bang HOP DONG TUONG LAI chi so VN30 / VN100 trong trang Bang gia. Bam 1 hop dong VN30 de xem bieu do.
const COT = [["ten", "Hợp đồng"], ["daoHan", "Đáo hạn"], ["tc", "TC"], ["gia", "Giá"], ["doi", "+/−"], ["pct", "%"], ["mo", "Mở"], ["cao", "Cao"], ["thap", "Thấp"], ["kl", "KL (HĐ)"], ["oi", "OI"], ["chenh", "Chênh cơ sở"]];
const d1 = (v) => (v == null ? "" : soVN(v, 1, true));
const dau = (v, n = 1) => (v == null ? "" : `${v > 0 ? "+" : ""}${soVN(v, n, true)}`);
const ngayVN = (s) => (s ? s.split("-").reverse().join("/") : "");

export default function BangPhaiSinh({ du, loi, chon, onChon }) {
  const [sap, setSap] = useState(null); // null = thu tu goc: VN30 roi VN100, theo ky han
  if (!du)
    return (
      <p className="p-4 text-sm" style={{ color: "var(--mo)" }}>
        {loi ? "Chưa tải được số phái sinh, đang thử lại…" : "Đang tải số phái sinh…"}
      </p>
    );
  return (
    <div data-may="bang-phai-sinh">
      <table className="cs-bg">
        <thead>
          <tr>
            {COT.map(([k, ten], i) => (
              <th key={k} scope="col" data-dau={i === 2 || i === 9 ? "1" : undefined} aria-sort={sap?.cot === k ? (sap.chieu > 0 ? "ascending" : "descending") : undefined}>
                <button type="button" onClick={() => setSap((c) => (c?.cot === k ? { cot: k, chieu: -c.chieu } : { cot: k, chieu: k === "ten" || k === "daoHan" ? 1 : -1 }))}>
                  {ten}
                  {sap?.cot === k ? (sap.chieu > 0 ? " ▲" : " ▼") : ""}
                </button>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {(sap ? sapXep(du.ds, sap) : du.ds).map((x) => {
            const coBieuDo = x.coSo === "VN30" && x.ten !== x.ma;
            const mau = mauDau(x.doi);
            return (
              <tr key={x.ma} data-chon={chon === x.ten ? "1" : undefined} onClick={coBieuDo ? () => onChon(x.ten) : undefined} style={coBieuDo ? undefined : { cursor: "default" }}>
                <th scope="row" title={`Mã giao dịch ${x.ma}`}>
                  {coBieuDo ? (
                    <button type="button" className="cs-bg-ma" style={{ color: mau }}>
                      {x.ten}
                    </button>
                  ) : (
                    <span className="font-bold" style={{ color: mau }}>{x.ten}</span>
                  )}
                </th>
                <td>{ngayVN(x.daoHan)}</td>
                <td data-dau="1" style={{ color: "var(--vang)" }}>{d1(x.tc)}</td>
                <td style={{ color: mau, fontWeight: 700 }}>{d1(x.gia)}</td>
                <td style={{ color: mau }}>{dau(x.doi)}</td>
                <td style={{ color: mau }}>{dau(x.pct, 2)}</td>
                <td>{d1(x.mo)}</td>
                <td>{d1(x.cao)}</td>
                <td>{d1(x.thap)}</td>
                <td data-dau="1">{x.kl == null ? "" : soVN(x.kl, 0)}</td>
                <td>{x.oi ? soVN(x.oi, 0) : "—"}</td>
                <td style={{ color: mauDau(x.chenh) }}>{dau(x.chenh)}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
      {!du.ds.length && (
        <p className="p-4 text-sm" style={{ color: "var(--mo)" }}>
          Nguồn chưa có giá hợp đồng nào.
        </p>
      )}
      <p className="px-2 py-2 text-[11px] leading-snug" style={{ color: "var(--mo)" }}>
        Số ngày {ngayVN(du.ngay)}. Chênh cơ sở = giá hợp đồng trừ điểm chỉ số VN30 / VN100 (âm: thị trường phái sinh đang định giá thấp hơn chỉ số). OI = số hợp đồng còn mở theo số công bố gần nhất. Nguồn VNDIRECT.
      </p>
    </div>
  );
}

"use client";

import { useMemo, useState } from "react";
import { soVN } from "@/lib/soVN";
import { klGon, sapXep } from "@/lib/bangGiaBang";
import { themSoCoSo } from "@/lib/chungQuyenTinh";
import { mauDau } from "@/components/bang-gia/mau";

// Bang CHUNG QUYEN trong trang Bang gia: gia khop + dieu khoan + hoa von tinh theo gia co so dang co tren bang. Bam 1 dong de xem ma co so.
const COT = [
  { k: "ma", nhan: "Mã CQ" },
  { k: "coSo", nhan: "Cơ sở" },
  { k: "tcph", nhan: "TCPH" },
  { k: "gia", nhan: "Giá", dau: true },
  { k: "doi", nhan: "+/−" },
  { k: "pct", nhan: "%" },
  { k: "kl", nhan: "KL" },
  { k: "gt", nhan: "GT (tỷ)" },
  { k: "giaCoSo", nhan: "Giá cơ sở", dau: true },
  { k: "giaTH", nhan: "Giá thực hiện" },
  { k: "tyLe", nhan: "Tỷ lệ" },
  { k: "hoaVon", nhan: "Hòa vốn" },
  { k: "canTang", nhan: "Cơ sở cần tăng %", moTa: "Giá cơ sở phải đổi bao nhiêu phần trăm mới đạt điểm hòa vốn nếu giữ đến đáo hạn (âm: đã vượt hòa vốn)" },
  { k: "conLai", nhan: "Còn (ngày)", dau: true },
];
const g2 = (v) => (v == null ? "" : soVN(v, 2, true));
const dau = (v) => (v == null ? "" : `${v > 0 ? "+" : ""}${soVN(v, 2, true)}`);

export default function BangChungQuyen({ du, loi, dsCoSo, tim, chon, onChon }) {
  const [sap, setSap] = useState({ cot: "gt", chieu: -1 });
  const ds = useMemo(() => (du ? themSoCoSo(du, dsCoSo) : []), [du, dsCoSo]);
  const hien = useMemo(() => {
    const tu = String(tim).toUpperCase().split(/[^A-Z0-9]+/).filter(Boolean);
    return sapXep(tu.length ? ds.filter((x) => tu.some((t) => x.ma.startsWith(t) || x.coSo.startsWith(t))) : ds, sap);
  }, [ds, tim, sap]);
  if (!du)
    return (
      <p className="p-4 text-sm" style={{ color: "var(--mo)" }}>
        {loi ? "Chưa tải được số chứng quyền, đang thử lại…" : "Đang tải số chứng quyền…"}
      </p>
    );
  return (
    <div data-may="bang-chung-quyen">
      <table className="cs-bg">
        <thead>
          <tr>
            {COT.map((c) => (
              <th key={c.k} scope="col" data-dau={c.dau ? "1" : undefined} title={c.moTa} aria-sort={sap.cot === c.k ? (sap.chieu > 0 ? "ascending" : "descending") : undefined}>
                <button type="button" onClick={() => setSap((s) => (s.cot === c.k ? { cot: c.k, chieu: -s.chieu } : { cot: c.k, chieu: ["ma", "coSo", "tcph", "canTang", "conLai"].includes(c.k) ? 1 : -1 }))}>
                  {c.nhan}
                  {sap.cot === c.k ? (sap.chieu > 0 ? " ▲" : " ▼") : ""}
                </button>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {hien.map((x) => {
            const mau = mauDau(x.doi);
            return (
              <tr key={x.ma} data-chon={chon === x.coSo ? "1" : undefined} onClick={() => onChon(x.coSo)}>
                <th scope="row">
                  <button type="button" className="cs-bg-ma" style={{ color: mau }}>
                    {x.ma}
                  </button>
                </th>
                <td style={{ fontWeight: 700 }}>{x.coSo}</td>
                <td>{x.tcph}</td>
                <td data-dau="1" style={{ color: mau, fontWeight: 700 }}>{g2(x.gia)}</td>
                <td style={{ color: mau }}>{dau(x.doi)}</td>
                <td style={{ color: mau }}>{dau(x.pct)}</td>
                <td>{klGon(x.kl)}</td>
                <td>{x.gt ? soVN(x.gt / 1e9, 2, true) : ""}</td>
                <td data-dau="1">{g2(x.giaCoSo)}</td>
                <td>{g2(x.giaTH)}</td>
                <td>{x.tyLe == null ? "" : `${soVN(x.tyLe, 2, true)}:1`}</td>
                <td>{g2(x.hoaVon)}</td>
                <td style={{ color: x.canTang != null && x.canTang <= 0 ? "var(--xanh)" : undefined }}>{dau(x.canTang)}</td>
                <td data-dau="1">{x.conLai ?? ""}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
      {!hien.length && (
        <p className="p-4 text-sm" style={{ color: "var(--mo)" }}>
          Không có chứng quyền nào khớp.
        </p>
      )}
      <p className="px-2 py-2 text-[11px] leading-snug" style={{ color: "var(--mo)" }}>
        Giá và giá thực hiện: nghìn đồng. Hòa vốn = giá thực hiện + giá chứng quyền × tỷ lệ chuyển đổi (chưa tính phí, thuế). Chứng quyền có thể mất toàn bộ tiền khi đáo hạn. Số ngày {du.ngay.split("-").reverse().join("/")}, nguồn VNDIRECT.
      </p>
    </div>
  );
}

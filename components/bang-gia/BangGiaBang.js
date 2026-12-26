"use client";

import { memo } from "react";
import { soVN } from "@/lib/soVN";
import { loaiGia } from "@/lib/bangGia";
import { klGon } from "@/lib/bangGiaBang";
import { NGANH_NHAN } from "@/lib/nganh";
import { MAU, mauLoai, mauDau } from "@/components/bang-gia/mau";

// BANG GIA dang luoi (ma co dinh ben trai, tieu de co dinh ben tren). Hai bo cot: "day" (bang dien day du) va "gon" (cho man hep / chia nhieu khung).
// kieu cot: gia (to mau theo tran / san / tham chieu), klGia (khoi luong di kem 1 muc gia, cung mau), kl, doi, pct, thuong.
const gia2 = (v) => (v == null ? "" : soVN(v, 2, true));
const C = (k, nhan, kieu, them = {}) => ({ k, nhan, kieu, ...them });

const BO_COT = {
  day: [
    { ten: "", cot: [C("tc", "TC", "tc"), C("tran", "Trần", "tran"), C("gsan", "Sàn", "san")] },
    { ten: "Bên mua", cot: [C("mg3", "Giá 3", "gia"), C("mk3", "KL 3", "klGia", { theo: "mg3" }), C("mg2", "Giá 2", "gia"), C("mk2", "KL 2", "klGia", { theo: "mg2" }), C("mg1", "Giá 1", "gia"), C("mk1", "KL 1", "klGia", { theo: "mg1" })] },
    { ten: "Khớp lệnh", nen: true, cot: [C("gia", "Giá", "gia"), C("klk", "KL", "klGia", { theo: "gia" }), C("doi", "+/−", "doi"), C("pct", "%", "pct")] },
    { ten: "Bên bán", cot: [C("bg1", "Giá 1", "gia"), C("bk1", "KL 1", "klGia", { theo: "bg1" }), C("bg2", "Giá 2", "gia"), C("bk2", "KL 2", "klGia", { theo: "bg2" }), C("bg3", "Giá 3", "gia"), C("bk3", "KL 3", "klGia", { theo: "bg3" })] },
    { ten: "", cot: [C("kl", "Tổng KL", "kl")] },
    { ten: "Giá", cot: [C("cao", "Cao", "gia"), C("tb", "TB", "gia"), C("thap", "Thấp", "gia")] },
    { ten: "Nước ngoài", cot: [C("nnm", "Mua", "kl"), C("nnb", "Bán", "kl")] },
  ],
  gon: [
    { ten: "", cot: [C("gia", "Giá", "gia"), C("doi", "+/−", "doi"), C("pct", "%", "pct")] },
    { ten: "Khối lượng", cot: [C("kl", "Tổng KL", "kl"), C("klDk", "Dự kiến/TB20", "lan", { moTa: "Khối lượng cả phiên dự kiến so với trung bình 20 phiên" })] },
    { ten: "", cot: [C("gt", "GT (tỷ)", "ty"), C("nnr", "NN ròng (tỷ)", "nnr"), C("nganh", "Ngành", "nganh")] },
  ],
};

function noiDung(r, c) {
  const v = r[c.k];
  switch (c.kieu) {
    case "tc":
      return [gia2(v), MAU.tc];
    case "tran":
      return [gia2(v), MAU.tran];
    case "san":
      return [gia2(v), MAU.san];
    case "gia":
      return [gia2(v), mauLoai(loaiGia(v, { tc: r.tc, tran: r.tran, san: r.gsan }))];
    case "klGia":
      return [klGon(v), mauLoai(loaiGia(r[c.theo], { tc: r.tc, tran: r.tran, san: r.gsan }))];
    case "kl":
      return [klGon(v), undefined];
    case "doi":
      return [v == null ? "" : `${v > 0 ? "+" : ""}${soVN(v, 2, true)}`, mauLoai(r.loai)];
    case "pct":
      return [v == null ? "" : `${v > 0 ? "+" : ""}${soVN(v, 2, true)}`, mauLoai(r.loai)];
    case "lan":
      return [v == null ? "" : `${soVN(v, 1, true)}×`, v >= 2 ? "var(--vang)" : undefined];
    case "ty":
      return [!v ? "" : v < 0.05 ? "<0,1" : soVN(v, v >= 100 ? 0 : 1), undefined];
    case "nnr":
      return [v == null || v === 0 ? "" : `${v > 0 ? "+" : ""}${soVN(v / 1000, Math.abs(v) >= 100000 ? 0 : 1)}`, mauDau(v)];
    case "nganh":
      return [NGANH_NHAN[v] ?? v, "var(--mo)"];
    default:
      return [v ?? "", undefined];
  }
}

// nhay: chuoi cac cot vua doi so voi goi truoc (",gia,kl,") -> nhay nen.
const Dong = memo(
  function Dong({ r, nhom, chon, onChon, nhay }) {
    return (
      <tr data-chon={chon ? "1" : undefined} onClick={() => onChon(r.ma)}>
        <th scope="row">
          <button type="button" className="cs-bg-ma" style={{ color: mauLoai(r.loai) }} aria-pressed={chon}>
            {r.ma}
          </button>
        </th>
        {nhom.map((n) =>
          n.cot.map((c, i) => {
            const [chu, mau] = noiDung(r, c);
            const doi = nhay.includes(`,${c.k},`);
            return (
              <td key={c.k} data-dau={i === 0 ? "1" : undefined} data-nen={n.nen ? "1" : undefined} style={mau ? { color: mau } : undefined}>
                {doi ? (
                  <span key={String(r[c.k])} className="cs-bg-nhay">
                    {chu}
                  </span>
                ) : (
                  chu
                )}
              </td>
            );
          })
        )}
      </tr>
    );
  },
  (a, b) => a.r.dau === b.r.dau && a.r.klDk === b.r.klDk && a.chon === b.chon && a.nhay === b.nhay && a.nhom === b.nhom && a.onChon === b.onChon
);

export default function BangGiaBang({ ds, boCot = "day", sap, onSap, chon, onChon, vuaDoi }) {
  const nhom = BO_COT[boCot] ?? BO_COT.day;
  const tieuDe = (c, dau, nen, haiHang) => (
    <th key={c.k} scope="col" rowSpan={haiHang ? 2 : 1} data-dau={dau ? "1" : undefined} data-nen={nen ? "1" : undefined} aria-sort={sap.cot === c.k ? (sap.chieu > 0 ? "ascending" : "descending") : undefined} title={c.moTa}>
      <button type="button" onClick={() => onSap(c.k)}>
        {c.nhan}
        {sap.cot === c.k ? (sap.chieu > 0 ? " ▲" : " ▼") : ""}
      </button>
    </th>
  );
  return (
    <table className="cs-bg">
      <thead>
        <tr>
          {tieuDe({ k: "ma", nhan: "Mã" }, false, false, true)}
          {nhom.map((n, i) =>
            n.ten ? (
              <th key={`${n.ten}${i}`} scope="colgroup" colSpan={n.cot.length} data-dau="1" data-nen={n.nen ? "1" : undefined} className="cs-bg-nhom">
                {n.ten}
              </th>
            ) : (
              n.cot.map((c, j) => tieuDe(c, j === 0, n.nen, true))
            )
          )}
        </tr>
        <tr>{nhom.map((n) => (n.ten ? n.cot.map((c, j) => tieuDe(c, j === 0, n.nen, false)) : null))}</tr>
      </thead>
      <tbody>
        {ds.map((r) => {
          let nhay = ",";
          if (vuaDoi?.size) for (const n of nhom) for (const c of n.cot) if (vuaDoi.has(`${r.ma}:${c.k}`)) nhay += `${c.k},`;
          return <Dong key={r.ma} r={r} nhom={nhom} chon={chon === r.ma} onChon={onChon} nhay={nhay} />;
        })}
      </tbody>
    </table>
  );
}

"use client";

import { useMemo, useState } from "react";
import { soVN, khoiLuongVN } from "@/lib/soVN";
import { thongKeNen, viTri } from "@/lib/thongSoMa";
import { MAU } from "@/components/bang-gia/mau";

// DAI THONG SO cua 1 ma o trang ma (27/12/2026). nen = lich su nen NGAY (cong khai, ai cung co);
// phien = dong tien trong phien (DNSE, chi thanh vien): tran / tham chieu / san, gia trung binh, khoi ngoai. O nao chua co so thi KHONG hien.
// Dien thoai: hien 5 o dau, con lai bam "Xem them" (khoi day bieu do xuong qua sau).
const MUTED = "var(--mo)";
const SO_O_DIEN_THOAI = 5;
const gia2 = (x) => soVN(x, 2, true);
const ngayNgan = (s) => (s ? s.split("-").reverse().slice(0, 2).join("/") : "");

export default function ThongSoMa({ row, nen, phien }) {
  const tk = useMemo(() => thongKeNen(nen), [nen]);
  const [xemHet, setXemHet] = useState(false);
  const t = phien?.tomTat;
  const coBienDo = t?.tc > 0;
  const soCP = row.von_hoa_ty && row.gia ? (row.von_hoa_ty * 1e6) / row.gia : null;
  const vt = tk ? viTri(row.gia, tk.thap52, tk.cao52) : null;

  // [nhan, noi dung, o rong 2 cot tren dien thoai]
  const o = [];
  if (coBienDo)
    o.push([
      `Trần · TC · Sàn ${ngayNgan(phien.ngay)}`,
      <>
        <span style={{ color: MAU.tran }}>{gia2(t.tran)}</span> · <span style={{ color: MAU.tc }}>{gia2(t.tc)}</span> · <span style={{ color: MAU.san }}>{gia2(t.san)}</span>
      </>,
      true,
    ]);
  if (tk) o.push([`Cao · Thấp ${ngayNgan(tk.cuoi.t)}`, `${gia2(tk.cuoi.h)} · ${gia2(tk.cuoi.l)}`]);
  if (t?.tb > 0) o.push([`Giá trung bình ${ngayNgan(phien.ngay)}`, gia2(t.tb)]);
  if (tk)
    o.push([
      tk.du52 ? "Thấp – cao 52 tuần" : `Thấp – cao từ ${ngayNgan(tk.tuNgay)}`,
      <>
        {gia2(tk.thap52)} – {gia2(tk.cao52)}
        {vt != null && (
          <span className="block relative h-1 mt-1 rounded-full" style={{ background: "var(--vien)" }} role="img" aria-label={`Giá đang ở ${vt}% biên độ 52 tuần`} title={`Giá đang ở ${vt}% biên độ (0% = đáy, 100% = đỉnh)`}>
            <span className="absolute top-1/2 w-2 h-2 rounded-full -translate-x-1/2 -translate-y-1/2" style={{ left: `${vt}%`, background: "var(--chu)" }} />
          </span>
        )}
      </>,
    ]);
  if (tk) o.push([`Khối lượng ${ngayNgan(tk.cuoi.t)}`, khoiLuongVN(tk.cuoi.v)]);
  if (tk?.klTuan != null) o.push(["Khối lượng TB 1 tuần", khoiLuongVN(tk.klTuan)]);
  if (t?.nn) {
    o.push([`Khối ngoại mua ${ngayNgan(phien.ngay)}`, <span key="m" style={{ color: MAU.tang }}>{khoiLuongVN(t.nn.klMua)}</span>]);
    o.push([`Khối ngoại bán ${ngayNgan(phien.ngay)}`, <span key="b" style={{ color: MAU.giam }}>{khoiLuongVN(t.nn.klBan)}</span>]);
    if (t.nn.conRoom != null) o.push(["Room ngoại còn lại", khoiLuongVN(t.nn.conRoom)]);
  }
  if (soCP != null) o.push(["Cổ phiếu lưu hành", khoiLuongVN(soCP)]);
  if (!o.length) return null;

  return (
    <section className="rounded-2xl border p-4 mb-4" style={{ borderColor: "var(--vien)", background: "var(--card)" }} aria-label={`Thông số ${row.ma}`} data-may="thong-so-ma">
      <dl className="grid grid-cols-2 sm:grid-cols-[repeat(auto-fill,minmax(155px,1fr))] gap-x-4 gap-y-3" style={{ fontFamily: "var(--font-chu)" }}>
        {o.map(([nhan, noiDung, rong], i) => (
          <div key={nhan} className={`min-w-0 ${rong ? "col-span-2 sm:col-span-1" : ""} ${!xemHet && i >= SO_O_DIEN_THOAI ? "max-sm:hidden" : ""}`}>
            <dt className="text-[11px] whitespace-nowrap" style={{ color: MUTED }}>
              {nhan}
            </dt>
            <dd className="text-sm font-semibold tabular-nums whitespace-nowrap">{noiDung}</dd>
          </div>
        ))}
      </dl>
      {o.length > SO_O_DIEN_THOAI && (
        <button type="button" className="sm:hidden mt-3 text-xs underline underline-offset-2 py-1" style={{ color: "var(--tim-chu)" }} aria-expanded={xemHet} onClick={() => setXemHet((v) => !v)}>
          {xemHet ? "Thu gọn" : `Xem thêm ${o.length - SO_O_DIEN_THOAI} thông số`}
        </button>
      )}
    </section>
  );
}

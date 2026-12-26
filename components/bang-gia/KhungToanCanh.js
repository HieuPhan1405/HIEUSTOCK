"use client";

import { useMemo } from "react";
import { soVN } from "@/lib/soVN";
import { thongKe } from "@/lib/bangGiaBang";
import { NGANH_NHAN } from "@/lib/nganh";
import { mauDau } from "@/components/bang-gia/mau";

// TOAN CANH phien cua danh sach dang xem: do rong, gia tri giao dich theo chieu gia va theo nganh. Tinh tu CAC MA CO TREN BANG (khong phai ca san).
const MUTED = "var(--mo)";

function Thanh({ ten, gt, tong, mau }) {
  return (
    <div className="grid grid-cols-[52px_1fr_auto] items-center gap-2 text-xs">
      <span style={{ color: mau }}>{ten}</span>
      <span className="h-1.5 rounded-full overflow-hidden" style={{ background: "var(--hover-dam)" }}>
        <span className="block h-full rounded-full" style={{ width: `${tong ? (gt / tong) * 100 : 0}%`, background: mau }} />
      </span>
      <span className="tabular-nums text-right min-w-[104px]">
        {soVN(gt, 0)} tỷ <span style={{ color: MUTED }}>{tong ? soVN((gt / tong) * 100, 0) : 0}%</span>
      </span>
    </div>
  );
}

const Muc = ({ ten, phu, children }) => (
  <section className="border-t pt-3 mt-3 first:border-t-0 first:pt-0 first:mt-0" style={{ borderColor: "var(--vien)" }}>
    <h3 className="flex justify-between gap-2 text-[11px] font-semibold mb-1.5" style={{ color: MUTED }}>
      <span>{ten}</span>
      {phu && <span className="font-normal">{phu}</span>}
    </h3>
    {children}
  </section>
);

export default function KhungToanCanh({ ds }) {
  const k = useMemo(() => thongKe(ds), [ds]);
  const co = k.tang + k.dung + k.giam;
  if (!co) return <p className="p-4 text-sm" style={{ color: MUTED }}>Chưa có mã nào khớp lệnh trong danh sách đang xem.</p>;
  const lonNhat = k.theoNganh[0]?.gt || 1;
  return (
    <div className="p-3" data-may="bang-gia-toan-canh">
      <Muc ten="Độ rộng" phu={`${co} mã có giao dịch`}>
        <div className="flex justify-between text-sm font-bold tabular-nums">
          <span style={{ color: "var(--xanh)" }}>▲ {k.tang} <span className="text-[11px] font-normal">({k.tran} trần)</span></span>
          <span style={{ color: "var(--vang)" }}>■ {k.dung}</span>
          <span style={{ color: "var(--do)" }}>▼ {k.giam} <span className="text-[11px] font-normal">({k.san} sàn)</span></span>
        </div>
        <div className="flex h-2 rounded-full overflow-hidden mt-1.5" role="img" aria-label={`${k.tang} mã tăng, ${k.dung} đứng giá, ${k.giam} giảm`}>
          <span style={{ width: `${(k.tang / co) * 100}%`, background: "var(--xanh)" }} />
          <span style={{ width: `${(k.dung / co) * 100}%`, background: "var(--vang)" }} />
          <span style={{ width: `${(k.giam / co) * 100}%`, background: "var(--do)" }} />
        </div>
      </Muc>
      <Muc ten="Tiền đang ở đâu" phu={`${soVN(k.gt, 0)} tỷ khớp`}>
        <div className="flex flex-col gap-1.5">
          <Thanh ten="Tăng" gt={k.gtTang} tong={k.gt} mau="var(--xanh)" />
          <Thanh ten="Đứng" gt={k.gtDung} tong={k.gt} mau="var(--vang)" />
          <Thanh ten="Giảm" gt={k.gtGiam} tong={k.gt} mau="var(--do)" />
        </div>
        {k.coNN && (
          <p className="text-xs mt-2 flex justify-between">
            <span style={{ color: MUTED }}>Khối ngoại ròng</span>
            <b className="tabular-nums" style={{ color: mauDau(k.nnr) }}>
              {k.nnr > 0 ? "+" : ""}
              {soVN(k.nnr / 1000, 1)} tỷ
            </b>
          </p>
        )}
      </Muc>
      <Muc ten="Theo ngành" phu="giá trị · % giá">
        <ul className="flex flex-col gap-1 text-xs">
          {k.theoNganh.map((n) => (
            <li key={n.nganh} className="grid grid-cols-[1fr_60px_56px_52px] items-center gap-2 tabular-nums">
              <span className="truncate">{NGANH_NHAN[n.nganh] ?? n.nganh}</span>
              <span className="h-1.5 rounded-full overflow-hidden" style={{ background: "var(--hover-dam)" }} aria-hidden="true">
                <span className="block h-full rounded-full" style={{ width: `${(n.gt / lonNhat) * 100}%`, background: "var(--tim-nhat)" }} />
              </span>
              <span className="text-right">{soVN(n.gt, 0)} tỷ</span>
              <span className="text-right" style={{ color: mauDau(n.pct) }}>
                {n.pct > 0 ? "+" : ""}
                {soVN(n.pct, 2, true)}%
              </span>
            </li>
          ))}
        </ul>
      </Muc>
      <p className="text-[11px] mt-3 leading-snug" style={{ color: MUTED }}>
        Tính trên {k.so} mã web đang theo dõi trong danh sách đang xem, không phải toàn bộ sàn. % ngành là bình quân theo giá trị giao dịch.
      </p>
    </div>
  );
}

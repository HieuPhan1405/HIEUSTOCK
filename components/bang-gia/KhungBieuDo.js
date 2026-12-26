"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";

// KHUNG BIEU DO trong trang Bang gia: chinh la bieu do cua web (BieuDoKyThuat), tai tre, do chieu cao theo khung.
const BieuDoKyThuat = dynamic(() => import("@/components/BieuDoKyThuat"), {
  ssr: false,
  loading: () => (
    <p className="p-4 text-sm" style={{ color: "var(--mo)" }}>
      Đang mở biểu đồ…
    </p>
  ),
});
const PHI_DAU = 96; // thanh cong cu + chu thich (uoc luong, do lai sau khi ve)

export default function KhungBieuDo({ ma }) {
  const khung = useRef(null);
  const noiDung = useRef(null);
  const [cao, setCao] = useState(0);
  const [phi, setPhi] = useState(PHI_DAU);
  const caoVe = Math.max(160, Math.round(cao - phi));
  useEffect(() => {
    const k = khung.current, n = noiDung.current;
    if (!k || !n) return;
    const doLai = () => {
      setCao(k.clientHeight);
      const ve = Number(n.dataset.ve);
      const p = n.offsetHeight - ve;
      if (ve && p > 30 && p < 400) setPhi((cu) => (Math.abs(cu - p) > 2 ? p : cu));
    };
    const ro = new ResizeObserver(doLai);
    ro.observe(k);
    ro.observe(n);
    return () => ro.disconnect();
  }, []);
  return (
    <div ref={khung} className="h-full overflow-auto">
      <div ref={noiDung} data-ve={caoVe} className="px-1">
        {cao > 0 && <BieuDoKyThuat ma={ma} chieuCao={caoVe} caoCoDinh={caoVe} veTrai />}
      </div>
    </div>
  );
}

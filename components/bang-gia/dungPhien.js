"use client";

import { useEffect, useState } from "react";

// Hoi /api/phien-thi-truong theo chu ky; chi hoi khi dang mo tab. phan = null thi khong hoi. Loi tam thoi giu so dang hien.
export function usePhien(phan, chuKyMs = 20_000) {
  const [s, setS] = useState({ phan: null, du: null, loi: false });
  useEffect(() => {
    if (!phan) return;
    let huy = false;
    const tai = async () => {
      try {
        const j = await (await fetch(`/api/phien-thi-truong?phan=${phan}`)).json();
        if (huy) return;
        if (j.trangThai === "ok") setS({ phan, du: j.du, loi: false });
        else setS((c) => ({ phan, du: c.phan === phan ? c.du : null, loi: true }));
      } catch {
        if (!huy) setS((c) => ({ phan, du: c.phan === phan ? c.du : null, loi: true }));
      }
    };
    tai();
    const t = setInterval(() => document.visibilityState === "visible" && tai(), chuKyMs);
    return () => {
      huy = true;
      clearInterval(t);
    };
  }, [phan, chuKyMs]);
  return s.phan === phan ? s : { du: null, loi: false };
}

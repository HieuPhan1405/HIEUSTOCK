"use client";

import { useLayoutEffect } from "react";
import { usePathname, useSearchParams } from "next/navigation";

// VA LOI CUA NEXT 16.3 (vercel/next.js#97657, da sua o ban Next moi hon): chi o ban production, phan <head> tai truoc cua 1 trang bi cat ma BO QUA tham so tren URL,
// nen doi ?ma= bang link thi ten tab giu nguyen ma cu hoac "VN-Index" (noi dung trang van dung). Component nay giu document.title khop voi trang dang xem.
// GO DI khi da nang Next len ban co ban va.
export default function GiuTieuDe({ tieuDe }) {
  const duongDan = usePathname();
  const thamSo = useSearchParams().toString();

  // useLayoutEffect: don dep chay ngay trong luc React doi trang, nen khong bao gio ghi de len ten cua trang ke tiep.
  useLayoutEffect(() => {
    const diaChi = location.href;
    const dat = () => {
      if (location.href === diaChi && document.title !== tieuDe) document.title = tieuDe;
    };
    dat();
    // <head> cu co the duoc Next gan vao SAU khi trang da hien: theo doi va sua lai
    const theoDoi = new MutationObserver(dat);
    theoDoi.observe(document.head, { subtree: true, childList: true, characterData: true });
    return () => theoDoi.disconnect();
  }, [tieuDe, duongDan, thamSo]);

  return null;
}

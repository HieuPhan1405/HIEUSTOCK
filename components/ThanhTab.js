"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";

// THANH TAB o trang ma (27/12/2026, theo kieu cua so chi tiet ma cua cong ty chung khoan): ten + gia + ket luan dung yen o tren, bam tab chi doi phan noi dung ben duoi.
// Tab dang chon ghi vao dia chi (#dong-tien) de tai lai / gui lien ket van dung tab.
const nghe = (goi) => {
  window.addEventListener("hashchange", goi);
  return () => window.removeEventListener("hashchange", goi);
};

// muc = [{ id, nhan }], muc dau la tab mac dinh. Tra ve { tab, chonTab, daXem }.
export function useTabDiaChi(muc) {
  const hash = useSyncExternalStore(nghe, () => window.location.hash.slice(1), () => "");
  const tab = muc.some((m) => m.id === hash) ? hash : muc[0].id;
  const [daXem, setDaXem] = useState([]);
  const chonTab = (id) => {
    setDaXem((cu) => [...new Set([...cu, tab, id])]);
    window.history.replaceState(null, "", `#${id}`);
    window.dispatchEvent(new HashChangeEvent("hashchange"));
  };
  return { tab, chonTab, daXem };
}

// Noi dung 1 tab. Tab chua mo lan nao thi CHUA dung (bieu do ve trong o an se sai kich thuoc), mo roi thi giu lai; giu = true: luon dung (khoi can chay ngam).
export function KhoiTab({ id, tab, daXem, giu = false, children }) {
  if (!giu && tab !== id && !daXem.includes(id)) return null;
  return (
    <div role="tabpanel" id={`tab-${id}`} aria-labelledby={`nut-${id}`} hidden={tab !== id}>
      {children}
    </div>
  );
}

export default function ThanhTab({ muc, tab, chonTab }) {
  const moc = useRef(null);
  // man hep: hang tab rong hon man hinh -> keo ngang cho tab dang chon (ke ca mo tu lien ket #...) hien du, khong cuon trang
  useEffect(() => {
    const nut = document.getElementById(`nut-${tab}`);
    const hang = nut?.parentElement;
    if (!hang) return;
    const phai = nut.offsetLeft + nut.offsetWidth - hang.clientWidth;
    if (phai > hang.scrollLeft) hang.scrollLeft = phai;
    else if (nut.offsetLeft < hang.scrollLeft) hang.scrollLeft = nut.offsetLeft;
  }, [tab]);
  const bam = (id) => {
    const tren = moc.current?.getBoundingClientRect().top ?? 57;
    chonTab(id);
    // dang cuon qua thanh tab thi keo ve dau noi dung cua tab moi
    if (tren < 57) window.scrollBy({ top: tren - 57, behavior: "instant" });
  };
  const phim = (e) => {
    if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
    e.preventDefault();
    const i = muc.findIndex((m) => m.id === tab);
    const moi = muc[(i + (e.key === "ArrowRight" ? 1 : -1) + muc.length) % muc.length];
    bam(moi.id);
    document.getElementById(`nut-${moi.id}`)?.focus();
  };
  return (
    <>
      <div ref={moc} />
      <div
        role="tablist"
        aria-label="Nội dung của mã"
        onKeyDown={phim}
        className="sticky top-[57px] z-20 flex overflow-x-auto mb-4 backdrop-blur-xl [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        style={{ background: "color-mix(in srgb, var(--nen) 90%, transparent)", boxShadow: "inset 0 -1px 0 var(--vien)" }}
        data-may="tab-ma"
      >
        {muc.map((m) => {
          const dang = m.id === tab;
          return (
            <button
              key={m.id}
              id={`nut-${m.id}`}
              type="button"
              role="tab"
              aria-selected={dang}
              aria-controls={`tab-${m.id}`}
              tabIndex={dang ? 0 : -1}
              onClick={() => bam(m.id)}
              className="px-2 sm:px-4 py-2.5 text-[13px] sm:text-sm whitespace-nowrap border-b-2"
              style={{ borderColor: dang ? "#6C5CE7" : "transparent", color: dang ? "var(--chu)" : "var(--mo)", fontWeight: dang ? 700 : 500, fontFamily: "var(--font-chu)" }}
            >
              {m.nhan}
            </button>
          );
        })}
      </div>
    </>
  );
}

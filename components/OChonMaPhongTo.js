"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Search } from "lucide-react";

// O DOI MA khi xem biểu đồ PHONG TO / toan man hinh (Hieu 02/12/2026: "thay doi duoc ma o che do phong to"). O tim ma o dau trang bi che boi lop toan man hinh, va la form GET (tai lai ca trang) nen
// o day dung dieu huong phia trinh duyet. Doi ma lam trang bieu do dung lai thanh phan, nen ghi 1 co ngan han vao sessionStorage de bieu do mo lai o che do phong to (doc 1 lan, het han sau 15 giay).
const KHOA_GIU = "cs-giu-phong-to";
const HAN_MS = 15_000;

export function ghiGiuPhongTo() {
  try {
    sessionStorage.setItem(KHOA_GIU, String(Date.now()));
  } catch {}
}
// Doc KHONG xoa (React StrictMode chay effect 2 lan); xoaGiuPhongTo() goi sau khi da dung.
export function kiemGiuPhongTo() {
  try {
    const v = Number(sessionStorage.getItem(KHOA_GIU));
    return Number.isFinite(v) && v > 0 && Date.now() - v < HAN_MS;
  } catch {
    return false;
  }
}
export function xoaGiuPhongTo() {
  try {
    sessionStorage.removeItem(KHOA_GIU);
  } catch {}
}

export default function OChonMaPhongTo({ ma }) {
  const [nhap, setNhap] = useState("");
  const router = useRouter();
  const gui = (e) => {
    e.preventDefault();
    const m = nhap.trim().toUpperCase();
    if (!/^[A-Z0-9]{2,12}$/.test(m)) return;
    setNhap("");
    e.currentTarget.querySelector("input")?.blur();
    if (m === ma) return;
    ghiGiuPhongTo();
    router.push(`/bieu-do?ma=${m}`);
  };
  return (
    <form onSubmit={gui} className="relative w-[118px] shrink-0 mr-1" role="search" aria-label="Đổi mã khi xem phóng to">
      <Search size={14} aria-hidden="true" className="absolute left-2.5 top-1/2 -translate-y-1/2" style={{ color: "var(--mo)" }} />
      <input
        value={nhap}
        onChange={(e) => setNhap(e.target.value.toUpperCase())}
        onKeyDown={(e) => {
          if (e.key === "Escape") {
            e.stopPropagation(); // Esc trong o nhap chi xoa / thoat o, khong thu nho bieu do
            setNhap("");
            e.currentTarget.blur();
          }
        }}
        autoComplete="off"
        maxLength={12}
        placeholder="Đổi mã…"
        aria-label="Nhập mã cổ phiếu hoặc chỉ số rồi bấm Enter để đổi mã"
        title="Nhập mã khác rồi Enter để đổi mã"
        className="w-full h-8 pl-8 pr-2 text-[13px] outline-none rounded-md"
        style={{ background: "var(--hover-nhe)", border: "1px solid var(--vien)", color: "var(--chu)", fontFamily: "var(--font-chu)", fontWeight: 700, textTransform: "uppercase" }}
      />
    </form>
  );
}

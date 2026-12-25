"use client";

// CAC NUT / HOP THAO TAC KIEU TRADINGVIEW cho components/BieuDoKyThuat.js (25/12/2026): menu loai bieu do, nut chup anh, thanh duoi day (khoang thoi gian, den ngay, % / log / auto),
// hop go nhanh ma / khung, menu chuot phai va phim tat. Chi la giao dien; moi viec lam that do bieu do truyen vao.

import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { CalendarDays, Camera, Copy, Download, Search, Share2 } from "lucide-react";
import { LOAI_BIEU_DO } from "@/lib/loaiBieuDo";
import { goiYMa, lapChiMuc } from "@/components/TimMaToanCuc";

const VIEN = "var(--vien)";
const NEN = "var(--card)";
const CHU = "var(--chu)";
const MO = "var(--mo)";
const CHON = "rgba(108,92,231,0.22)";
const PHONG = "'Open Sans', sans-serif";
const NUT = "h-8 rounded-md text-[13px] cursor-pointer inline-flex items-center justify-center gap-1.5 hover:bg-[color:var(--hover-nhe)]";
const HOP = { background: NEN, border: `1px solid ${VIEN}`, color: CHU, fontFamily: PHONG, boxShadow: "0 14px 40px -12px rgba(0,0,0,0.55)" };

function MucMenu({ icon, nhan, phim, chon, onClick }) {
  return (
    <button type="button" role="menuitem" onClick={onClick} aria-current={chon ? "true" : undefined} className="w-full flex items-center gap-2.5 px-3 py-1.5 text-[13px] text-left cursor-pointer hover:bg-[color:var(--hover-nhe)]" style={{ background: chon ? CHON : undefined }}>
      <span className="w-4 inline-flex justify-center shrink-0">{icon}</span>
      <span className="flex-1 whitespace-nowrap">{nhan}</span>
      {phim && <span className="text-[11px] whitespace-nowrap" style={{ color: MO }}>{phim}</span>}
    </button>
  );
}

// Nut mo 1 hop tha xuong; ve ra <body> de thanh cong cu (cuon ngang) khong cat mat. len = mo len tren.
function MenuTha({ nut, rong = 240, len = false, children, className = "", style, ...p }) {
  const [vt, setVt] = useState(null);
  const nutRef = useRef(null);
  const hopRef = useRef(null);
  const moDong = () => {
    if (vt) return setVt(null);
    const r = nutRef.current.getBoundingClientRect();
    const left = Math.max(8, Math.min(Math.round(r.left), window.innerWidth - rong - 8));
    setVt(len ? { left, bottom: Math.round(window.innerHeight - r.top + 4) } : { left, top: Math.round(r.bottom + 4) });
  };
  useEffect(() => {
    if (!vt) return;
    const ngoai = (e) => {
      if (!hopRef.current?.contains(e.target) && !nutRef.current?.contains(e.target)) setVt(null);
    };
    const phim = (e) => {
      if (e.key !== "Escape") return;
      e.stopPropagation(); // Esc chi dong menu, khong thu nho bieu do
      setVt(null);
    };
    const dong = () => setVt(null);
    document.addEventListener("pointerdown", ngoai, true);
    document.addEventListener("keydown", phim, true);
    window.addEventListener("resize", dong);
    return () => {
      document.removeEventListener("pointerdown", ngoai, true);
      document.removeEventListener("keydown", phim, true);
      window.removeEventListener("resize", dong);
    };
  }, [vt]);
  return (
    <>
      <button ref={nutRef} type="button" onClick={moDong} aria-expanded={!!vt} aria-haspopup="menu" className={`${NUT} ${className}`} style={{ background: vt ? CHON : undefined, color: CHU, fontFamily: PHONG, fontWeight: 500, ...style }} {...p}>
        {nut}
      </button>
      {vt &&
        createPortal(
          <div ref={hopRef} role="menu" className="fixed z-[450] rounded-lg py-1" style={{ ...HOP, ...vt, width: rong }}>
            {children(() => setVt(null))}
          </div>,
          document.body
        )}
    </>
  );
}

// Bieu tuong loai bieu do ve tay (giong TradingView)
function IconLoai({ loai, size = 18 }) {
  const nen = (dac) => (
    <>
      <path d="M7 3v4M7 17v4M17 5v3M17 16v3" />
      <rect x="4.5" y="7" width="5" height="10" fill={dac ? "currentColor" : "none"} />
      <rect x="14.5" y="8" width="5" height="8" fill={dac ? "currentColor" : "none"} />
    </>
  );
  const hinh = {
    nen: nen(true),
    rong: nen(false),
    ha: (
      <>
        <path d="M6 9v3M6 19v2M12 6v3M12 16v3M18 3v2M18 12v3" />
        <rect x="4" y="12" width="4" height="7" fill="currentColor" />
        <rect x="10" y="9" width="4" height="7" />
        <rect x="16" y="5" width="4" height="7" fill="currentColor" />
      </>
    ),
    thanh: <path d="M7 4v16M3.5 16H7M7 8h3.5M17 5v14M13.5 15H17M17 9h3.5" />,
    duong: <path d="M3 17l5-6 4 3 4-8 5 5" />,
    vung: (
      <>
        <path d="M3 17l5-6 4 3 4-8 5 5v9H3z" fill="currentColor" fillOpacity="0.3" stroke="none" />
        <path d="M3 17l5-6 4 3 4-8 5 5" />
      </>
    ),
  };
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {hinh[loai] ?? hinh.nen}
    </svg>
  );
}

export function ChonLoaiNen({ loai, doi, khoa }) {
  const hien = LOAI_BIEU_DO.find((l) => l.khoa === loai) ?? LOAI_BIEU_DO[0];
  return (
    <MenuTha
      nut={<IconLoai loai={khoa ? "nen" : loai} />}
      rong={200}
      className="w-9"
      disabled={khoa}
      data-may="loai-bieu-do"
      aria-label={`Loại biểu đồ: ${hien.nhan}`}
      title={khoa ? "Đang bật Footprint nên giữ dạng nến" : `Loại biểu đồ: ${hien.nhan}`}
      style={khoa ? { opacity: 0.4, cursor: "default" } : undefined}
    >
      {(dong) => (
        <>
          {LOAI_BIEU_DO.map((l) => (
            <MucMenu key={l.khoa} icon={<IconLoai loai={l.khoa} size={16} />} nhan={l.nhan} chon={l.khoa === loai} onClick={() => { doi(l.khoa); dong(); }} />
          ))}
          {loai === "ha" && <p className="px-3 pt-1 pb-0.5 text-[11px] leading-snug" style={{ color: MO }}>Heikin Ashi là giá đã làm mượt. Chú giải và đường “Giá thật” vẫn là giá khớp.</p>}
        </>
      )}
    </MenuTha>
  );
}

export function NutChupAnh({ onTai, onChep, onChiaSe }) {
  return (
    <MenuTha nut={<Camera size={17} strokeWidth={2} />} rong={250} className="w-9" data-may="xuat-anh" aria-label="Chụp ảnh biểu đồ" title="Chụp ảnh biểu đồ">
      {(dong) => (
        <>
          <MucMenu icon={<Download size={15} />} nhan="Tải ảnh PNG" phim="Ctrl+Alt+S" onClick={() => { dong(); onTai(); }} />
          <MucMenu icon={<Copy size={15} />} nhan="Sao chép ảnh" phim="Ctrl+Shift+S" onClick={() => { dong(); onChep(); }} />
          {typeof navigator !== "undefined" && !!navigator.share && <MucMenu icon={<Share2 size={15} />} nhan="Chia sẻ…" onClick={() => { dong(); onChiaSe(); }} />}
        </>
      )}
    </MenuTha>
  );
}

// Thanh duoi day bieu do: trai = khoang thoi gian + den ngay; phai = % / log / tu dong.
export function ThanhDuoi({ khoang, onKhoang, onDenNgay, thangGia, onThang, onTuDong }) {
  const nutChu = "h-7 px-2 rounded-md text-[12px] cursor-pointer hover:bg-[color:var(--hover-nhe)] hover:text-[color:var(--chu)] whitespace-nowrap";
  return (
    <div className="shrink-0 flex items-center gap-0.5 px-2 py-0.5 border-t overflow-x-auto [&>*]:shrink-0 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden" style={{ borderColor: VIEN, fontFamily: PHONG }}>
      {khoang.map((k) => (
        <button key={k.nhan} type="button" onClick={() => onKhoang(k.nen)} className={nutChu} style={{ color: MO }}>
          {k.nhan}
        </button>
      ))}
      <span className="w-px h-4 mx-1" style={{ background: VIEN }} aria-hidden="true" />
      <MenuTha nut={<CalendarDays size={15} strokeWidth={2} />} rong={230} len className="w-8" style={{ height: 28, color: MO }} aria-label="Đến ngày" title="Đến ngày">
        {(dong) => (
          <form
            className="px-3 py-2"
            onSubmit={(e) => {
              e.preventDefault();
              const v = e.currentTarget.elements.ngay.value;
              if (v) onDenNgay(v);
              dong();
            }}
          >
            <label className="block text-[12px] mb-1" style={{ color: MO }} htmlFor="den-ngay">Đến ngày</label>
            <div className="flex gap-1.5">
              <input id="den-ngay" name="ngay" type="date" autoFocus className="h-8 flex-1 min-w-0 rounded-md px-2 text-[13px]" style={{ background: NEN, color: CHU, border: `1px solid ${VIEN}` }} />
              <button type="submit" className="h-8 px-3 rounded-md text-[12px] font-semibold cursor-pointer" style={{ background: "#6C5CE7", color: "#fff" }}>Đến</button>
            </div>
          </form>
        )}
      </MenuTha>
      <div className="ml-auto flex items-center gap-0.5 pl-2">
        {[
          { khoa: "pct", nhan: "%", title: "Trục giá theo % so với nến đầu khung nhìn (Alt+P)" },
          { khoa: "log", nhan: "log", title: "Thang logarit: cùng % thì cùng độ cao (Alt+L)" },
        ].map((t) => (
          <button key={t.khoa} type="button" aria-pressed={thangGia === t.khoa} onClick={() => onThang(thangGia === t.khoa ? "thuong" : t.khoa)} title={t.title} className={nutChu} style={{ background: thangGia === t.khoa ? CHON : undefined, color: thangGia === t.khoa ? CHU : MO, fontWeight: thangGia === t.khoa ? 700 : 500 }}>
            {t.nhan}
          </button>
        ))}
        <button type="button" onClick={onTuDong} title="Tự co trục giá cho vừa khung nhìn" className={nutChu} style={{ color: MO }}>
          auto
        </button>
      </div>
    </div>
  );
}

// Chuoi go nhanh -> khung thoi gian (giong TradingView: 1, 5, 15, 30, 60 / 1H, 1D, 1W, 1M)
export function docKhung(chuoi) {
  const v = String(chuoi).trim().toUpperCase();
  const phut = v.match(/^(1|5|15|30)(P|PH)?$/);
  if (phut) return `M${phut[1]}`;
  if (/^(60|1H|1G|H)$/.test(v)) return "H";
  if (/^(1D|D|1N)$/.test(v)) return "D";
  if (/^(1W|W)$/.test(v)) return "W";
  if (/^(1M|M|1TH)$/.test(v)) return "MO";
  return null;
}

// cuon rieng danh sach (scrollIntoView se cuon ca trang)
const giuTrongTam = (li) => {
  const ds = li?.parentElement;
  if (!ds) return;
  if (li.offsetTop - ds.offsetTop < ds.scrollTop) ds.scrollTop = li.offsetTop - ds.offsetTop;
  else if (li.offsetTop - ds.offsetTop + li.offsetHeight > ds.scrollTop + ds.clientHeight) ds.scrollTop = li.offsetTop - ds.offsetTop + li.offsetHeight - ds.clientHeight;
};

// Hop go nhanh giua bieu do: go chu = doi ma (co goi y theo ma / ten cong ty), go so = doi khung thoi gian.
export function HopNhapNhanh({ kieu, dau, tenKhung, onMa, onKhung, onDong }) {
  const [v, setV] = useState(dau);
  const [du, setDu] = useState(null);
  const [chon, setChon] = useState(0);
  const laMa = kieu === "ma";
  const khung = laMa ? null : docKhung(v);
  useEffect(() => {
    if (!laMa) return;
    let huy = false;
    import("@/lib/tenCongTy").then((m) => !huy && setDu(m.TEN_CONG_TY));
    return () => {
      huy = true;
    };
  }, [laMa]);
  const chiMuc = useMemo(() => lapChiMuc(du), [du]);
  const goiY = useMemo(() => (laMa ? goiYMa(chiMuc, v, 6) : []), [laMa, chiMuc, v]);
  const den = (m) => {
    onMa(m);
    onDong();
  };
  const gui = (e) => {
    e.preventDefault();
    if (laMa) {
      if (goiY[chon]) return den(goiY[chon].ma);
      // ma khong co trong danh sach (phai sinh, chi so nganh...): dung dung chuoi da go
      const m = v.trim().toUpperCase();
      if (/^[A-Z0-9]{2,12}$/.test(m)) den(m);
    } else if (khung) {
      onKhung(khung);
      onDong();
    }
  };
  return (
    <form data-khong-chup onSubmit={gui} className="absolute left-1/2 top-10 -translate-x-1/2 z-30 w-[320px] max-w-[calc(100%-24px)] rounded-xl p-3" style={HOP}>
      <label className="block text-[12px] mb-1.5" style={{ color: MO }} htmlFor="go-nhanh">
        {laMa ? "Đổi mã: gõ mã hoặc tên công ty" : "Đổi khung thời gian (Enter)"}
      </label>
      <div className="relative">
        {laMa && <Search size={15} aria-hidden="true" className="absolute left-2.5 top-1/2 -translate-y-1/2" style={{ color: MO }} />}
        <input
          id="go-nhanh"
          autoFocus
          autoComplete="off"
          spellCheck={false}
          maxLength={laMa ? 40 : 6}
          value={v}
          onChange={(e) => {
            setV(e.target.value);
            setChon(0);
          }}
          onBlur={onDong}
          onKeyDown={(e) => {
            if (e.key === "Escape") {
              e.stopPropagation();
              onDong();
            } else if (e.key === "ArrowDown" || e.key === "ArrowUp") {
              e.preventDefault();
              setChon((c) => Math.max(0, Math.min(goiY.length - 1, c + (e.key === "ArrowDown" ? 1 : -1))));
            }
          }}
          className={`w-full h-9 ${laMa ? "pl-8" : "pl-3"} pr-2 rounded-md text-[15px] font-bold uppercase outline-none`}
          style={{ background: "var(--hover-nhe)", border: `1px solid ${VIEN}`, color: CHU }}
        />
      </div>
      {goiY.length > 0 && (
        <ul role="listbox" aria-label="Gợi ý mã" onMouseDown={(e) => e.preventDefault()} className="mt-1.5 max-h-[min(232px,34vh)] overflow-y-auto">
          {goiY.map((x, i) => (
            <li key={x.ma} role="option" aria-selected={i === chon} ref={i === chon ? giuTrongTam : undefined}>
              {/* giu con tro trong o nhap de onBlur khong dong hop truoc khi bam */}
              <button type="button" onMouseDown={(e) => e.preventDefault()} onMouseMove={() => i !== chon && setChon(i)} onClick={() => den(x.ma)} className="w-full flex items-center gap-2 px-2 py-1.5 rounded-md text-left cursor-pointer" style={{ background: i === chon ? CHON : undefined }}>
                <span className="w-[62px] shrink-0 text-[13px] font-bold">{x.ma}</span>
                <span className="flex-1 min-w-0 truncate text-[11px]" style={{ color: MO }}>{x.ten}</span>
                <span className="shrink-0 text-[10px]" style={{ color: MO }}>{x.san}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
      {!laMa && (
        <p className="text-[12px] mt-1.5" style={{ color: khung ? CHU : MO }}>
          {khung ? tenKhung(khung) : "1, 5, 15, 30, 60 (phút) · 1D · 1W · 1M"}
        </p>
      )}
    </form>
  );
}

export function MenuChuotPhai({ x, y, muc, onDong }) {
  const ref = useRef(null);
  const [vt, setVt] = useState({ left: x, top: y });
  useEffect(() => {
    const el = ref.current;
    if (el) setVt({ left: Math.max(8, Math.min(x, window.innerWidth - el.offsetWidth - 8)), top: Math.max(8, Math.min(y, window.innerHeight - el.offsetHeight - 8)) });
  }, [x, y]);
  useEffect(() => {
    const ngoai = (e) => !ref.current?.contains(e.target) && onDong();
    const phim = (e) => {
      if (e.key !== "Escape") return;
      e.stopPropagation();
      onDong();
    };
    document.addEventListener("pointerdown", ngoai, true);
    document.addEventListener("keydown", phim, true);
    window.addEventListener("resize", onDong);
    window.addEventListener("scroll", onDong, true);
    return () => {
      document.removeEventListener("pointerdown", ngoai, true);
      document.removeEventListener("keydown", phim, true);
      window.removeEventListener("resize", onDong);
      window.removeEventListener("scroll", onDong, true);
    };
  }, [onDong]);
  return createPortal(
    <div ref={ref} role="menu" onContextMenu={(e) => e.preventDefault()} className="fixed z-[450] rounded-lg py-1 w-[270px]" style={{ ...HOP, ...vt }}>
      {muc.map((m, i) =>
        m === "-" ? (
          <div key={i} className="my-1 border-t" style={{ borderColor: VIEN }} />
        ) : (
          <MucMenu key={i} icon={m.icon} nhan={m.nhan} phim={m.phim} onClick={() => { onDong(); m.onClick(); }} />
        )
      )}
    </div>,
    document.body
  );
}

// PHIM TAT KIEU TRADINGVIEW. viecRef.current = cac viec cua bieu do (cap nhat moi lan ve lai). Chi bieu do dang duoc dung moi nhan phim.
export function usePhimTatTV(viecRef) {
  useEffect(() => {
    const phim = (e) => {
      const v = viecRef.current;
      if (!v || e.defaultPrevented || e.isComposing) return;
      const t = e.target;
      if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) return;
      // dang mo hop thoai / menu thi khong bat phim
      if ([...document.querySelectorAll('[role="dialog"], [role="menu"]')].some((el) => el.getClientRects().length > 0 && getComputedStyle(el).visibility !== "hidden")) return;
      if (!v.dangHoat()) return;
      const lam = (f) => {
        e.preventDefault();
        f();
      };
      const lenh = e.ctrlKey || e.metaKey;
      if (lenh && e.code === "KeyS" && e.altKey) return lam(v.taiAnh);
      if (lenh && e.code === "KeyS" && e.shiftKey) return lam(v.chepAnh);
      if (lenh) return;
      if (e.altKey) {
        const congCu = { KeyT: "xuHuong", KeyH: "ngang", KeyJ: "tiaNgang", KeyV: "doc", KeyC: "duongCat", KeyF: "fib" }[e.code];
        if (congCu) return lam(() => v.congCu(congCu));
        if (e.code === "KeyR") return lam(v.datLai);
        if (e.code === "KeyA") return lam(v.canhBao);
        if (e.code === "KeyL") return lam(v.log);
        if (e.code === "KeyP") return lam(v.phanTram);
        return;
      }
      // khong dung phim "/": da la phim cua o tim ma dau trang (components/TimMaToanCuc.js)
      if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
        if (!v.hoatRo()) return; // chi giu phim mui ten khi nguoi dung dang thao tac tren bieu do, khong thi de trang cuon
        return lam(() => v.cuon((e.key === "ArrowLeft" ? -1 : 1) * (e.shiftKey ? 10 : 1)));
      }
      if (/^[a-zA-Z]$/.test(e.key)) return lam(() => v.goNhanh("ma", e.key.toUpperCase()));
      if (/^[0-9]$/.test(e.key)) return lam(() => v.goNhanh("khung", e.key));
    };
    window.addEventListener("keydown", phim);
    return () => window.removeEventListener("keydown", phim);
  }, [viecRef]);
}

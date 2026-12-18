"use client";

import { useState, useEffect, useMemo, useRef, useCallback } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { BookmarkPlus, Check, ChevronLeft, ChevronRight, X } from "lucide-react";
import { CAC_COT } from "@/components/cotChung";
import { COT_CHI_BAO_HIEN } from "@/components/cotChiBao";
import { COT_CO_BAN } from "@/components/cotCoBan";
import SignalPill from "@/components/SignalPill";
import { fmt } from "@/components/dungChung";
import { ghiGiuPhongTo } from "@/components/OChonMaPhongTo";
import { useNenGon } from "@/components/useNenGon";
import { useKhoiNgoai } from "@/components/useKhoiNgoai";
import { MAU_NOI_BAT, TEN_KHUNG, laBang, hienKetQua, tenCot } from "@/lib/locKyThuat";
import { locTheoDinhNghia, coDieuKienLoc, GIOI_HAN_BO_LOC } from "@/lib/boLocLuuThuan";
import { chayBoLoc, danhGiaMotDong, dinhNghiaTuMau, docDangLoc, ghiDangLoc, docNho, ghiNho, KHOA_CHON_BIEU_DO } from "@/lib/boLocBieuDo";
import { NGANH_NHAN } from "@/lib/nganh";
import { moCot } from "@/lib/goiCot";

const VIEN = "var(--vien)";
const MUTED = "var(--mo)";
const TEXT = "var(--chu)";
const PRIMARY = "#6C5CE7";
const sans = { fontFamily: "var(--font-chu)" };
const mauDoi = (d) => (d == null ? MUTED : d > 0 ? "var(--xanh)" : d < 0 ? "var(--do)" : "var(--vang)");
const COT_PHU = { ma: (r) => r.ma, tin: (r) => r.tin };
const layCot = (k) => COT_PHU[k] ?? CAC_COT[k]?.lay ?? COT_CHI_BAO_HIEN[k]?.lay ?? COT_CO_BAN[k]?.lay ?? undefined;

// Du lieu ca thi truong dung chung trong phien xem: doi ma bieu do khong tai lai; qua 2 phut thi lay ban moi.
const HAN_MS = 120_000;
let nho = { luc: 0, hua: null };
function taiDuLieu() {
  if (!nho.hua || Date.now() - nho.luc > HAN_MS) {
    const hua = fetch("/api/bo-loc-du-lieu", { cache: "no-store" })
      .then((r) => r.json())
      .then((j) => {
        if (j.trangThai !== "ok") throw new Error(j.thongBao || "Không tải được dữ liệu bộ lọc.");
        return { duLieu: moCot(j.goi), coNguoiDung: j.coNguoiDung === true };
      });
    nho = { luc: Date.now(), hua };
    hua.catch(() => {
      if (nho.hua === hua) nho = { luc: 0, hua: null };
    });
  }
  return nho.hua;
}

async function goiBoLocLuu(than) {
  const res = await fetch("/api/bo-loc-luu", than ? { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(than) } : { cache: "no-store" });
  const d = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(d.loi || "Máy chủ báo lỗi, thử lại sau.");
  return d;
}

// TAB "BO LOC" o khung ben phai trang Bieu do: chon bo loc (dang loc o trang Bo loc / da luu / mau co san), bam ma de doi bieu do ma khong mat danh sach.
// Khung ben phai an tren man hep (display: none) - chi tai du lieu khi khung thuc su hien ra.
export default function BoLocBenBieuDo({ ma, phongTo = false }) {
  const [hien, setHien] = useState(false);
  const gocRef = useCallback((el) => {
    if (!el || typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(() => el.offsetWidth > 0 && setHien(true));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return (
    <div ref={gocRef} className="flex flex-col gap-2 min-h-0 flex-1">
      {hien && <NoiDung ma={ma} phongTo={phongTo} />}
    </div>
  );
}

function NoiDung({ ma, phongTo }) {
  const router = useRouter();
  const [du, setDu] = useState(null);
  const [loiTai, setLoiTai] = useState("");
  const [lanTai, setLanTai] = useState(0);
  const [daLuu, setDaLuu] = useState(null); // null = dang tai / khach
  // Component chi duoc dung o trinh duyet (tab doc tu localStorage sau khi gan) nen doc luon luc khoi tao.
  const [dangLoc] = useState(docDangLoc);
  const [chon, setChon] = useState(() => docNho(KHOA_CHON_BIEU_DO) ?? (dangLoc ? "dang" : ""));
  const [moLuu, setMoLuu] = useState(false);
  const [ten, setTen] = useState("");
  const [dangLuu, setDangLuu] = useState(false);
  const [loiLuu, setLoiLuu] = useState("");
  const dsRef = useRef(null);

  useEffect(() => {
    let huy = false;
    const tai = () => {
      if (document.visibilityState === "hidden") return;
      taiDuLieu().then(
        (d) => {
          if (huy) return;
          setDu(d);
          setLoiTai("");
        },
        (e) => !huy && setLoiTai(String(e?.message || e))
      );
    };
    tai();
    const id = setInterval(tai, HAN_MS);
    document.addEventListener("visibilitychange", tai);
    return () => {
      huy = true;
      clearInterval(id);
      document.removeEventListener("visibilitychange", tai);
    };
  }, [lanTai]);

  const coNguoiDung = !!du?.coNguoiDung;
  useEffect(() => {
    if (!coNguoiDung) return;
    let huy = false;
    goiBoLocLuu()
      .then((d) => !huy && setDaLuu(d.danhSach ?? []))
      .catch(() => !huy && setDaLuu([]));
    return () => {
      huy = true;
    };
  }, [coNguoiDung]);

  const chonBoLoc = (v) => {
    setChon(v);
    ghiNho(KHOA_CHON_BIEU_DO, v || null);
    setMoLuu(false);
    setLoiLuu("");
    if (dsRef.current) dsRef.current.scrollTop = 0;
  };

  // bo loc dang xem: { ten, moTa, dinhNghia } | null (chua chon, hoac ban da luu khong con / chua tai xong)
  const boLoc = useMemo(() => {
    if (chon === "dang") return dangLoc;
    if (chon.startsWith("mau:")) {
      const m = MAU_NOI_BAT.find((x) => `mau:${x.k}` === chon);
      return m ? { ten: m.nhan, moTa: m.moTa, dinhNghia: dinhNghiaTuMau(m) } : null;
    }
    const b = daLuu?.find((x) => `luu:${x.id}` === chon);
    return b ? { ten: b.ten, dinhNghia: b.dinhNghia } : null;
  }, [chon, dangLoc, daLuu]);
  const dinhNghia = boLoc?.dinhNghia ?? null;
  const dkBat = useMemo(() => (dinhNghia?.locKyThuat ?? []).filter((d) => !d.tat), [dinhNghia]);

  // loc nhanh + chi bao co san truoc, roi moi tai nen gia cho dung nhung ma con lai
  const soBo = useMemo(() => (du && dinhNghia ? locTheoDinhNghia(du.duLieu, { ...dinhNghia, locKyThuat: [] }, { coNguoiDung }) : []), [du, dinhNghia, coNguoiDung]);
  const dsMaCan = useMemo(() => soBo.map((r) => r.ma), [soBo]);
  const nenGon = useNenGon(dkBat.filter((d) => !laBang(d)).map((d) => d.khung), dsMaCan);
  const khoiNgoai = useKhoiNgoai();
  const dong = useMemo(
    () => (dinhNghia ? chayBoLoc(soBo, dinhNghia, { layCot, danhGiaDong: (r, d) => danhGiaMotDong(r, d, { layNen: nenGon.lay, khoiNgoai: khoiNgoai.ma }) }) : []),
    [soBo, dinhNghia, nenGon, khoiNgoai.ma]
  );
  const dangTaiNen = dsMaCan.length ? nenGon.tienDo.filter((t) => t.dangTai) : [];
  const loiNen = nenGon.tienDo.reduce((s, t) => s + (t.dangTai ? 0 : t.loi), 0);

  const viTri = dong.findIndex((x) => x.r.ma === ma);
  const toiMa = useCallback(
    (m) => {
      if (phongTo) ghiGiuPhongTo();
      router.push(`/bieu-do?ma=${encodeURIComponent(m)}`, { scroll: false });
    },
    [phongTo, router]
  );
  // dang xem ma ngoai danh sach: "sau" ve ma dau, "truoc" ve ma cuoi
  const maKe = (buoc) => (dong.length ? dong[viTri < 0 ? (buoc > 0 ? 0 : dong.length - 1) : (viTri + buoc + dong.length) % dong.length].r.ma : null);
  const chuyen = (buoc) => {
    const m = maKe(buoc);
    if (m) toiMa(m);
    return m;
  };
  function phimMuiTen(e) {
    if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
    e.preventDefault();
    const m = chuyen(e.key === "ArrowDown" ? 1 : -1);
    if (m) dsRef.current?.querySelector(`[data-ma="${m}"]`)?.focus({ preventScroll: true });
  }

  // giu ma dang xem nam trong vung nhin thay cua danh sach (chi cuon danh sach, khong cuon ca trang)
  useEffect(() => {
    const ds = dsRef.current;
    const el = ds?.querySelector(`[data-ma="${ma}"]`);
    if (!el) return;
    if (el.offsetTop < ds.scrollTop || el.offsetTop + el.offsetHeight > ds.scrollTop + ds.clientHeight) ds.scrollTop = el.offsetTop - ds.clientHeight / 2;
  }, [ma, viTri]);

  const soDaLuu = daLuu?.length ?? 0;
  const luuDuoc = coNguoiDung && daLuu && (chon === "dang" || chon.startsWith("mau:")) && dinhNghia && coDieuKienLoc(dinhNghia);
  async function luu(e) {
    e.preventDefault();
    setDangLuu(true);
    setLoiLuu("");
    try {
      const d = await goiBoLocLuu({ loai: "tao", ten, dinhNghia });
      setDaLuu(d.danhSach);
      chonBoLoc(`luu:${d.idMoi}`);
    } catch (err) {
      setLoiLuu(String(err?.message || err));
    } finally {
      setDangLuu(false);
    }
  }

  const nutTron = "shrink-0 w-8 h-8 inline-flex items-center justify-center rounded-lg border disabled:opacity-40";
  return (
    <>
      <select value={boLoc || chon.startsWith("luu:") ? chon : ""} onChange={(e) => chonBoLoc(e.target.value)} aria-label="Chọn bộ lọc" className="w-full px-3 py-2 text-sm rounded-lg outline-none shrink-0" style={{ background: "var(--card)", border: `1px solid ${VIEN}`, color: TEXT, ...sans, fontWeight: 700 }}>
        <option value="">Chọn bộ lọc…</option>
        {dangLoc && <option value="dang">Đang lọc: {dangLoc.ten}</option>}
        {soDaLuu > 0 && (
          <optgroup label="Bộ lọc của tôi">
            {daLuu.map((b) => (
              <option key={b.id} value={`luu:${b.id}`}>
                {b.ten}
              </option>
            ))}
          </optgroup>
        )}
        <optgroup label="Mẫu có sẵn">
          {MAU_NOI_BAT.map((m) => (
            <option key={m.k} value={`mau:${m.k}`}>
              {m.nhan}
            </option>
          ))}
        </optgroup>
      </select>

      {loiTai && !du && (
        <p className="text-xs" role="alert" style={{ color: "var(--do)" }}>
          {loiTai}{" "}
          <button type="button" onClick={() => setLanTai((n) => n + 1)} className="underline">
            Thử lại
          </button>
        </p>
      )}
      {!du && !loiTai && (
        <p className="text-xs" role="status" style={{ color: MUTED }}>
          Đang tải dữ liệu thị trường…
        </p>
      )}

      {du && !boLoc && (
        <p className="text-xs leading-relaxed" style={{ color: MUTED }}>
          {chon.startsWith("luu:") && daLuu === null && coNguoiDung ? "Đang tải bộ lọc đã lưu…" : "Chọn một mẫu có sẵn hoặc bộ lọc đã lưu. Bấm một mã trong kết quả để xem biểu đồ, danh sách vẫn giữ nguyên."}
        </p>
      )}

      {du && boLoc && (
        <>
          {boLoc.moTa && (
            <p className="text-[11px] leading-relaxed line-clamp-2 shrink-0" style={{ color: MUTED }} title={boLoc.moTa}>
              {boLoc.moTa}
            </p>
          )}
          <div className="flex items-center gap-2 shrink-0">
            <button type="button" onClick={() => chuyen(-1)} disabled={!dong.length} aria-label="Mã trước" title="Mã trước (phím ↑ khi đang ở trong danh sách)" className={nutTron} style={{ borderColor: VIEN }}>
              <ChevronLeft size={16} aria-hidden="true" />
            </button>
            <p className="flex-1 text-center text-sm tabular-nums" role="status" style={sans}>
              {viTri >= 0 && <span style={{ color: MUTED }}>{viTri + 1} / </span>}
              <b>{dong.length}</b> <span style={{ color: MUTED }}>mã khớp</span>
            </p>
            <button type="button" onClick={() => chuyen(1)} disabled={!dong.length} aria-label="Mã sau" title="Mã sau (phím ↓ khi đang ở trong danh sách)" className={nutTron} style={{ borderColor: VIEN }}>
              <ChevronRight size={16} aria-hidden="true" />
            </button>
          </div>
          {dangTaiNen.map((t) => (
            <p key={t.kt} className="text-[11px] shrink-0" role="status" style={{ color: MUTED }}>
              Đang tải lịch sử giá khung {TEN_KHUNG[t.kt].nhan}: {t.xong}/{t.tong} mã
            </p>
          ))}
          {loiNen > 0 && !dangTaiNen.length && (
            <p className="text-[11px] shrink-0" style={{ color: "var(--vang)" }}>
              {loiNen} mã chưa tải được lịch sử giá nên không có trong danh sách.{" "}
              <button type="button" onClick={nenGon.thuLai} className="underline">
                Thử lại
              </button>
            </p>
          )}
          <div ref={dsRef} onKeyDown={phimMuiTen} title={dkBat.length ? `Dòng dưới mã: ${tenCot(dkBat[0])}` : undefined} className="relative flex-1 min-h-[200px] overflow-y-auto rounded-xl border" style={{ borderColor: VIEN }}>
            {dong.map(({ r, kq }) => {
              const dangXem = r.ma === ma;
              const h = dkBat.length ? hienKetQua(dkBat[0], kq[0]) : null;
              return (
                <Link key={r.ma} data-ma={r.ma} href={`/bieu-do?ma=${r.ma}`} scroll={false} prefetch={false} onClick={phongTo ? ghiGiuPhongTo : undefined} aria-current={dangXem ? "true" : undefined} className="flex items-center gap-2 px-3 py-1 border-b" style={{ borderColor: "var(--vien-nhe)", background: dangXem ? "rgba(108,92,231,0.18)" : undefined }}>
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center gap-1.5">
                      <span className="text-sm font-bold" style={sans}>
                        {r.ma}
                      </span>
                      {coNguoiDung && r.tin && r.tin !== "TRUNG LAP" && (
                        <span className="scale-90 origin-left">
                          <SignalPill tin={r.tin} banTheoDoiTu={r.ban_theo_doi ? r.ban_theo_doi_tu : null} webGiu={Array.isArray(r.lenh_web) && r.lenh_web.length > 0} muaTheoDoiTu={r.mua_theo_doi_tu ?? null} daChotMua={r.da_chot_mua === true} />
                        </span>
                      )}
                    </span>
                    <span className="block truncate text-[11px] tabular-nums" style={{ color: MUTED }}>
                      {h ? `${h.chinh}${h.phu ? ` · ${h.phu}` : ""}` : (r.ten_ngan ?? NGANH_NHAN[r.nganh] ?? r.nganh ?? " ")}
                    </span>
                  </span>
                  <span className="text-right shrink-0 tabular-nums">
                    <span className="block text-sm font-bold" style={{ ...sans, color: mauDoi(r.doi) }}>
                      {r.gia != null ? fmt(r.gia) : "—"}
                    </span>
                    <span className="block text-[11px]" style={{ color: mauDoi(r.doi) }}>
                      {r.doi == null ? "—" : `${r.doi > 0 ? "+" : r.doi < 0 ? "−" : ""}${Math.abs(r.doi).toFixed(2).replace(".", ",")}%`}
                    </span>
                  </span>
                </Link>
              );
            })}
            {!dong.length && (
              <p className="px-3 py-4 text-xs" style={{ color: MUTED }}>
                {dangTaiNen.length ? "Đang tải số liệu, kết quả sẽ hiện dần…" : "Không có mã nào khớp bộ lọc này lúc này."}
              </p>
            )}
          </div>
        </>
      )}

      {du && (
        <div className="flex flex-col gap-1 shrink-0">
          <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1">
          {luuDuoc && !moLuu && (
            <button
              type="button"
              onClick={() => {
                setTen(boLoc.ten.slice(0, GIOI_HAN_BO_LOC.doDaiTen));
                setMoLuu(true);
                setLoiLuu("");
              }}
              disabled={soDaLuu >= GIOI_HAN_BO_LOC.soBoLoc}
              title={soDaLuu >= GIOI_HAN_BO_LOC.soBoLoc ? `Tối đa ${GIOI_HAN_BO_LOC.soBoLoc} bộ lọc` : "Lưu vào “Bộ lọc của tôi” theo tài khoản"}
              className="inline-flex items-center justify-center gap-1.5 h-7 px-2.5 text-xs rounded-lg border disabled:opacity-40"
              style={{ borderColor: PRIMARY, color: "var(--tim-chu)", ...sans, fontWeight: 700 }}
            >
              <BookmarkPlus size={13} aria-hidden="true" />
              Lưu bộ lọc này
            </button>
          )}
          {luuDuoc && moLuu && (
            <form onSubmit={luu} className="flex gap-1.5 w-full">
              <input autoFocus value={ten} onChange={(e) => setTen(e.target.value)} maxLength={GIOI_HAN_BO_LOC.doDaiTen} aria-label="Tên bộ lọc" placeholder="Tên bộ lọc" className="min-w-0 flex-1 px-2.5 h-8 text-sm rounded-lg outline-none" style={{ background: "var(--card)", border: `1px solid ${VIEN}`, color: TEXT, ...sans }} />
              <button type="submit" disabled={dangLuu || !ten.trim()} aria-label="Lưu" className={nutTron} style={{ background: PRIMARY, borderColor: PRIMARY, color: "#fff" }}>
                <Check size={14} aria-hidden="true" />
              </button>
              <button type="button" onClick={() => setMoLuu(false)} aria-label="Huỷ" className={nutTron} style={{ borderColor: VIEN, color: MUTED }}>
                <X size={14} aria-hidden="true" />
              </button>
            </form>
          )}
          <Link href={dinhNghia ? "/bo-loc?tiep=1" : "/bo-loc"} onClick={() => dinhNghia && ghiDangLoc(boLoc.ten, dinhNghia)} className="text-xs" style={{ color: "var(--tim-chu)" }}>
            {dinhNghia ? "Sửa điều kiện →" : "Tự đặt điều kiện →"}
          </Link>
          </div>
          {loiLuu && (
            <p className="text-xs" role="alert" style={{ color: "var(--do)" }}>
              {loiLuu}
            </p>
          )}
          <p className="text-[10px] leading-snug text-center" style={{ color: MUTED }}>
            {coNguoiDung ? "" : "Đăng nhập để lưu bộ lọc riêng. "}Để sàng lọc, không phải khuyến nghị.
          </p>
        </div>
      )}
    </>
  );
}

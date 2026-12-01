"use client";

// DAI NHAN dieu kien dang loc (kieu FireAnt): moi dieu kien 1 nhan "ten + muc + so ma rieng + x"; bam nhan mo HOP SUA nho ngay duoi nhan
// (dien thoai: hop truot tu day man hinh). Nhan pham vi (san, nganh, loc nhanh...) chi bo duoc bang nut x.
import { useCallback, useEffect, useRef } from "react";
import { X, Plus } from "lucide-react";
import { LOAI, nhanNgan, laBang } from "@/lib/locKyThuat";
import { CHI_BAO_LOC, KHOANG, khopChiBao } from "@/lib/boLocChiBao";
import { TheKyThuat, TheMauCoSan } from "@/components/LocKyThuat";

const VIEN = "var(--vien)";
const NEN_CARD = "var(--card)";
const MUTED = "var(--mo)";
const TEXT = "var(--chu)";
const VANG = "var(--vang)";
const PRIMARY = "#6C5CE7";
const TIM_CHU = "var(--tim-chu)";
const FONT = "var(--font-chu)";

function nhanCoSan(l) {
  const d = CHI_BAO_LOC[l.chiBao];
  if (!d) return "Mẫu có sẵn";
  const dk = l.dieuKien === KHOANG ? `${l.tu || "…"} đến ${l.den || "…"}` : d.dieuKien.find((c) => c.khoa === l.dieuKien)?.nhan;
  return dk ? `${d.nhan}: ${dk}` : d.nhan;
}

function Nhan({ id, chu, dem, tat, dangSua, onBam, onBo }) {
  return (
    <span
      data-nhan={id}
      className="shrink-0 inline-flex items-center h-7 rounded-full border text-[12px] max-w-full"
      style={{ borderColor: dangSua ? PRIMARY : "rgba(108,92,231,0.55)", background: dangSua ? "rgba(108,92,231,0.3)" : "rgba(108,92,231,0.13)", opacity: tat ? 0.55 : 1, fontFamily: FONT }}
    >
      {onBam ? (
        <button type="button" onClick={onBam} aria-expanded={dangSua} className="inline-flex items-center gap-1.5 h-full pl-3 pr-1 min-w-0" title={`${chu} — bấm để sửa`}>
          <span className="truncate max-w-[300px] font-semibold" style={{ color: TIM_CHU, textDecoration: tat ? "line-through" : undefined }}>
            {chu}
          </span>
          {dem != null && !tat && (
            <span className="tabular-nums" style={{ color: dem ? MUTED : VANG }}>
              {dem}
            </span>
          )}
        </button>
      ) : (
        <span className="pl-3 pr-1 truncate max-w-[300px] font-semibold" style={{ color: TIM_CHU }}>
          {chu}
        </span>
      )}
      <button type="button" onClick={onBo} className="h-full px-1.5 rounded-r-full hover:bg-[color:var(--hover-nhe)]" style={{ color: MUTED }} aria-label={`Bỏ ${chu}`}>
        <X size={12} aria-hidden="true" />
      </button>
    </span>
  );
}

export default function DaiNhan({ nhanPhamVi, dsKT, dsCu, soKhop, duLieu, suaId, onSua, onDoiKT, onBoKT, onDoiCu, onBoCu, onThem, onXoaHet, coBoLoc, day }) {
  const khungRef = useRef(null);
  const kt = dsKT.find((d) => d.id === suaId);
  const cu = kt ? null : dsCu.find((l) => l.id === suaId);
  const dangSua = kt || cu ? suaId : null;

  // dat hop sua ngay duoi nhan dang sua (may tinh). Dien thoai: hop co dinh o day man hinh (CSS).
  const datHop = useCallback(
    (el) => {
      if (!el || window.innerWidth < 640) return;
      const khung = el.parentElement;
      const nhan = khung?.querySelector(`[data-nhan="${dangSua}"]`);
      if (!nhan) return;
      el.style.left = `${Math.max(8, Math.min(nhan.offsetLeft, khung.clientWidth - el.offsetWidth - 8))}px`;
      el.style.top = `${nhan.offsetTop + nhan.offsetHeight + 6}px`;
    },
    [dangSua]
  );

  useEffect(() => {
    if (!dangSua) return;
    const ngoai = (e) => {
      if (e.target.closest?.("[data-hop-sua], [data-nhan]")) return;
      onSua(null);
    };
    const phim = (e) => e.key === "Escape" && onSua(null);
    document.addEventListener("mousedown", ngoai);
    document.addEventListener("keydown", phim);
    return () => {
      document.removeEventListener("mousedown", ngoai);
      document.removeEventListener("keydown", phim);
    };
  }, [dangSua, onSua]);

  const coNhan = nhanPhamVi.length + dsKT.length + dsCu.length > 0;
  return (
    <div ref={khungRef} className="relative px-3 pb-2">
      <div className="flex items-center gap-1.5 overflow-x-auto xl:flex-wrap xl:overflow-visible [scrollbar-width:none]" role="group" aria-label="Điều kiện đang lọc">
        {nhanPhamVi.map((n) => (
          <Nhan key={n.khoa} id={n.khoa} chu={n.chu} onBo={n.onXoa} />
        ))}
        {dsKT.map((d) => (
          <Nhan key={d.id} id={d.id} chu={nhanNgan(d)} dem={soKhop[d.id]?.khop} tat={d.tat} dangSua={dangSua === d.id} onBam={() => onSua(dangSua === d.id ? null : d.id)} onBo={() => onBoKT(d.id)} />
        ))}
        {dsCu.map((l) => (
          <Nhan key={l.id} id={l.id} chu={nhanCoSan(l)} dem={duLieu.filter((r) => khopChiBao(r, l)).length} tat={l.tat} dangSua={dangSua === l.id} onBam={() => onSua(dangSua === l.id ? null : l.id)} onBo={() => onBoCu(l.id)} />
        ))}
        <button type="button" onClick={onThem} disabled={day} className="shrink-0 inline-flex items-center gap-1 h-7 px-3 rounded-full border border-dashed text-[12px] font-semibold hover:bg-[color:var(--hover-nhe)] disabled:opacity-40" style={{ borderColor: PRIMARY, color: TEXT, fontFamily: FONT }} data-may="them-dieu-kien">
          <Plus size={12} aria-hidden="true" />
          Thêm điều kiện
        </button>
        {coBoLoc && coNhan && (
          <button type="button" onClick={onXoaHet} className="shrink-0 h-7 px-2 text-[12px]" style={{ color: MUTED }}>
            Xoá hết
          </button>
        )}
      </div>

      {dangSua && (
        <div
          ref={datHop}
          data-hop-sua
          role="dialog"
          aria-label="Sửa điều kiện"
          className="fixed inset-x-0 bottom-0 z-[320] max-h-[75vh] overflow-y-auto rounded-t-2xl border p-2 sm:absolute sm:inset-x-auto sm:bottom-auto sm:z-40 sm:w-[440px] sm:max-w-[calc(100%-16px)] sm:rounded-xl sm:max-h-[70vh]"
          style={{ background: NEN_CARD, borderColor: PRIMARY, boxShadow: "0 18px 48px rgba(0,0,0,0.55)" }}
        >
          {kt ? (
            <TheKyThuat key={kt.id} d={kt} soKhop={soKhop[kt.id]} onSua={(m) => onDoiKT(kt.id, m)} onTat={() => onDoiKT(kt.id, { ...kt, tat: !kt.tat })} onBo={() => onBoKT(kt.id)} />
          ) : (
            <TheMauCoSan l={cu} duLieu={duLieu} onSua={(p) => onDoiCu(cu.id, p)} onTat={() => onDoiCu(cu.id, { tat: !cu.tat })} onBo={() => onBoCu(cu.id)} />
          )}
          <div className="flex items-center justify-between gap-2 px-1 pt-2">
            <span className="text-[11px]" style={{ color: MUTED }}>
              {kt && !laBang(kt) ? "Đường tính cùng công thức với biểu đồ." : kt && LOAI[kt.loai].canKhoiNgoai ? "Số liệu VNDirect, phiên đang chạy mới cộng một phần." : "Đổi là lọc lại ngay."}
            </span>
            <button type="button" onClick={() => onSua(null)} className="h-8 px-4 rounded-md text-[13px] font-bold" style={{ background: PRIMARY, color: "#fff", fontFamily: FONT }}>
              Xong
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

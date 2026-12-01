"use client";

// COT TRAI cua bo loc (02/12/2026, bo cuc theo FireAnt): tab KHAM PHA (mau noi bat, loc nhanh, bo loc cua toi, bo loc trong) va tab TUY CHINH
// (tim dieu kien, pham vi san / nganh / von hoa..., danh sach dieu kien chia nhom). Man hinh >= 1280px dung canh bang; hep hon thi la ngan keo (class "mo").
import { useState } from "react";
import { X, Plus, Search, Lock, Pencil, Check } from "lucide-react";
import { LOAI, TAB_LOAI, NHOM_LOAI, NHOM_MAU, MAU_NOI_BAT, SO_DIEU_KIEN_TOI_DA, nhanNgan } from "@/lib/locKyThuat";
import { CHI_BAO_LOC } from "@/lib/boLocChiBao";
import { MAU_CO_SAN } from "@/components/LocKyThuat";

const VIEN = "var(--vien)";
const NEN_O = "var(--nen-phu)";
const NEN_CARD = "var(--card)";
const MUTED = "var(--mo)";
const TEXT = "var(--chu)";
const XANH = "var(--xanh)";
const VANG = "var(--vang)";
const PRIMARY = "#6C5CE7";
const TIM_CHU = "var(--tim-chu)";
const FONT = "var(--font-chu)";

// bo dau de go "von hoa" van ra "Vốn hoá"
const boDau = (s) => String(s ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/g, "d").replace(/Đ/g, "D").toLowerCase();
const SO_LOAI = Object.keys(LOAI).length;

function TieuDeNhom({ children, phai = null }) {
  return (
    <div className="flex items-center justify-between gap-2 px-3 pt-3 pb-1">
      <h2 className="text-[12px] font-bold" style={{ color: MUTED, fontFamily: FONT }}>
        {children}
      </h2>
      {phai}
    </div>
  );
}

// 1 dong chon duoc: ten ben trai, so ma ben phai
function Dong({ dang, ten, phai, onClick, moTa, khoa = false, data = {} }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={!!dang}
      title={moTa}
      className="w-full min-h-8 flex items-center gap-2 px-2.5 py-1 rounded-md border text-left text-[13px] hover:bg-[color:var(--hover-nhe)]"
      style={{ borderColor: dang ? PRIMARY : "transparent", background: dang ? "rgba(108,92,231,0.2)" : undefined, color: TEXT, fontFamily: FONT, fontWeight: dang ? 700 : 500 }}
      {...data}
    >
      {khoa && <Lock size={12} color={MUTED} aria-hidden="true" />}
      <span className="flex-1 min-w-0 truncate">{ten}</span>
      <span className="shrink-0 text-[12px] tabular-nums" style={{ color: dang ? TEXT : MUTED, fontWeight: 400 }}>
        {phai}
      </span>
    </button>
  );
}

function KhamPha({ mauDang, demMau, onChonMau, locNhanh, onChonNhanh, boLocCuaToi, onBoTrong }) {
  return (
    <>
      <TieuDeNhom>Mẫu nổi bật</TieuDeNhom>
      {NHOM_MAU.map((nhom) => (
        <div key={nhom.k} className="px-1.5 pb-1">
          <p className="px-2.5 pt-1.5 pb-0.5 text-[11px]" style={{ color: TIM_CHU }}>
            {nhom.nhan}
          </p>
          {MAU_NOI_BAT.filter((m) => m.nhom === nhom.k).map((m) => {
            const n = demMau?.[m.k];
            return (
              <Dong
                key={m.k}
                dang={mauDang?.k === m.k}
                ten={m.nhan}
                moTa={n == null ? `${m.moTa} Bấm để lọc và đếm số mã.` : m.moTa}
                onClick={() => onChonMau(m, mauDang?.k === m.k)}
                phai={n == null ? "" : `${n} mã`}
                data={{ "data-mau": m.k }}
              />
            );
          })}
        </div>
      ))}

      <div className="border-t mt-2" style={{ borderColor: VIEN }}>
        <TieuDeNhom>Lọc nhanh</TieuDeNhom>
        <div className="px-1.5 pb-2" data-may="loc-nhanh">
          {locNhanh.map((m) => (
            <Dong key={m.khoa} dang={m.dang} ten={m.nhan} moTa={m.moTa} khoa={m.biKhoa} onClick={() => onChonNhanh(m)} phai={m.biKhoa || m.dem == null ? "" : `${m.dem}`} />
          ))}
        </div>
      </div>

      <div className="border-t" style={{ borderColor: VIEN }}>
        {boLocCuaToi}
        <div className="px-3 py-3">
          <button type="button" onClick={onBoTrong} className="w-full flex items-center gap-2 px-3 py-2 rounded-md border border-dashed text-left hover:bg-[color:var(--hover-nhe)]" style={{ borderColor: PRIMARY, color: TEXT, fontFamily: FONT }}>
            <Plus size={14} color={PRIMARY} aria-hidden="true" />
            <span className="text-[13px] font-bold">Bộ lọc trống</span>
            <span className="text-[11px] ml-auto" style={{ color: MUTED }}>
              {SO_LOAI} điều kiện
            </span>
          </button>
          <p className="mt-3 text-[11px] leading-relaxed" style={{ color: MUTED }}>
            Mẫu lọc và kết quả chỉ để sàng lọc, chưa kiểm định lợi nhuận, không phải khuyến nghị đầu tư.
          </p>
        </div>
      </div>
    </>
  );
}

function TuyChinh({ dsKT, dsCu, soKhop, soKhopTatCa, phamVi, onThem, onThemCoSan, onSua, onBo, onBoCoSan, onXoaHet, coBoLoc }) {
  const [tab, setTab] = useState("kyThuat");
  const [tim, setTim] = useState("");
  const tong = dsKT.length + dsCu.length;
  const day = tong >= SO_DIEU_KIEN_TOI_DA;
  const dsTab = [...TAB_LOAI.map((t) => ({ ...t, nhan: t.k === "dongTien" ? "Dòng tiền" : t.nhan })), { k: "coSan", nhan: "Có sẵn" }];
  const tabCua = (loai) => NHOM_LOAI.find((n) => n.k === LOAI[loai].nhom)?.tab;
  const soDaChon = (k) => (k === "coSan" ? dsCu.length : dsKT.filter((d) => tabCua(d.loai) === k).length);
  const tu = boDau(tim.trim());
  const khop = (v) => !tu || boDau(v).includes(tu);
  // dang go tim thi do tren MOI nhom, khong rieng tab dang chon
  const nhomHien = NHOM_LOAI.filter((n) => tu || n.tab === tab)
    .map((n) => ({ ...n, loai: Object.entries(LOAI).filter(([, v]) => v.nhom === n.k && khop(`${v.nhan} ${v.moTa ?? ""} ${v.ngan ?? ""} ${n.nhan}`)) }))
    .filter((n) => n.loai.length);
  const coSanHien = tu || tab === "coSan" ? MAU_CO_SAN.filter((k) => CHI_BAO_LOC[k] && khop(CHI_BAO_LOC[k].nhan)) : [];

  const mucLoai = (k, v) => {
    const daCo = dsKT.filter((d) => d.loai === k);
    return (
      <div key={k} className="rounded-md" style={daCo.length ? { background: "rgba(108,92,231,0.12)" } : undefined}>
        <button type="button" onClick={() => onThem(k)} disabled={day} data-loai={k} className="w-full flex items-start gap-2 px-2.5 py-1.5 text-left rounded-md hover:bg-[color:var(--hover-nhe)] disabled:opacity-40" title={daCo.length ? `Thêm một điều kiện ${v.nhan} nữa (vd khung khác)` : v.moTa}>
          <span className="mt-0.5 w-4 h-4 shrink-0 rounded-full border flex items-center justify-center" style={{ borderColor: daCo.length ? PRIMARY : VIEN, background: daCo.length ? PRIMARY : "transparent" }} aria-hidden="true">
            {daCo.length ? <Check size={10} color="#fff" strokeWidth={3.5} /> : <Plus size={10} color={MUTED} strokeWidth={3} />}
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-[13px] font-semibold truncate" style={{ color: TEXT, fontFamily: FONT }}>
              {v.nhan}
            </span>
            {!daCo.length && v.moTa && (
              <span className="block text-[11px] truncate" style={{ color: MUTED }}>
                {v.moTa}
              </span>
            )}
          </span>
        </button>
        {daCo.map((d) => (
          <div key={d.id} className="flex items-center gap-1 pl-8 pr-1 pb-1">
            <button type="button" onClick={() => onSua(d.id)} className="min-w-0 flex-1 flex items-center gap-1 text-left text-[12px] hover:underline" style={{ color: TIM_CHU }} title="Sửa điều kiện này">
              <span className="truncate">{nhanNgan(d)}</span>
              <Pencil size={10} className="shrink-0" aria-hidden="true" />
            </button>
            <span className="text-[11px] tabular-nums" style={{ color: d.tat ? VANG : MUTED }}>
              {d.tat ? "tắt" : (soKhop[d.id]?.khop ?? "")}
            </span>
            <button type="button" onClick={() => onBo(d.id)} className="p-1 rounded hover:bg-[color:var(--hover-nhe)]" style={{ color: MUTED }} aria-label={`Bỏ điều kiện ${nhanNgan(d)}`}>
              <X size={12} aria-hidden="true" />
            </button>
          </div>
        ))}
      </div>
    );
  };

  return (
    <>
      <div className="px-3 pt-3 pb-1">
        <label className="flex items-center gap-2 h-8 px-2.5 rounded-md border" style={{ borderColor: VIEN, background: NEN_O }}>
          <Search size={13} color={MUTED} aria-hidden="true" />
          <input value={tim} onChange={(e) => setTim(e.target.value)} placeholder="Tìm điều kiện: P/E, RSI, khối ngoại…" aria-label="Tìm điều kiện" className="flex-1 min-w-0 bg-transparent outline-none text-[13px]" style={{ color: TEXT, fontFamily: FONT }} />
        </label>
        <div className="flex items-center gap-2 pt-2 text-[12px]" style={{ color: MUTED }}>
          <span>
            Đang chọn <b style={{ color: TEXT }}>{tong}</b> điều kiện · <b style={{ color: soKhopTatCa ? XANH : VANG }}>{soKhopTatCa}</b> mã khớp
          </span>
          {coBoLoc && (
            <button type="button" onClick={onXoaHet} className="ml-auto text-[12px] font-bold" style={{ color: "var(--do)" }}>
              Xoá hết
            </button>
          )}
        </div>
        {day && (
          <p className="pt-1 text-[11px]" style={{ color: VANG }}>
            Đã đủ {SO_DIEU_KIEN_TOI_DA} điều kiện, bỏ bớt để thêm cái khác.
          </p>
        )}
      </div>

      {!tu && (
        <>
          <TieuDeNhom>Phạm vi</TieuDeNhom>
          <div className="px-3 pb-2">{phamVi}</div>
        </>
      )}

      <div className="border-t" style={{ borderColor: VIEN }}>
        {!tu && (
          <div role="tablist" aria-label="Nhóm điều kiện" className="flex gap-1 px-3 pt-2.5">
            {dsTab.map((t) => (
              <button key={t.k} type="button" role="tab" aria-selected={tab === t.k} onClick={() => setTab(t.k)} className="flex-1 h-7 px-1 inline-flex items-center justify-center gap-1 rounded-md border text-[12px] whitespace-nowrap" style={tab === t.k ? { background: PRIMARY, borderColor: PRIMARY, color: "#fff", fontWeight: 700, fontFamily: FONT } : { borderColor: VIEN, color: TEXT, fontFamily: FONT }}>
                {t.nhan}
                {soDaChon(t.k) > 0 && (
                  <span className="text-[11px] min-w-4 px-1 rounded-full" style={{ background: tab === t.k ? "rgba(255,255,255,0.22)" : "rgba(108,92,231,0.3)" }}>
                    {soDaChon(t.k)}
                  </span>
                )}
              </button>
            ))}
          </div>
        )}
        <div className="px-1.5 pb-3">
          {nhomHien.map((n) => (
            <div key={n.k}>
              <p className="px-2.5 pt-2.5 pb-0.5 text-[11px]" style={{ color: TIM_CHU }}>
                {n.nhan}
              </p>
              {n.loai.map(([k, v]) => mucLoai(k, v))}
            </div>
          ))}
          {coSanHien.length > 0 && (
            <div>
              <p className="px-2.5 pt-2.5 pb-0.5 text-[11px]" style={{ color: TIM_CHU }}>
                Mẫu có sẵn (khung ngày, thông số cố định)
              </p>
              {coSanHien.map((k) => {
                const daCo = dsCu.filter((l) => l.chiBao === k);
                return (
                  <div key={k} className="flex items-center gap-1 rounded-md" style={daCo.length ? { background: "rgba(108,92,231,0.12)" } : undefined}>
                    <button type="button" onClick={() => (daCo.length ? onSua(daCo[0].id) : onThemCoSan(k))} disabled={day && !daCo.length} className="min-w-0 flex-1 flex items-center gap-2 px-2.5 py-1.5 text-left text-[13px] rounded-md hover:bg-[color:var(--hover-nhe)] disabled:opacity-40" style={{ color: TEXT }}>
                      <span className="w-4 h-4 shrink-0 rounded-full border flex items-center justify-center" style={{ borderColor: daCo.length ? PRIMARY : VIEN, background: daCo.length ? PRIMARY : "transparent" }} aria-hidden="true">
                        {daCo.length ? <Check size={10} color="#fff" strokeWidth={3.5} /> : <Plus size={10} color={MUTED} strokeWidth={3} />}
                      </span>
                      <span className="truncate">{CHI_BAO_LOC[k].nhan}</span>
                    </button>
                    {daCo.length > 0 && (
                      <button type="button" onClick={() => onBoCoSan(daCo[0].id)} className="p-1.5 rounded hover:bg-[color:var(--hover-nhe)]" style={{ color: MUTED }} aria-label={`Bỏ ${CHI_BAO_LOC[k].nhan}`}>
                        <X size={12} aria-hidden="true" />
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          )}
          {nhomHien.length === 0 && coSanHien.length === 0 && (
            <p className="px-3 py-4 text-[12px]" style={{ color: MUTED }}>
              Không có điều kiện nào khớp “{tim}”.
            </p>
          )}
        </div>
      </div>
    </>
  );
}

export default function CotTrai({ mo, onDong, tab, onTab, soDangChon, khamPha, tuyChinh }) {
  return (
    <>
      {mo && <button type="button" onClick={onDong} className="xl:hidden fixed inset-0 z-[290] cursor-default" style={{ background: "rgba(0,0,0,0.55)" }} aria-label="Đóng bảng bộ lọc" />}
      <aside className={`cs-loc-trai ${mo ? "mo" : ""}`} aria-label="Mẫu lọc và điều kiện">
        <div className="flex items-center gap-2 p-2 border-b" style={{ borderColor: VIEN }}>
          <div role="tablist" aria-label="Cách chọn bộ lọc" className="flex-1 grid grid-cols-2 rounded-md p-0.5" style={{ background: NEN_O, border: `1px solid ${VIEN}` }}>
            {[
              ["khamPha", "Khám phá"],
              ["tuyChinh", "Tuỳ chỉnh"],
            ].map(([k, nhan]) => (
              <button key={k} type="button" role="tab" aria-selected={tab === k} onClick={() => onTab(k)} className="h-7 inline-flex items-center justify-center gap-1.5 rounded text-[13px]" style={tab === k ? { background: NEN_CARD, color: TEXT, fontWeight: 700, boxShadow: `inset 0 0 0 1px ${PRIMARY}`, fontFamily: FONT } : { color: MUTED, fontFamily: FONT }}>
                {nhan}
                {k === "tuyChinh" && soDangChon > 0 && (
                  <span className="text-[11px] min-w-4 px-1 rounded-full" style={{ background: PRIMARY, color: "#fff" }}>
                    {soDangChon}
                  </span>
                )}
              </button>
            ))}
          </div>
          <button type="button" onClick={onDong} className="xl:hidden p-2 rounded-md hover:bg-[color:var(--hover-nhe)]" style={{ color: MUTED }} aria-label="Đóng">
            <X size={16} aria-hidden="true" />
          </button>
        </div>
        {/* ca 2 tab luon duoc gan (an bang CSS): "Bo loc cua toi" phai song de nhan ?loc=ID tu thong bao, o tim dieu kien giu chu da go */}
        <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain">
          <div className={tab === "khamPha" ? "" : "hidden"}>
            <KhamPha {...khamPha} />
          </div>
          <div className={tab === "tuyChinh" ? "" : "hidden"}>
            <TuyChinh {...tuyChinh} />
          </div>
        </div>
      </aside>
    </>
  );
}

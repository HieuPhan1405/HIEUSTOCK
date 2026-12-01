"use client";

// KHUNG "LOC THEO KY THUAT" (02/12/2026): thay khung bo loc chi bao cu (moi dong 2 o chon, khung ngay, thong so co dinh). Moi dieu kien la 1 THE:
// chon khung Ngay / Tuan / Thang, sua thong so dau vao, tat tam (con mat) hoac bo. Kich ban nhanh 1 cham. Mau co san (mau hinh, phan ky, diem B...) van dung lib/boLocChiBao.js.
import { useState } from "react";
import { Plus, X, Eye, EyeOff, SlidersHorizontal, RotateCcw, Zap } from "lucide-react";
import { KHUNG, TEN_KHUNG, LOAI, NHOM_LOAI, KICH_BAN, SO_DIEU_KIEN_TOI_DA, dsDieuKien, timDieuKien, taoDKKyThuat, chuanHoaDKKyThuat, lamSachSo, thamSoMacDinh } from "@/lib/locKyThuat";
import { CHI_BAO_LOC, KHOANG, taoBoLocChiBao, khopChiBao } from "@/lib/boLocChiBao";
import { kiemTraDuLieuCu } from "@/lib/phienGiaoDich";

const VIEN = "var(--vien)";
const NEN_CARD = "var(--card)";
const NEN_O = "var(--nen-phu)";
const MUTED = "var(--mo)";
const TEXT = "var(--chu)";
const PRIMARY = "#6C5CE7";
const XANH = "var(--xanh)";
const VANG = "var(--vang)";
const FONT = "var(--font-chu)";
const kieuO = { background: NEN_O, border: `1px solid ${VIEN}`, color: TEXT, fontFamily: FONT };

// Mau co san (khung ngay, thong so co dinh) KHONG trung voi cac loai chinh duoc thong so o tren.
const MAU_CO_SAN = ["mau_hinh_ngay", "mau_hinh_tuan", "mau_hinh_nen", "rsi_pk", "rsi_h1", "mua_phuc_hoi", "ma_cat", "boll_rong", "atr", "cci", "will", "free_float", "von_hoa_free_float"];

// Trung voi 1 kich ban nhanh? (so loai, khung, dieu kien, nguong; thong so mac dinh)
const laKichBan = (d, kb) => {
  const m = taoDKKyThuat(kb.dk.loai, kb.dk);
  return d.loai === m.loai && d.khung === m.khung && d.dk === m.dk && d.x === m.x && JSON.stringify(d.ts) === JSON.stringify(m.ts) && !d.dangGiam;
};

// O nhap so: go toi dau ap dung toi do (khi so hop le trong gioi han), roi o thi lam sach.
function OSo({ def, value, onChange, nhan, rong = "w-[74px]" }) {
  const [nhap, setNhap] = useState(null);
  return (
    <input
      value={nhap ?? String(value).replace(".", ",")}
      inputMode="decimal"
      aria-label={nhan}
      onFocus={(e) => e.target.select()}
      onChange={(e) => {
        const v = e.target.value;
        setNhap(v);
        const n = Number(v.trim().replace(",", "."));
        if (v.trim() !== "" && Number.isFinite(n) && n >= def.min && n <= def.max) onChange(lamSachSo(n, def));
      }}
      onBlur={() => {
        if (nhap != null) onChange(lamSachSo(nhap, { ...def, mac: value }));
        setNhap(null);
      }}
      onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()}
      className={`${rong} h-9 px-2 text-sm rounded-lg outline-none text-right focus:ring-2 focus:ring-[#6C5CE7]`}
      style={kieuO}
    />
  );
}

function Truong({ nhan, children }) {
  return (
    <label className="flex items-center gap-1.5 text-xs whitespace-nowrap" style={{ color: MUTED }}>
      {nhan}
      {children}
    </label>
  );
}

function DauThe({ ten, nhanPhu, tat, onTat, onBo, giua = null }) {
  return (
    <div className="flex flex-wrap items-center gap-x-2 gap-y-1.5">
      <div className="min-w-0 flex-1">
        <p className="text-sm font-bold truncate" style={{ color: TEXT, fontFamily: FONT }}>
          {ten}
        </p>
        {nhanPhu && (
          <p className="text-[11px]" style={{ color: MUTED }}>
            {nhanPhu}
          </p>
        )}
      </div>
      {/* dien thoai: o chon khung xuong dong rieng de ten dieu kien khong bi cat */}
      {giua && <div className="order-last basis-full flex sm:order-none sm:basis-auto">{giua}</div>}
      <div className="flex items-center">
        <button type="button" onClick={onTat} aria-pressed={!!tat} className="p-2 rounded-lg hover:bg-[color:var(--hover-nhe)]" style={{ color: tat ? VANG : MUTED }} title={tat ? "Đang tắt tạm — bấm để bật lại" : "Tắt tạm điều kiện này (giữ nguyên cài đặt)"} aria-label={tat ? "Bật điều kiện" : "Tắt tạm điều kiện"}>
          {tat ? <EyeOff size={16} aria-hidden="true" /> : <Eye size={16} aria-hidden="true" />}
        </button>
        <button type="button" onClick={onBo} className="p-2 rounded-lg hover:bg-[color:var(--hover-nhe)]" style={{ color: MUTED }} title="Bỏ điều kiện" aria-label="Bỏ điều kiện">
          <X size={16} aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}

const khungThe = (tat) => ({ border: `1px solid ${tat ? VIEN : "rgba(108,92,231,0.55)"}`, background: tat ? "transparent" : "rgba(108,92,231,0.05)" });

function TheKyThuat({ d, onSua, onTat, onBo, soKhop }) {
  const def = LOAI[d.loai];
  const cond = timDieuKien(d.loai, d.dk);
  const donViKhung = TEN_KHUNG[d.khung].donVi;
  // moi lan sua deu chuan hoa lai (doi dieu kien -> nguong mac dinh cua dieu kien moi)
  const sua = (phan) => onSua({ ...chuanHoaDKKyThuat({ ...d, ...phan }), tat: d.tat });
  const daDoiTS = JSON.stringify(d.ts) !== JSON.stringify(thamSoMacDinh(d.loai));

  return (
    <div className="rounded-xl p-3 flex flex-col gap-2.5" style={khungThe(d.tat)}>
      <DauThe
        ten={def.nhan}
        tat={d.tat}
        onTat={onTat}
        onBo={onBo}
        giua={
          <div role="group" aria-label="Khung thời gian" className="flex rounded-lg p-0.5" style={{ background: NEN_O, border: `1px solid ${VIEN}` }}>
            {KHUNG.map((k) => (
              <button key={k.k} type="button" onClick={() => sua({ khung: k.k })} aria-pressed={d.khung === k.k} className="px-3 py-1 text-xs rounded-md" style={d.khung === k.k ? { background: PRIMARY, color: "#fff", fontWeight: 700, fontFamily: FONT } : { color: MUTED, fontFamily: FONT }}>
                {k.nhan}
              </button>
            ))}
          </div>
        }
      />
      <div style={d.tat ? { opacity: 0.55 } : undefined} className="flex flex-col gap-2.5">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
          <select value={d.dk} onChange={(e) => sua({ dk: e.target.value, x: undefined, y: undefined, dangGiam: false })} aria-label="Điều kiện" className="h-9 px-2 text-sm rounded-lg outline-none flex-1 min-w-[250px]" style={kieuO}>
            {dsDieuKien(d.loai).map((c) => (
              <option key={c.k} value={c.k}>
                {c.nhan}
              </option>
            ))}
          </select>
          {cond?.x && (
            <Truong nhan={cond.x.nhan}>
              <OSo def={cond.x} value={d.x} onChange={(v) => sua({ x: v })} nhan={cond.x.nhan} rong="w-[68px]" />
              {cond.x.donVi}
            </Truong>
          )}
          {cond?.y && (
            <Truong nhan={cond.y.nhan}>
              <OSo def={cond.y} value={d.y} onChange={(v) => sua({ y: v })} nhan={cond.y.nhan} rong="w-[68px]" />
              {cond.y.donVi}
            </Truong>
          )}
        </div>
        {cond?.dangGiam && (
          <label className="flex items-center gap-2 text-xs cursor-pointer" style={{ color: TEXT }}>
            <input type="checkbox" checked={!!d.dangGiam} onChange={(e) => sua({ dangGiam: e.target.checked })} className="accent-[#6C5CE7] w-4 h-4" />
            Chỉ lấy mã đang giảm về đường (thấp hơn 3 {donViKhung} trước)
          </label>
        )}
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2 pt-2.5 border-t" style={{ borderColor: VIEN }}>
          <span className="text-[11px] font-bold uppercase tracking-wide" style={{ color: MUTED }}>
            Thông số
          </span>
          {def.thamSo.map((t) => (
            <Truong key={t.k} nhan={t.nhan}>
              {t.loai === "chon" ? (
                <select value={d.ts[t.k]} onChange={(e) => sua({ ts: { ...d.ts, [t.k]: e.target.value } })} aria-label={t.nhan} className="h-9 px-2 text-sm rounded-lg outline-none" style={kieuO}>
                  {t.ds.map(([v, n]) => (
                    <option key={v} value={v}>
                      {n}
                    </option>
                  ))}
                </select>
              ) : (
                <OSo def={t} value={d.ts[t.k]} onChange={(v) => sua({ ts: { ...d.ts, [t.k]: v } })} nhan={t.nhan} />
              )}
            </Truong>
          ))}
          {daDoiTS && (
            <button type="button" onClick={() => sua({ ts: thamSoMacDinh(d.loai) })} className="flex items-center gap-1 text-xs" style={{ color: PRIMARY }}>
              <RotateCcw size={12} aria-hidden="true" />
              Mặc định
            </button>
          )}
        </div>
      </div>
      <p className="text-xs" style={{ color: MUTED }} role="status">
        {d.tat ? (
          "Đang tắt tạm, không lọc theo điều kiện này."
        ) : (
          <>
            Khớp <b style={{ color: soKhop?.khop ? XANH : VANG }}>{soKhop?.khop ?? 0} mã</b>
            {soKhop?.thieu > 0 && <span style={{ color: VANG }}> · {soKhop.thieu} mã chưa đủ lịch sử cho thông số này</span>}
            {soKhop?.thieuDuong > 0 && <span> · {soKhop.thieuDuong} mã khớp mới chỉ có 1 trong 2 đường</span>}
          </>
        )}
      </p>
    </div>
  );
}

function TheMauCoSan({ l, duLieu, onSua, onTat, onBo }) {
  const d = CHI_BAO_LOC[l.chiBao];
  if (!d) return null;
  const so = duLieu.filter((r) => khopChiBao(r, l)).length;
  return (
    <div className="rounded-xl p-3 flex flex-col gap-2.5" style={khungThe(l.tat)}>
      <DauThe ten={d.nhan} nhanPhu="Mẫu có sẵn · thông số cố định" tat={l.tat} onTat={onTat} onBo={onBo} />
      <div className="flex flex-wrap items-center gap-2" style={l.tat ? { opacity: 0.55 } : undefined}>
        <select value={l.dieuKien} onChange={(e) => onSua({ dieuKien: e.target.value })} aria-label="Điều kiện" className="h-9 px-2 text-sm rounded-lg outline-none flex-1 min-w-[250px]" style={kieuO}>
          {d.dieuKien.map((c) => (
            <option key={c.khoa} value={c.khoa}>
              {c.nhan}
            </option>
          ))}
          {d.truong && <option value={KHOANG}>Trong khoảng (tự nhập)…</option>}
        </select>
        {l.dieuKien === KHOANG &&
          ["tu", "den"].map((k) => (
            <Truong key={k} nhan={k === "tu" ? "Từ" : "Đến"}>
              <input value={l[k]} onChange={(e) => onSua({ [k]: e.target.value })} inputMode="decimal" aria-label={k === "tu" ? "Từ" : "Đến"} title={d.goiYKhoang} className="w-[74px] h-9 px-2 text-sm rounded-lg outline-none text-right" style={kieuO} />
              {k === "den" && d.donVi}
            </Truong>
          ))}
      </div>
      <p className="text-xs" style={{ color: MUTED }}>
        {l.tat ? (
          "Đang tắt tạm, không lọc theo điều kiện này."
        ) : (
          <>
            Khớp <b style={{ color: so ? XANH : VANG }}>{so} mã</b>
          </>
        )}
      </p>
    </div>
  );
}

export default function LocKyThuat({ dsKT, datDsKT, dsCu, datDsCu, duLieu, soKhop, soKhopTatCa, tienDo, onThuLai, onKichBan, chiBaoLuc }) {
  const [moChon, setMoChon] = useState(false);
  const tong = dsKT.length + dsCu.length;
  const dangBat = dsKT.filter((d) => !d.tat).length + dsCu.filter((l) => !l.tat).length;
  const day = tong >= SO_DIEU_KIEN_TOI_DA;

  const suaKT = (id, moi) => datDsKT((cu) => cu.map((d) => (d.id === id ? moi : d)));
  const suaCu = (id, phan) => datDsCu((cu) => cu.map((l) => (l.id === id ? { ...l, ...phan } : l)));
  const themKT = (loai) => {
    const m = taoDKKyThuat(loai);
    if (m) datDsKT((cu) => [...cu, m]);
    setMoChon(false);
  };
  const themCu = (khoa) => {
    const m = taoBoLocChiBao(khoa);
    if (m) datDsCu((cu) => [...cu, m]);
    setMoChon(false);
  };

  const cu = chiBaoLuc ? kiemTraDuLieuCu(chiBaoLuc).cu : false;
  const nhanLuc = chiBaoLuc ? new Date(chiBaoLuc).toLocaleString("vi-VN", { hour: "2-digit", minute: "2-digit", day: "2-digit", month: "2-digit", timeZone: "Asia/Ho_Chi_Minh" }) : null;
  const nutLoai = "text-sm px-3 py-2 rounded-lg text-left hover:bg-[color:var(--hover-nhe)]";

  return (
    <section className="rounded-2xl border mb-4 px-4 py-3 flex flex-col gap-3" style={{ borderColor: dangBat ? PRIMARY : VIEN, background: NEN_CARD }} aria-label="Lọc theo kỹ thuật">
      <div className="flex flex-wrap items-center gap-2">
        <h2 className="flex items-center gap-2 text-sm font-bold" style={{ color: TEXT, fontFamily: FONT }}>
          <SlidersHorizontal size={15} color={PRIMARY} aria-hidden="true" />
          Lọc theo kỹ thuật
        </h2>
        {dangBat > 0 && (
          <span className="text-xs font-bold px-2 py-0.5 rounded-full" style={{ background: "rgba(108,92,231,0.18)", color: "var(--tim-chu)" }}>
            {dangBat} điều kiện → {soKhopTatCa} mã
          </span>
        )}
        {tong > 0 && (
          <button
            type="button"
            onClick={() => {
              datDsKT([]);
              datDsCu([]);
            }}
            className="ml-auto text-xs px-3 py-1.5 rounded-lg border"
            style={{ color: MUTED, borderColor: VIEN }}
          >
            Xoá hết điều kiện kỹ thuật
          </button>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-1.5">
        <span className="flex items-center gap-1 text-xs mr-1" style={{ color: MUTED }}>
          <Zap size={12} aria-hidden="true" />
          Kịch bản nhanh
        </span>
        {KICH_BAN.map((kb) => {
          const dang = dsKT.some((d) => !d.tat && laKichBan(d, kb));
          return (
            <button
              key={kb.k}
              type="button"
              onClick={() => onKichBan(kb, dang ? dsKT.find((d) => !d.tat && laKichBan(d, kb)).id : null)}
              aria-pressed={dang}
              title={kb.moTa}
              disabled={!dang && day}
              className="text-xs px-3 py-1.5 rounded-full border disabled:opacity-40"
              style={dang ? { background: PRIMARY, borderColor: PRIMARY, color: "#fff", fontWeight: 700, fontFamily: FONT } : { borderColor: VIEN, color: TEXT, background: NEN_O, fontFamily: FONT }}
            >
              {kb.nhan}
            </button>
          );
        })}
      </div>

      {tienDo
        .filter((t) => t.dangTai)
        .map((t) => (
          <div key={t.kt} role="status" className="flex items-center gap-3 text-xs" style={{ color: MUTED }}>
            <span className="whitespace-nowrap">
              Đang tải lịch sử giá khung {TEN_KHUNG[t.kt].nhan}: {t.xong}/{t.tong} mã
            </span>
            <span className="flex-1 h-1.5 rounded-full overflow-hidden" style={{ background: NEN_O }}>
              <span className="block h-full rounded-full transition-all" style={{ width: `${t.tong ? Math.round(((t.xong + t.loi) / t.tong) * 100) : 0}%`, background: PRIMARY }} />
            </span>
          </div>
        ))}
      {tienDo.some((t) => !t.dangTai && t.loi > 0) && (
        <p className="text-xs" style={{ color: VANG }}>
          {tienDo.filter((t) => !t.dangTai && t.loi > 0).map((t) => `${t.loi} mã chưa tải được lịch sử khung ${TEN_KHUNG[t.kt].nhan}`).join(" · ")}.{" "}
          <button type="button" onClick={onThuLai} className="underline font-bold">
            Tải lại
          </button>
        </p>
      )}

      {tong > 0 && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
          {dsKT.map((d) => (
            <TheKyThuat key={d.id} d={d} soKhop={soKhop[d.id]} onSua={(m) => suaKT(d.id, m)} onTat={() => suaKT(d.id, { ...d, tat: !d.tat })} onBo={() => datDsKT((c) => c.filter((x) => x.id !== d.id))} />
          ))}
          {dsCu.map((l) => (
            <TheMauCoSan key={l.id} l={l} duLieu={duLieu} onSua={(p) => suaCu(l.id, p)} onTat={() => suaCu(l.id, { tat: !l.tat })} onBo={() => datDsCu((c) => c.filter((x) => x.id !== l.id))} />
          ))}
        </div>
      )}
      {dangBat > 1 && (
        <p className="text-xs" style={{ color: MUTED }}>
          Mã phải khớp <b style={{ color: TEXT }}>tất cả</b> các điều kiện đang bật.
        </p>
      )}

      <div>
        <button type="button" onClick={() => setMoChon((v) => !v)} aria-expanded={moChon} disabled={day} className="flex items-center gap-1.5 text-sm font-bold px-3.5 py-2 rounded-lg disabled:opacity-40" style={{ background: PRIMARY, color: "#fff", fontFamily: FONT }}>
          <Plus size={14} aria-hidden="true" />
          Thêm điều kiện
        </button>
        {day && (
          <span className="text-xs ml-2" style={{ color: MUTED }}>
            Tối đa {SO_DIEU_KIEN_TOI_DA} điều kiện.
          </span>
        )}
        {moChon && !day && (
          <div className="mt-2 rounded-xl border p-3 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3" style={{ borderColor: VIEN, background: NEN_O }}>
            {NHOM_LOAI.map((nhom) => (
              <div key={nhom.k} className="flex flex-col">
                <p className="text-[11px] font-bold uppercase tracking-wide px-3 mb-1" style={{ color: PRIMARY }}>
                  {nhom.nhan}
                </p>
                {Object.entries(LOAI)
                  .filter(([, v]) => v.nhom === nhom.k)
                  .map(([k, v]) => (
                    <button key={k} type="button" onClick={() => themKT(k)} className={nutLoai} style={{ color: TEXT }}>
                      {v.nhan}
                    </button>
                  ))}
              </div>
            ))}
            <div className="flex flex-col">
              <p className="text-[11px] font-bold uppercase tracking-wide px-3 mb-1" style={{ color: MUTED }}>
                Mẫu có sẵn (thông số cố định)
              </p>
              {MAU_CO_SAN.filter((k) => CHI_BAO_LOC[k]).map((k) => (
                <button key={k} type="button" onClick={() => themCu(k)} className={nutLoai} style={{ color: MUTED }}>
                  {CHI_BAO_LOC[k].nhan}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {tong > 0 && (
        <p className="text-[11px]" style={{ color: MUTED }}>
          Đường tính cùng công thức với biểu đồ, trên giá đã điều chỉnh. Nến tuần, tháng đang chạy dở nên kết quả còn đổi đến hết kỳ; khối lượng của kỳ đang chạy mới cộng một phần.
          {dsCu.length > 0 && nhanLuc && (
            <span style={{ color: cu ? VANG : MUTED }}> Mẫu có sẵn cập nhật lúc {nhanLuc}.</span>
          )}{" "}
          Chỉ để tham khảo, không phải khuyến nghị đầu tư.
        </p>
      )}
    </section>
  );
}

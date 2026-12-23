"use client";

// THE SUA 1 DIEU KIEN cua bo loc (hien trong hop sua nho khi bam vao nhan dieu kien o /bo-loc, xem components/loc/DaiNhan.js).
// Ky thuat: khung Ngay / Tuan / Thang + thong so; dieu kien tren bang (co ban, thanh khoan, khoi ngoai): nguong + nut muc hay dung.
// Mau co san (mau hinh, phan ky, diem B...) van dung lib/boLocChiBao.js.
import { useState } from "react";
import { X, Eye, EyeOff, RotateCcw } from "lucide-react";
import { KHUNG, TEN_KHUNG, LOAI, dsDieuKien, timDieuKien, chuanHoaDKKyThuat, lamSachSo, thamSoMacDinh, laBang } from "@/lib/locKyThuat";
import { CHI_BAO_LOC, KHOANG, khopChiBao } from "@/lib/boLocChiBao";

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
export const MAU_CO_SAN = ["mau_hinh_ngay", "mau_hinh_tuan", "mau_hinh_nen", "rsi_pk", "rsi_h1", "mua_phuc_hoi", "ma_cat", "boll_rong", "atr", "cci", "will", "free_float", "von_hoa_free_float"];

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

// muc hay dung: bam 1 cham de dien nguong
function HayDung({ ds, dang, onChon }) {
  if (!ds) return null;
  return (
    <div className="flex flex-wrap items-center gap-1.5">
      <span className="text-[11px]" style={{ color: MUTED }}>
        Hay dùng
      </span>
      {ds.map((v) => (
        <button key={v} type="button" onClick={() => onChon(v)} aria-pressed={dang === v} className="text-xs px-2.5 py-1 rounded-full border" style={dang === v ? { background: PRIMARY, borderColor: PRIMARY, color: "#fff", fontWeight: 700 } : { borderColor: VIEN, color: TEXT, background: NEN_O }}>
          {v.toLocaleString("vi-VN")}
        </button>
      ))}
    </div>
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

// gom dieu kien theo "nhom" (chi vai loai co, vd Wyckoff); loai khac tra ve 1 nhom khong ten
function nhomDieuKien(ds) {
  const m = new Map();
  for (const c of ds) m.set(c.nhom ?? "", [...(m.get(c.nhom ?? "") ?? []), c]);
  return [...m];
}

export function TheKyThuat({ d, onSua, onTat, onBo, soKhop }) {
  const def = LOAI[d.loai];
  const cond = timDieuKien(d.loai, d.dk);
  const donViKhung = TEN_KHUNG[d.khung].donVi;
  const bang = laBang(d); // so lieu co san tren bang: khong co khung thoi gian
  const dsThamSo = d.dk === "mua_lien" ? [] : def.thamSo;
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
        nhanPhu={bang ? def.moTa : undefined}
        giua={
          bang ? null : (
            <div role="group" aria-label="Khung thời gian" className="flex rounded-lg p-0.5" style={{ background: NEN_O, border: `1px solid ${VIEN}` }}>
              {KHUNG.filter((k) => !def.khung || def.khung.includes(k.k)).map((k) => (
                <button key={k.k} type="button" onClick={() => sua({ khung: k.k })} aria-pressed={d.khung === k.k} className="px-3 py-1 text-xs rounded-md" style={d.khung === k.k ? { background: PRIMARY, color: "#fff", fontWeight: 700, fontFamily: FONT } : { color: MUTED, fontFamily: FONT }}>
                  {k.nhan}
                </button>
              ))}
            </div>
          )
        }
      />
      <div style={d.tat ? { opacity: 0.55 } : undefined} className="flex flex-col gap-2.5">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
          <select value={d.dk} onChange={(e) => sua({ dk: e.target.value, x: undefined, y: undefined, dangGiam: false })} aria-label="Điều kiện" className={`h-9 px-2 text-sm rounded-lg outline-none flex-1 ${bang ? "min-w-[180px]" : "min-w-[250px]"}`} style={kieuO}>
            {nhomDieuKien(dsDieuKien(d.loai)).map(([nhom, ds]) => {
              const muc = ds.map((c) => (
                <option key={c.k} value={c.k}>
                  {c.nhan}
                </option>
              ));
              return nhom ? (
                <optgroup key={nhom} label={nhom}>
                  {muc}
                </optgroup>
              ) : (
                muc
              );
            })}
          </select>
          {cond?.x && (
            <Truong nhan={cond.x.nhan}>
              <OSo def={cond.x} value={d.x} onChange={(v) => sua({ x: v })} nhan={cond.x.nhan} rong={bang ? "w-[86px]" : "w-[68px]"} />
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
        <HayDung ds={cond?.x?.hayDung} dang={d.x} onChon={(v) => sua({ x: v })} />
        {cond?.dangGiam && (
          <label className="flex items-center gap-2 text-xs cursor-pointer" style={{ color: TEXT }}>
            <input type="checkbox" checked={!!d.dangGiam} onChange={(e) => sua({ dangGiam: e.target.checked })} className="accent-[#6C5CE7] w-4 h-4" />
            Chỉ lấy mã đang giảm về đường (thấp hơn 3 {donViKhung} trước)
          </label>
        )}
        {dsThamSo.length > 0 && (
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2 pt-2.5 border-t" style={{ borderColor: VIEN }}>
          <span className="text-[11px] font-bold uppercase tracking-wide" style={{ color: MUTED }}>
            Thông số
          </span>
          {dsThamSo.map((t) => (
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
        )}
      </div>
      {def.ghiChu && (
        <p className="text-[11px] leading-snug" style={{ color: MUTED }}>
          {def.ghiChu}
        </p>
      )}
      <p className="text-xs" style={{ color: MUTED }} role="status">
        {d.tat ? (
          "Đang tắt tạm, không lọc theo điều kiện này."
        ) : (
          <>
            Riêng điều kiện này: <b style={{ color: soKhop?.khop ? XANH : VANG }}>{soKhop?.khop ?? 0} mã</b>
            {soKhop?.thieu > 0 && <span style={{ color: VANG }}> · {soKhop.thieu} mã {bang ? "chưa có số liệu" : "chưa đủ lịch sử cho thông số này"}</span>}
            {soKhop?.thieuDuong > 0 && <span> · {soKhop.thieuDuong} mã khớp mới chỉ có 1 trong 2 đường</span>}
          </>
        )}
      </p>
    </div>
  );
}

export function TheMauCoSan({ l, duLieu, onSua, onTat, onBo }) {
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
            Riêng điều kiện này: <b style={{ color: so ? XANH : VANG }}>{so} mã</b>
          </>
        )}
      </p>
    </div>
  );
}

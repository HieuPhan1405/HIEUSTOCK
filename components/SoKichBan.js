"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { Bell, BellOff, Trash2 } from "lucide-react";
import { useNenGon } from "@/components/useNenGon";
import { TRANG_THAI, chuanHoaKichBan, chamKichBan, tongKet, mucNgauNhien, GIOI_HAN_KICH_BAN } from "@/lib/kichBanThuan";
import { soVN } from "@/lib/soVN";

// SO KICH BAN (/so-kich-ban). Muc do nguoi dung tu ghi; web chi cham va so voi muc ngau nhien. Danh sach: /api/so-kich-ban, gia: /api/nen-gon.
const VIEN = "var(--vien)";
const NEN_CARD = "var(--card)";
const MUTED = "var(--mo)";

const ngayVN = (t) => (t ? String(t).split("-").reverse().join("/") : "");
const gia = (v) => soVN(v, 2, true);

async function goi(than) {
  const res = await fetch("/api/so-kich-ban", than ? { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(than) } : { cache: "no-store" });
  const d = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(d.loi || "Máy chủ báo lỗi, thử lại sau.");
  return d;
}

const O_TRONG = { ma: "", lo: "", hi: "", dich: "", sai: "", ghiChu: "" };

export default function SoKichBan({ goiY }) {
  const [ds, setDs] = useState(null); // null = dang tai
  const [o, setO] = useState(() => ({ ...O_TRONG, ma: goiY?.ma ?? "", lo: goiY?.lo ?? "", hi: goiY?.hi ?? "" }));
  const [dangLam, setDangLam] = useState(false);
  const [loi, setLoi] = useState("");

  useEffect(() => {
    let huy = false;
    goi()
      .then((d) => !huy && setDs(d.danhSach ?? []))
      .catch((e) => !huy && (setDs([]), setLoi(e.message)));
    return () => {
      huy = true;
    };
  }, []);

  const maDangGo = /^[A-Z0-9]{3,12}$/.test(o.ma) ? o.ma : null;
  const cacMa = useMemo(() => [...new Set([...(ds ?? []).map((k) => k.ma), ...(maDangGo ? [maDangGo] : [])])], [ds, maDangGo]);
  const kho = useNenGon(["D"], cacMa);
  const cham = useMemo(() => (ds ?? []).map((kb) => ({ kb, kq: chamKichBan(kb, kho.lay("D", kb.ma)?.bars) })), [ds, kho]);
  const tk = useMemo(() => tongKet(cham), [cham]);

  const nenNhap = maDangGo ? kho.lay("D", maDangGo)?.bars : null;
  const giaNay = nenNhap?.[nenNhap.length - 1]?.c ?? null;
  const daNhapDu = o.lo && o.hi && o.dich && o.sai && maDangGo;
  const thu = daNhapDu ? chuanHoaKichBan(o, giaNay) : null;
  const ngauNhien = thu?.kb ? mucNgauNhien(thu.kb) : null;
  const laiLo = thu?.kb ? { lai: (thu.kb.dich / thu.kb.hi - 1) * 100, lo: (1 - thu.kb.sai / thu.kb.hi) * 100 } : null;

  const lam = async (than, sauKhiXong) => {
    setDangLam(true);
    setLoi("");
    try {
      const d = await goi(than);
      setDs(d.danhSach ?? []);
      sauKhiXong?.();
    } catch (e) {
      setLoi(e.message);
    } finally {
      setDangLam(false);
    }
  };

  const oNhap = (khoa, nhan, them = {}) => (
    <label className="flex flex-col gap-1 text-xs" style={{ color: MUTED }}>
      {nhan}
      <input
        value={o[khoa]}
        onChange={(e) => setO((x) => ({ ...x, [khoa]: khoa === "ma" ? e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, "") : e.target.value }))}
        className="rounded-lg border px-3 py-2 text-sm"
        style={{ borderColor: VIEN, background: "transparent", color: "var(--chu)" }}
        {...them}
      />
    </label>
  );

  return (
    <div data-may="so-kich-ban">
      <form
        className="rounded-2xl border p-5 mb-4"
        style={{ borderColor: VIEN, background: NEN_CARD }}
        onSubmit={(e) => {
          e.preventDefault();
          lam({ loai: "tao", ...o }, () => setO(O_TRONG));
        }}
      >
        <div className="grid gap-3 grid-cols-2 sm:grid-cols-5">
          {oNhap("ma", "Mã", { maxLength: 12, placeholder: "FPT", required: true })}
          {oNhap("lo", "Vùng chờ từ", { inputMode: "decimal", required: true })}
          {oNhap("hi", "đến", { inputMode: "decimal", required: true })}
          {oNhap("dich", "Đích", { inputMode: "decimal", required: true })}
          {oNhap("sai", "Mức sai (đóng cửa dưới)", { inputMode: "decimal", required: true })}
        </div>
        <div className="mt-3">{oNhap("ghiChu", "Vì sao chờ ở đó (không bắt buộc)", { maxLength: GIOI_HAN_KICH_BAN.ghiChu })}</div>
        <p className="text-xs mt-3 leading-relaxed" style={{ color: MUTED }} aria-live="polite">
          {giaNay != null && `${maDangGo} đang ${gia(giaNay)}. `}
          {thu?.loi}
          {laiLo && `Vào ở ${gia(thu.kb.hi)}: tới đích lãi ${soVN(laiLo.lai, 1)}%, thủng mức sai lỗ khoảng ${soVN(laiLo.lo, 1)}%.`}
          {ngauNhien && ` Với đúng hai khoảng cách này, mua ở giá bất kỳ cũng tới đích trước khoảng ${ngauNhien.pct}% số lần${ngauNhien.ngoaiBang ? " (khoảng cách nằm ngoài phạm vi đã đo, số này chỉ để áng chừng)" : ""}.`}
        </p>
        {loi && (
          <p className="text-sm mt-2" style={{ color: "var(--do)" }} role="alert">
            {loi}
          </p>
        )}
        <button type="submit" disabled={dangLam} className="mt-3 px-4 py-2 rounded-lg text-sm font-semibold disabled:opacity-60" style={{ background: "#6C5CE7", color: "#FFFFFF" }}>
          Ghi vào sổ
        </button>
      </form>

      {ds == null ? (
        <p className="text-sm" style={{ color: MUTED }} role="status">
          Đang tải sổ…
        </p>
      ) : !ds.length ? (
        <p className="text-sm" style={{ color: MUTED }}>
          Sổ đang trống. Ghi kịch bản đầu tiên ở trên.
        </p>
      ) : (
        <>
          <div className="rounded-2xl border p-4 mb-4" style={{ borderColor: VIEN, background: NEN_CARD }}>
            <p className="text-sm">
              {tk.daNgaNgu ? (
                <>
                  Đã ngã ngũ <b>{tk.daNgaNgu}</b>: đúng <b style={{ color: "var(--xanh)" }}>{tk.dung}</b>, sai <b style={{ color: "var(--do)" }}>{tk.sai}</b>. Mua ngẫu nhiên với cùng khoảng cách thì kỳ vọng đúng khoảng{" "}
                  <b>{soVN(tk.kyVongDung, 1)}</b>.
                </>
              ) : (
                "Chưa có kịch bản nào ngã ngũ."
              )}{" "}
              Đang chờ {tk.cho}, đã vào vùng {tk.vao}, lỡ {tk.lo}.
            </p>
            {tk.daNgaNgu > 0 && tk.daNgaNgu < 20 && (
              <p className="text-[11px] mt-1" style={{ color: MUTED }}>
                Dưới 20 lần thì hơn hay kém mức ngẫu nhiên chưa nói lên điều gì.
              </p>
            )}
          </div>

          <ul className="space-y-3">
            {cham.map(({ kb, kq }) => {
              const tt = kq ? TRANG_THAI[kq.tt] : null;
              const muc = kq?.muc ?? kb;
              return (
                <li key={kb.id} className="rounded-2xl border p-4" style={{ borderColor: VIEN, background: NEN_CARD }}>
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                    <Link href={`/bieu-do?ma=${kb.ma}`} className="font-bold text-base hover:underline">
                      {kb.ma}
                    </Link>
                    <span className="text-sm font-semibold" style={{ color: tt?.mau ?? MUTED }}>
                      {tt?.nhan ?? "Đang tải giá…"}
                    </span>
                    {kq?.ngayXong && (
                      <span className="text-xs" style={{ color: MUTED }}>
                        ngày {ngayVN(kq.ngayXong)}
                      </span>
                    )}
                    <span className="ml-auto flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => lam({ loai: "baoVeMay", id: kb.id, bat: !kb.baoVeMay })}
                        className="p-2 rounded-lg border"
                        style={{ borderColor: VIEN, color: kb.baoVeMay ? "var(--chu)" : MUTED }}
                        aria-pressed={kb.baoVeMay}
                        aria-label={kb.baoVeMay ? "Đang báo về máy, bấm để tắt" : "Đã tắt báo về máy, bấm để bật"}
                        title={kb.baoVeMay ? "Đang báo về máy" : "Đã tắt báo"}
                      >
                        {kb.baoVeMay ? <Bell size={15} /> : <BellOff size={15} />}
                      </button>
                      <button
                        type="button"
                        onClick={() => window.confirm(`Xoá kịch bản ${kb.ma}? Không lấy lại được, và nó cũng rời khỏi phần tổng kết đúng sai.`) && lam({ loai: "xoa", id: kb.id })}
                        className="p-2 rounded-lg border"
                        style={{ borderColor: VIEN, color: MUTED }}
                        aria-label={`Xoá kịch bản ${kb.ma}`}
                      >
                        <Trash2 size={15} />
                      </button>
                    </span>
                  </div>
                  <p className="text-sm mt-2">
                    Chờ {gia(muc.lo)} – {gia(muc.hi)} · đích {gia(muc.dich)} · mức sai {gia(muc.sai)}
                    {kq && (
                      <span style={{ color: MUTED }}>
                        {" "}
                        · giá {gia(kq.gia)} ({ngayVN(kq.ngayGia)})
                        {kq.tt === "cho" && kq.gia > muc.hi && `, còn cách vùng ${soVN((1 - muc.hi / kq.gia) * 100, 1)}%`}
                      </span>
                    )}
                  </p>
                  {kb.ghiChu && (
                    <p className="text-xs mt-1" style={{ color: MUTED }}>
                      {kb.ghiChu}
                    </p>
                  )}
                  <p className="text-[11px] mt-1" style={{ color: MUTED }}>
                    Ghi ngày {ngayVN(kb.ngayTao)}
                    {kq?.vao ? ` · vào vùng ${ngayVN(kq.vao)}` : ""}
                    {` · ngẫu nhiên: ${mucNgauNhien(kb)?.pct ?? "—"}% tới đích trước`}
                    {kq && kq.heSo !== 1 ? " · các mức đã đổi theo giá điều chỉnh cổ tức / chia cổ phiếu" : ""}
                  </p>
                </li>
              );
            })}
          </ul>
        </>
      )}

      <p className="text-[11px] mt-4 leading-relaxed" style={{ color: MUTED }}>
        Cách chấm (theo nến ngày, tính từ phiên sau ngày ghi): vào vùng khi giá thấp nhất chạm mép trên; đúng khi sau đó giá cao nhất chạm đích; sai khi đóng cửa dưới mức sai; lỡ khi chạy tới đích mà chưa về vùng. Mức ngẫu nhiên đo trên
        61.740 điểm mua bất kỳ của khoảng 390 mã (2013–2026), trong tối đa 250 phiên. Thông báo về máy gửi sau mỗi lần hệ thống cập nhật trong phiên, cần bật thông báo ở biểu tượng chuông. Sổ ghi để tự kiểm mình, không phải khuyến
        nghị đầu tư.
      </p>
    </div>
  );
}

"use client";

import { soVN } from "@/lib/soVN";
import { loaiGia } from "@/lib/bangGia";
import { MAU, mauLoai } from "@/components/bang-gia/mau";

// KHOP LENH GAN NHAT cua 1 ma (27/12/2026): du lieu chiTiet.gan do engine gom tu lenh khop DNSE, gui kem goi chi tiet (khoang 3 phut / lan).
// gan = [[gio, gia, KL, "m" | "b" | "o" | "c" | ""]] theo thu tu cu -> moi; hien moi nhat o tren.
const MUTED = "var(--mo)";
const BEN = { m: ["Mua", MAU.tang], b: ["Bán", MAU.giam], o: ["ATO", MUTED], c: ["ATC", MUTED] };

export default function KhopGanNhat({ gan, t, cao = 220, className = "" }) {
  if (!gan?.length) return null;
  const moiTren = [...gan].reverse();
  return (
    <div className={className} data-may="khop-gan-nhat" style={{ fontFamily: "var(--font-chu)" }}>
      <div className="flex items-baseline justify-between gap-2 mb-1.5">
        <p className="text-[11px] font-semibold whitespace-nowrap" style={{ color: MUTED }}>
          Khớp lệnh gần nhất
        </p>
        <span className="text-[11px] text-right" style={{ color: MUTED }} title="Các lần khớp cùng giây, cùng giá, cùng bên được gộp thành một dòng">
          cập nhật 3 phút/lần
        </span>
      </div>
      <div className="overflow-y-auto pr-2" style={{ maxHeight: cao }} tabIndex={0} role="region" aria-label="Danh sách khớp lệnh gần nhất">
        <table className="w-full text-xs tabular-nums">
          <thead className="sticky top-0" style={{ background: "var(--card)" }}>
            <tr className="text-[11px]" style={{ color: MUTED }}>
              <th className="py-0.5 pr-1 font-normal text-left">Giờ</th>
              <th className="py-0.5 px-1 font-normal text-right">Giá</th>
              <th className="py-0.5 px-1 font-normal text-right">KL</th>
              <th className="py-0.5 pl-1 font-normal text-right">Bên chủ động</th>
            </tr>
          </thead>
          <tbody>
            {moiTren.map(([gio, gia, kl, ben], i) => {
              const [chu, mau] = BEN[ben] ?? ["—", MUTED];
              return (
                <tr key={moiTren.length - i} className="border-t" style={{ borderColor: "var(--vien-nhe)" }}>
                  <td className="py-0.5 pr-1" style={{ color: MUTED }}>{gio}</td>
                  <td className="py-0.5 px-1 text-right font-semibold" style={{ color: mauLoai(loaiGia(gia, t)) }}>{soVN(gia, 2, true)}</td>
                  <td className="py-0.5 px-1 text-right">{soVN(kl, 0)}</td>
                  <td className="py-0.5 pl-1 text-right font-semibold" style={{ color: mau }}>{chu}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

"use client";

import Link from "next/link";
import { soVN, khoiLuongVN } from "@/lib/soVN";
import { NGANH_NHAN } from "@/lib/nganh";
import BangGiaMa from "@/components/BangGiaMa";
import DongTienPhienGon from "@/components/DongTienPhienGon";
import NutThamGia from "@/components/NutThamGia";
import { mauLoai, mauDau } from "@/components/bang-gia/mau";

// KHUNG CHI TIET 1 ma (bam 1 dong tren bang): gia, so lenh 3 buoc (lay ngay tu bang), thong so phien, dong tien trong phien.
const MUTED = "var(--mo)";
const buoc = (r, k) => [1, 2, 3].map((i) => [r[`${k}g${i}`], r[`${k}k${i}`]]).filter(([g, kl]) => g != null && kl != null);
const gioVN = (iso) => (iso ? new Date(iso).toLocaleTimeString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh", hour: "2-digit", minute: "2-digit", second: "2-digit" }) : "");

export default function KhungChiTiet({ r, ma, ngay, luc }) {
  if (!r) {
    return (
      <p className="p-4 text-sm" style={{ color: MUTED }}>
        {ma === "VNINDEX" ? "Bấm một mã trên bảng giá để xem chi tiết." : `${ma} không có trên bảng giá.`}
      </p>
    );
  }
  const so = (ten, gt, mau) => (
    <div className="flex justify-between gap-2">
      <dt style={{ color: MUTED }}>{ten}</dt>
      <dd className="tabular-nums font-semibold text-right" style={mau ? { color: mau } : undefined}>{gt}</dd>
    </div>
  );
  const giaHoac = (v) => (v == null ? "—" : soVN(v, 2, true));
  const t = { tc: r.tc, tran: r.tran, san: r.gsan, so: { mua: buoc(r, "m"), ban: buoc(r, "b") } };
  return (
    <div className="p-3 flex flex-col gap-3" data-may="bang-gia-chi-tiet">
      <div>
        <div className="flex items-start justify-between gap-2">
          <div>
            <p className="text-lg font-extrabold leading-tight">{r.ma}</p>
            <p className="text-[11px]" style={{ color: MUTED }}>
              {[r.san, NGANH_NHAN[r.nganh], r.vn30 === 1 ? "VN30" : null].filter(Boolean).join(" · ")}
            </p>
          </div>
          <div className="text-right" style={{ color: mauLoai(r.loai) }}>
            <p className="text-2xl font-extrabold leading-tight tabular-nums">{giaHoac(r.gia)}</p>
            <p className="text-xs tabular-nums">{r.doi == null ? "Chưa khớp lệnh" : `${r.doi > 0 ? "+" : ""}${soVN(r.doi, 2, true)} (${r.pct > 0 ? "+" : ""}${soVN(r.pct, 2, true)}%)`}</p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2 mt-2 text-xs">
          <NutThamGia ma={r.ma} />
          <Link href={`/bieu-do?ma=${r.ma}`} className="rounded-md border px-2 py-1" style={{ borderColor: "var(--vien)" }}>
            Biểu đồ đầy đủ
          </Link>
          <Link href={`/ma/${r.ma}`} className="rounded-md border px-2 py-1" style={{ borderColor: "var(--vien)" }}>
            Trang mã
          </Link>
        </div>
      </div>
      <BangGiaMa t={t} ghiChu="Sổ lệnh làm mới khoảng 15 giây, có thể trễ; không dùng để đặt lệnh." luc={ngay ? `${ngay.split("-").reverse().slice(0, 2).join("/")} · ${gioVN(luc)}` : ""} />
      <dl className="grid grid-cols-2 gap-x-4 gap-y-1 text-xs border-t pt-3" style={{ borderColor: "var(--vien)" }}>
        {so("Cao", giaHoac(r.cao))}
        {so("Thấp", giaHoac(r.thap))}
        {so("Giá TB", giaHoac(r.tb))}
        {so("GT khớp", `${soVN(r.gt, 1)} tỷ`)}
        {so("KL", khoiLuongVN(r.kl))}
        {so("TB 20 phiên", khoiLuongVN(r.tb20))}
        {so("Dự kiến/TB20", r.klDk == null ? "—" : `${soVN(r.klDk, 1, true)}×`, r.klDk >= 2 ? "var(--vang)" : undefined)}
        {so("NN ròng", r.nnr == null ? "—" : `${r.nnr > 0 ? "+" : ""}${soVN(r.nnr / 1000, 1)} tỷ`, mauDau(r.nnr))}
      </dl>
      <DongTienPhienGon ma={r.ma} anBangGia />
    </div>
  );
}

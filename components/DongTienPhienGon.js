"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { soVN } from "@/lib/soVN";
import { ThanhMuaBan, ty } from "@/components/DongTienThiTruong";
import { VolumeProfile } from "@/components/DongTienMa";
import BangGiaMa from "@/components/BangGiaMa";
import KhopGanNhat from "@/components/KhopGanNhat";

// KHOI "DONG TIEN TRONG PHIEN" GON cho cot ben phai trang Bieu do (ca xem thuong lan phong to; Hieu 02/12/2026). Cung nguon voi khoi day du o trang tung ma (components/DongTienMa.js):
// /api/dong-tien?ma= (DNSE, chi thanh vien da duyet), lam moi 20 giay khi tab dang hien. Gom: rong chu dong, thanh mua / ban, rong theo co lenh, khoi ngoai, duong delta tich luy theo phut.
const MUTED = "var(--mo)";
const TEXT = "var(--chu)";
const XANH = "var(--xanh)";
const DO = "var(--do)";
const sans = { fontFamily: "var(--font-chu)" };
const CHU_KY_MS = 20_000;

const dau = (trieu, chuSo = 1) => (trieu == null ? "—" : `${trieu > 0 ? "+" : ""}${ty(trieu, chuSo)}`);
const mau = (v) => (v == null || v === 0 ? MUTED : v > 0 ? XANH : DO);
const gio = (iso) => (iso ? new Date(iso).toLocaleTimeString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh", hour: "2-digit", minute: "2-digit", second: "2-digit" }) : "");
const ngayVN = (s) => (s ? s.split("-").reverse().slice(0, 2).join("/") : "");

// Duong delta tich luy (mua - ban chu dong) theo phut, khong chu ben trong (chu SVG co dinh viewBox se bi be hon 11px khi thu nho vao cot hep).
function DuongDelta({ phut }) {
  const d = useMemo(() => phut.reduce((kq, [, mua, ban]) => [...kq, (kq.length ? kq[kq.length - 1] : 0) + (mua ?? 0) - (ban ?? 0)], []), [phut]);
  if (d.length < 2) return null;
  const W = 260, H = 54, T = 4, B = 4;
  const lo = Math.min(0, ...d), hi = Math.max(0, ...d);
  const bien = hi - lo || 1;
  const x = (i) => (i / (d.length - 1)) * W;
  const y = (v) => T + (1 - (v - lo) / bien) * (H - T - B);
  const cuoi = d[d.length - 1];
  const duong = d.map((v, i) => `${i === 0 ? "M" : "L"}${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(" ");
  return (
    <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" className="w-full h-[54px]" role="img" aria-label="Delta tích lũy mua trừ bán chủ động theo phút">
      <line x1="0" x2={W} y1={y(0)} y2={y(0)} stroke="var(--vien)" strokeDasharray="3 3" />
      <path d={`${duong} L${W},${y(0)} L0,${y(0)} Z`} fill={cuoi >= 0 ? XANH : DO} opacity="0.15" />
      <path d={duong} fill="none" stroke={cuoi >= 0 ? XANH : DO} strokeWidth="1.8" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}

function Dong({ ten, phu, gt, mauGt }) {
  return (
    <div className="flex justify-between gap-2">
      <dt style={{ color: MUTED }}>
        {ten}
        {phu && <span className="ml-1 text-[11px]">{phu}</span>}
      </dt>
      <dd className="text-right tabular-nums" style={{ color: mauGt ?? TEXT, fontWeight: 600 }}>
        {gt}
      </dd>
    </div>
  );
}

export default function DongTienPhienGon({ ma, anBangGia = false }) {
  const [d, setD] = useState({ ma: null, trangThai: "tai", du: null });
  useEffect(() => {
    let dung = false;
    let henThuLai = null;
    // Loi tam thoi (may chu 500, mang chap chon): GIU so dang hien + bao nho + thu lai sau 5 giay, khong coi la "chua co du lieu" va xoa sach so (02/12/2026).
    const baoLoi = () => {
      if (dung) return;
      setD((c) => (c.ma === ma && c.du ? { ...c, loi: "Mất kết nối tạm thời, đang thử lại…" } : { ma, trangThai: "loi", du: null, loi: "Chưa tải được dòng tiền, đang thử lại…" }));
      clearTimeout(henThuLai);
      henThuLai = setTimeout(tai, 5000);
    };
    async function tai() {
      try {
        const r = await fetch(`/api/dong-tien?ma=${encodeURIComponent(ma)}`, { cache: "no-store" });
        if (dung) return;
        const j = await r.json().catch(() => null);
        if (dung) return;
        if (j?.trangThai === "khoa") return setD({ ma, trangThai: "khoa", du: null, loi: null });
        if (!r.ok || j?.trangThai !== "ok") return baoLoi();
        setD({ ma, trangThai: j.du ? "co" : "rong", du: j.du ?? null, loi: null });
      } catch {
        baoLoi();
      }
    }
    tai();
    const t = setInterval(() => document.visibilityState === "visible" && tai(), CHU_KY_MS);
    return () => {
      dung = true;
      clearInterval(t);
      clearTimeout(henThuLai);
    };
  }, [ma]);

  if (ma === "VNINDEX") return null;
  const hien = d.ma === ma ? d : { trangThai: "tai", du: null }; // doi ma: khong hien so cua ma truoc
  const du = hien.du;
  const t = du?.tomTat;
  const nguong = du?.nguong;
  return (
    <div className="border-t pt-3" style={{ borderColor: "var(--vien)" }} data-may="dong-tien-tt" aria-label={`Dòng tiền trong phiên của ${ma}`}>
      {!anBangGia && du && t && <BangGiaMa t={t} luc={`${ngayVN(du.ngay)} · ${gio(du.capNhat)}`} className="mb-3 pb-3 border-b border-[color:var(--vien)]" />}
      <div className="flex items-baseline justify-between gap-2 mb-1.5">
        <p className="text-[11px]" style={{ color: MUTED, ...sans, fontWeight: 600 }}>
          Dòng tiền trong phiên
        </p>
        {du && (
          <span className="text-[11px]" style={{ color: MUTED }}>
            {ngayVN(du.ngay)} · {gio(du.capNhat)}
          </span>
        )}
      </div>
      {hien.trangThai === "tai" && (
        <p className="text-xs" style={{ color: MUTED }}>
          Đang tải…
        </p>
      )}
      {hien.loi && hien.trangThai !== "khoa" && (
        <p className="text-xs" style={{ color: MUTED }}>
          {hien.loi}
        </p>
      )}
      {hien.trangThai === "khoa" && (
        <p className="text-xs" style={{ color: MUTED }}>
          Dòng tiền thời gian thực dành cho tài khoản thành viên đã được duyệt.
        </p>
      )}
      {hien.trangThai === "rong" && (
        <p className="text-xs" style={{ color: MUTED }}>
          Chưa có dữ liệu dòng tiền cho {ma} (chạy trong giờ giao dịch, thứ 2–6).
        </p>
      )}
      {du && t && (
        <>
          <p className="text-2xl leading-tight" style={{ ...sans, fontWeight: 800, color: mau(t.rong) }}>
            {dau(t.rong)} tỷ <span className="text-xs" style={{ color: MUTED, fontWeight: 400 }}>ròng chủ động</span>
          </p>
          <div className="mt-1.5">
            <ThanhMuaBan mua={t.mua} ban={t.ban} cao={8} />
          </div>
          <dl className="mt-2 flex flex-col gap-1 text-xs" style={sans}>
            <Dong ten="Mua chủ động" gt={`${ty(t.mua)} tỷ`} mauGt={XANH} />
            <Dong ten="Bán chủ động" gt={`${ty(t.ban)} tỷ`} mauGt={DO} />
            <Dong ten="Lệnh lớn" phu={`≥ ${nguong?.lonTrieu ?? 500} tr`} gt={`${dau((t.lon?.mua ?? 0) - (t.lon?.ban ?? 0))} tỷ`} mauGt={mau((t.lon?.mua ?? 0) - (t.lon?.ban ?? 0))} />
            <Dong ten="Lệnh vừa" phu={`${nguong?.vuaTrieu ?? 100}–${nguong?.lonTrieu ?? 500} tr`} gt={`${dau((t.vua?.mua ?? 0) - (t.vua?.ban ?? 0))} tỷ`} mauGt={mau((t.vua?.mua ?? 0) - (t.vua?.ban ?? 0))} />
            <Dong ten="Lệnh nhỏ" phu={`< ${nguong?.vuaTrieu ?? 100} tr`} gt={`${dau((t.nho?.mua ?? 0) - (t.nho?.ban ?? 0))} tỷ`} mauGt={mau((t.nho?.mua ?? 0) - (t.nho?.ban ?? 0))} />
            {t.nn && <Dong ten="Khối ngoại ròng" gt={`${dau(t.nn.rong)} tỷ`} mauGt={mau(t.nn.rong)} />}
            <Dong ten="KL khớp" gt={`${soVN(t.kl, 0)} cp`} />
          </dl>
          {du.chiTiet?.phut?.length > 1 && (
            <div className="mt-2">
              <DuongDelta phut={du.chiTiet.phut} />
              <p className="text-[11px]" style={{ color: MUTED }}>
                Delta tích lũy theo phút (mua − bán chủ động)
              </p>
            </div>
          )}
          <KhopGanNhat gan={du.chiTiet?.gan} t={t} cao={180} className="mt-3 border-t pt-3 border-[color:var(--vien)]" />
          {du.chiTiet?.profile?.length > 0 && (
            <div className="mt-3 border-t pt-3" style={{ borderColor: "var(--vien)" }} data-may="volume-profile-phien">
              <p className="text-[11px] mb-1.5" style={{ color: MUTED, ...sans, fontWeight: 600 }}>
                Volume profile hôm nay <span style={{ fontWeight: 400 }}>(xanh mua · đỏ bán chủ động; nền vàng = vùng 70% KL)</span>
              </p>
              <VolumeProfile profile={du.chiTiet.profile} gia={t.gia} gon />
              {(t.ato ?? 0) + (t.atc ?? 0) > 0 && (
                <p className="mt-1 text-[11px]" style={{ color: MUTED }}>
                  Khớp ATO/ATC (không tính chiều): {soVN((t.ato ?? 0) + (t.atc ?? 0), 0)} cp
                </p>
              )}
            </div>
          )}
          <p className="mt-1.5 text-[11px] leading-snug" style={{ color: MUTED }}>
            Mua chủ động = lệnh MUA đặt giá chào bán. Không tính khớp ATO/ATC; ước lượng từ dữ liệu khớp lệnh.{" "}
            <Link href={`/ma/${ma}`} style={{ color: "var(--tim-chu)" }}>
              Xem đầy đủ →
            </Link>
          </p>
        </>
      )}
    </div>
  );
}

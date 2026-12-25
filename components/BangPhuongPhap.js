"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { pctVN, soVN } from "@/lib/soVN";
import { fmt } from "@/components/dungChung";

// BANG "PHUONG PHAP" (Hieu 25/12/2026; KHONG so voi mua-roi-giu vi kho hieu voi nguoi moi): vai cach mua ban mo phong tren chinh ma dang xem - dang giu hay cho, duong von, lai cong don, ty le thang, sut sau nhat.
// Bam 1 dong: xem chi tiet va ve cac lenh cua cach do len bieu do (onChon). So lieu tu /api/phuong-phap (chi thanh vien da duyet).

const VIEN = "var(--vien)";
const MUTED = "var(--mo)";
const TEXT = "var(--chu)";
const PRIMARY = "#6C5CE7";
const mau = (v) => (v == null ? MUTED : v > 0 ? "var(--xanh)" : v < 0 ? "var(--do)" : MUTED);
const thangNam = (t) => (t ? `${t.slice(5, 7)}/${t.slice(0, 4)}` : "—");
const ngay = (t) => (t ? `${t.slice(8, 10)}/${t.slice(5, 7)}/${t.slice(2, 4)}` : "—");

// Nho ket qua trong phien (2 phut) - cung 1 ma co the duoc 2 khung goi.
const kho = new Map();
function taiPhuongPhap(ma) {
  const cu = kho.get(ma);
  if (cu && Date.now() - cu.luc < 120000) return cu.hua;
  const hua = fetch(`/api/phuong-phap?ma=${encodeURIComponent(ma)}`).then(async (r) => {
    const d = await r.json();
    if (!r.ok) throw new Error(d.loi || "Không tải được");
    return d;
  });
  hua.catch(() => kho.delete(ma));
  kho.set(ma, { luc: Date.now(), hua });
  return hua;
}

const diem = (ds, rong, cao, x, lo, hi) => ds.map((d, i) => `${((i / Math.max(1, ds.length - 1)) * rong).toFixed(1)},${(cao - 2 - ((x(d) - lo) / (hi - lo || 1)) * (cao - 4)).toFixed(1)}`).join(" ");

function DuongNho({ duong }) {
  const v = duong.map((d) => d.v);
  return (
    <svg width="92" height="26" viewBox="0 0 92 26" aria-hidden="true" className="shrink-0">
      <polyline points={diem(duong, 92, 26, (d) => d.v, Math.min(...v), Math.max(...v))} fill="none" stroke={PRIMARY} strokeWidth="1.4" strokeLinejoin="round" />
    </svg>
  );
}

function DuongLon({ duong }) {
  const tat = duong.map((d) => d.v);
  const lo = Math.min(1, ...tat), hi = Math.max(1, ...tat);
  const yMot = 110 - 2 - ((1 - lo) / (hi - lo || 1)) * (110 - 4); // vach von ban dau
  return (
    <figure>
      <svg width="100%" height="110" viewBox="0 0 276 110" preserveAspectRatio="none" role="img" aria-label="Đường vốn của phương pháp">
        <line x1="0" x2="276" y1={yMot} y2={yMot} stroke={MUTED} strokeOpacity="0.7" strokeDasharray="4 3" vectorEffect="non-scaling-stroke" />
        <polyline points={diem(duong, 276, 110, (d) => d.v, lo, hi)} fill="none" stroke={PRIMARY} strokeWidth="2" vectorEffect="non-scaling-stroke" />
      </svg>
      <figcaption className="flex items-center justify-between text-[10.5px]" style={{ color: MUTED }}>
        <span>{thangNam(duong[0]?.t)}</span>
        <span>Đường vốn (nét đứt: vốn ban đầu)</span>
        <span>{thangNam(duong.at(-1)?.t)}</span>
      </figcaption>
    </figure>
  );
}

function HienTai({ v }) {
  const cham = (nen) => <i aria-hidden="true" className="inline-block w-[7px] h-[7px] rounded-full shrink-0" style={nen ? { background: nen } : { border: `1.5px solid ${MUTED}` }} />;
  if (v.loai === "giu")
    return (
      <span className="inline-flex items-center gap-1.5">
        {cham(mau(v.lai))}Đang giữ <b style={{ color: mau(v.lai) }}>{pctVN(v.lai, 1)}</b>
      </span>
    );
  if (v.loai === "baoMua")
    return (
      <span className="inline-flex items-center gap-1.5" style={{ color: "var(--xanh)", fontWeight: 700 }}>
        {cham("var(--xanh)")}Đang báo mua
      </span>
    );
  return (
    <span className="inline-flex items-center gap-1.5" style={{ color: MUTED }}>
      {cham(null)}Chờ tín hiệu
    </span>
  );
}

function ChiTiet({ p }) {
  const o = (nhan, so, phu, mauSo = TEXT) => (
    <div>
      <p className="text-[10.5px]" style={{ color: MUTED }}>{nhan}</p>
      <p className="text-[14px] font-bold" style={{ color: mauSo }}>{so}</p>
      {phu && <p className="text-[10.5px]" style={{ color: MUTED }}>{phu}</p>}
    </div>
  );
  return (
    <div className="space-y-2.5 pt-3 pb-1">
      <div>
        <p className="text-[11px]" style={{ color: MUTED }}>Lãi cộng dồn, mô phỏng từ {thangNam(p.tu)}</p>
        <p className="text-[24px] leading-tight font-bold" style={{ color: mau(p.luyKe) }}>{pctVN(p.luyKe, 1)}</p>
      </div>
      <DuongLon duong={p.duong} />
      <div className="grid grid-cols-3 gap-2">
        {o("Tỷ lệ thắng", p.thang == null ? "—" : `${soVN(p.thang, 0)}%`, `${p.soLenh} lệnh`)}
        {o("Lãi gấp lỗ", p.pf == null ? "—" : `${soVN(p.pf, 2)} lần`)}
        {o("Sụt sâu nhất", `−${soVN(p.sut, 0)}%`, "tính từ đỉnh vốn", "var(--do)")}
      </div>
      {p.giuTB != null && (
        <p className="text-[11px]" style={{ color: MUTED }}>Giữ trung bình {p.giuTB} phiên, lâu nhất {p.giuMax} phiên.</p>
      )}
      {p.lenh.length > 0 && (
        <div>
          <p className="text-[11px] mb-1" style={{ color: MUTED }}>Lệnh gần nhất</p>
          <ul className="text-[11.5px] space-y-0.5">
            {p.lenh.slice(-5).reverse().map((l) => (
              <li key={l.mua} className="flex items-center justify-between gap-2" title={`Mua ${fmt(l.giaMua)}${l.ban ? `, bán ${fmt(l.giaBan)}` : ""}`}>
                <span style={{ color: TEXT }}>{ngay(l.mua)} → {l.ban ? ngay(l.ban) : "đang giữ"}</span>
                <b style={{ color: mau(l.lai) }}>{pctVN(l.lai, 1)}</b>
              </li>
            ))}
          </ul>
        </div>
      )}
      <p className="text-[11px] leading-relaxed" style={{ color: MUTED }}>{p.moTa}</p>
    </div>
  );
}

export default function BangPhuongPhap({ ma, chon = null, onChon }) {
  const [du, setDu] = useState(null);
  const [lanThu, setLanThu] = useState(0);
  useEffect(() => {
    let huy = false;
    taiPhuongPhap(ma)
      .then((d) => !huy && setDu({ ...d, ma }))
      .catch((e) => !huy && setDu({ ma, loi: e.message }));
    return () => {
      huy = true;
    };
  }, [ma, lanThu]);
  const d = du?.ma === ma ? du : null;
  const thongBao = (chu) => <p className="text-[12.5px] leading-relaxed py-3" style={{ color: MUTED }}>{chu}</p>;

  if (!d) return thongBao("Đang tính các phương pháp…");
  if (d.loi)
    return (
      <div className="py-3 text-[12.5px]" style={{ color: "var(--do)" }}>
        {d.loi}{" "}
        <button type="button" onClick={() => { setDu(null); setLanThu((x) => x + 1); }} className="underline cursor-pointer">Thử lại</button>
      </div>
    );
  if (d.khoa)
    return thongBao(
      <>
        Bảng phương pháp dành cho thành viên đã được duyệt.{" "}
        <Link href="/dang-nhap" style={{ color: "var(--tim-chu)", fontWeight: 600 }}>Đăng nhập</Link>
      </>
    );
  if (d.khongApDung) return thongBao("Bảng phương pháp chỉ tính cho cổ phiếu, chưa áp dụng cho chỉ số và phái sinh.");
  if (!d.ds.length) return thongBao("Mã này chưa đủ lịch sử giá để mô phỏng (cần hơn một năm).");

  return (
    <div style={{ fontFamily: "'Open Sans', sans-serif" }} data-may="bang-phuong-phap">
      <p className="text-[11px] pb-1.5" style={{ color: MUTED }}>
        Mô phỏng trên {ma}. {chon ? "Lệnh của cách này đang vẽ trên biểu đồ (khung Ngày, Tuần), các đường chỉ báo tạm ẩn. Bấm lại để bỏ." : "Bấm một dòng để vẽ lệnh lên biểu đồ."}
      </p>
      <ul className="space-y-1.5">
        {d.ds.map((p) => {
          const dang = chon === p.khoa;
          return (
            <li key={p.khoa} className="rounded-lg border" style={{ borderColor: dang ? PRIMARY : VIEN, background: dang ? "rgba(108,92,231,0.10)" : "transparent" }}>
              <button
                type="button"
                aria-expanded={dang}
                onClick={() => onChon?.(dang ? null : { ma, khoa: p.khoa, ten: p.ten, lenh: p.lenh })}
                className="w-full text-left px-2.5 py-2 cursor-pointer rounded-lg hover:bg-[color:var(--hover-nhe)]"
              >
                <span className="flex items-center justify-between gap-2">
                  <span className="text-[13px] font-bold" style={{ color: TEXT }}>{p.ten}</span>
                  <span className="text-[13.5px] font-bold" style={{ color: mau(p.luyKe) }}>{pctVN(p.luyKe, 0)}</span>
                </span>
                <span className="flex items-center justify-between gap-2 mt-0.5 text-[11.5px]" style={{ color: TEXT }}>
                  <HienTai v={p.viThe} />
                  <DuongNho duong={p.duong} />
                </span>
                <span className="block text-[11px]" style={{ color: MUTED }}>
                  Thắng {p.thang == null ? "—" : `${soVN(p.thang, 0)}%`} · Sụt −{soVN(p.sut, 0)}% · {p.soLenh} lệnh
                </span>
              </button>
              {dang && (
                <div className="px-2.5 border-t" style={{ borderColor: VIEN }}>
                  <ChiTiet p={p} />
                </div>
              )}
            </li>
          );
        })}
      </ul>
      <p className="text-[11px] leading-relaxed pt-2" style={{ color: MUTED }}>
        Khớp giá mở cửa phiên sau tín hiệu, đã trừ phí 0,4% mỗi vòng. Kết quả quá khứ trên một mã không bảo đảm cho tương lai. Chỉ để tham khảo, không phải khuyến nghị.
      </p>
    </div>
  );
}

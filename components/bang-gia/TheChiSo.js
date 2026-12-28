"use client";

import { useEffect, useState } from "react";
import { soVN } from "@/lib/soVN";
import { klDuKien } from "@/lib/phienNay";
import { mauDau } from "@/components/bang-gia/mau";

// 4 THE CHI SO tren dau bang gia. Diem + duong trong ngay lay tu nen 1 phut cong khai (/api/gia-lich-su); thanh khoan (khop lenh / thoa thuan / TB 20 phien) va so ma tang / giam la so CA SAN tu /api/phien-thi-truong (VNDirect), thieu thi dung so DNSE engine gui trong goi bang gia.
const DS_CHI_SO = [
  { ten: "VN-Index", ma: "VNINDEX", khoa: "VNINDEX" },
  { ten: "VN30", ma: "VN30", khoa: "VN30" },
  { ten: "VN100", ma: "VN100", khoa: "VN100" },
  { ten: "UPCoM", ma: "UPCOMINDEX", khoa: "UPCOM" },
];
const ngayCua = (t) => new Date(t * 1000).toISOString().slice(0, 10); // t cua nen trong ngay da cong 7 gio
const ty = (v) => (v == null ? "—" : `${soVN(v / 1e9, 0)} tỷ`);

// Khoi luong / gia tri cua 1 chi so: uu tien nguon co tach khop lenh, thoa thuan; khong co thi lay so engine (gia tri da tinh theo ty).
function thanhKhoan(v, s) {
  if (v?.gtKhop > 0)
    return {
      ngay: v.ngay, klKhop: v.klKhop, gtKhop: v.gtKhop, gtTt: v.gtTt, gtTb20: v.gtTb20,
      duKien: v.gtTb20 ? klDuKien(v.gtKhop / v.gtTb20, v.gio ? `${v.ngay}T${v.gio}+07:00` : null, v.ngay) : null,
      tang: (v.tang ?? 0) + (v.tran ?? 0), dung: v.dung, giam: (v.giam ?? 0) + (v.san ?? 0),
    };
  if (s?.kl != null) return { klKhop: s.kl, gtKhop: s.gtGd == null ? null : s.gtGd * 1e9, gtTt: null, gtTb20: null, duKien: null, tang: (s.tang ?? 0) + (s.tran ?? 0), dung: s.dung, giam: (s.giam ?? 0) + (s.san ?? 0) };
  return null;
}

function tachPhienCuoi(nen) {
  if (!nen?.length) return null;
  const ngay = ngayCua(nen[nen.length - 1].t);
  const i = nen.findIndex((n) => ngayCua(n.t) === ngay);
  const phien = nen.slice(i);
  // nguon co luc tra ca phien dung yen mot gia, khoi luong 0 (vd chi so tam ngung tinh): coi nhu chua co so, khong ve "di ngang 0,00%"
  if (phien.length > 1 && phien.every((n) => !n.v && n.c === phien[0].c)) return { ngay, diem: [], truoc: null, hong: true };
  return { ngay, diem: phien.map((n) => n.c), truoc: i > 0 ? nen[i - 1].c : null };
}

function DuongNho({ diem, truoc, mau }) {
  if (!(diem?.length > 1)) return <div className="h-[30px]" />;
  const W = 200, H = 30;
  const thap = Math.min(...diem, truoc ?? Infinity), cao = Math.max(...diem, truoc ?? -Infinity);
  const y = (v) => H - 2 - ((v - thap) / (cao - thap || 1)) * (H - 4);
  const duong = diem.map((v, i) => `${i ? "L" : "M"}${((i / (diem.length - 1)) * W).toFixed(1)},${y(v).toFixed(1)}`).join(" ");
  return (
    <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" className="w-full h-[30px]" aria-hidden="true">
      {truoc != null && <line x1="0" x2={W} y1={y(truoc)} y2={y(truoc)} stroke="var(--vang)" strokeDasharray="3 3" strokeWidth="1" vectorEffect="non-scaling-stroke" />}
      <path d={duong} fill="none" stroke={mau} strokeWidth="1.4" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}

export default function TheChiSo({ chiSo, phien, ngayGoi, onChon }) {
  const [nen, setNen] = useState({});
  useEffect(() => {
    let dung = false;
    const tai = () =>
      DS_CHI_SO.forEach(async ({ ma }) => {
        try {
          const j = await (await fetch(`/api/gia-lich-su?ma=${ma}&kt=M1`)).json();
          const p = tachPhienCuoi(j?.nen);
          if (!dung && p) setNen((c) => ({ ...c, [ma]: p }));
        } catch {
          /* loi tam thoi: giu so dang hien */
        }
      });
    tai();
    const t = setInterval(() => document.visibilityState === "visible" && tai(), 60_000);
    return () => {
      dung = true;
      clearInterval(t);
    };
  }, []);

  return (
    <ul className="grid grid-flow-col auto-cols-[minmax(228px,1fr)] gap-2 overflow-x-auto" data-may="the-chi-so">
      {DS_CHI_SO.map(({ ten, ma, khoa }) => {
        const p = nen[ma];
        // so cua san chi dung khi cung phien voi duong gia dang ve (khong tron hai ngay)
        // ban ghi cuoi ngay cua mot so chi so toan so 0 thi bo qua
        const s = chiSo?.[khoa]?.kl > 0 && (!p || p.ngay === ngayGoi) ? chiSo[khoa] : null;
        const diem = s?.gt ?? p?.diem[p.diem.length - 1] ?? null;
        const doi = s?.doi ?? (p?.truoc != null ? diem - p.truoc : null);
        const pct = s?.doiPct ?? (p?.truoc ? (doi / p.truoc) * 100 : null);
        const tk = thanhKhoan(phien?.[khoa], s);
        return (
          <li key={ma} className="rounded-lg border min-w-0" style={{ borderColor: "var(--vien)", background: "var(--card)" }}>
            <button type="button" onClick={() => onChon(ma)} className="w-full text-left px-2.5 py-1.5" title={`Xem biểu đồ ${ten}`}>
              <span className="flex items-baseline justify-between gap-2 text-xs">
                <span className="font-bold truncate">{ten}</span>
                <span className="tabular-nums font-bold text-sm" style={{ color: mauDau(doi) }}>
                  {diem == null ? (p?.hong ? "—" : "…") : soVN(diem, 2, true)}
                </span>
              </span>
              <span className="block text-right text-[11px] tabular-nums" style={{ color: mauDau(doi) }}>
                {doi == null ? " " : `${doi > 0 ? "+" : ""}${soVN(doi, 2, true)} (${pct > 0 ? "+" : ""}${soVN(pct, 2, true)}%)`}
              </span>
              <DuongNho diem={p?.diem} truoc={p?.truoc} mau={mauDau(doi)} />
              <span className="flex justify-between gap-2 text-[11px] tabular-nums min-h-[17px]" style={{ color: "var(--mo)" }}>
                {tk ? (
                  <>
                    <span className="truncate" title="Khối lượng và giá trị khớp lệnh cả sàn">
                      Khớp <b style={{ color: "var(--chu)" }}>{ty(tk.gtKhop)}</b> · {soVN(tk.klKhop / 1e6, 1)}tr cp
                    </span>
                    <span className="whitespace-nowrap" title="Số mã tăng / đứng giá / giảm">
                      <b style={{ color: "var(--xanh)" }}>▲{tk.tang}</b> <b style={{ color: "var(--vang)" }}>■{tk.dung}</b> <b style={{ color: "var(--do)" }}>▼{tk.giam}</b>
                    </span>
                  </>
                ) : (
                  <span>{p ? `${p.hong ? "Nguồn chưa có số phiên" : "Phiên"} ${p.ngay.split("-").reverse().slice(0, 2).join("/")}` : ""}</span>
                )}
              </span>
              {tk && (tk.gtTt != null || tk.gtTb20 != null) && (
                <span className="flex justify-between gap-2 text-[11px] tabular-nums" style={{ color: "var(--mo)" }}>
                  <span className="truncate">Thỏa thuận {ty(tk.gtTt)}</span>
                  {tk.duKien != null ? (
                    <span className="whitespace-nowrap" title={`Giá trị khớp cả phiên dự kiến so với trung bình 20 phiên (${ty(tk.gtTb20)})`}>
                      dự kiến <b style={{ color: tk.duKien >= 1.2 ? "var(--vang)" : "var(--chu)" }}>{soVN(tk.duKien, 2, true)}×</b> TB20
                    </span>
                  ) : (
                    <span className="whitespace-nowrap">TB20 {ty(tk.gtTb20)}</span>
                  )}
                </span>
              )}
            </button>
          </li>
        );
      })}
    </ul>
  );
}

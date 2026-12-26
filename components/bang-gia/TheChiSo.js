"use client";

import { useEffect, useState } from "react";
import { soVN } from "@/lib/soVN";
import { mauDau } from "@/components/bang-gia/mau";

// 4 THE CHI SO tren dau bang gia. Diem + duong trong ngay lay tu nen 1 phut cong khai (/api/gia-lich-su); khoi luong, gia tri va so ma tang / giam la so CA SAN do DNSE cong bo (engine gui trong goi bang gia).
const DS_CHI_SO = [
  { ten: "VN-Index", ma: "VNINDEX", khoa: "VNINDEX" },
  { ten: "VN30", ma: "VN30", khoa: "VN30" },
  { ten: "HNX-Index", ma: "HNXINDEX", khoa: "HNX" },
  { ten: "UPCoM", ma: "UPCOMINDEX", khoa: "UPCOM" },
];
const ngayCua = (t) => new Date(t * 1000).toISOString().slice(0, 10); // t cua nen trong ngay da cong 7 gio

function tachPhienCuoi(nen) {
  if (!nen?.length) return null;
  const ngay = ngayCua(nen[nen.length - 1].t);
  const i = nen.findIndex((n) => ngayCua(n.t) === ngay);
  const phien = nen.slice(i);
  // nguon co luc tra ca phien dung yen mot gia, khoi luong 0 (HNX-Index ngay 24 va 25/12/2026): coi nhu chua co so, khong ve "di ngang 0,00%"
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

export default function TheChiSo({ chiSo, ngayGoi, onChon }) {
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
        const cong = (a, b) => (a == null && b == null ? null : (a ?? 0) + (b ?? 0));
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
                {s?.kl != null ? (
                  <>
                    <span className="truncate">
                      {soVN(s.kl / 1e6, 1)}tr cp · {soVN(s.gtGd, 0)} tỷ
                    </span>
                    <span className="whitespace-nowrap">
                      <b style={{ color: "var(--xanh)" }}>▲{cong(s.tang, s.tran)}</b> <b style={{ color: "var(--vang)" }}>■{s.dung}</b> <b style={{ color: "var(--do)" }}>▼{cong(s.giam, s.san)}</b>
                    </span>
                  </>
                ) : (
                  <span>{p ? `${p.hong ? "Nguồn chưa có số phiên" : "Phiên"} ${p.ngay.split("-").reverse().slice(0, 2).join("/")}` : ""}</span>
                )}
              </span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}

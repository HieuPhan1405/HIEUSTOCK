"use client";

import { useMemo, useState } from "react";
import { soVN } from "@/lib/soVN";
import { thongKe } from "@/lib/bangGiaBang";
import { dongGopChiSo, noiBat } from "@/lib/toanCanhTinh";
import { klDuKien } from "@/lib/phienNay";
import { NGANH_NHAN } from "@/lib/nganh";
import { mauDau } from "@/components/bang-gia/mau";
import { usePhien } from "@/components/bang-gia/dungPhien";

// TOAN CANH phien: tom tat (ket luan len dau), ma keo / de VN-Index, khoi ngoai, tu doanh, ma noi bat, dinh gia - roi do rong, dong tien theo chieu va theo nganh.
// ds = danh sach dang xem (ma noi bat, do rong, nganh); bang = toan bo bang gia (gia moi nhat de tinh diem keo / de). Bam 1 ma de xem.
const MUTED = "var(--mo)";
const dau = (v, n = 2) => (v == null ? "—" : `${v > 0 ? "+" : ""}${soVN(v, n, true)}`);
const ty = (v) => (v == null ? "—" : `${soVN(v / 1e9, Math.abs(v) >= 1e11 ? 0 : 1)} tỷ`);
const ngayNgan = (s) => (s ? s.split("-").reverse().slice(0, 2).join("/") : "");
const rong = (v) => (v == null ? "—" : `${v > 0 ? "mua" : "bán"} ròng ${ty(Math.abs(v))}`);

const Muc = ({ ten, phu, rongHet, children }) => (
  <section className="border-t pt-2 min-w-0" style={{ borderColor: "var(--vien)", gridColumn: rongHet ? "1 / -1" : undefined }}>
    <h3 className="flex justify-between gap-2 text-[11px] font-semibold mb-1.5" style={{ color: MUTED }}>
      <span style={{ color: "var(--chu)" }}>{ten}</span>
      {phu && <span className="font-normal text-right">{phu}</span>}
    </h3>
    {children}
  </section>
);

// Hai cot ma + so; muc = [{ ten, mau, ds: [{ ma, chu }] }]
function HaiCot({ cot, onChon }) {
  return (
    <div className="grid grid-cols-2 gap-x-3 text-xs">
      {cot.map((c) => (
        <div key={c.ten} className="min-w-0">
          <p className="text-[11px] mb-0.5" style={{ color: c.mau }}>{c.ten}</p>
          {c.ds.length ? (
            <ul>
              {c.ds.map((x) => (
                <li key={x.ma}>
                  <button type="button" onClick={() => onChon(x.ma)} className="w-full flex justify-between gap-2 py-px cursor-pointer hover:underline" title={`Xem ${x.ma}`}>
                    <b>{x.ma}</b>
                    <span className="tabular-nums" style={{ color: c.mau }}>{x.chu}</span>
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <p style={{ color: MUTED }}>—</p>
          )}
        </div>
      ))}
    </div>
  );
}

function Thanh({ ten, gt, tong, mau }) {
  return (
    <div className="grid grid-cols-[52px_1fr_auto] items-center gap-2 text-xs">
      <span style={{ color: mau }}>{ten}</span>
      <span className="h-1.5 rounded-full overflow-hidden" style={{ background: "var(--hover-dam)" }}>
        <span className="block h-full rounded-full" style={{ width: `${tong ? (gt / tong) * 100 : 0}%`, background: mau }} />
      </span>
      <span className="tabular-nums text-right min-w-[104px]">
        {soVN(gt, 0)} tỷ <span style={{ color: MUTED }}>{tong ? soVN((gt / tong) * 100, 0) : 0}%</span>
      </span>
    </div>
  );
}

export default function KhungToanCanh({ ds, bang, chiSo, ngayBang, onChon }) {
  const k = useMemo(() => thongKe(ds), [ds]);
  const nb = useMemo(() => noiBat(ds), [ds]);
  const [sapNganh, setSapNganh] = useState({ cot: "gt", chieu: -1 });
  const nutNganh = (cot, ten) => (
    <button type="button" aria-pressed={sapNganh.cot === cot} onClick={() => setSapNganh((c) => ({ cot, chieu: c.cot === cot ? -c.chieu : -1 }))} className="cursor-pointer hover:underline" style={sapNganh.cot === cot ? { color: "var(--tim-chu)", fontWeight: 700 } : undefined}>
      {ten}
      {sapNganh.cot === cot ? (sapNganh.chieu > 0 ? " ▲" : " ▼") : ""}
    </button>
  );
  const tc = usePhien("toan-canh", 30_000);
  const ps = usePhien("phai-sinh", 30_000).du;
  const du = tc.du;

  const vni = chiSo?.VNINDEX;
  const thamChieu = vni?.diem != null && vni.doi != null ? vni.diem - vni.doi : null;
  // gia tren bang chi thay cho nguon khi cung phien
  const gop = useMemo(() => dongGopChiSo(du?.vonHoa?.ds, thamChieu, du?.vonHoa?.ngay === ngayBang ? bang : null), [du, thamChieu, bang, ngayBang]);
  const tang = vni ? (vni.tang ?? 0) + (vni.tran ?? 0) : null;
  const giam = vni ? (vni.giam ?? 0) + (vni.san ?? 0) : null;
  const duKien = vni?.gtTb20 ? klDuKien(vni.gtKhop / vni.gtTb20, vni.gio ? `${vni.ngay}T${vni.gio}+07:00` : null, vni.ngay) : null;
  const f1m = ps?.ds?.find((x) => x.ten === "VN30F1M");
  const tong5 = (a) => a.slice(0, 5).reduce((s, x) => s + x.diem, 0);
  // chi so va so dong co phieu di nguoc nhau = bien dong do vai ma lon
  const lech = vni && tang != null ? (vni.doi > 0 && giam > tang ? "Chỉ số tăng nhưng số mã giảm nhiều hơn: đà tăng nằm ở vài mã lớn." : vni.doi < 0 && tang > giam ? "Chỉ số giảm nhưng số mã tăng nhiều hơn: áp lực nằm ở vài mã lớn." : null) : null;

  const tomTat = [
    vni && ["VN-Index", <b key="v" style={{ color: mauDau(vni.doi) }}>{soVN(vni.diem, 2, true)} ({dau(vni.doi)} · {dau(vni.pct)}%)</b>],
    vni?.gtKhop > 0 && ["Thanh khoản khớp", <span key="t"><b>{ty(vni.gtKhop)}</b>{duKien != null ? <> · dự kiến <b style={{ color: duKien >= 1.2 ? "var(--vang)" : undefined }}>{soVN(duKien, 2, true)}×</b> TB20</> : vni.gtTb20 ? <span style={{ color: MUTED }}> · TB20 {ty(vni.gtTb20)}</span> : null}</span>],
    vni && ["Số mã HOSE", <span key="m"><b style={{ color: "var(--xanh)" }}>{tang} tăng</b> ({vni.tran} trần) · <b style={{ color: "var(--do)" }}>{giam} giảm</b> ({vni.san} sàn)</span>],
    gop && (gop.keo.length || gop.de.length) ? ["5 mã mạnh nhất", <span key="g"><span style={{ color: "var(--xanh)" }}>kéo {dau(tong5(gop.keo), 1)}</span> · <span style={{ color: "var(--do)" }}>đè {dau(tong5(gop.de), 1)}</span> điểm</span>] : null,
    du?.khoiNgoai && ["Khối ngoại", <b key="n" style={{ color: mauDau(du.khoiNgoai.rong) }}>{rong(du.khoiNgoai.rong)}</b>],
    du?.tuDoanh && [`Tự doanh ${ngayNgan(du.tuDoanh.ngay)}`, <b key="d" style={{ color: mauDau(du.tuDoanh.rong) }}>{rong(du.tuDoanh.rong)}</b>],
    f1m?.chenh != null && ["VN30F1M so VN30", <span key="f"><b style={{ color: mauDau(f1m.chenh) }}>{dau(f1m.chenh, 1)} điểm</b> <span style={{ color: MUTED }}>(F1M {soVN(f1m.gia, 1, true)})</span></span>],
    du?.pe && ["P/E VN-Index", <span key="p"><b>{soVN(du.pe.gt, 1, true)}</b> <span style={{ color: MUTED }}>thấp hơn {soVN(du.pe.reHon, 0)}% số phiên 5 năm</span></span>],
    du?.pb && ["P/B VN-Index", <span key="b"><b>{soVN(du.pb.gt, 2, true)}</b> <span style={{ color: MUTED }}>thấp hơn {soVN(du.pb.reHon, 0)}% số phiên 5 năm</span></span>],
  ].filter(Boolean);

  const co = k.tang + k.dung + k.giam;
  const lonNhat = k.theoNganh[0]?.gt || 1;
  const cotRong = (x) => [
    { ten: "Mua ròng (tỷ)", mau: "var(--xanh)", ds: (x?.mua ?? []).map((r) => ({ ma: r.ma, chu: soVN(r.gt / 1e9, 1) })) },
    { ten: "Bán ròng (tỷ)", mau: "var(--do)", ds: (x?.ban ?? []).map((r) => ({ ma: r.ma, chu: soVN(Math.abs(r.gt) / 1e9, 1) })) },
  ];
  return (
    <div className="p-3 grid gap-x-5 gap-y-3 content-start [grid-template-columns:repeat(auto-fill,minmax(min(280px,100%),1fr))]" data-may="bang-gia-toan-canh">
      <Muc ten={`Tóm tắt phiên ${ngayNgan(vni?.ngay)}`} rongHet>
        {tomTat.length ? (
          <dl className="grid gap-x-5 gap-y-0.5 text-xs [grid-template-columns:repeat(auto-fill,minmax(min(280px,100%),1fr))]">
            {tomTat.map(([ten, v]) => (
              <div key={ten} className="flex justify-between gap-3">
                <dt className="shrink-0" style={{ color: MUTED }}>{ten}</dt>
                <dd className="text-right tabular-nums min-w-0">{v}</dd>
              </div>
            ))}
          </dl>
        ) : (
          <p className="text-xs" style={{ color: MUTED }}>Đang tải…</p>
        )}
        {lech && <p className="text-xs mt-1.5" style={{ color: "var(--vang)" }}>{lech}</p>}
        {tc.loi && <p className="text-[11px] mt-1" style={{ color: MUTED }}>Một phần số liệu chưa tải được, đang thử lại.</p>}
      </Muc>

      <Muc ten="Kéo / đè VN-Index" phu="điểm, ước tính">
        <HaiCot
          onChon={onChon}
          cot={[
            { ten: "Kéo lên", mau: "var(--xanh)", ds: (gop?.keo ?? []).map((x) => ({ ma: x.ma, chu: dau(x.diem) })) },
            { ten: "Đè xuống", mau: "var(--do)", ds: (gop?.de ?? []).map((x) => ({ ma: x.ma, chu: dau(x.diem) })) },
          ]}
        />
      </Muc>

      <Muc ten="Khối ngoại (HOSE)" phu={du?.khoiNgoai ? `${ngayNgan(du.khoiNgoai.ngay)} · ${rong(du.khoiNgoai.rong)}` : null}>
        <HaiCot onChon={onChon} cot={cotRong(du?.khoiNgoai)} />
      </Muc>

      <Muc ten="Tự doanh công ty chứng khoán" phu={du?.tuDoanh ? `phiên ${ngayNgan(du.tuDoanh.ngay)} · ${rong(du.tuDoanh.rong)}` : null}>
        <HaiCot onChon={onChon} cot={cotRong(du?.tuDoanh)} />
      </Muc>

      <Muc ten="Tăng / giảm mạnh" phu="mã từ 100k cp/phiên">
        <HaiCot
          onChon={onChon}
          cot={[
            { ten: "Tăng", mau: "var(--xanh)", ds: nb.tang.map((r) => ({ ma: r.ma, chu: `${dau(r.pct)}%` })) },
            { ten: "Giảm", mau: "var(--do)", ds: nb.giam.map((r) => ({ ma: r.ma, chu: `${dau(r.pct)}%` })) },
          ]}
        />
      </Muc>

      <Muc ten="Thanh khoản đột biến" phu="KL dự kiến / TB20">
        {nb.dotBien.length ? (
          <ul className="text-xs">
            {nb.dotBien.map((r) => (
              <li key={r.ma}>
                <button type="button" onClick={() => onChon(r.ma)} className="w-full grid grid-cols-[44px_1fr_60px_60px] gap-2 py-px text-left cursor-pointer hover:underline tabular-nums">
                  <b>{r.ma}</b>
                  <span style={{ color: MUTED }}>{NGANH_NHAN[r.nganh] ?? ""}</span>
                  <span className="text-right" style={{ color: mauDau(r.pct) }}>{dau(r.pct)}%</span>
                  <span className="text-right" style={{ color: "var(--vang)" }}>{soVN(r.klDk, 1, true)}×</span>
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-xs" style={{ color: MUTED }}>{ds.some((r) => r.klDk != null) ? "Chưa có mã nào từ 1,5×." : "Đầu phiên chưa đủ số để ước tính (có từ khoảng 10:00)."}</p>
        )}
      </Muc>

      {co > 0 && (
        <>
          <Muc ten="Độ rộng danh sách đang xem" phu={`${co} mã có giao dịch`}>
            <div className="flex justify-between text-sm font-bold tabular-nums">
              <span style={{ color: "var(--xanh)" }}>▲ {k.tang} <span className="text-[11px] font-normal">({k.tran} trần)</span></span>
              <span style={{ color: "var(--vang)" }}>■ {k.dung}</span>
              <span style={{ color: "var(--do)" }}>▼ {k.giam} <span className="text-[11px] font-normal">({k.san} sàn)</span></span>
            </div>
            <div className="flex h-2 rounded-full overflow-hidden mt-1.5" role="img" aria-label={`${k.tang} mã tăng, ${k.dung} đứng giá, ${k.giam} giảm`}>
              <span style={{ width: `${(k.tang / co) * 100}%`, background: "var(--xanh)" }} />
              <span style={{ width: `${(k.dung / co) * 100}%`, background: "var(--vang)" }} />
              <span style={{ width: `${(k.giam / co) * 100}%`, background: "var(--do)" }} />
            </div>
          </Muc>
          <Muc ten="Tiền đang ở đâu" phu={`${soVN(k.gt, 0)} tỷ khớp`}>
            <div className="flex flex-col gap-1.5">
              <Thanh ten="Tăng" gt={k.gtTang} tong={k.gt} mau="var(--xanh)" />
              <Thanh ten="Đứng" gt={k.gtDung} tong={k.gt} mau="var(--vang)" />
              <Thanh ten="Giảm" gt={k.gtGiam} tong={k.gt} mau="var(--do)" />
            </div>
          </Muc>
          <Muc ten="Theo ngành" phu={<span className="inline-flex gap-3">{nutNganh("gt", "Giá trị")}{nutNganh("pct", "% giá")}</span>}>
            <ul className="flex flex-col gap-1 text-xs">
              {[...k.theoNganh].sort((a, b) => (a[sapNganh.cot] - b[sapNganh.cot]) * sapNganh.chieu).map((n) => (
                <li key={n.nganh} className="grid grid-cols-[1fr_60px_56px_52px] items-center gap-2 tabular-nums">
                  <span className="truncate">{NGANH_NHAN[n.nganh] ?? n.nganh}</span>
                  <span className="h-1.5 rounded-full overflow-hidden" style={{ background: "var(--hover-dam)" }} aria-hidden="true">
                    <span className="block h-full rounded-full" style={{ width: `${(n.gt / lonNhat) * 100}%`, background: "var(--tim-nhat)" }} />
                  </span>
                  <span className="text-right">{soVN(n.gt, 0)} tỷ</span>
                  <span className="text-right" style={{ color: mauDau(n.pct) }}>
                    {n.pct > 0 ? "+" : ""}
                    {soVN(n.pct, 2, true)}%
                  </span>
                </li>
              ))}
            </ul>
          </Muc>
        </>
      )}
      <p className="text-[11px] leading-snug" style={{ color: MUTED, gridColumn: "1 / -1" }}>
        Kéo / đè là ước tính theo vốn hóa. Độ rộng, tăng giảm mạnh, đột biến và ngành tính trên {k.so} mã web theo dõi trong danh sách đang xem. Khối ngoại, tự doanh, định giá: VNDIRECT. Chỉ để tham khảo, không phải khuyến nghị.
      </p>
    </div>
  );
}

"use client";

import { useEffect, useState } from "react";
import { soVN } from "@/lib/soVN";

// TIN TUC va HO SO DOANH NGHIEP cua 1 ma (28/12/2026): dung o trang ma (tab) va khung chi tiet o bang gia (gon = ban hep).
// Nguon /api/thong-tin-dn; hai khoi dung chung mot lan tai cho moi ma.
const MUTED = "var(--mo)";
const VIEN = "var(--vien)";

const kho = new Map(); // ma -> Promise
function taiThongTin(ma) {
  if (!kho.has(ma)) {
    const p = fetch(`/api/thong-tin-dn?ma=${encodeURIComponent(ma)}`)
      .then((r) => r.json())
      .then((j) => {
        if (j.trangThai !== "ok") throw new Error(j.thongBao || "loi");
        return j.du;
      });
    kho.set(ma, p);
    // loi thi bo di de lan mo sau tai lai; tai duoc thi giu 10 phut
    p.then(() => setTimeout(() => kho.delete(ma), 600_000), () => kho.delete(ma));
  }
  return kho.get(ma);
}

function useThongTin(ma) {
  const [d, setD] = useState({ ma: null, du: null, loi: false });
  useEffect(() => {
    let huy = false;
    taiThongTin(ma).then(
      (du) => !huy && setD({ ma, du, loi: false }),
      () => !huy && setD({ ma, du: null, loi: true })
    );
    return () => {
      huy = true;
    };
  }, [ma]);
  return d.ma === ma ? d : { du: null, loi: false };
}

const ngayVN = (s) => (s ? String(s).slice(0, 10).split("-").reverse().join("/") : "—");

function Cho({ loi }) {
  return (
    <p className="text-xs py-2" style={{ color: MUTED }}>
      {loi ? "Chưa tải được, thử mở lại sau ít phút." : "Đang tải…"}
    </p>
  );
}

const NHOM_TIN = [
  { id: "tat-ca", nhan: "Tất cả" },
  { id: "bao", nhan: "Báo chí" },
  { id: "cong-bo", nhan: "Công bố thông tin" },
];

export function TinTucMa({ ma, gon = false }) {
  const { du, loi } = useThongTin(ma);
  const [nhom, setNhom] = useState("tat-ca");
  const [het, setHet] = useState(false);
  if (!du) return <Cho loi={loi} />;
  const ds = du.tin.filter((t) => nhom === "tat-ca" || t.nhom === nhom);
  const hien = het ? ds : ds.slice(0, gon ? 8 : 12);
  return (
    <div data-may="tin-tuc-ma">
      <div className="flex flex-wrap gap-1.5 mb-1.5" role="group" aria-label="Lọc loại tin">
        {NHOM_TIN.map((n) => (
          <button key={n.id} type="button" aria-pressed={nhom === n.id} onClick={() => setNhom(n.id)} className="rounded-full border px-2.5 py-0.5 text-[11px] cursor-pointer" style={{ borderColor: nhom === n.id ? "#6C5CE7" : VIEN, background: nhom === n.id ? "rgba(108,92,231,0.18)" : "transparent", color: nhom === n.id ? "var(--chu)" : MUTED }}>
            {n.nhan}
          </button>
        ))}
      </div>
      {hien.length === 0 ? (
        <p className="text-xs py-2" style={{ color: MUTED }}>
          Chưa có tin nào của {ma} trong mục này.
        </p>
      ) : (
        <ul>
          {hien.map((t) => (
            <li key={t.link + t.tieuDe} className={`border-t first:border-t-0 ${gon ? "py-1.5" : "py-2"}`} style={{ borderColor: "var(--vien-nhe, var(--vien))" }}>
              <a href={t.link} target="_blank" rel="noopener noreferrer" className={`block ${gon ? "text-xs" : "text-[13px]"} leading-snug hover:underline`} style={{ color: "var(--chu)", fontWeight: 500 }}>
                {t.tieuDe}
              </a>
              <p className="text-[11px] mt-0.5" style={{ color: MUTED }}>
                {ngayVN(t.ngay)} · {t.nguon}
              </p>
            </li>
          ))}
        </ul>
      )}
      {ds.length > hien.length && (
        <button type="button" onClick={() => setHet(true)} className="text-xs cursor-pointer" style={{ color: "var(--tim-chu)" }}>
          Xem thêm {ds.length - hien.length} tin
        </button>
      )}
      <p className="mt-2 text-[11px] leading-snug" style={{ color: MUTED }}>
        Bấm tiêu đề để đọc ở trang gốc. Tin do VNDIRECT, CafeF và các sở tổng hợp; CloudStock không biên tập nội dung.
      </p>
    </div>
  );
}

function Muc({ ten, children }) {
  return (
    <div>
      <h3 className="text-[13px] mb-1.5" style={{ fontFamily: "var(--font-chu)", fontWeight: 700 }}>
        {ten}
      </h3>
      {children}
    </div>
  );
}

export function DoanhNghiepMa({ ma, gon = false }) {
  const { du, loi } = useThongTin(ma);
  const [mo, setMo] = useState(false);
  if (!du) return <Cho loi={loi} />;
  const h = du.hoSo;
  const dong = h
    ? [
        ["Tên", h.ten],
        ["Sàn", h.san],
        ["Lập công ty cổ phần", h.thanhLap ? ngayVN(h.thanhLap) : null],
        ["Niêm yết sàn hiện tại", h.niemYet ? ngayVN(h.niemYet) : null],
        ["Nhân sự", h.nhanVien ? `${soVN(h.nhanVien, 0)} người` : null],
        ["Điện thoại", h.dienThoai],
        ["Địa chỉ", h.diaChi],
      ].filter(([, v]) => v)
    : [];
  const dai = (h?.tomTat?.length ?? 0) > 260;
  return (
    <div className={gon ? "flex flex-col gap-4" : "grid gap-5 md:grid-cols-2 items-start"} data-may="doanh-nghiep-ma">
      <div className="flex flex-col gap-4 min-w-0">
        <Muc ten="Giới thiệu">
          {h?.tomTat ? (
            <p className={`text-xs leading-relaxed ${dai && !mo ? "line-clamp-5" : ""}`}>{h.tomTat}</p>
          ) : (
            <p className="text-xs" style={{ color: MUTED }}>
              Nguồn chưa có phần giới thiệu cho {ma}.
            </p>
          )}
          {dai && (
            <button type="button" onClick={() => setMo(!mo)} aria-expanded={mo} className="text-xs cursor-pointer" style={{ color: "var(--tim-chu)" }}>
              {mo ? "Thu gọn" : "Xem thêm"}
            </button>
          )}
          {(dong.length > 0 || h?.web) && (
            <dl className="mt-2 text-xs flex flex-col gap-1">
              {dong.map(([ten, v]) => (
                <div key={ten} className="flex justify-between gap-3">
                  <dt className="shrink-0" style={{ color: MUTED }}>{ten}</dt>
                  <dd className="text-right min-w-0 break-words">{v}</dd>
                </div>
              ))}
              {h?.web && (
                <div className="flex justify-between gap-3">
                  <dt className="shrink-0" style={{ color: MUTED }}>Trang web</dt>
                  <dd className="text-right min-w-0 break-all">
                    <a href={h.web} target="_blank" rel="noopener noreferrer" style={{ color: "var(--tim-chu)" }}>
                      {h.web.replace(/^https?:\/\//i, "").replace(/\/$/, "")}
                    </a>
                  </dd>
                </div>
              )}
            </dl>
          )}
        </Muc>
      </div>
      <div className="flex flex-col gap-4 min-w-0">
        {du.coDong.length > 0 && (
          <Muc ten="Cổ đông lớn (từ 1%)">
            <table className="w-full text-xs">
              <tbody>
                {du.coDong.map((c) => (
                  <tr key={c.ten} className="border-t first:border-t-0 align-top" style={{ borderColor: "var(--vien-nhe, var(--vien))" }}>
                    <td className="py-1 pr-2">{c.ten}</td>
                    <td className="py-1 px-2 text-right tabular-nums font-semibold whitespace-nowrap">{soVN(c.pct, 2, true)}%</td>
                    <td className="py-1 text-right tabular-nums whitespace-nowrap" style={{ color: MUTED }}>{ngayVN(c.ngay)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="mt-1 text-[11px] leading-snug" style={{ color: MUTED }}>
              Ngày ở cột cuối là ngày của số liệu; có thể chưa gồm giao dịch mới.
            </p>
          </Muc>
        )}
        <Muc ten="Sự kiện quyền và cảnh báo">
          {du.suKien.length === 0 ? (
            <p className="text-xs" style={{ color: MUTED }}>
              Chưa có sự kiện nào.
            </p>
          ) : (
            <ul className="text-xs">
              {du.suKien.map((s) => (
                <li key={s.ngay + s.loai + s.ghiChu} className="border-t first:border-t-0 py-1.5 flex gap-3" style={{ borderColor: "var(--vien-nhe, var(--vien))" }}>
                  <span className="shrink-0 tabular-nums" style={{ color: MUTED }}>{ngayVN(s.ngay)}</span>
                  <span className="min-w-0">
                    <b style={{ color: s.canhBao ? "var(--do)" : "var(--chu)" }}>{s.loai}</b>
                    {s.ghiChu && <span className="block leading-snug" style={{ color: MUTED }}>{s.ghiChu}</span>}
                    {s.ngayTra && <span className="block" style={{ color: MUTED }}>Trả tiền ngày {ngayVN(s.ngayTra)}</span>}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </Muc>
        <p className="text-[11px]" style={{ color: MUTED }}>
          Nguồn: VNDIRECT.
        </p>
      </div>
    </div>
  );
}

"use client";

import Link from "next/link";
import { Fragment, useMemo, useState } from "react";
import { useNenGon } from "@/components/useNenGon";
import { mocGoiY, sucManhTuMoc } from "@/lib/sucManhTuMoc";
import { soVN } from "@/lib/soVN";

// SUC MANH NGANH TU MOT MOC CHUNG (/nganh). `dsMa` chi gom {ma, nganh} (khong co tin hieu). Gia tai ve trinh duyet qua /api/nen-gon khi nguoi dung bam mo.
const VIEN = "var(--vien)";
const NEN_CARD = "var(--card)";
const MUTED = "var(--mo)";
const XANH = "var(--xanh)";
const DO = "var(--do)";

const ngayVN = (t) => String(t).split("-").reverse().join("/");
const pct = (v) => `${v > 0 ? "+" : ""}${soVN(v, 1, true)}%`;
const mau = (v) => (v > 0.5 ? XANH : v < -0.5 ? DO : "var(--chu)");

export default function SucManhTuMoc({ dsMa }) {
  const [bat, setBat] = useState(false);
  const [chon, setChon] = useState("thue"); // khoa moc goi y, hoac ngay "yyyy-mm-dd" tu chon
  const [mo, setMo] = useState(null);
  const ma = useMemo(() => ["VNINDEX", ...dsMa.map((m) => m.ma)], [dsMa]);
  const kho = useNenGon(bat ? ["D"] : [], ma);
  const tienDo = bat ? kho.tienDo[0] : null;
  const xong = !!tienDo && !tienDo.dangTai;
  const vni = bat ? kho.lay("D", "VNINDEX")?.bars : null;
  const goiY = useMemo(() => mocGoiY(vni), [vni]);
  // moc dang chon: khoa goi y (thieu moc thue quan thi lay moc dau tien), hoac ngay tu go
  const tuChon = /^\d/.test(chon);
  const khoaChon = tuChon ? null : goiY.some((g) => g.khoa === chon) ? chon : goiY[0]?.khoa;
  const tMoc = tuChon ? chon : goiY.find((g) => g.khoa === khoaChon)?.t;
  const kq = useMemo(
    () => (xong && vni ? sucManhTuMoc(vni, dsMa.map((m) => ({ ...m, bars: kho.lay("D", m.ma)?.bars })), tMoc) : null),
    [xong, vni, dsMa, tMoc, kho]
  );
  const rong = kq ? Math.max(1, ...kq.nganh.map((n) => Math.abs(n.honTT))) : 1;
  if (!dsMa.length) return null; // khong tai duoc danh sach ma (loi du lieu o may chu) thi an ca khoi

  const nut = (khoa, nhan, t) => {
    const dang = khoaChon === khoa;
    return (
      <button
        key={khoa}
        type="button"
        onClick={() => setChon(khoa)}
        aria-pressed={dang}
        className="px-3 py-1.5 rounded-full text-xs border"
        style={{ borderColor: dang ? "var(--tim-chu)" : VIEN, color: dang ? "var(--chu)" : MUTED, background: dang ? "var(--vien-nhe)" : "transparent" }}
      >
        {nhan} · {ngayVN(t)}
      </button>
    );
  };

  return (
    <div className="rounded-2xl border p-5 mb-6" style={{ borderColor: VIEN, background: NEN_CARD }} data-may="suc-manh-tu-moc">
      <p className="text-xs mb-1" style={{ color: MUTED }}>
        Sức mạnh ngành từ một mốc chung
      </p>
      <p className="text-sm mb-3">Từ cùng một ngày, ngành nào đã đi xa hơn VN-Index và ngành nào còn nằm lại.</p>
      {!bat ? (
        <button type="button" onClick={() => setBat(true)} className="px-4 py-2 rounded-lg text-sm border" style={{ borderColor: VIEN, color: "var(--chu)" }}>
          Tính (tải giá {dsMa.length} mã)
        </button>
      ) : (
        <>
          <div className="flex flex-wrap items-center gap-2 mb-3">
            {goiY.map((g) => nut(g.khoa, g.nhan, g.t))}
            {vni && (
              <label className="flex items-center gap-2 text-xs" style={{ color: MUTED }}>
                Ngày khác
                <input
                  type="date"
                  min={vni[0].t}
                  max={vni[vni.length - 2]?.t}
                  value={tuChon ? chon : ""}
                  onChange={(e) => e.target.value && setChon(e.target.value)}
                  className="rounded-md border px-2 py-1 text-xs"
                  style={{ borderColor: VIEN, background: "transparent", color: "var(--chu)" }}
                />
              </label>
            )}
          </div>
          {!xong && (
            <p className="text-sm" style={{ color: MUTED }} role="status">
              Đang tải giá {tienDo?.xong ?? 0}/{tienDo?.tong ?? ma.length} mã…
            </p>
          )}
          {xong && !kq && (
            <p className="text-sm" style={{ color: MUTED }}>
              {vni ? `Ngày này nằm ngoài dữ liệu (từ ${ngayVN(vni[0].t)}).` : "Chưa tải được VN-Index."}{" "}
              <button type="button" onClick={kho.thuLai} className="underline">
                Thử lại
              </button>
            </p>
          )}
          {kq && (
            <>
              <p className="text-sm mb-3">
                Từ {ngayVN(kq.tu)} đến {ngayVN(kq.den)}, VN-Index{" "}
                <b style={{ color: mau(kq.vni.pct) }}>{pct(kq.vni.pct)}</b> ({soVN(kq.vni.tu, 0)} → {soVN(kq.vni.den, 0)}).{" "}
                Cổ phiếu ở giữa thị trường <b style={{ color: mau(kq.thiTruong) }}>{pct(kq.thiTruong)}</b>. {kq.nganh.filter((n) => n.hon > 0).length}/{kq.nganh.length} ngành đi xa hơn VN-Index.
                {kq.vni.pct - kq.thiTruong > 10 && " Chỉ số tính theo vốn hoá: vài mã rất lớn đã kéo VN-Index đi xa hơn phần đông cổ phiếu."}
              </p>
              <div className="overflow-x-auto -mx-1 px-1">
                <table className="w-full text-sm" style={{ minWidth: 660, borderCollapse: "collapse" }}>
                  <thead>
                    <tr style={{ color: MUTED }} className="text-[11px]">
                      <th className="text-left font-normal pb-2 pr-3">Ngành</th>
                      <th className="text-right font-normal pb-2 px-2">Số mã</th>
                      <th className="text-right font-normal pb-2 px-2">Từ mốc (mã ở giữa)</th>
                      <th className="text-right font-normal pb-2 px-2">So với VN-Index</th>
                      <th className="text-right font-normal pb-2 px-2">So với giữa thị trường</th>
                      <th className="text-right font-normal pb-2 px-2">Mã hơn VN-Index</th>
                    </tr>
                  </thead>
                  <tbody>
                    {kq.nganh.map((n) => (
                      <Fragment key={n.khoa}>
                        <tr style={{ borderTop: `1px solid ${VIEN}`, cursor: "pointer" }} onClick={() => setMo(mo === n.khoa ? null : n.khoa)} aria-expanded={mo === n.khoa}>
                          <td className="py-2 pr-3 font-medium">
                            {n.nhan}
                            <span className="ml-1 text-[11px]" style={{ color: MUTED }}>
                              {mo === n.khoa ? "▲" : "▼"}
                            </span>
                          </td>
                          <td className="py-2 px-2 text-right">{n.soMa}</td>
                          <td className="py-2 px-2 text-right" style={{ color: mau(n.pct) }}>
                            {pct(n.pct)}
                          </td>
                          <td className="py-2 px-2 text-right" style={{ color: mau(n.hon) }}>
                            {n.hon > 0 ? "+" : ""}
                            {soVN(n.hon, 1, true)}
                          </td>
                          <td className="py-2 px-2">
                            <div className="flex items-center gap-2 justify-end">
                              <span className="hidden sm:block h-1.5 rounded-full" style={{ width: 90, background: "var(--vien-nhe)" }}>
                                <span className="block h-full rounded-full" style={{ width: `${(Math.abs(n.honTT) / rong) * 100}%`, background: n.honTT >= 0 ? XANH : DO, marginLeft: n.honTT >= 0 ? 0 : "auto" }} />
                              </span>
                              <b className="w-14 text-right" style={{ color: mau(n.honTT) }}>
                                {n.honTT > 0 ? "+" : ""}
                                {soVN(n.honTT, 1, true)}
                              </b>
                            </div>
                          </td>
                          <td className="py-2 px-2 text-right">{soVN(n.tyHon, 0)}%</td>
                        </tr>
                        {mo === n.khoa && (
                          <tr>
                            <td colSpan={6} className="pb-3">
                              <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs">
                                {n.cacMa.map((m) => (
                                  <Link key={m.ma} href={`/bieu-do?ma=${m.ma}`} className="hover:opacity-80">
                                    <b>{m.ma}</b> <span style={{ color: mau(m.pct) }}>{pct(m.pct)}</span>
                                  </Link>
                                ))}
                              </div>
                            </td>
                          </tr>
                        )}
                      </Fragment>
                    ))}
                  </tbody>
                </table>
              </div>
              {(kq.thieu > 0 || tienDo.loi > 0) && (
                <p className="text-[11px] mt-2" style={{ color: MUTED }}>
                  Bỏ qua {kq.thieu} mã chưa có giá ở mốc này, đang tạm ngừng hoặc không tải được.
                </p>
              )}
            </>
          )}
          <p className="text-[11px] mt-3 leading-relaxed" style={{ color: MUTED }}>
            Kiểm 2014–2026 (mốc là đáy hoặc đỉnh VN-Index trong một năm, danh sách mã hiện tại): giai đoạn 2014–2021, 3 ngành mạnh nhất từ mốc đi tiếp tốt hơn 3 ngành yếu nhất (60 phiên sau, so với thị trường: +2,8% và −1,5% từ đáy;
            +2,7% và −2,0% từ đỉnh). Giai đoạn 2022–2026 gần như không khác nhau (+0,4% và +0,3% từ đáy; −0,5% và −0,6% từ đỉnh). Dùng để thấy tiền đã chạy vào đâu, không phải để đoán ngành nào tăng tiếp.
          </p>
        </>
      )}
    </div>
  );
}

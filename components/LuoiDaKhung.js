"use client";

import { memo, useEffect, useRef, useState } from "react";
import BieuDoKyThuat from "@/components/BieuDoKyThuat";

const VIEN = "var(--vien)";
const NEN_CARD = "var(--card)";
const TEXT = "var(--chu)";
const MUTED = "var(--mo)";
const KHOA_LUU = "cs-da-khung-ds";
const KHOA_LUU_BC = "cs-da-khung-bocuc";
const KHOA_LUU_KC = "cs-da-khung-kichco";

// DA KHUNG TREN 1 MAN HINH (17/11/2026, Hieu: "xem da khung tren 1 man hinh", "them khung thang", "them bao nhieu khung deu duoc, chi can 3 hoac 2 khung thoi", "doi bo cuc tung khung, 1 to 2 be"):
// cung 1 ma, nhieu bieu do o cac khung thoi gian tu chon (1-8 khung) xep luoi; 3 kieu bo cuc: LUOI DEU, 1 LON TRAI + cac o be xep doc ben phai, 1 LON TREN + cac o be hang duoi.
// Moi o la 1 bieu do day du (BieuDoKyThuat) - van doi duoc khung rieng bang thanh khung cua o do.
// 03/12/2026 (Hieu: "ko di chuyen dc, them cho phep thay doi kich co tung cai"): KEO VACH giua cac o de doi chieu rong / chieu cao tung o (bam dup vach = chia deu lai),
// kich co nho theo tung bo cuc + bo khung (localStorage cs-da-khung-kichco). Bo cuc dung CAY chia ngang / doc, cac o dat tuyet doi theo khoa khung nen doi bo cuc / keo
// khong lam tai lai bieu do.
const KHUNG = [
  { khoa: "MO", nhan: "Tháng" },
  { khoa: "W", nhan: "Tuần" },
  { khoa: "D", nhan: "Ngày" },
  { khoa: "H", nhan: "1 giờ" },
  { khoa: "M30", nhan: "30 phút" },
  { khoa: "M15", nhan: "15 phút" },
  { khoa: "M5", nhan: "5 phút" },
  { khoa: "M1", nhan: "1 phút" },
];
const THU_TU = KHUNG.map((k) => k.khoa);
const MAC_DINH = ["MO", "W", "D", "H"];
const MAU_NHANH = [
  { nhan: "Dài hạn", ds: ["MO", "W", "D"] },
  { nhan: "Giao dịch", ds: ["W", "D", "H"] },
  { nhan: "Trong ngày", ds: ["D", "H", "M15", "M5"] },
];
const BO_CUC = [
  { khoa: "deu", nhan: "Lưới đều", tip: "Các ô bằng nhau" },
  { khoa: "trai", nhan: "1 lớn + nhỏ bên phải", tip: "1 ô lớn bên trái, các ô nhỏ xếp dọc bên phải" },
  { khoa: "tren", nhan: "1 lớn trên + nhỏ dưới", tip: "1 ô lớn phía trên, các ô nhỏ xếp thành hàng phía dưới" },
];
const GAP = 8; // khe giua 2 o = vach keo
const PHI_O = 100; // uoc luong ban dau chieu cao thanh khung + chu thich cua 1 o (ngoai vung ve); moi o tu do lai sau khi ve
const MIN_RONG = 260; // px toi thieu 1 o khi keo ngang
const MIN_CAO = 260; // px toi thieu 1 o (ca thanh cong cu) khi keo doc - duoi muc nay vung ve < 140px bi tran
const CAO_O_TOI_THIEU = 330; // khi khong du chieu cao man hinh: moi o it nhat chung nay, trang cuon xuong
const sapXep = (ds) => THU_TU.filter((k) => ds.includes(k));

// CAY BO CUC: { loai: "o", k } | { loai: "ngang" (cac con canh nhau), con } | { loai: "doc" (xep chong), con }; tiLeMacDinh = ti le mac dinh cac con.
function dungCay(kieu, dsVe, cot) {
  const la = (k) => ({ loai: "o", k });
  const hang = (ds) => (ds.length === 1 ? la(ds[0]) : { loai: "ngang", con: ds.map(la) });
  const chia = (ds, m) => {
    const kq = [];
    for (let i = 0; i < ds.length; i += m) kq.push(ds.slice(i, i + m));
    return kq;
  };
  if (kieu === "deu") {
    const dsHang = chia(dsVe, cot).map(hang);
    return dsHang.length === 1 ? dsHang[0] : { loai: "doc", con: dsHang };
  }
  const [lon, ...be] = dsVe;
  if (kieu === "trai") return { loai: "ngang", con: [la(lon), be.length === 1 ? la(be[0]) : { loai: "doc", con: be.map(la) }], tiLeMacDinh: [2, 1] };
  const dsHang = chia(be, 4).map(hang); // "tren": o be toi da 4 o / hang
  return { loai: "doc", con: [la(lon), dsHang.length === 1 ? dsHang[0] : { loai: "doc", con: dsHang }], tiLeMacDinh: [3, 2] };
}
const canToiThieu = (nut) => {
  if (nut.loai === "o") return CAO_O_TOI_THIEU;
  const ds = nut.con.map(canToiThieu);
  return nut.loai === "ngang" ? Math.max(...ds) : ds.reduce((a, b) => a + b, 0) + GAP * (ds.length - 1);
};
const tiLeHopLe = (v, n) => Array.isArray(v) && v.length === n && v.every((x) => Number.isFinite(x) && x > 0);

// Dat toa do: o -> { k, x, y, w, h }; vach -> { id, i, ngang, x, y, w, h, L (do dai chia duoc), soCon }.
function datToaDo(nut, id, x, y, w, h, layTiLe, out) {
  if (nut.loai === "o") {
    out.o.push({ k: nut.k, x, y, w, h });
    return;
  }
  const ngang = nut.loai === "ngang";
  const n = nut.con.length;
  const r = layTiLe(id, nut);
  const S = r.reduce((a, b) => a + b, 0);
  const L = (ngang ? w : h) - GAP * (n - 1);
  let pos = ngang ? x : y;
  nut.con.forEach((c, i) => {
    const kt = i === n - 1 ? (ngang ? x + w : y + h) - pos : Math.round((L * r[i]) / S);
    if (i > 0) out.vach.push({ id, i, ngang, soCon: n, L, x: ngang ? pos - GAP : x, y: ngang ? y : pos - GAP, w: ngang ? GAP : w, h: ngang ? h : GAP });
    if (ngang) datToaDo(c, `${id}.${i}`, pos, y, kt, h, layTiLe, out);
    else datToaDo(c, `${id}.${i}`, x, pos, w, kt, layTiLe, out);
    pos += kt + GAP;
  });
}

// 1 o bieu do: cao = chieu cao danh cho ca o; tu do phan thanh cong cu + chu thich (phi) roi giao phan con lai cho vung ve (caoCoDinh).
const OBieuDo = memo(function OBieuDo({ k, cao, ma, tenMa, vung, ngayMua, dongBo, dongBoZoom }) {
  const ref = useRef(null);
  const [phi, setPhi] = useState(PHI_O);
  const caoVe = Math.max(140, Math.round(cao - phi));
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const doLai = () => {
      const p = el.offsetHeight - caoVe;
      if (p > 30 && p < 400) setPhi((cu) => (Math.abs(cu - p) > 1 ? p : cu));
    };
    const ro = new ResizeObserver(doLai);
    ro.observe(el);
    doLai();
    return () => ro.disconnect();
  }, [caoVe]);
  return (
    <div ref={ref}>
      <BieuDoKyThuat tenMa={tenMa} ma={ma} vung={vung} ngayMua={ngayMua} chieuCao={caoVe} caoCoDinh={caoVe} khungMacDinh={k} dongBo={dongBo} dongBoZoom={dongBoZoom} veTrai />
    </div>
  );
});

export default function LuoiDaKhung({ ma, tenMa = null, vung = null, ngayMua = null }) {
  const [dsKhung, setDsKhung] = useState(MAC_DINH);
  const [boCuc, setBoCuc] = useState("deu");
  const [khungLon, setKhungLon] = useState("D");
  const [dongBo, setDongBo] = useState(true);
  const [dongBoZoom, setDongBoZoom] = useState(true);
  const [caoMH, setCaoMH] = useState(800);
  const [rong, setRong] = useState(1400);
  const [kichCo, setKichCo] = useState({});
  const [rongLuoi, setRongLuoi] = useState(0);
  const [vachKeo, setVachKeo] = useState(null);
  const luoiRef = useRef(null);
  const kichCoRef = useRef(kichCo);
  const keoRef = useRef(null);

  useEffect(() => {
    try {
      const v = JSON.parse(localStorage.getItem(KHOA_LUU) || "null");
      if (Array.isArray(v)) {
        const ds = sapXep(v);
        if (ds.length >= 1) setDsKhung(ds);
      }
      const bc = JSON.parse(localStorage.getItem(KHOA_LUU_BC) || "null");
      if (bc && BO_CUC.some((b) => b.khoa === bc.boCuc)) {
        setBoCuc(bc.boCuc);
        if (THU_TU.includes(bc.khungLon)) setKhungLon(bc.khungLon);
      }
      const kc = JSON.parse(localStorage.getItem(KHOA_LUU_KC) || "null");
      if (kc && typeof kc === "object") {
        kichCoRef.current = kc;
        setKichCo(kc);
      }
    } catch {}
    const doi = () => {
      setCaoMH(window.innerHeight);
      setRong(window.innerWidth);
    };
    doi();
    window.addEventListener("resize", doi);
    return () => window.removeEventListener("resize", doi);
  }, []);


  const luuBC = (bc, kl) => {
    try {
      localStorage.setItem(KHOA_LUU_BC, JSON.stringify({ boCuc: bc, khungLon: kl }));
    } catch {}
  };
  const luuKichCo = (kc) => {
    try {
      localStorage.setItem(KHOA_LUU_KC, JSON.stringify(kc));
    } catch {}
  };
  const doiBoCuc = (bc) => {
    setBoCuc(bc);
    luuBC(bc, khungLon);
  };
  const doiKhungLon = (kl) => {
    setKhungLon(kl);
    luuBC(boCuc, kl);
  };
  const datDs = (ds) => {
    const m = sapXep(ds);
    if (m.length < 1) return; // luon giu it nhat 1 khung
    setDsKhung(m);
    try {
      localStorage.setItem(KHOA_LUU, JSON.stringify(m));
    } catch {}
  };
  const bam = (k) => datDs(dsKhung.includes(k) ? dsKhung.filter((x) => x !== k) : [...dsKhung, k]);

  const n = dsKhung.length;
  const manHep = rong < 1024;
  // O lon: khung da chon (neu khung dang chon da bi bo khoi danh sach thi lay khung dau tien)
  const lon = dsKhung.includes(khungLon) ? khungLon : dsKhung[0];
  const kieu = n < 2 || manHep ? "deu" : boCuc;

  // do chieu rong vung luoi (cac o dat tuyet doi theo chieu rong nay); vung luoi chi co khi man rong
  useEffect(() => {
    const el = luoiRef.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setRongLuoi(el.clientWidth));
    ro.observe(el);
    setRongLuoi(el.clientWidth);
    return () => ro.disconnect();
  }, [manHep]);
  const vungCao = Math.max(300, caoMH - 190); // chieu cao con lai cua man hinh cho luoi

  // Thu tu ve: o lon dau, roi cac khung con lai theo thu tu goc
  const dsVe = kieu === "deu" ? dsKhung : [lon, ...dsKhung.filter((k) => k !== lon)];
  const cot = kieu !== "deu" || manHep ? 1 : n === 1 ? 1 : n === 2 ? 2 : n === 3 ? (rong >= 1536 ? 3 : 2) : n <= 4 ? 2 : rong >= 1536 ? 3 : 2;
  const cay = dungCay(kieu, dsVe, cot);
  const chuKy = `${kieu}|${cot}|${dsVe.join(",")}`; // kich co luu rieng cho tung bo cuc + bo khung
  const layTiLe = (id, nut) => {
    const v = kichCo[chuKy]?.[id];
    return tiLeHopLe(v, nut.con.length) ? v : nut.tiLeMacDinh ?? nut.con.map(() => 1);
  };
  const caoLuoi = Math.max(vungCao, canToiThieu(cay));
  const toaDo = { o: [], vach: [] };
  if (rongLuoi > 0 && !manHep) datToaDo(cay, "g", 0, 0, rongLuoi, caoLuoi, layTiLe, toaDo);
  const timNut = (id) => id.split(".").slice(1).reduce((nut, i) => nut.con[Number(i)], cay);
  const coKichCoRieng = !!kichCo[chuKy] && Object.keys(kichCo[chuKy]).length > 0;

  // Doi ti le 2 o canh vach v them `delta` px (giu tong, moi o >= MIN_RONG / MIN_CAO)
  const tiLeSauKeo = (v, r, delta) => {
    const S = r.reduce((a, b) => a + b, 0);
    const donVi = v.L / S; // px cho 1 don vi ti le
    const toiThieu = v.ngang ? MIN_RONG : MIN_CAO;
    const a = r[v.i - 1] * donVi;
    const b = r[v.i] * donVi;
    if (a + b < 2 * toiThieu) return r;
    const d = Math.min(Math.max(delta, toiThieu - a), b - toiThieu);
    const moi = r.slice();
    moi[v.i - 1] = (a + d) / donVi;
    moi[v.i] = (b - d) / donVi;
    return moi;
  };
  const datTiLe = (id, r, luu) => {
    const kc = { ...kichCoRef.current, [chuKy]: { ...(kichCoRef.current[chuKy] || {}), [id]: r } };
    kichCoRef.current = kc;
    setKichCo(kc);
    if (luu) luuKichCo(kc);
  };
  const xoaTiLe = (id) => {
    const cu = { ...(kichCoRef.current[chuKy] || {}) };
    if (id) delete cu[id];
    const kc = { ...kichCoRef.current };
    if (id && Object.keys(cu).length) kc[chuKy] = cu;
    else delete kc[chuKy];
    kichCoRef.current = kc;
    setKichCo(kc);
    luuKichCo(kc);
  };

  // Keo vach: nghe pointermove / pointerup tren CUA SO (khong dung setPointerCapture - lop phu luc keo + bieu do ve lai lam mat capture), lop phu chan bieu do an chuot
  const batDauKeo = (e, v) => {
    if (e.button !== 0) return;
    e.preventDefault();
    const d = { v, r: layTiLe(v.id, timNut(v.id)), x0: e.clientX, y0: e.clientY, khung: 0, cuoi: null };
    const di = (ev) => {
      if (keoRef.current !== d) return;
      d.cuoi = tiLeSauKeo(v, d.r, v.ngang ? ev.clientX - d.x0 : ev.clientY - d.y0);
      if (d.khung) return; // gop cap nhat theo khung hinh cho muot
      d.khung = requestAnimationFrame(() => {
        d.khung = 0;
        if (keoRef.current === d && d.cuoi) datTiLe(v.id, d.cuoi, false);
      });
    };
    const tha = () => {
      window.removeEventListener("pointermove", di);
      window.removeEventListener("pointerup", tha);
      window.removeEventListener("pointercancel", tha);
      if (keoRef.current !== d) return;
      if (d.khung) cancelAnimationFrame(d.khung);
      keoRef.current = null;
      setVachKeo(null);
      if (d.cuoi) datTiLe(v.id, d.cuoi, true);
    };
    keoRef.current = d;
    window.addEventListener("pointermove", di);
    window.addEventListener("pointerup", tha);
    window.addEventListener("pointercancel", tha);
    setVachKeo(`${v.id}:${v.i}`);
  };
  const phimVach = (e, v) => {
    const buoc = e.shiftKey ? 80 : 20;
    const delta = v.ngang ? (e.key === "ArrowLeft" ? -buoc : e.key === "ArrowRight" ? buoc : 0) : e.key === "ArrowUp" ? -buoc : e.key === "ArrowDown" ? buoc : 0;
    if (!delta) return;
    e.preventDefault();
    datTiLe(v.id, tiLeSauKeo(v, layTiLe(v.id, timNut(v.id)), delta), true);
  };

  const chung = { ma, tenMa, vung, ngayMua, dongBo: dongBo ? "dk" : null, dongBoZoom: dongBoZoom ? "dkz" : null };
  const nutPhu = { background: NEN_CARD, border: `1px solid ${VIEN}`, color: TEXT, fontWeight: 600 };
  return (
    <div>
      <div className="flex flex-wrap items-center gap-2 mb-1.5">
        <span className="text-xs" style={{ color: MUTED }}>
          Khung hiển thị:
        </span>
        {KHUNG.map((k) => {
          const dang = dsKhung.includes(k.khoa);
          return (
            <button
              key={k.khoa}
              type="button"
              onClick={() => bam(k.khoa)}
              aria-pressed={dang}
              title={dang ? (n === 1 ? "Phải giữ ít nhất 1 khung" : `Bỏ khung ${k.nhan.toLowerCase()}`) : `Thêm khung ${k.nhan.toLowerCase()}`}
              className="h-7 px-2.5 rounded-md text-xs cursor-pointer"
              style={{
                background: dang ? "rgba(108,92,231,0.22)" : NEN_CARD,
                border: `1px solid ${dang ? "var(--tim-chu)" : VIEN}`,
                color: dang ? TEXT : MUTED,
                fontWeight: 600,
              }}
            >
              {k.nhan}
            </button>
          );
        })}
        <span className="text-xs ml-1" style={{ color: MUTED }}>
          Nhanh:
        </span>
        {MAU_NHANH.map((p) => (
          <button key={p.nhan} type="button" onClick={() => datDs(p.ds)} title={p.ds.map((k) => KHUNG.find((x) => x.khoa === k).nhan).join(" · ")} className="h-7 px-2.5 rounded-md text-xs cursor-pointer" style={nutPhu}>
            {p.nhan}
          </button>
        ))}
      </div>
      <div className="flex flex-wrap items-center gap-2 mb-1.5">
        <span className="text-xs" style={{ color: MUTED }}>
          Bố cục:
        </span>
        {BO_CUC.map((b) => {
          const dang = boCuc === b.khoa;
          const tat = b.khoa !== "deu" && n < 2;
          return (
            <button
              key={b.khoa}
              type="button"
              disabled={tat}
              onClick={() => doiBoCuc(b.khoa)}
              aria-pressed={dang}
              title={tat ? "Cần ít nhất 2 khung" : b.tip}
              className="h-7 px-2.5 rounded-md text-xs cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
              style={{ ...nutPhu, background: dang ? "rgba(108,92,231,0.22)" : NEN_CARD, border: `1px solid ${dang ? "var(--tim-chu)" : VIEN}` }}
            >
              {b.nhan}
            </button>
          );
        })}
        {boCuc !== "deu" && n >= 2 && (
          <label className="inline-flex items-center gap-1.5 text-xs" style={{ color: MUTED }}>
            Ô lớn:
            <select value={lon} onChange={(e) => doiKhungLon(e.target.value)} className="h-7 rounded-md text-xs px-1.5 cursor-pointer" style={{ ...nutPhu, outline: "none" }}>
              {dsKhung.map((k) => (
                <option key={k} value={k}>
                  {KHUNG.find((x) => x.khoa === k).nhan}
                </option>
              ))}
            </select>
          </label>
        )}
        <label className="inline-flex items-center gap-1.5 text-xs cursor-pointer ml-2" style={{ color: TEXT, fontWeight: 600 }} title="Rê chuột ở một ô, con trỏ ở các ô còn lại chạy theo cùng thời điểm">
          <input type="checkbox" checked={dongBo} onChange={(e) => setDongBo(e.target.checked)} style={{ accentColor: "#6C5CE7" }} />
          Đồng bộ con trỏ
        </label>
        <label className="inline-flex items-center gap-1.5 text-xs cursor-pointer" style={{ color: TEXT, fontWeight: 600 }} title="Kéo hoặc cuộn ở một ô, các ô còn lại đổi theo cùng khoảng thời gian">
          <input type="checkbox" checked={dongBoZoom} onChange={(e) => setDongBoZoom(e.target.checked)} style={{ accentColor: "#6C5CE7" }} />
          Đồng bộ zoom
        </label>
        {!manHep && n >= 2 && (
          <span className="inline-flex items-center gap-2 text-xs ml-auto" style={{ color: MUTED }}>
            Kéo vạch giữa các ô để đổi kích cỡ
            {coKichCoRieng && (
              <button type="button" onClick={() => xoaTiLe(null)} className="h-7 px-2.5 rounded-md text-xs cursor-pointer" style={nutPhu} title="Đưa các ô về kích cỡ mặc định của bố cục này">
                Chia đều lại
              </button>
            )}
          </span>
        )}
      </div>
      {manHep ? (
        // Dien thoai / man hep: 1 cot, moi o cao co dinh, khong keo
        <div className="grid gap-2">
          {dsVe.map((k) => (
            <div key={k} className="min-w-0">
              <BieuDoKyThuat tenMa={tenMa} ma={ma} vung={vung} ngayMua={ngayMua} chieuCao={300} khungMacDinh={k} dongBo={chung.dongBo} dongBoZoom={chung.dongBoZoom} veTrai />
            </div>
          ))}
        </div>
      ) : (
        <div ref={luoiRef} className="relative w-full" style={{ height: caoLuoi }}>
          {toaDo.o.map((o) => (
            <div key={o.k} className="absolute" style={{ left: o.x, top: o.y, width: o.w, height: o.h }}>
              <OBieuDo k={o.k} cao={o.h} {...chung} />
            </div>
          ))}
          {toaDo.vach.map((v) => {
            const khoa = `${v.id}:${v.i}`;
            const dangKeoVach = vachKeo === khoa;
            return (
              <div
                key={khoa}
                role="separator"
                aria-orientation={v.ngang ? "vertical" : "horizontal"}
                aria-label={v.ngang ? "Kéo để đổi chiều rộng hai ô" : "Kéo để đổi chiều cao hai ô"}
                tabIndex={0}
                title="Kéo để đổi kích cỡ · bấm đúp để chia đều lại"
                onPointerDown={(e) => batDauKeo(e, v)}
                onDoubleClick={() => xoaTiLe(v.id)}
                onKeyDown={(e) => phimVach(e, v)}
                className="cs-vach-keo absolute z-10 flex items-center justify-center outline-none"
                style={{ left: v.x, top: v.y, width: v.w, height: v.h, cursor: v.ngang ? "col-resize" : "row-resize", touchAction: "none" }}
              >
                <span
                  aria-hidden="true"
                  className="cs-vach-keo-net rounded-full"
                  style={{ width: v.ngang ? 2 : "100%", height: v.ngang ? "100%" : 2, ...(dangKeoVach ? { background: "var(--tim-chu)" } : null) }}
                />
              </div>
            );
          })}
          {vachKeo && <div className="fixed inset-0 z-[5]" style={{ cursor: vachKeo && toaDo.vach.find((v) => `${v.id}:${v.i}` === vachKeo)?.ngang ? "col-resize" : "row-resize" }} />}
        </div>
      )}
    </div>
  );
}

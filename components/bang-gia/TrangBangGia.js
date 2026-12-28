"use client";

import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { Maximize2, Minimize2, X, PanelRight, PanelBottom, Search } from "lucide-react";
import { NUT_NHANH, giaiGoi, locDanhSach, locNhanh, demNut, sapXep, oVuaDoi } from "@/lib/bangGiaBang";
import { NGANH_NHAN } from "@/lib/nganh";
import { useDanhSachTheoDoi } from "@/lib/danhSachTheoDoiClient";
import { taoKeoCuon } from "@/lib/keoCuon";
import BangGiaBang from "@/components/bang-gia/BangGiaBang";
import TheChiSo from "@/components/bang-gia/TheChiSo";
import BangPhaiSinh from "@/components/bang-gia/BangPhaiSinh";
import BangChungQuyen from "@/components/bang-gia/BangChungQuyen";
import { usePhien } from "@/components/bang-gia/dungPhien";
import KhungNhom from "@/components/bang-gia/KhungNhom";
import KhungToanCanh from "@/components/bang-gia/KhungToanCanh";
import KhungChiTiet from "@/components/bang-gia/KhungChiTiet";
import KhungBieuDo from "@/components/bang-gia/KhungBieuDo";
import { MAU } from "@/components/bang-gia/mau";

// TRANG BANG GIA (26/12/2026): bang gia toan thi truong + toi da 2 khung phu (phai, duoi), moi khung chon noi dung (bieu do / chi tiet ma / toan canh), cung theo 1 ma dang chon.
// Du lieu: /api/bang-gia-truc-tuyen (engine day ~15 giay, trang hoi lai 5 giay). Cach bo tri duoc nho o trinh duyet.
const CHU_KY_MS = 5000;
const CHU_KY_NGHI_MS = 60_000; // so da cu hon 5 phut (nghi trua, ngoai gio): hoi thua cho do ton may chu
const KHOA_LUU = "cs-bang-gia";
const NHOM = [["tatCa", "Tất cả"], ["HOSE", "HOSE"], ["UPCOM", "UPCoM"], ["VN30", "VN30"], ["theoDoi", "Theo dõi"], ["phaiSinh", "Phái sinh"], ["chungQuyen", "Chứng quyền"]];
const PHAN_RIENG = { phaiSinh: "phai-sinh", chungQuyen: "chung-quyen" }; // tab khong phai co phieu -> phan so lieu tuong ung
const GOC = [["bang", "Bảng giá"], ["nhom", "Nhóm ngành"]];
const LOAI_KHUNG = [["bieuDo", "Biểu đồ"], ["chiTiet", "Chi tiết mã"], ["toanCanh", "Toàn cảnh"]];
const MAC_DINH = { nhom: "HOSE", nganh: "", goc: "bang", boCot: "day", sap: { cot: "ma", chieu: 1 }, phai: null, duoi: null, rongPhai: 420, caoDuoi: 340 };
const MUTED = "var(--mo)";

const kepSo = (v, thap, cao) => Math.min(cao, Math.max(thap, v));
const trongGio = (iso) => (iso ? new Date(iso).toLocaleTimeString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh", hour: "2-digit", minute: "2-digit", second: "2-digit" }) : "");
const dungMan = (truyVan) => [
  (bao) => {
    const m = window.matchMedia(truyVan);
    m.addEventListener("change", bao);
    return () => m.removeEventListener("change", bao);
  },
  () => window.matchMedia(truyVan).matches,
  () => true,
];
const [DANG_KY_RONG, DOC_RONG] = dungMan("(min-width: 1024px)");

function useBangGia() {
  const [s, setS] = useState({ goi: null, ds: [], vuaDoi: new Set(), trangThai: "tai" });
  const cuoi = useRef("");
  const lan = useRef({ hoi: 0, soLuc: 0 }); // luc hoi gan nhat, gio cua so lieu dang hien
  useEffect(() => {
    let dung = false;
    let dang = false;
    async function tai() {
      if (dang) return;
      dang = true;
      lan.current.hoi = Date.now();
      try {
        const r = await fetch(`/api/bang-gia-truc-tuyen${cuoi.current ? `?sau=${encodeURIComponent(cuoi.current)}` : ""}`, { cache: "no-store" });
        const j = await r.json();
        if (dung) return;
        if (j.trangThai === "khoa") setS((c) => ({ ...c, trangThai: "khoa" }));
        else if (j.trangThai === "khong-doi") setS((c) => ({ ...c, trangThai: "co" }));
        else if (j.trangThai !== "ok") setS((c) => ({ ...c, trangThai: "loi" }));
        else if (!j.du) setS((c) => ({ ...c, trangThai: "rong" }));
        else {
          cuoi.current = j.du.capNhat ?? "";
          lan.current.soLuc = Date.parse(j.du.luc) || 0;
          const ds = giaiGoi(j.du);
          setS((c) => ({ goi: j.du, ds, vuaDoi: c.goi?.ngay === j.du.ngay ? oVuaDoi(c.ds, ds) : new Set(), trangThai: "co" }));
        }
      } catch {
        if (!dung) setS((c) => ({ ...c, trangThai: "loi" }));
      } finally {
        dang = false;
      }
    }
    tai();
    const t = setInterval(() => {
      const { hoi, soLuc } = lan.current;
      if (document.visibilityState !== "visible") return;
      if (soLuc && Date.now() - soLuc > 5 * 60_000 && Date.now() - hoi < CHU_KY_NGHI_MS) return;
      tai();
    }, CHU_KY_MS);
    return () => {
      dung = true;
      clearInterval(t);
    };
  }, []);
  return s;
}

// Vach keo doi kich co khung: keo chuot / cham, hoac phim mui ten.
function VachKeo({ doc, giaTri, onDoi, nhan }) {
  const keo = useRef(null);
  return (
    <div
      role="separator"
      aria-orientation={doc ? "vertical" : "horizontal"}
      aria-label={nhan}
      aria-valuenow={Math.round(giaTri)}
      tabIndex={0}
      className="cs-vach-keo flex-none flex items-center justify-center select-none touch-none"
      style={doc ? { width: 9, cursor: "col-resize" } : { height: 9, cursor: "row-resize" }}
      onPointerDown={(e) => {
        keo.current = { dau: doc ? e.clientX : e.clientY, goc: giaTri };
        e.currentTarget.setPointerCapture(e.pointerId);
      }}
      onPointerMove={(e) => keo.current && onDoi(keo.current.goc + keo.current.dau - (doc ? e.clientX : e.clientY))}
      onPointerUp={() => {
        keo.current = null;
      }}
      onKeyDown={(e) => {
        const d = { ArrowLeft: 24, ArrowUp: 24, ArrowRight: -24, ArrowDown: -24 }[e.key];
        if (d) {
          e.preventDefault();
          onDoi(giaTri + d);
        }
      }}
    >
      <span className="cs-vach-keo-net rounded-full" style={{ width: doc ? 2 : 48, height: doc ? 48 : 2, background: "var(--vien-dam)" }} />
    </div>
  );
}

function Khung({ loai, onLoai, onDong, phong, onPhong, children, nhan }) {
  return (
    <section className="flex flex-col h-full min-h-0 rounded-lg border" style={{ borderColor: "var(--vien)", background: "var(--card)" }} aria-label={nhan}>
      <header className="flex items-center gap-1 px-2 py-1 border-b" style={{ borderColor: "var(--vien)" }}>
        <select value={loai} onChange={(e) => onLoai(e.target.value)} className="cs-bg-chon text-xs font-semibold" aria-label={`Nội dung ${nhan}`}>
          {LOAI_KHUNG.map(([k, ten]) => (
            <option key={k} value={k}>
              {ten}
            </option>
          ))}
        </select>
        <span className="flex-1" />
        {onPhong && (
          <button type="button" onClick={onPhong} className="cs-bg-nut-nho" title={phong ? "Thu lại" : "Phóng to khung"} aria-label={phong ? "Thu lại" : "Phóng to khung"}>
            {phong ? <Minimize2 size={14} /> : <Maximize2 size={14} />}
          </button>
        )}
        <button type="button" onClick={onDong} className="cs-bg-nut-nho" title="Đóng khung" aria-label="Đóng khung">
          <X size={15} />
        </button>
      </header>
      <div className="flex-1 min-h-0 overflow-auto">{children}</div>
    </section>
  );
}

export default function TrangBangGia() {
  const { goi, ds, vuaDoi, trangThai } = useBangGia();
  const [cd, setCd] = useState(MAC_DINH);
  const [tim, setTim] = useState("");
  const [nut, setNut] = useState("");
  const [ma, setMa] = useState("VNINDEX");
  const [phong, setPhong] = useState(null);
  const [keoCuon] = useState(taoKeoCuon);
  const [manNho, setManNho] = useState(null); // khung dang phu man hinh tren dien thoai (khong lay tu cach bo tri da luu)
  const [cao, setCao] = useState(720);
  const goc = useRef(null);
  const daDoc = useRef(false);
  const rong = useSyncExternalStore(DANG_KY_RONG, DOC_RONG, () => true);
  const { danhSach } = useDanhSachTheoDoi();

  useEffect(() => {
    // doc cach bo tri da luu SAU khi gan vao trang (tranh lech HTML may chu / trinh duyet)
    try {
      const luu = JSON.parse(localStorage.getItem(KHOA_LUU) ?? "null");
      if (luu?.nhom && !NHOM.some(([k]) => k === luu.nhom)) luu.nhom = MAC_DINH.nhom; // tab da bo (HNX chuyen sang HOSE)
      // eslint-disable-next-line react-hooks/set-state-in-effect
      if (luu) setCd((c) => ({ ...c, ...luu }));
      else if (window.innerWidth < 768) setCd((c) => ({ ...c, boCot: "gon" }));
    } catch {
      /* khong doc duoc: giu mac dinh */
    }
    daDoc.current = true;
  }, []);
  const doi = useCallback((thayDoi) => {
    setCd((c) => {
      const moi = { ...c, ...(typeof thayDoi === "function" ? thayDoi(c) : thayDoi) };
      if (daDoc.current)
        try {
          localStorage.setItem(KHOA_LUU, JSON.stringify(moi));
        } catch {
          /* bo qua */
        }
      return moi;
    });
  }, []);

  // trang bang gia vua khit phan man hinh con lai (tru thanh duoi tren dien thoai)
  useEffect(() => {
    const doLai = () => {
      const el = goc.current;
      if (!el) return;
      const tren = el.getBoundingClientRect().top + window.scrollY;
      setCao(Math.max(520, window.innerHeight - tren - (window.innerWidth < 768 ? 56 : 0)));
    };
    doLai();
    window.addEventListener("resize", doLai);
    return () => window.removeEventListener("resize", doLai);
  }, []);

  const phanRieng = PHAN_RIENG[cd.nhom] ?? null;
  const chiSoPhien = usePhien("chi-so").du;
  const rieng = usePhien(trangThai === "khoa" ? null : phanRieng, 15_000);

  const dsTheoDoi = useMemo(() => new Set((danhSach ?? []).flatMap((d) => d.ma.map((x) => x.ma))), [danhSach]);
  // tab phai sinh / chung quyen: khung toan canh ben canh van tinh tren ca bang co phieu
  const trongNhom = useMemo(() => locDanhSach(ds, phanRieng ? {} : { nhom: cd.nhom, nganh: cd.nganh, tim, dsTheoDoi }), [ds, phanRieng, cd.nhom, cd.nganh, tim, dsTheoDoi]);
  const dem = useMemo(() => demNut(trongNhom), [trongNhom]);
  const hien = useMemo(() => sapXep(locNhanh(trongNhom, nut), cd.sap), [trongNhom, nut, cd.sap]);
  const dsNganh = useMemo(() => [...new Set(ds.map((r) => r.nganh))].sort((a, b) => (NGANH_NHAN[a] ?? a).localeCompare(NGANH_NHAN[b] ?? b, "vi")), [ds]);
  const dongChon = useMemo(() => ds.find((r) => r.ma === ma) ?? null, [ds, ma]);

  // bam 1 ma: cac khung dang mo doi theo; chua mo khung nao thi mo khung chi tiet ben phai
  const chonMa = useCallback(
    (m) => {
      setMa(m);
      if (!rong) setManNho("chiTiet");
      else doi((c) => (c.phai || c.duoi ? {} : { phai: "chiTiet" }));
    },
    [doi, rong]
  );
  const chonChiSo = useCallback(
    (m) => {
      setMa(m);
      if (!rong) setManNho("bieuDo");
      else doi((c) => (c.phai === "bieuDo" || c.duoi === "bieuDo" ? {} : { phai: "bieuDo" }));
    },
    [doi, rong]
  );
  // bam 1 ma trong khung toan canh: giu nguyen toan canh, chua co khung bieu do / chi tiet nao thi mo them o cho con trong
  const chonTuToanCanh = useCallback(
    (m) => {
      setMa(m);
      if (!rong) setManNho("chiTiet");
      else doi((c) => ([c.phai, c.duoi].some((x) => x === "chiTiet" || x === "bieuDo") ? {} : c.phai ? { duoi: "chiTiet" } : { phai: "chiTiet" }));
    },
    [doi, rong]
  );
  const onSap = useCallback((cot) => doi((c) => ({ sap: c.sap.cot === cot ? { cot, chieu: -c.sap.chieu } : { cot, chieu: cot === "ma" || cot === "nganh" ? 1 : -1 } })), [doi]);

  const noiDungKhung = (loai) => (loai === "bieuDo" ? <KhungBieuDo ma={ma} /> : loai === "toanCanh" ? <KhungToanCanh ds={trongNhom} bang={ds} chiSo={chiSoPhien} ngayBang={goi?.ngay} onChon={chonTuToanCanh} /> : <KhungChiTiet r={dongChon} ma={ma} ngay={goi?.ngay} luc={goi?.luc} />);
  const khung = (vi) => (
    <Khung
      loai={cd[vi]}
      nhan={vi === "phai" ? "khung phải" : "khung dưới"}
      onLoai={(v) => doi({ [vi]: v })}
      onDong={() => {
        setPhong(null);
        doi({ [vi]: null });
      }}
      phong={phong === vi}
      onPhong={() => setPhong((p) => (p === vi ? null : vi))}
    >
      {noiDungKhung(cd[vi])}
    </Khung>
  );
  // khung duoi luon chua lai cho bang it nhat ~9 dong
  const caoDuoi = kepSo(cd.caoDuoi, 180, Math.max(180, cao - 450));
  const batTat = (vi, macDinh) => {
    setPhong(null);
    doi((c) => ({ [vi]: c[vi] ? null : macDinh }));
  };
  const thongBao =
    trangThai === "tai" ? "Đang tải bảng giá…" : trangThai === "khoa" ? "Bảng giá dành cho tài khoản thành viên đã được duyệt." : trangThai === "rong" ? "Chưa có dữ liệu bảng giá. Bảng được cập nhật trong giờ giao dịch, thứ Hai đến thứ Sáu." : trangThai === "loi" && !ds.length ? "Chưa tải được bảng giá, đang thử lại…" : null;

  return (
    <div ref={goc} className="flex flex-col gap-1.5 px-2 pt-2 pb-1 min-w-0" style={{ height: cao }} data-may="trang-bang-gia">
      <h1 className="sr-only">Bảng giá cổ phiếu</h1>
      <TheChiSo chiSo={goi?.chiSo} phien={chiSoPhien} ngayGoi={goi?.ngay} onChon={chonChiSo} />

      <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
        <div className="cs-bg-cum" style={{ maxWidth: "100%", overflowX: "auto" }} role="group" aria-label="Sàn và danh sách">
          {NHOM.map(([k, ten]) => (
            <button key={k} type="button" aria-pressed={cd.nhom === k} onClick={() => doi({ nhom: k })}>
              {ten}
            </button>
          ))}
        </div>
        {!phanRieng && (
        <select value={cd.nganh} onChange={(e) => doi({ nganh: e.target.value })} className="cs-bg-chon text-xs" style={{ width: 118 }} aria-label="Lọc theo ngành">
          <option value="">Mọi ngành</option>
          {dsNganh.map((n) => (
            <option key={n} value={n}>
              {NGANH_NHAN[n] ?? n}
            </option>
          ))}
        </select>
        )}
        {phanRieng !== "phai-sinh" && (
        <label className="cs-bg-tim">
          <Search size={13} aria-hidden="true" />
          <input
            value={tim}
            onChange={(e) => setTim(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && hien[0]) chonMa(hien[0].ma);
              if (e.key === "Escape") setTim("");
            }}
            placeholder={phanRieng ? "Lọc: HPG, FPT" : "Lọc mã: HPG, VNM"}
            aria-label="Lọc mã"
          />
        </label>
        )}
        <span className="flex-1" />
        {!phanRieng && (
        <div className="cs-bg-cum" role="group" aria-label="Góc nhìn">
          {GOC.map(([k, ten]) => (
            <button key={k} type="button" aria-pressed={cd.goc === k} onClick={() => doi({ goc: k })}>
              {ten}
            </button>
          ))}
        </div>
        )}
        {!phanRieng && cd.goc === "bang" && (
          <div className="cs-bg-cum" role="group" aria-label="Số cột">
            {[["day", "Đủ cột"], ["gon", "Gọn"]].map(([k, ten]) => (
              <button key={k} type="button" aria-pressed={cd.boCot === k} onClick={() => doi({ boCot: k })}>
                {ten}
              </button>
            ))}
          </div>
        )}
        <span className="contents lg:hidden">
          <div className="cs-bg-cum">
            <button type="button" onClick={() => setManNho("toanCanh")}>
              Toàn cảnh
            </button>
          </div>
        </span>
        <span className="hidden lg:contents">
          <div className="cs-bg-cum" role="group" aria-label="Chia khung">
            <button type="button" aria-pressed={!!cd.phai} onClick={() => batTat("phai", "bieuDo")} title="Mở / đóng khung bên phải">
              <PanelRight size={14} aria-hidden="true" /> Phải
            </button>
            <button type="button" aria-pressed={!!cd.duoi} onClick={() => batTat("duoi", cd.phai === "toanCanh" ? "chiTiet" : "toanCanh")} title="Mở / đóng khung bên dưới">
              <PanelBottom size={14} aria-hidden="true" /> Dưới
            </button>
          </div>
        </span>
      </div>

      {!phanRieng && (
      <div className="flex items-center gap-1.5 overflow-x-auto text-xs pb-0.5">
        {NUT_NHANH.map((n) => (
          <button key={n.k} type="button" className="cs-bg-loc" aria-pressed={nut === n.k} title={n.moTa} onClick={() => setNut((c) => (c === n.k ? "" : n.k))}>
            <span style={n.mau ? { color: MAU[n.mau] } : undefined}>{n.nhan}</span> <b className="tabular-nums">{dem[n.k] ?? 0}</b>
          </button>
        ))}
        <span className="ml-auto whitespace-nowrap pl-3" style={{ color: MUTED }}>
          {goi ? `${hien.length} mã · KL: cổ phiếu · ${goi.ngay.split("-").reverse().join("/")} ${trongGio(goi.luc)}` : ""}
          {trangThai === "loi" && ds.length ? " · mất kết nối, đang thử lại" : ""}
        </span>
      </div>
      )}

      <div className="relative flex flex-1 min-h-0">
        <div className="flex flex-col flex-1 min-w-0 min-h-0">
          <div {...keoCuon} className="cs-bg-keo flex-1 min-h-0 rounded-lg border overflow-auto select-none" style={{ borderColor: "var(--vien)", background: "var(--card)" }}>
            {phanRieng === "phai-sinh" && trangThai !== "khoa" ? (
              <BangPhaiSinh du={rieng.du} loi={rieng.loi} chon={ma} onChon={chonChiSo} />
            ) : phanRieng === "chung-quyen" && trangThai !== "khoa" ? (
              <BangChungQuyen du={rieng.du} loi={rieng.loi} dsCoSo={ds} tim={tim} chon={ma} onChon={chonMa} />
            ) : thongBao ? (
              <p className="p-4 text-sm" style={{ color: MUTED }}>
                {thongBao}
              </p>
            ) : cd.goc === "nhom" ? (
              <KhungNhom ds={locNhanh(trongNhom, nut)} chon={ma} onChon={chonMa} />
            ) : (
              <>
                <BangGiaBang ds={hien} boCot={cd.boCot} sap={cd.sap} onSap={onSap} chon={ma} onChon={chonMa} vuaDoi={vuaDoi} />
                {!hien.length && (
                  <p className="p-4 text-sm" style={{ color: MUTED }}>
                    {cd.nhom === "theoDoi" && !dsTheoDoi.size ? "Bạn chưa theo dõi mã nào." : "Không có mã nào khớp bộ lọc."}
                  </p>
                )}
              </>
            )}
          </div>
          {rong && cd.duoi && (
            <>
              <VachKeo giaTri={caoDuoi} onDoi={(v) => doi({ caoDuoi: kepSo(v, 180, cao - 390) })} nhan="Đổi chiều cao khung dưới" />
              <div className={phong === "duoi" ? "absolute inset-0 z-20" : "flex-none min-h-0"} style={phong === "duoi" ? undefined : { height: caoDuoi }}>
                {khung("duoi")}
              </div>
            </>
          )}
        </div>
        {rong && cd.phai && (
          <>
            <VachKeo doc giaTri={cd.rongPhai} onDoi={(v) => doi({ rongPhai: kepSo(v, 280, Math.max(320, (goc.current?.clientWidth ?? 1200) - 360)) })} nhan="Đổi chiều rộng khung phải" />
            <div className={phong === "phai" ? "absolute inset-0 z-20" : "flex-none min-h-0"} style={phong === "phai" ? undefined : { width: cd.rongPhai, maxWidth: "65%" }}>
              {khung("phai")}
            </div>
          </>
        )}
      </div>

      {!rong && manNho && (
        <div className="fixed inset-x-0 top-14 bottom-[56px] md:bottom-0 z-40 p-2" style={{ background: "var(--nen)" }}>
          <Khung loai={manNho} nhan="khung đang xem" onLoai={setManNho} onDong={() => setManNho(null)}>
            {noiDungKhung(manNho)}
          </Khung>
        </div>
      )}

      <p className="text-[11px] leading-tight" style={{ color: MUTED }}>
        Nguồn DNSE (thanh khoản, phái sinh, chứng quyền: VNDIRECT), làm mới khoảng 15 giây, có thể trễ. Chỉ để tham khảo, không phải khuyến nghị; không dùng bảng này để đặt lệnh.
      </p>
    </div>
  );
}

"use client";

import { useState, useEffect, useMemo, useCallback, useRef } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ArrowUpDown, ArrowUp, ArrowDown, ChartCandlestick, Lock, Search, SlidersHorizontal, TriangleAlert, X } from "lucide-react";
import NutXuatBang from "@/components/NutXuatBang";
import SignalPill from "@/components/SignalPill";
import ModalTaiKhoan from "@/components/ModalTaiKhoan";
import NutThamGia from "@/components/NutThamGia";
import NutLuuDanhSach from "@/components/NutLuuDanhSach";
import NhanPhuTinHieu, { dsNhanPhu } from "@/components/NhanPhuTinHieu";
import { CAC_COT } from "@/components/cotChung";
import { COT_CHI_BAO_HIEN, THU_TU_COT_CHI_BAO } from "@/components/cotChiBao";
import { COT_CO_BAN, THU_TU_COT_CO_BAN } from "@/components/cotCoBan";
import CotTrai from "@/components/loc/CotTrai";
import DaiNhan from "@/components/loc/DaiNhan";
import ThongKeLoc from "@/components/loc/ThongKeLoc";
import BanDoNhiet from "@/components/BanDoNhiet";
import { useNenGon } from "@/components/useNenGon";
import { useKhoiNgoai } from "@/components/useKhoiNgoai";
import LocPhien from "@/components/loc/LocPhien";
import { LOC_PHIEN, locTheoPhien } from "@/lib/phienNay";
import { LOAI, MAU_NOI_BAT, SO_DIEU_KIEN_TOI_DA, TEN_KHUNG, laBang, hienKetQua, tenCot, chieuSapXep, taoTuMau, taoDKKyThuat, trungMau } from "@/lib/locKyThuat";
import { danhGiaMotDong, dinhNghiaTuMau, sapXepDong, docDangLoc, ghiDangLoc, ghiNho, KHOA_DANG_LOC, KHOA_CHON_BIEU_DO, KHOA_TAB_BIEU_DO } from "@/lib/boLocBieuDo";
import KhungBoLocCuaToi from "@/components/KhungBoLocCuaToi";
import { laMaTheoDoi, LOC_MAC_DINH } from "@/lib/boLocLuuThuan";
import { locTheoChiBao, cotChoBoLoc, taoBoLocChiBao } from "@/lib/boLocChiBao";
import { kiemTraDuLieuCu } from "@/lib/phienGiaoDich";
import { coCanhBaoBanBot } from "@/lib/ghiChuTuDong";
import { layNguoiDungTrinhDuyet } from "@/lib/nguoiDungTrinhDuyet";
import { moCot } from "@/lib/goiCot";
import {
  NGANH_NHAN,
  LOC_TRONG,
  NHAN_UU_TIEN,
  docLocChungTuUrl,
  locChung,
  coLocChung,
  DS_NGANH,
  OSelect,
  useCotHienThi,
  ChonCotHienThi,
  useLuaChonLuu,
} from "@/components/boLocChung";
import { fmt, pct, soAn, fmtTy, chamTPCaoNhat, datChuanUuTien, laDangGiu, lyDoChuaCoDiemMua, phanLoaiXuHuong } from "@/components/dungChung";

const VIEN = "var(--vien)";
const NEN_CARD = "var(--card)";
const MUTED = "var(--mo)";
const XANH = "var(--xanh)";
const DO = "var(--do)";
const PRIMARY = "#6C5CE7";
const TIM_CHU = "var(--tim-chu)";

// Bo loc "MA THEO DOI" gom 2 nhom: (1) da DAT DIEM MUA nhung dang doi phien sau (laChoPhienSau) va
// (2) chi ma sap cham moc tinh diem +: ma chua co lenh, gia
// dang cach 1 moc (may / duong can bang dai han) khong qua bienMoc % ma VUOT QUA thi duoc cong
// diem va du diem MUA (xem sapChamMoc trong dungChung.js). Du lieu moc chi co
// sau khi Explore lai voi AFL moi - TRUOC DO tam dung cach cu: ma TRUNG LAP co
// diem nam sat duoi nguong MUA (trong BIEN_DO_GAN_MUA diem).
const CAC_BIEN_MOC = [1, 2, 3, 5];
const COT_THEO_DOI = ["moc_tiep_theo", "diem_neu_vuot"];

// Cot ma + tin hieu co logic rieng (nut Tham gia, khoa Tin hieu khi chua dang
// nhap) nen dinh nghia tai day; cac cot chi so con lai lay tu cotChung.js.
const COT_RIENG = {
  ma: {
    nhan: "Mã",
    canPhai: false,
    lay: (r) => r.ma,
    hien: (row, ctx) => (
      <div className={ctx.gon ? "flex items-center gap-2 min-w-0" : "flex flex-col min-w-0"}>
        <div className="flex items-center gap-1.5">
          {/* bang may tinh: o ma co dinh 56px (ma + canh bao) de nut theo doi va ten luon thang cot */}
          <span className={ctx.gon ? "flex items-center justify-between w-[56px] shrink-0" : "flex items-center gap-1.5"}>
            <Link href={`/ma/${row.ma}`} className="hover:underline" style={{ fontFamily: "var(--font-chu)", fontWeight: 700 }}>
              {row.ma}
            </Link>
            {row.mat_than && (
              <span title="Cảnh báo Mắt Thần: rủi ro đảo chiều">
                <TriangleAlert size={12} color={DO} aria-label="Cảnh báo Mắt Thần" />
              </span>
            )}
          </span>
          <span className={ctx.gon ? "inline-flex w-[46px] shrink-0 [&>button]:w-11 [&>button]:justify-center" : "inline-flex"}>
            <NutThamGia
              ma={row.ma}
              soNguoiThamGia={ctx.banDoThamGia[row.ma]?.soNguoiThamGia ?? 0}
              daThamGia={ctx.banDoThamGia[row.ma]?.daThamGia ?? false}
              coDangNhap={!!ctx.nguoiDung}
              moChuaDangNhap={ctx.moModalTK}
              onDoiTrangThai={ctx.doiTrangThaiThamGia}
            />
          </span>
        </div>
        {row.ten_ngan && (
          <span className={ctx.gon ? "hidden min-[1700px]:block w-[150px] truncate text-[11px] font-normal" : "block max-w-[170px] truncate text-[11px] font-normal leading-tight mt-0.5"} style={{ color: MUTED, fontFamily: "var(--font-chu)" }} title={row.ten_cong_ty}>
            {row.ten_ngan}
          </span>
        )}
      </div>
    ),
  },
  tin: {
    nhan: "Tín hiệu",
    canPhai: false,
    lay: (r) => r.tin,
    // 1 nhan tin hieu + 1 nhan phu quan trong nhat (+n, re chuot xem du) - truoc day xep chong toi 7 nhan co bieu tuong.
    hien: (row, ctx) =>
      ctx.nguoiDung ? (
        <div className={ctx.gon ? "flex items-center gap-2" : "flex flex-col items-end gap-1"}>
          <span className={ctx.gon ? "inline-flex w-[86px] shrink-0" : "inline-flex"}>
            <SignalPill tin={row.tin} banTheoDoiTu={row.ban_theo_doi ? row.ban_theo_doi_tu : null} webGiu={Array.isArray(row.lenh_web) && row.lenh_web.length > 0} muaTheoDoiTu={row.mua_theo_doi_tu ?? null} daChotMua={row.da_chot_mua === true} />
          </span>
          {/* tp_da_cham cua ma KHONG con giu chi la lich su lan mua gan nhat - khong hien. */}
          <span className={ctx.gon ? (ctx.tinGon ? "hidden" : "block w-[170px] truncate") : "contents"}>
            <NhanPhuTinHieu ds={dsNhanPhu(row, { tp: laDangGiu(row) ? chamTPCaoNhat(row) : null })} />
          </span>
        </div>
      ) : (
        <button type="button" onClick={ctx.moModalTK} className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-bold" style={{ background: "var(--phu)", color: MUTED }} title="Đăng ký/Đăng nhập để xem tín hiệu">
          <Lock size={10} />
          <span style={{ filter: "blur(3px)" }}>MUA</span>
        </button>
      ),
  },
};

const COT = { ...CAC_COT, ...COT_RIENG, ...COT_CHI_BAO_HIEN, ...COT_CO_BAN };

// O ket qua cua 1 dieu kien ky thuat: loai "duong" = gia tri duong + % gia cach duong; loai khac = gia tri chi bao.
function OKetQua({ d, kq }) {
  const h = hienKetQua(d, kq);
  return (
    <span className="inline-flex items-baseline justify-end gap-1.5 whitespace-nowrap">
      <span>{h.chinh}</span>
      {h.phu && (
        <span className="text-[11px] font-semibold" style={{ color: h.phu.startsWith("+") ? XANH : h.phu.startsWith("−") ? DO : MUTED }}>
          {h.phu}
        </span>
      )}
    </span>
  );
}

// Thu tu cot tren bang (moi goc nhin chi lay 1 phan, theo dung thu tu nay).
const THU_TU_COT = [
  "ma",
  "san",
  "von_hoa",
  "nganh",
  "gia",
  "doi",
  "von_hoa_ty",
  "free_float",
  "von_hoa_tu_do_ty",
  ...THU_TU_COT_CO_BAN,
  "diem",
  "diem_rank",
  "diem_confidence",
  "moc_tiep_theo",
  "diem_neu_vuot",
  "trend",
  "dt",
  "mom",
  "adx",
  "rs_vni",
  "rs_vni_60",
  "vi_tri_120",
  "diem_chat_luong",
  "tang_lenh",
  "sanyaku",
  "breadth_nganh",
  "khoi_luong_tb20",
  "gtgd_tb20",
  "uu_tien",
  "gia_mua",
  "ngay_mua",
  "so_phien_giu",
  "lai_lo_pct",
  "gia_kich_hoat",
  "vung_mua",
  "vung_sl",
  "vung_tp",
  "stop_loss",
  "tp1",
  "tp2",
  "tp3",
  "chot_loi",
  "kijun",
  "gg_top",
  "gg_bot",
  "dinh_52t",
  ...THU_TU_COT_CHI_BAO,
  "tin",
];
const MAC_DINH = ["san", "von_hoa", "von_hoa_ty", "free_float", "nganh", "gia", "doi", "diem", "trend", "adx", "rs_vni", "khoi_luong_tb20", "gtgd_tb20"];
const DS_KHOA_CHON = THU_TU_COT.filter((k) => k !== "ma" && k !== "tin");

// GOC NHIN (04/11/2026, theo cac tab Overview / Performance / Technical cua TradingView, Finviz): moi goc nhin 1 bo cot vua du. "Tuỳ chọn" = cac cot nguoi dung tu tick (Cot hien thi).
const GOC_NHIN = [
  { khoa: "tongQuan", nhan: "Tổng quan", cot: ["nganh", "gia", "doi", "diem", "trend", "rs_vni", "gtgd_tb20"] },
  { khoa: "kyThuat", nhan: "Kỹ thuật", cot: ["gia", "doi", "diem", "trend", "mom", "dt", "adx", "rs_vni", "rs_vni_60", "vi_tri_120", "diem_chat_luong", "tang_lenh", "breadth_nganh"] },
  { khoa: "coBan", nhan: "Cơ bản", cot: ["nganh", "gia", "doi", "von_hoa_ty", "cb_pe", "cb_pb", "cb_roe", "cb_ln_4q", "cb_ln_quy", "cb_cotuc", "cb_f", "cb_z2", "cb_360"] },
  { khoa: "thanhKhoan", nhan: "Thanh khoản", cot: ["san", "von_hoa", "von_hoa_ty", "free_float", "gia", "doi", "khoi_luong_tb20", "gtgd_tb20", "uu_tien"] },
  { khoa: "viThe", nhan: "Vị thế", thanhVien: true, cot: ["gia", "doi", "ngay_mua", "gia_mua", "lai_lo_pct", "so_phien_giu", "vung_mua", "vung_sl", "vung_tp", "chot_loi"] },
  { khoa: "mocGia", nhan: "Mốc giá", cot: ["gia", "doi", "kijun", "gg_bot", "gg_top", "dinh_52t", "tp1", "tp2", "tp3"] },
  { khoa: "tuyChon", nhan: "Tuỳ chọn", cot: null },
];
const KHOA_GOC_NHIN = GOC_NHIN.map((g) => g.khoa);

// Sap xep tren dien thoai (khong co tieu de cot de bam)
const SAP_XEP_DT = [
  ["diem", "Điểm cao nhất"],
  ["doi", "Tăng mạnh nhất hôm nay"],
  ["gtgd_tb20", "Thanh khoản lớn nhất"],
  ["rs_vni", "Mạnh hơn VN-Index (20 phiên)"],
  ["von_hoa_ty", "Vốn hoá lớn nhất"],
  ["ma", "Mã A → Z"],
];

// Ve 60 dong dau, cuon toi gan cuoi (hoac bam "Hien them") thi ve them 80 dong.
const SO_DONG_DAU = 60;
const SO_DONG_THEM = 80;
// Cot lo ra ma nao DANG GIU (gia mua/lai lo/stop-loss/TP chi co gia tri voi ma dang MUA/NAM GIU) - chi hien khi da dang nhap, neu khong khach chua dang ky
// se suy ra duoc cot Tin hieu dang bi lam mo.
const COT_CAN_DANG_NHAP = new Set(["gia_mua", "ngay_mua", "so_phien_giu", "lai_lo_pct", "gia_kich_hoat", "vung_mua", "vung_sl", "vung_tp", "stop_loss", "tp1", "tp2", "tp3", "chot_loi"]);

// Cac khoa loc thuoc "Bo loc nhanh" (bam nut nhanh nay thi bo cac nut nhanh khac, giu nguyen o tim / san / von hoa / nganh).
const xoaNhanh = (l) => ({ ...l, tin: "", xuHuong: "", chiGanDiemMua: false, chiDuDiemChuaMua: false, chiMatThan: false, chiChotLoi: false, chiBanBot: false, chiUuTien: false });

export default function BangBoLoc({ duLieu: duLieuTho = null, duLieuGon = null, chiBaoLuc = null, chanBang = null }) {
  // Trang gui dang cot (lib/goiCot.js) de nhe; mo lai thanh mang doi tuong 1 lan.
  const duLieu = useMemo(() => duLieuTho ?? moCot(duLieuGon), [duLieuTho, duLieuGon]);
  const searchParams = useSearchParams();
  const [sapXep, setSapXep] = useState({ khoa: "diem", chieu: "desc" });
  // Doc bo loc ban dau tu URL - chi doc 1 LAN luc khoi tao state, sau do nguoi
  // dung tu do chinh sua tren giao dien.
  const [loc, datLoc] = useState(() => ({
    ...docLocChungTuUrl(searchParams),
    tin: searchParams.get("tin") || "",
    chiGanDiemMua: searchParams.get("gandiemmua") === "1",
    chiDuDiemChuaMua: searchParams.get("duDiemChuaMua") === "1",
    bienMoc: 3,
  }));
  const cotHienThi = useCotHienThi("cs_cot_boloc_v1", DS_KHOA_CHON, MAC_DINH);
  const [gocNhin, datGocNhin] = useLuaChonLuu("cs_goc_nhin_boloc", "tongQuan", KHOA_GOC_NHIN, searchParams.get("goc"));
  // Bo loc chi bao ky thuat (RSI, MACD, MA...) - khung rieng, moi bo loc: { id, chiBao, dieuKien, tu, den } (xem lib/boLocChiBao.js).
  const [locChiBao, datLocChiBao] = useState([]);
  // Dieu kien ky thuat chinh duoc thong so + khung Ngay / Tuan / Thang (lib/locKyThuat.js), tinh tren nen gon tai ve khi can.
  const [locKT, datLocKT] = useState([]);
  // Loc nhanh theo dien bien phien (tang / giam / tran / san / KL dot bien / khoi ngoai). De RIENG, khong luu vao bo loc ca nhan.
  const [phien, datPhien] = useState(null);
  // Cot "Tin hieu" (MUA/BAN/NAM GIU/TRUNG LAP) bi lam mo cho khach CHUA dang
  // ky/dang nhap - de mac dinh la CHUA dang nhap (an toan hon, tranh nhap
  // nhoang lo tin hieu that truoc khi fetch xong).
  const [nguoiDung, setNguoiDung] = useState(null);
  const [moModalTK, setMoModalTK] = useState(false);
  // BO CUC TOAN MAN HINH: cach xem ket qua, tab cot trai, ngan keo (man hep), dieu kien dang mo hop sua
  const [xem, setXem] = useState("ketqua");
  const [tabTrai, setTabTrai] = useState("khamPha");
  const [moNgan, setMoNgan] = useState(false);
  const [suaId, setSuaId] = useState(null);
  const [caoNhiet, setCaoNhiet] = useState(520);
  // khung bo loc cao vua khit man hinh: do vi tri that cua khung (thanh dau + thanh tab co the doi chieu cao)
  const khungRef = useCallback((el) => {
    if (!el) return;
    const dat = () => el.style.setProperty("--cao-loc", `calc(100dvh - ${Math.round(el.getBoundingClientRect().top + window.scrollY)}px)`);
    dat();
    window.addEventListener("resize", dat);
    return () => window.removeEventListener("resize", dat);
  }, []);
  // Ban do "Tham gia" - {ma: {daThamGia, soNguoiThamGia}}, nap 1 lan cho ca bang (tranh goi API rieng tung dong).
  const [banDoThamGia, setBanDoThamGia] = useState({});

  useEffect(() => {
    // Tai khoan CHUA duoc admin duyet (da_duyet=false) coi nhu chua dang nhap o day - khong mo
    // khoa cot vi the (giong nguoi chua dang ky), du van dang nhap duoc binh thuong o noi khac.
    layNguoiDungTrinhDuyet().then((nd) => setNguoiDung(nd?.da_duyet ? nd : null));
    fetch("/api/tham-gia")
      .then((r) => r.json())
      .then((d) => {
        const maCuaToi = new Set(d.maCuaToi || []);
        const ban = {};
        for (const [ma, dem] of Object.entries(d.demTatCa || {})) {
          ban[ma] = { soNguoiThamGia: dem, daThamGia: maCuaToi.has(ma) };
        }
        for (const ma of maCuaToi) {
          if (!ban[ma]) ban[ma] = { soNguoiThamGia: 0, daThamGia: true };
        }
        setBanDoThamGia(ban);
      })
      .catch(() => {});
  }, []);

  function doiTrangThaiThamGia(ma, trangThaiMoi) {
    setBanDoThamGia((cu) => ({ ...cu, [ma]: trangThaiMoi }));
  }

  // Chua co du lieu moc (chua Explore lai voi AFL moi) -> bo loc theo doi dung cach cu.
  const coDuLieuMoc = useMemo(() => duLieu.some((r) => r.moc_cach_pct != null), [duLieu]);

  // BO LOC NHANH: dem tren tap da qua cac o tim / san / von hoa / nganh (khong tinh cac nut nhanh khac).
  const coSoNhanh = useMemo(() => locChung(duLieu, xoaNhanh(loc)), [duLieu, loc]);
  const locNhanh = useMemo(() => {
    const dem = (f) => coSoNhanh.filter(f).length;
    const khongNhanh = !(loc.tin || loc.xuHuong || loc.chiGanDiemMua || loc.chiDuDiemChuaMua || loc.chiMatThan || loc.chiChotLoi || loc.chiBanBot || loc.chiUuTien);
    return [
      { khoa: "tatca", nhan: "Tất cả", dem: coSoNhanh.length, dang: khongNhanh, ap: (l) => xoaNhanh(l) },
      { khoa: "mua", nhan: "Tín hiệu MUA", thanhVien: true, dem: dem((r) => r.tin === "MUA"), dang: loc.tin === "MUA", ap: (l) => ({ ...xoaNhanh(l), tin: "MUA" }), moTa: "Mã vừa có tín hiệu MUA trong phiên" },
      { khoa: "giu", nhan: "Đang nắm giữ", thanhVien: true, dem: dem((r) => r.tin === "NAM GIU"), dang: loc.tin === "NAM GIU", ap: (l) => ({ ...xoaNhanh(l), tin: "NAM GIU" }) },
      {
        khoa: "sapMua",
        nhan: "Sắp có điểm mua",
        thanhVien: true, // can cot tin (khach chi nhan du lieu da lam sach -> luon 0)
        dem: dem((r) => laMaTheoDoi(r, coDuLieuMoc, loc.bienMoc)),
        dang: loc.chiGanDiemMua,
        ap: (l) => ({ ...xoaNhanh(l), chiGanDiemMua: true }),
        sapXep: coDuLieuMoc ? { khoa: "moc_tiep_theo", chieu: "asc" } : null,
        moTa: "Mã chưa có lệnh và (1) đã đạt điểm MUA nhưng đang đợi phiên sau xác nhận khối lượng, hoặc (2) giá đang sát một mốc (mây / đường cân bằng dài hạn) mà vượt qua thì được cộng điểm và đủ điểm MUA",
      },
      {
        khoa: "duDiem",
        nhan: "Đủ điểm, chưa mua",
        thanhVien: true,
        dem: dem((r) => lyDoChuaCoDiemMua(r)),
        dang: loc.chiDuDiemChuaMua,
        ap: (l) => ({ ...xoaNhanh(l), chiDuDiemChuaMua: true }),
        sapXep: { khoa: "diem", chieu: "desc" },
        moTa: "Điểm hợp lưu đã đạt ngưỡng mua nhưng hệ thống chưa báo MUA. Mở trang mã để xem lý do (chờ khối lượng, thanh khoản, ADX, đợt đã báo...).",
      },
      { khoa: "tang", nhan: "Xu hướng tăng", dem: dem((r) => phanLoaiXuHuong(r) === "xanh"), dang: loc.xuHuong === "xanh", ap: (l) => ({ ...xoaNhanh(l), xuHuong: "xanh" }) },
      { khoa: "uuTien", nhan: "Thanh khoản tốt", dem: dem(datChuanUuTien), dang: loc.chiUuTien, ap: (l) => ({ ...xoaNhanh(l), chiUuTien: true }), moTa: NHAN_UU_TIEN },
      { khoa: "chotLoi", nhan: "Đã chạm chốt lời", thanhVien: true, dem: dem((r) => laDangGiu(r) && chamTPCaoNhat(r)), dang: loc.chiChotLoi, ap: (l) => ({ ...xoaNhanh(l), chiChotLoi: true }) },
      { khoa: "banBot", nhan: "Cảnh báo bán bớt", thanhVien: true, dem: dem(coCanhBaoBanBot), dang: loc.chiBanBot, ap: (l) => ({ ...xoaNhanh(l), chiBanBot: true }) },
      { khoa: "matThan", nhan: "Cảnh báo Mắt Thần", dem: dem((r) => r.mat_than), dang: loc.chiMatThan, ap: (l) => ({ ...xoaNhanh(l), chiMatThan: true }), moTa: "Rủi ro đảo chiều: giá tạo đỉnh trên mây rồi hồi vào mây mà không bật lại" },
    ].map((m) => ({ ...m, biKhoa: m.thanhVien && !nguoiDung }));
  }, [coSoNhanh, loc, coDuLieuMoc, nguoiDung]);

  function chonNhanh(m) {
    if (m.biKhoa) {
      setMoModalTK(true);
      return;
    }
    setMoNgan(false);
    datLoc((cu) => (m.dang && m.khoa !== "tatca" ? xoaNhanh(cu) : m.ap(cu)));
    if (m.sapXep && !m.dang) setSapXep(m.sapXep);
  }

  const dsMa = useMemo(() => duLieu.map((r) => r.ma), [duLieu]);
  const locKTBat = useMemo(() => locKT.filter((d) => !d.tat), [locKT]);
  const nenGon = useNenGon(locKTBat.filter((d) => !laBang(d)).map((d) => d.khung), dsMa);
  const khoiNgoai = useKhoiNgoai(); // nhe (vai chuc KB, cache CDN 15 phut): tai san de dem mau "khoi ngoai"
  // 1 dong + 1 dieu kien -> ket qua; undefined = so lieu can chua tai xong
  const danhGiaDong = useCallback(
    (r, d) => danhGiaMotDong(r, d, { layNen: nenGon.lay, khoiNgoai: khoiNgoai.ma }),
    [nenGon, khoiNgoai.ma]
  );
  // So ma khop cua tung mau noi bat. Chi dem khi du so lieu: mau can nen gia thi cho khung do tai xong (khong tu tai san vi nang).
  const demMau = useMemo(() => {
    const coCoBan = duLieu.some((r) => r.cb_co);
    const kq = {};
    for (const mau of MAU_NOI_BAT) {
      const ds = taoTuMau(mau);
      if (ds.some((d) => (LOAI[d.loai].canCoBan && !coCoBan) || (LOAI[d.loai].canKhoiNgoai && !khoiNgoai.ma) || (!laBang(d) && !nenGon.daTai(d.khung, dsMa)))) continue;
      kq[mau.k] = duLieu.filter((r) => ds.every((d) => danhGiaDong(r, d)?.khop)).length;
    }
    return kq;
  }, [duLieu, dsMa, nenGon, khoiNgoai.ma, danhGiaDong]);
  // Ket qua tung dieu kien cho tung ma (ma chua tai xong nen thi chua co) + so ma khop / thieu lich su de hien tren the.
  const { ketQuaKT, soKhopKT } = useMemo(() => {
    const ket = {};
    const dem = {};
    for (const d of locKTBat) {
      const m = new Map();
      const c = { khop: 0, thieu: 0, thieuDuong: 0 };
      for (const r of duLieu) {
        const kq = danhGiaDong(r, d);
        if (!kq) continue;
        m.set(r.ma, kq);
        if (kq.thieu) c.thieu++;
        else if (kq.khop) {
          c.khop++;
          if (kq.thieuDuong) c.thieuDuong++;
        }
      }
      ket[d.id] = m;
      dem[d.id] = c;
    }
    return { ketQuaKT: ket, soKhopKT: dem };
  }, [locKTBat, duLieu, danhGiaDong]);

  const phienMoi = useMemo(() => duLieu.reduce((m, r) => (r.cb_ngay > m ? r.cb_ngay : m), ""), [duLieu]);
  const nnCuaMa = useCallback((ma) => khoiNgoai.ma?.[ma]?.[0] ?? null, [khoiNgoai.ma]);

  // Moi dieu kien dang bat them 1 cot ket qua (sap xep duoc: "gan duong nhat" len dau).
  const cot = useMemo(
    () => ({
      ...COT,
      nn_phien: {
        nhan: "Khối ngoại ròng (tỷ)",
        canPhai: true,
        lay: (r) => nnCuaMa(r.ma),
        hien: (r) => {
          const v = nnCuaMa(r.ma);
          return v == null ? "—" : <span style={{ color: v > 0 ? XANH : v < 0 ? DO : MUTED }}>{`${v > 0 ? "+" : ""}${fmt(v)}`}</span>;
        },
      },
      ...Object.fromEntries(
        locKTBat.map((d) => [
          `kt_${d.id}`,
          {
            nhan: tenCot(d),
            canPhai: true,
            lay: (r) => ketQuaKT[d.id]?.get(r.ma)?.sapXep ?? null,
            xuat: (r) => {
              const h = hienKetQua(d, ketQuaKT[d.id]?.get(r.ma));
              return h.phu ? `${h.chinh} (${h.phu})` : h.chinh;
            },
            hien: (r) => <OKetQua d={d} kq={ketQuaKT[d.id]?.get(r.ma)} />,
          },
        ])
      ),
    }),
    [locKTBat, ketQuaKT, nnCuaMa]
  );
  // Cot dang sap xep khong con (vua bo / tat dieu kien) thi quay ve sap theo diem.
  const sapXepDung = cot[sapXep.khoa] ? sapXep : { khoa: "diem", chieu: "desc" };

  // Bam mau noi bat: THAY toan bo dieu kien bang bo cua mau, sap theo dieu kien dau tien; bam lai mau dang chon thi bo.
  function chonMau(mau, dangChon) {
    setMoNgan(false);
    setSuaId(null);
    datLocChiBao([]);
    if (dangChon) {
      datLocKT([]);
      return;
    }
    // mau co ban: von hoa lon len dau (sap theo P/E thap nhat thi toan ma nho, lai dot bien) - xem dinhNghiaTuMau
    const dn = dinhNghiaTuMau(mau);
    datLocKT(dn.locKyThuat);
    setSapXep(dn.sapXep);
  }

  const daLocTruocPhien = useMemo(() => {
    let ds = locChung(duLieu, loc);
    if (loc.tin && nguoiDung) ds = ds.filter((r) => r.tin === loc.tin);
    if (loc.chiGanDiemMua) ds = ds.filter((r) => laMaTheoDoi(r, coDuLieuMoc, loc.bienMoc));
    if (loc.chiDuDiemChuaMua) ds = ds.filter((r) => lyDoChuaCoDiemMua(r));
    ds = locTheoChiBao(ds, locChiBao);
    if (locKTBat.length) ds = ds.filter((r) => locKTBat.every((d) => ketQuaKT[d.id]?.get(r.ma)?.khop));

    const lay = cot[sapXepDung.khoa]?.lay;
    return lay ? sapXepDong(ds, lay, sapXepDung.chieu) : ds;
  }, [duLieu, loc, sapXepDung.khoa, sapXepDung.chieu, nguoiDung, coDuLieuMoc, locChiBao, locKTBat, ketQuaKT, cot]);

  const daLoc = useMemo(() => locTheoPhien(daLocTruocPhien, phien, nnCuaMa, phienMoi), [daLocTruocPhien, phien, nnCuaMa, phienMoi]);
  // So tren moi nut: dem sau cac bo loc khac. null = chua co so lieu (khoi ngoai dang tai / dau phien chua du phong duoc KL).
  const demPhien = useMemo(() => {
    const coDuKien = daLocTruocPhien.some((r) => r.kl_du_kien != null);
    return Object.fromEntries(
      LOC_PHIEN.map((m) => [m.k, (m.canNN && !khoiNgoai.ma) || (m.k === "kl" && !coDuKien) ? null : locTheoPhien(daLocTruocPhien, m.k, nnCuaMa, phienMoi).length])
    );
  }, [daLocTruocPhien, khoiNgoai.ma, nnCuaMa, phienMoi]);
  const nnRong = khoiNgoai.ma && daLoc.length ? daLoc.reduce((t, r) => t + (nnCuaMa(r.ma) ?? 0), 0) : null;
  const ddmm = (d) => (d ? d.split("-").reverse().slice(0, 2).join("/") : null);
  function chonPhien(k) {
    datPhien(k);
    const theo = { tang: ["doi", "desc"], giam: ["doi", "asc"], tran: ["doi", "desc"], san: ["doi", "asc"], kl: ["kl_du_kien", "desc"], nnMua: ["nn_phien", "desc"], nnBan: ["nn_phien", "asc"] }[k];
    if (theo) setSapXep({ khoa: theo[0], chieu: theo[1] });
    else if (sapXep.khoa === "nn_phien" || sapXep.khoa === "kl_du_kien") setSapXep({ khoa: "diem", chieu: "desc" });
  }

  // VE DAN: bang ~390 dong x hon chuc cot = gan 30.000 phan tu DOM, nang tren dien thoai. So dong duoc ghi gan voi bo loc + sap xep hien tai: doi bo loc / sap xep thi
  // quay ve 60 dong dau. Khoa theo bo loc + sap xep (KHONG theo danh tinh mang `daLoc`): du lieu duoc lam moi moi 60 giay nhung so dong da ve va vi tri cuon KHONG bi dat lai.
  const khoaLoc = JSON.stringify([loc, sapXep, locChiBao, locKT, phien, !!nguoiDung]);
  const [veDan, setVeDan] = useState({ khoa: null, n: SO_DONG_DAU });
  const soDong = veDan.khoa === khoaLoc ? veDan.n : SO_DONG_DAU;
  const veThem = useCallback(() => setVeDan({ khoa: khoaLoc, n: soDong + SO_DONG_THEM }), [khoaLoc, soDong]);
  const canCuoiRef = useCallback(
    (el) => {
      if (!el || typeof IntersectionObserver === "undefined") return;
      const io = new IntersectionObserver((es) => es[0]?.isIntersecting && veThem(), { rootMargin: "600px" });
      io.observe(el);
      return () => io.disconnect();
    },
    [veThem]
  );

  function doiSapXep(khoa) {
    if (!cot[khoa]?.lay) return;
    // Sap xep theo Tin hieu se lo thu tu MUA/BAN - yeu cau dang nhap.
    if (khoa === "tin" && !nguoiDung) {
      setMoModalTK(true);
      return;
    }
    setSapXep((s) => (s.khoa === khoa ? { khoa, chieu: s.chieu === "desc" ? "asc" : "desc" } : { khoa, chieu: khoa === "ma" || khoa.startsWith("kt_") ? "asc" : "desc" }));
  }

  // Ap dung 1 bo loc da luu (components/KhungBoLocCuaToi.js): dat lai o loc, bo loc chi bao (cap id moi tranh trung voi bo loc them tay) va thu tu sap xep.
  const apBoLocLuu = useCallback((dn) => {
    datPhien(null);
    datLoc({ ...LOC_TRONG, ...LOC_MAC_DINH, ...(dn?.loc ?? {}) });
    const t = Date.now();
    datLocChiBao((dn?.locChiBao ?? []).map((l, i) => ({ ...l, id: `luu${t}_${i}` })));
    const kt = (dn?.locKyThuat ?? []).map((l, i) => ({ ...l, id: `luuKT${t}_${i}` }));
    datLocKT(kt);
    // bo loc da luu sap theo cot ky thuat: doi sang id moi
    const iKT = (dn?.locKyThuat ?? []).findIndex((l) => `kt_${l.id}` === dn?.sapXep?.khoa);
    if (iKT >= 0) {
      setSapXep({ khoa: `kt_${kt[iKT].id}`, chieu: dn.sapXep.chieu });
      return;
    }
    if (dn?.sapXep?.khoa) setSapXep(dn.sapXep);
  }, []);

  function xoaBoLoc() {
    datLoc({ ...LOC_TRONG, tin: "", chiGanDiemMua: false, chiDuDiemChuaMua: false, bienMoc: 3 });
    datLocChiBao([]);
    datLocKT([]);
    datPhien(null);
    setSuaId(null);
  }

  // ---------- thao tac tren dieu kien ----------
  function themDK(loai) {
    const m = taoDKKyThuat(loai);
    if (!m) return;
    datLocKT((cu) => [...cu, m]);
    setMoNgan(false);
    setSuaId(m.id);
  }
  function themCoSan(khoaMau) {
    const m = taoBoLocChiBao(khoaMau);
    if (!m) return;
    datLocChiBao((cu) => [...cu, m]);
    setMoNgan(false);
    setSuaId(m.id);
  }
  const boKT = (id) => {
    datLocKT((cu) => cu.filter((d) => d.id !== id));
    setSuaId((s) => (s === id ? null : s));
  };
  const boCoSan = (id) => {
    datLocChiBao((cu) => cu.filter((l) => l.id !== id));
    setSuaId((s) => (s === id ? null : s));
  };
  const suaDK = useCallback((id) => {
    setSuaId(id);
    if (id) setMoNgan(false);
  }, []);
  function moThemDieuKien() {
    setTabTrai("tuyChinh");
    setMoNgan(true);
    if (window.innerWidth >= 1280) setTimeout(() => document.querySelector('input[aria-label="Tìm điều kiện"]')?.focus(), 60);
  }
  const datPhamVi = (khoaLocPV, v) => datLoc((cu) => ({ ...cu, [khoaLocPV]: v }));

  const coBoLoc = coLocChung(loc) || loc.tin || loc.chiGanDiemMua || loc.chiDuDiemChuaMua || locChiBao.length > 0 || locKT.length > 0;
  const duocXemCot = (k) => !!nguoiDung || !COT_CAN_DANG_NHAP.has(k);
  const dsKhoaChon = DS_KHOA_CHON.filter(duocXemCot);
  const dsGocNhin = GOC_NHIN.filter((g) => !g.thanhVien || nguoiDung);
  const gocHienTai = dsGocNhin.find((g) => g.khoa === gocNhin) ?? dsGocNhin[0];
  const cotGoc = gocHienTai.cot ? new Set(gocHienTai.cot) : cotHienThi.dangChon;
  // Dang loc "ma theo doi" thi tu hien 2 cot moc can vuot + diem neu vuot; dang loc theo chi bao nao thi tu hien cot cua chi bao do.
  const hienCotTheoDoi = loc.chiGanDiemMua && coDuLieuMoc;
  const cotTuHien = cotChoBoLoc(locChiBao);
  const dsCot = THU_TU_COT.filter((k) => COT[k] && (k === "ma" || k === "tin" || ((cotGoc.has(k) || cotTuHien.includes(k) || (hienCotTheoDoi && COT_THEO_DOI.includes(k))) && duocXemCot(k))));
  // cot ket qua dieu kien ky thuat dat ngay sau cot gia / % thay doi de khong phai cuon ngang moi thay
  // von hoa / thanh khoan da co cot san: hien cot do, khong them cot trung (tru khi dang sap theo dieu kien do)
  const daCoCot = (d) => dsCot.includes(LOAI[d.loai].truong);
  const cotKT = locKTBat.filter((d) => !daCoCot(d) && (!LOAI[d.loai].anCot || sapXepDung.khoa === `kt_${d.id}`)).map((d) => `kt_${d.id}`);
  const cotSan = locKTBat.filter((d) => LOAI[d.loai].anCot && !cotKT.includes(`kt_${d.id}`)).map((d) => LOAI[d.loai].truong);
  if (locKTBat.length && sapXepDung.khoa === "von_hoa_ty") cotSan.push("von_hoa_ty");
  const chen = [...cotKT, ...[...new Set(cotSan)].filter((k) => COT[k])];
  // dang loc theo phien thi hien them cot so lieu tuong ung
  const cotPhien = phien === "kl" ? "kl_du_kien" : phien?.startsWith("nn") ? "nn_phien" : null;
  if (cotPhien && !chen.includes(cotPhien)) chen.push(cotPhien);
  if (chen.length) {
    const conLai = dsCot.filter((k) => !chen.includes(k));
    conLai.splice(Math.max(conLai.indexOf("doi"), conLai.indexOf("gia"), 0) + 1, 0, ...chen);
    dsCot.splice(0, dsCot.length, ...conLai);
  }
  // dang sap theo ket qua 1 dieu kien ma cot cua dieu kien da co san trong bang -> mui ten sap xep hien o cot do
  const khoaMuiTen = (() => {
    const m = /^kt_(.+)$/.exec(sapXepDung.khoa);
    const d = m && locKTBat.find((x) => x.id === m[1]);
    return d && daCoCot(d) && !dsCot.includes(sapXepDung.khoa) ? LOAI[d.loai].truong : sapXepDung.khoa;
  })();
  const ctx = {
    nhanNganh: NGANH_NHAN,
    nguoiDung,
    banDoThamGia,
    doiTrangThaiThamGia,
    moModalTK: () => setMoModalTK(true),
    gon: true, // bang dong thap: moi o 1 dong
    tinGon: gocHienTai.khoa === "coBan", // goc Co ban nhieu cot so: o Tin hieu chi con nhan chinh
  };
  // Tren dien thoai: neu dang sap xep theo cot khong co san trong the thi hien them gia tri cot do.
  const cotSapXepThem = !["diem", "doi", "gia", "ma", "gtgd_tb20", "tin"].includes(sapXepDung.khoa) && !sapXepDung.khoa.startsWith("kt_") && !locKTBat.some((d) => LOAI[d.loai].truong === sapXepDung.khoa) && cot[sapXepDung.khoa] && duocXemCot(sapXepDung.khoa) ? sapXepDung.khoa : null;

  // ---------- chu tren dau ket qua + nhan pham vi ----------
  const soDKBat = locKTBat.length + locChiBao.filter((l) => !l.tat).length;
  const mauDang = locChiBao.length === 0 ? MAU_NOI_BAT.find((m) => trungMau(locKT, m)) : undefined;
  const nhanhDang = locNhanh.find((m) => m.dang && m.khoa !== "tatca");
  const tenXuHuong = { xanh: "Tăng", do: "Giảm", sideway: "Đi ngang" };
  const tenTin = { MUA: "MUA", "NAM GIU": "NẮM GIỮ", BAN: "BÁN", "TRUNG LAP": "TRUNG LẬP" };
  const phienDang = LOC_PHIEN.find((m) => m.k === phien);
  const nhanPhamVi = [
    phienDang && { khoa: "pv_phien", chu: `Phiên này: ${phienDang.nhan}`, onXoa: () => chonPhien(null) },
    nhanhDang && { khoa: "pv_nhanh", chu: nhanhDang.nhan, onXoa: () => chonNhanh(nhanhDang) },
    loc.tin && nguoiDung && !["mua", "giu"].includes(nhanhDang?.khoa) && { khoa: "pv_tin", chu: `Tín hiệu: ${tenTin[loc.tin] ?? loc.tin}`, onXoa: () => datPhamVi("tin", "") },
    loc.xuHuong && nhanhDang?.khoa !== "tang" && { khoa: "pv_xh", chu: `Xu hướng: ${tenXuHuong[loc.xuHuong] ?? loc.xuHuong}`, onXoa: () => datPhamVi("xuHuong", "") },
    loc.san && { khoa: "pv_san", chu: `Sàn: ${loc.san}`, onXoa: () => datPhamVi("san", "") },
    loc.nganh && { khoa: "pv_nganh", chu: `Ngành: ${NGANH_NHAN[loc.nganh] ?? loc.nganh}`, onXoa: () => datPhamVi("nganh", "") },
    loc.vonHoa && { khoa: "pv_vh", chu: `Nhóm vốn hoá: ${loc.vonHoa}`, onXoa: () => datPhamVi("vonHoa", "") },
    loc.timKiem && { khoa: "pv_tim", chu: `Tìm “${loc.timKiem}”`, onXoa: () => datPhamVi("timKiem", "") },
  ].filter(Boolean);
  const tieuDeGoc = mauDang?.nhan ?? (soDKBat === 0 && nhanhDang ? nhanhDang.nhan : coBoLoc ? "Bộ lọc của bạn" : "Tất cả cổ phiếu");
  const tieuDe = !phienDang ? tieuDeGoc : coBoLoc ? `${tieuDeGoc} · ${phienDang.nhan}` : `Cổ phiếu: ${phienDang.nhan}`;
  const moTa =
    mauDang?.moTa ??
    ((soDKBat === 0 && nhanhDang?.moTa) || (coBoLoc ? "Mã phải khớp tất cả điều kiện trên dải nhãn. Bấm một nhãn để sửa." : "Chọn một mẫu ở cột trái hoặc thêm điều kiện. Bấm tên cột để sắp xếp, bấm mã để xem chi tiết."));
  // KHUNG BO LOC BEN BIEU DO: ghi lai bo loc dang chon de tab "Bo loc" o trang Bieu do mo dung bo loc nay; xoa het dieu kien thi bo ban ghi.
  const daCoLoc = useRef(false);
  useEffect(() => {
    if (coBoLoc) {
      daCoLoc.current = true;
      ghiDangLoc(tieuDeGoc, { loc, locChiBao, locKyThuat: locKT, sapXep });
    } else if (daCoLoc.current) {
      daCoLoc.current = false;
      ghiNho(KHOA_DANG_LOC, null);
    }
  }, [coBoLoc, tieuDeGoc, loc, locChiBao, locKT, sapXep]);
  const moTrenBieuDo = () => {
    ghiDangLoc(tieuDeGoc, { loc, locChiBao, locKyThuat: locKT, sapXep });
    ghiNho(KHOA_CHON_BIEU_DO, "dang");
    ghiNho(KHOA_TAB_BIEU_DO, "bl");
  };
  // Quay lai tu khung ben bieu do ("Sua dieu kien o trang Bo loc", ?tiep=1): dat lai dung bo loc do 1 lan.
  const tiepTuBieuDo = searchParams.get("tiep") === "1";
  useEffect(() => {
    if (!tiepTuBieuDo) return;
    const t = setTimeout(() => {
      const d = docDangLoc();
      if (d) apBoLocLuu(d.dinhNghia);
    }, 0);
    return () => clearTimeout(t);
  }, [tiepTuBieuDo, apBoLocLuu]);

  const soTang = daLoc.filter((r) => r.doi > 0).length;
  const soGiam = daLoc.filter((r) => r.doi < 0).length;
  const dayDK = locKT.length + locChiBao.length >= SO_DIEU_KIEN_TOI_DA;
  const dangTai = nenGon.tienDo.filter((t) => t.dangTai);
  const loiTai = nenGon.tienDo.filter((t) => !t.dangTai && t.loi > 0);
  const thieuCoBan = locKTBat.some((d) => LOAI[d.loai].canCoBan) && !duLieu.some((r) => r.cb_co);
  const canNN = locKTBat.some((d) => LOAI[d.loai].canKhoiNgoai);
  const quyCoBan = locKTBat.some((d) => LOAI[d.loai].canCoBan) ? duLieu.reduce((q, r) => (r.cb_quy && r.cb_quy > q ? r.cb_quy : q), "") : "";
  const ngayNN = khoiNgoai.ngay?.[0] ? khoiNgoai.ngay[0].split("-").reverse().slice(0, 2).join("/") : null;
  const chiBaoCu = chiBaoLuc ? kiemTraDuLieuCu(chiBaoLuc).cu : false;
  const nhanLucChiBao = chiBaoLuc ? new Date(chiBaoLuc).toLocaleString("vi-VN", { hour: "2-digit", minute: "2-digit", day: "2-digit", month: "2-digit", timeZone: "Asia/Ho_Chi_Minh" }) : null;
  // cot nhan phan be rong du: cot Nganh neu co, khong thi cot Ma
  const cotGian = dsCot.includes("nganh") ? "nganh" : "ma";
  const chuDangTai = dangTai.length > 0 || (canNN && !khoiNgoai.ma && !khoiNgoai.loi);
  // tim ma nhung ma do co trong du lieu ma khong khop dieu kien dang bat -> noi ro thay vi "khong tim thay"
  const tuKhoaTim = (loc.timKiem || "").trim().toUpperCase();
  const timCoNhungLech = !!tuKhoaTim && daLoc.length === 0 && duLieu.some((r) => r.ma.includes(tuKhoaTim));
  const chuRong = chuDangTai
    ? "Đang tải số liệu, kết quả sẽ hiện dần…"
    : timCoNhungLech
      ? `Có mã “${tuKhoaTim}” nhưng không khớp các điều kiện đang bật. Bấm “Xoá hết” để xem mã này.`
      : "Không tìm thấy mã nào khớp bộ lọc hiện tại.";

  function chonXem(k, khungBang) {
    setXem(k);
    if (k === "nhiet") {
      const cao = window.innerWidth >= 1280 && khungBang ? khungBang.clientHeight - 175 : window.innerHeight - 300;
      setCaoNhiet(Math.max(360, Math.min(900, cao)));
    }
  }

  // ---------- pham vi (tab Tuy chinh) ----------
  const lopO = "[&>select]:w-full [&>select]:!h-8 [&>select]:!py-0 [&>select]:!px-2 [&>select]:!text-[13px]";
  const phamVi = (
    <div className="grid grid-cols-2 gap-1.5">
      <label className="col-span-2 flex items-center gap-2 h-8 px-2.5 rounded-lg border" style={{ borderColor: VIEN, background: NEN_CARD }}>
        <Search size={13} color={MUTED} aria-hidden="true" />
        <input value={loc.timKiem} onChange={(e) => datPhamVi("timKiem", e.target.value)} placeholder="Tìm mã cổ phiếu…" aria-label="Tìm mã cổ phiếu" className="flex-1 min-w-0 bg-transparent outline-none text-[13px]" style={{ color: "var(--chu)", fontFamily: "var(--font-chu)" }} />
      </label>
      <div className={`col-span-2 ${lopO}`}>
        {nguoiDung ? (
          <OSelect
            value={loc.tin}
            onChange={(v) => datPhamVi("tin", v)}
            placeholder="Tất cả tín hiệu"
            options={[
              ["MUA", "MUA"],
              ["NAM GIU", "NẮM GIỮ"],
              ["BAN", "BÁN"],
              ["TRUNG LAP", "TRUNG LẬP"],
            ]}
          />
        ) : (
          <button type="button" onClick={() => setMoModalTK(true)} className="w-full h-8 flex items-center gap-1.5 px-2.5 text-[13px] rounded-lg" style={{ background: NEN_CARD, border: `1px solid ${VIEN}`, color: MUTED, fontFamily: "var(--font-chu)" }}>
            <Lock size={12} aria-hidden="true" />
            Tất cả tín hiệu
          </button>
        )}
      </div>
      <div className={lopO}>
        <OSelect value={loc.san} onChange={(v) => datPhamVi("san", v)} placeholder="Mọi sàn" options={["HOSE", "HNX", "UPCOM"].map((v) => [v, v])} />
      </div>
      <div className={lopO}>
        <OSelect value={loc.vonHoa} onChange={(v) => datPhamVi("vonHoa", v)} placeholder="Mọi vốn hoá" options={["VN30", "Midcap", "Smallcap"].map((v) => [v, v])} />
      </div>
      <div className={lopO}>
        <OSelect value={loc.xuHuong} onChange={(v) => datPhamVi("xuHuong", v)} placeholder="Mọi xu hướng" options={Object.entries(tenXuHuong)} />
      </div>
      <div className={lopO}>
        <OSelect value={loc.nganh} onChange={(v) => datPhamVi("nganh", v)} placeholder="Mọi ngành" options={DS_NGANH.map((n) => [n, NGANH_NHAN[n]])} />
      </div>
      {loc.chiGanDiemMua && coDuLieuMoc && (
        <div className={`col-span-2 ${lopO}`}>
          <OSelect value={String(loc.bienMoc)} onChange={(v) => datPhamVi("bienMoc", Number(v))} placeholder="Cách mốc tối đa" options={CAC_BIEN_MOC.map((n) => [String(n), `Cách mốc ≤ ${n}%`])} />
        </div>
      )}
    </div>
  );

  const nutNho = "shrink-0 h-7 px-2.5 rounded text-[12px] whitespace-nowrap";

  return (
    <div ref={khungRef} className="cs-loc">
      <CotTrai
        mo={moNgan}
        onDong={() => setMoNgan(false)}
        tab={tabTrai}
        onTab={setTabTrai}
        soDangChon={locKT.length + locChiBao.length}
        khamPha={{
          mauDang,
          demMau,
          onChonMau: chonMau,
          locNhanh,
          onChonNhanh: chonNhanh,
          onBoTrong: () => {
            xoaBoLoc();
            setTabTrai("tuyChinh");
          },
          // BO LOC CA NHAN: luu bo loc, bao ve may khi co ma moi khop
          boLocCuaToi: <KhungBoLocCuaToi gon loc={loc} locChiBao={locChiBao} locKyThuat={locKT} sapXep={sapXepDung} duLieu={duLieu} coBoLoc={!!coBoLoc} nguoiDung={nguoiDung} onAp={apBoLocLuu} moDangNhap={() => setMoModalTK(true)} idTuUrl={searchParams.get("loc")} />,
        }}
        tuyChinh={{ dsKT: locKT, dsCu: locChiBao, soKhop: soKhopKT, soKhopTatCa: daLoc.length, phamVi, onThem: themDK, onThemCoSan: themCoSan, onSua: suaDK, onBo: boKT, onBoCoSan: boCoSan, onXoaHet: xoaBoLoc, coBoLoc: !!coBoLoc }}
      />

      <section className="cs-loc-chinh" aria-label="Kết quả lọc">
        {/* ket luan len dau: ten bo loc + so ma khop */}
        <div className="flex items-center gap-x-3 px-3 pt-2 pb-1.5">
          <div className="min-w-0 flex-1">
            <p className="flex items-center gap-2">
              <span className="text-[16px] font-bold truncate" style={{ fontFamily: "var(--font-chu)" }}>
                {tieuDe}
              </span>
              {mauDang && (
                <span className="text-[11px] px-1.5 rounded border shrink-0" style={{ borderColor: VIEN, color: MUTED }}>
                  Mẫu
                </span>
              )}
            </p>
            <p className="text-[12px] line-clamp-2 sm:line-clamp-1" style={{ color: MUTED }} title={moTa}>
              {moTa}
            </p>
          </div>
          <p className="shrink-0 flex flex-col items-center sm:flex-row sm:items-baseline sm:gap-1.5" role="status">
            <b className="text-[24px] leading-none tabular-nums" style={{ color: daLoc.length ? XANH : "var(--vang)", fontFamily: "var(--font-chu)", fontWeight: 800 }}>
              {daLoc.length}
            </b>
            <span className="text-[12px]" style={{ color: MUTED }}>
              mã khớp
            </span>
          </p>
          <div className="shrink-0 flex items-center gap-2">
            {/* khung ben phai cua trang Bieu do chi hien tu man >= 1280px */}
            {/* loc theo phien khong chuyen sang khung ben bieu do duoc nen an nut khi dang bat */}
            {daLoc.length > 0 && !phien && (
              <Link href={`/bieu-do?ma=${daLoc[0].ma}`} onClick={moTrenBieuDo} className="hidden xl:inline-flex items-center gap-1.5 h-8 px-3 rounded-md text-[12px] font-bold whitespace-nowrap" style={{ background: PRIMARY, color: "#fff", fontFamily: "var(--font-chu)" }} title="Mở biểu đồ, danh sách mã đang lọc nằm ở khung bên phải">
                <ChartCandlestick size={14} aria-hidden="true" />
                Xem trên biểu đồ
              </Link>
            )}
            {/* luu ca ket qua dang loc thanh danh sach theo doi (Danh muc cua toi) */}
            <NutLuuDanhSach gonKhiHep dsMa={daLoc.map((r) => r.ma)} coDangNhap={!!nguoiDung} moChuaDangNhap={() => setMoModalTK(true)} />
            {/* cot "Tin hieu" chi xuat cho nguoi da dang nhap (khach chi thay ban lam mo) */}
            <span className="hidden md:inline-flex">
              <NutXuatBang cot={dsCot.filter((k) => k !== "tin" || nguoiDung).map((k) => ({ khoa: k, nhan: cot[k].nhan, lay: cot[k].xuat ?? cot[k].lay }))} hang={daLoc} ctx={ctx} />
            </span>
          </div>
        </div>

        {/* man hep: nut mo ngan keo + mau noi bat vuot ngang, 1 cham la loc */}
        <div className="xl:hidden flex gap-1.5 overflow-x-auto px-3 pb-2 [scrollbar-width:none]" role="toolbar" aria-label="Mẫu nổi bật">
          <button type="button" onClick={() => setMoNgan(true)} className="sticky left-0 z-[1] shrink-0 h-8 px-3 rounded-md inline-flex items-center gap-1.5 text-[12px] font-bold whitespace-nowrap" style={{ background: PRIMARY, color: "#fff", fontFamily: "var(--font-chu)", boxShadow: "6px 0 8px var(--nen)" }}>
            <SlidersHorizontal size={13} aria-hidden="true" />
            Mẫu và điều kiện
          </button>
          {MAU_NOI_BAT.map((m) => {
            const dang = mauDang?.k === m.k;
            return (
              <button key={m.k} type="button" data-mau-ngan={m.k} onClick={() => chonMau(m, dang)} aria-pressed={dang} className="shrink-0 h-8 px-3 rounded-md border text-[12px] whitespace-nowrap" style={dang ? { background: PRIMARY, borderColor: PRIMARY, color: "#fff", fontWeight: 700 } : { borderColor: VIEN, background: NEN_CARD }}>
                {m.nhan}
                {demMau[m.k] != null && <span style={{ opacity: 0.7 }}> · {demMau[m.k]}</span>}
              </button>
            );
          })}
        </div>

        <LocPhien ngay={ddmm(phienMoi)} dang={phien} onChon={chonPhien} dem={demPhien} nnRong={nnRong} />

        <DaiNhan
          nhanPhamVi={nhanPhamVi}
          dsKT={locKT}
          dsCu={locChiBao}
          soKhop={soKhopKT}
          duLieu={duLieu}
          suaId={suaId}
          onSua={suaDK}
          onDoiKT={(id, moi) => datLocKT((cu) => cu.map((d) => (d.id === id ? moi : d)))}
          onBoKT={boKT}
          onDoiCu={(id, phan) => datLocChiBao((cu) => cu.map((l) => (l.id === id ? { ...l, ...phan } : l)))}
          onBoCu={boCoSan}
          onThem={moThemDieuKien}
          onXoaHet={xoaBoLoc}
          coBoLoc={!!coBoLoc}
          day={dayDK}
        />

        {dangTai.map((t) => (
          <div key={t.kt} role="status" className="flex items-center gap-3 px-3 pb-1.5 text-[12px]" style={{ color: MUTED }}>
            <span className="whitespace-nowrap">
              Đang tải lịch sử giá khung {TEN_KHUNG[t.kt].nhan}: {t.xong}/{t.tong} mã
            </span>
            <span className="flex-1 h-1.5 rounded-full overflow-hidden" style={{ background: "var(--nen-phu)" }}>
              <span className="block h-full rounded-full transition-all" style={{ width: `${t.tong ? Math.round(((t.xong + t.loi) / t.tong) * 100) : 0}%`, background: PRIMARY }} />
            </span>
          </div>
        ))}
        {loiTai.length > 0 && (
          <p className="px-3 pb-1.5 text-[12px]" style={{ color: "var(--vang)" }}>
            {loiTai.map((t) => `${t.loi} mã chưa tải được lịch sử khung ${TEN_KHUNG[t.kt].nhan}`).join(" · ")}.{" "}
            <button type="button" onClick={nenGon.thuLai} className="underline font-bold">
              Tải lại
            </button>
          </p>
        )}
        {thieuCoBan && (
          <p className="px-3 pb-1.5 text-[12px]" style={{ color: "var(--vang)" }}>
            Chưa tải được số liệu cơ bản, nên các điều kiện cơ bản chưa lọc được. Hãy tải lại trang sau ít phút.
          </p>
        )}
        {canNN && !khoiNgoai.ma && (
          <p className="px-3 pb-1.5 text-[12px]" style={{ color: khoiNgoai.loi ? "var(--vang)" : MUTED }} role="status">
            {khoiNgoai.loi ? "Chưa tải được số liệu khối ngoại. " : "Đang tải số liệu khối ngoại…"}
            {khoiNgoai.loi && (
              <button type="button" onClick={khoiNgoai.thuLai} className="underline font-bold">
                Tải lại
              </button>
            )}
          </p>
        )}

        {/* thanh xem: cach xem ket qua + goc nhin (bo cot) + chon cot */}
        <div className="flex flex-wrap lg:flex-nowrap items-center gap-2 px-3 py-1.5 border-t" style={{ borderColor: VIEN }}>
          <div role="tablist" aria-label="Cách xem kết quả" className="shrink-0 inline-flex rounded-md p-0.5 border" style={{ borderColor: VIEN, background: "var(--nen-phu)" }}>
            {[
              ["ketqua", "Kết quả"],
              ["thongke", "Thống kê"],
              ["nhiet", "Bản đồ nhiệt"],
            ].map(([k, nhan]) => (
              <button key={k} type="button" role="tab" aria-selected={xem === k} onClick={(e) => chonXem(k, e.currentTarget.closest("section")?.querySelector(".cs-loc-bang"))} className={nutNho} style={xem === k ? { background: PRIMARY, color: "#fff", fontWeight: 700, fontFamily: "var(--font-chu)" } : { color: MUTED, fontFamily: "var(--font-chu)" }}>
                {nhan}
              </button>
            ))}
          </div>
          {/* 03/12/2026: o tim ma luon hien tren thanh xem (truoc chi nam trong tab Tuy chinh ben trai nen kho thay); dung chung loc.timKiem */}
          <label className="shrink-0 flex items-center gap-1.5 h-7 w-[140px] sm:w-[160px] px-2 rounded-md border" style={{ borderColor: loc.timKiem ? PRIMARY : VIEN, background: NEN_CARD }} data-may="tim-ma-bo-loc">
            <Search size={13} color={MUTED} aria-hidden="true" />
            <input value={loc.timKiem} onChange={(e) => datPhamVi("timKiem", e.target.value)} maxLength={10} placeholder="Tìm mã…" aria-label="Tìm mã cổ phiếu trong bảng" className="flex-1 min-w-0 bg-transparent outline-none text-[12px]" style={{ color: "var(--chu)", fontFamily: "var(--font-chu)" }} />
            {loc.timKiem && (
              <button type="button" onClick={() => datPhamVi("timKiem", "")} aria-label="Xoá ô tìm mã" title="Xoá ô tìm mã" className="shrink-0 cursor-pointer" style={{ color: MUTED }}>
                <X size={13} />
              </button>
            )}
          </label>
          {xem === "ketqua" && (
            <>
              <span className="hidden sm:block shrink-0 w-px h-5" style={{ background: VIEN }} aria-hidden="true" />
              {/* man vua: o chon goc nhin (hang tab khong du cho) */}
              <label className="hidden sm:flex lg:hidden min-w-0 items-center text-[12px]" style={{ color: MUTED }}>
                <span className="sr-only">Góc nhìn</span>
                <select value={gocHienTai.khoa} onChange={(e) => datGocNhin(e.target.value)} className="h-7 w-[150px] px-1.5 rounded text-[12px]" style={{ background: NEN_CARD, border: `1px solid ${VIEN}`, color: "var(--chu)" }}>
                  {dsGocNhin.map((g) => (
                    <option key={g.khoa} value={g.khoa}>
                      {g.nhan}
                    </option>
                  ))}
                </select>
              </label>
              <div role="tablist" aria-label="Góc nhìn của bảng" className="hidden lg:flex items-center gap-0.5 min-w-0 overflow-x-auto [scrollbar-width:none]">
                {dsGocNhin.map((g) => (
                  <button key={g.khoa} type="button" role="tab" aria-selected={gocHienTai.khoa === g.khoa} onClick={() => datGocNhin(g.khoa)} className={`${nutNho.replace("px-2.5", "px-2")} border`} style={gocHienTai.khoa === g.khoa ? { borderColor: PRIMARY, background: "rgba(108,92,231,0.2)", fontWeight: 700, fontFamily: "var(--font-chu)" } : { borderColor: "transparent", color: MUTED, fontFamily: "var(--font-chu)" }}>
                    {g.nhan}
                  </button>
                ))}
              </div>
              <div className="hidden sm:block shrink-0 ml-auto [&>div>button]:h-7 [&>div>button]:!py-0 [&>div>button]:!text-[12px]">
                <ChonCotHienThi
                  cot={COT}
                  dsKhoa={dsKhoaChon}
                  dangChon={cotHienThi.dangChon}
                  onBat={(k) => {
                    cotHienThi.bat(k);
                    datGocNhin("tuyChon");
                  }}
                  onHienTatCa={() => {
                    cotHienThi.hienTatCa();
                    datGocNhin("tuyChon");
                  }}
                  onMacDinh={cotHienThi.macDinh}
                  ghiChu={nguoiDung ? "Tick cột ở đây sẽ chuyển sang góc nhìn Tuỳ chọn." : "Đăng nhập để xem thêm các cột vị thế: giá mua, lãi/lỗ, mức cắt lỗ, TP."}
                />
              </div>
              <label className="sm:hidden ml-auto min-w-0 flex items-center text-[12px]" style={{ color: MUTED }}>
                <span className="sr-only">Sắp xếp</span>
                <select value={SAP_XEP_DT.some(([k]) => k === sapXepDung.khoa) || cotKT.includes(sapXepDung.khoa) ? sapXepDung.khoa : ""} onChange={(e) => e.target.value && setSapXep({ khoa: e.target.value, chieu: e.target.value === "ma" || e.target.value.startsWith("kt_") ? "asc" : "desc" })} className="w-full max-w-[150px] px-1.5 h-8 rounded-md text-[12px]" style={{ background: NEN_CARD, border: `1px solid ${VIEN}`, color: "var(--chu)" }}>
                  {!SAP_XEP_DT.some(([k]) => k === sapXepDung.khoa) && !cotKT.includes(sapXepDung.khoa) && <option value="">Xếp: {cot[sapXepDung.khoa]?.nhan ?? "—"}</option>}
                  {cotKT.map((k) => (
                    <option key={k} value={k}>
                      Gần / nhỏ nhất: {cot[k].nhan}
                    </option>
                  ))}
                  {SAP_XEP_DT.map(([k, nhan]) => (
                    <option key={k} value={k}>
                      {nhan}
                    </option>
                  ))}
                </select>
              </label>
            </>
          )}
        </div>

        <div className="cs-loc-bang bang-cuon border-t" style={{ borderColor: VIEN }}>
          {xem === "thongke" && (
            <ThongKeLoc
              ds={daLoc}
              nhanNganh={NGANH_NHAN}
              onChonNganh={(n) => {
                datPhamVi("nganh", n);
                setXem("ketqua");
              }}
            />
          )}
          {xem === "nhiet" && (
            <div className="p-3 [&>div]:!mb-0">
              {daLoc.length ? <BanDoNhiet tatCa={daLoc} chieuCao={caoNhiet} tieuDe="Bản đồ nhiệt các mã đang lọc" /> : <p className="py-8 text-sm text-center" style={{ color: MUTED }}>{chuRong}</p>}
            </div>
          )}
          {xem === "ketqua" && (
            <>
              {/* DIEN THOAI: danh sach the (bang nhieu cot kho doc tren man hinh nho) */}
              <div className="sm:hidden">
                {daLoc.slice(0, soDong).map((r, i) => (
                  <Link key={r.ma} href={`/ma/${r.ma}`} className={`flex items-center gap-3 px-3 py-2.5 ${i > 0 ? "border-t" : ""}`} style={{ borderColor: "var(--vien-nhe)" }}>
                    <div className="min-w-0 flex-1">
                      <p className="flex items-center gap-1.5">
                        <span className="font-bold" style={{ fontFamily: "var(--font-chu)" }}>
                          {r.ma}
                        </span>
                        {r.mat_than && <TriangleAlert size={13} color={DO} aria-label="Cảnh báo Mắt Thần" />}
                        <NutThamGia ma={r.ma} soNguoiThamGia={banDoThamGia[r.ma]?.soNguoiThamGia ?? 0} daThamGia={banDoThamGia[r.ma]?.daThamGia ?? false} coDangNhap={!!nguoiDung} moChuaDangNhap={ctx.moModalTK} onDoiTrangThai={doiTrangThaiThamGia} />
                        <span className="text-xs truncate" style={{ color: MUTED }}>
                          {r.ten_ngan}
                        </span>
                      </p>
                      <p className="text-xs mt-0.5" style={{ color: MUTED }}>
                        Điểm <b style={{ color: r.diem >= 0 ? XANH : DO }}>{soAn(r.diem)}</b>
                        {" · GTGD "}
                        {fmtTy(r.gtgd_tb20)} tỷ
                        {cotSapXepThem && (
                          <>
                            {" · "}
                            {cot[cotSapXepThem].nhan} {cot[cotSapXepThem].hien(r, ctx)}
                          </>
                        )}
                      </p>
                      {locKTBat.length > 0 && (
                        <p className="text-xs mt-0.5" style={{ color: TIM_CHU }}>
                          {locKTBat
                            .map((d) => {
                              const h = hienKetQua(d, ketQuaKT[d.id]?.get(r.ma));
                              return `${tenCot(d)}: ${h.chinh}${h.phu ? ` (${h.phu})` : ""}`;
                            })
                            .join(" · ")}
                        </p>
                      )}
                    </div>
                    <div className="text-right shrink-0">
                      <p className="font-bold" style={{ fontFamily: "var(--font-chu)" }}>
                        {fmt(r.gia)}
                      </p>
                      <p className="text-xs font-semibold" style={{ color: r.doi > 0 ? XANH : r.doi < 0 ? DO : MUTED }}>
                        {pct(r.doi, 2)}
                      </p>
                    </div>
                    {nguoiDung && (
                      <div className="shrink-0 w-[74px] flex flex-col items-end gap-0.5">
                        <SignalPill tin={r.tin} banTheoDoiTu={r.ban_theo_doi ? r.ban_theo_doi_tu : null} webGiu={Array.isArray(r.lenh_web) && r.lenh_web.length > 0} muaTheoDoiTu={r.mua_theo_doi_tu ?? null} daChotMua={r.da_chot_mua === true} />
                      </div>
                    )}
                  </Link>
                ))}
                {daLoc.length === 0 && (
                  <p className="py-6 text-center text-sm" style={{ color: MUTED }}>
                    {chuRong}
                  </p>
                )}
                {daLoc.length > soDong && (
                  <div ref={canCuoiRef} className="py-3 text-center">
                    <button type="button" onClick={veThem} className="text-sm px-3 py-1.5 rounded-lg border" style={{ borderColor: VIEN, color: PRIMARY }}>
                      Hiện thêm ({daLoc.length - soDong} mã)
                    </button>
                  </div>
                )}
              </div>

              {/* MAY TINH / MAY TINH BANG: bang dong thap, tieu de cot dinh khi cuon trong khung */}
              <table className="hidden sm:table w-full" style={{ fontFamily: "var(--font-chu)" }}>
                <thead>
                  <tr className="text-left" style={{ color: MUTED }}>
                    {dsCot.map((k) => {
                      const c = cot[k];
                      return (
                        <th
                          key={k}
                          className={`sticky top-0 h-8 px-2 text-[12px] font-semibold select-none whitespace-nowrap border-b ${c.lay ? "cursor-pointer hover:text-[color:var(--chu)]" : ""} ${c.canPhai ? "text-right" : "text-left"} ${k === "ma" ? "left-0 z-[3]" : "z-[2]"} ${k === cotGian ? "w-full" : ""}`}
                          style={{ background: NEN_CARD, borderColor: VIEN }}
                          onClick={() => doiSapXep(k)}
                        >
                          <span className={`inline-flex items-center gap-1 ${c.canPhai ? "flex-row-reverse" : ""}`} data-may={`cot-${k}`}>
                            {c.nhan}
                            {c.lay &&
                              (khoaMuiTen === k ? (
                                sapXepDung.chieu === "desc" ? (
                                  <ArrowDown size={12} color={PRIMARY} />
                                ) : (
                                  <ArrowUp size={12} color={PRIMARY} />
                                )
                              ) : (
                                <ArrowUpDown size={11} opacity={0.3} />
                              ))}
                          </span>
                        </th>
                      );
                    })}
                  </tr>
                </thead>
                <tbody>
                  {daLoc.slice(0, soDong).map((row) => (
                    <tr key={row.ma} className="group">
                      {dsCot.map((k) => {
                        const c = cot[k];
                        const mauDoi = row.doi > 0 ? XANH : row.doi < 0 ? DO : "var(--vang)";
                        return (
                          <td key={k} className={`h-[31px] px-2 py-0.5 text-[13px] whitespace-nowrap border-b group-hover:bg-[color:var(--hover-nhe)] ${c.canPhai ? "text-right tabular-nums" : ""} ${k === "ma" ? "sticky left-0 z-[1]" : ""}`} style={{ borderColor: "var(--vien-nhe)", ...(k === "ma" ? { background: "var(--nen)" } : {}) }}>
                            {k === "doi" && row.doi != null ? (
                              <span className="inline-block min-w-[62px] rounded px-1.5 text-right font-semibold" style={{ color: mauDoi, background: `color-mix(in srgb, ${mauDoi} 15%, transparent)` }}>
                                {pct(row.doi, 2)}
                              </span>
                            ) : (
                              c.hien(row, ctx)
                            )}
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                  {daLoc.length === 0 && (
                    <tr>
                      <td colSpan={dsCot.length} className="py-8 text-center text-sm" style={{ color: MUTED }}>
                        {chuRong}
                      </td>
                    </tr>
                  )}
                  {daLoc.length > soDong && (
                    <tr ref={canCuoiRef}>
                      <td colSpan={dsCot.length} className="py-2.5 text-center">
                        <button type="button" onClick={veThem} className="text-xs px-3 py-1.5 rounded-lg border" style={{ borderColor: VIEN, color: PRIMARY }}>
                          Hiện thêm ({Math.min(SO_DONG_THEM, daLoc.length - soDong)} / còn {daLoc.length - soDong} mã)
                        </button>
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </>
          )}
        </div>

        {/* dong trang thai: tang / giam cua CAC MA DANG LOC + nguon va gio du lieu */}
        <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 px-3 py-1 border-t text-[11px] xl:pr-20" style={{ borderColor: VIEN, color: MUTED }}>
          <span className="tabular-nums">
            <b style={{ color: "var(--chu)" }}>{daLoc.length}</b> / {duLieu.length} mã · <span style={{ color: XANH }}>{soTang} tăng</span> · <span style={{ color: DO }}>{soGiam} giảm</span> · {daLoc.length - soTang - soGiam} đứng giá
          </span>
          {locKTBat.some((d) => !laBang(d)) && <span>Nến tuần, tháng đang chạy dở nên kết quả còn đổi đến hết kỳ.</span>}
          {quyCoBan && <span>Cơ bản đến quý {Math.ceil(Number(quyCoBan.slice(5, 7)) / 3)}/{quyCoBan.slice(0, 4)}; P/E, P/B, cổ tức theo giá lúc cập nhật cơ bản.</span>}
          {canNN && ngayNN && <span>Khối ngoại (VNDirect) đến phiên {ngayNN}.</span>}
          {locChiBao.length > 0 && nhanLucChiBao && <span style={{ color: chiBaoCu ? "var(--vang)" : MUTED }}>Mẫu có sẵn cập nhật lúc {nhanLucChiBao}.</span>}
          <span className="flex flex-wrap items-center gap-x-3 xl:ml-auto [&_p]:!text-[11px]">{chanBang}</span>
        </div>
      </section>
      <ModalTaiKhoan open={moModalTK} onClose={() => setMoModalTK(false)} onThanhCong={setNguoiDung} tieuDeGoiY="Đăng ký hoặc đăng nhập miễn phí để xem cột Tín hiệu (MUA/BÁN/NẮM GIỮ)." />
    </div>
  );
}

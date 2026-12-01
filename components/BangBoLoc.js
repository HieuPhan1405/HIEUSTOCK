"use client";

import { useState, useEffect, useMemo, useCallback } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ArrowUpDown, ArrowUp, ArrowDown, Lock } from "lucide-react";
import NutXuatBang from "@/components/NutXuatBang";
import SignalPill from "@/components/SignalPill";
import ModalTaiKhoan from "@/components/ModalTaiKhoan";
import NutThamGia from "@/components/NutThamGia";
import NutLuuDanhSach from "@/components/NutLuuDanhSach";
import NhanPhuTinHieu, { dsNhanPhu } from "@/components/NhanPhuTinHieu";
import { CAC_COT } from "@/components/cotChung";
import { COT_CHI_BAO_HIEN, THU_TU_COT_CHI_BAO } from "@/components/cotChiBao";
import LocKyThuat from "@/components/LocKyThuat";
import { useNenGon } from "@/components/useNenGon";
import { useKhoiNgoai } from "@/components/useKhoiNgoai";
import { LOAI, MAU_NOI_BAT, laBang, danhGia, danhGiaBang, ghepGiaHienTai, hienKetQua, tenCot, chieuSapXep, taoTuMau } from "@/lib/locKyThuat";
import KhungBoLocCuaToi from "@/components/KhungBoLocCuaToi";
import { laMaTheoDoi, LOC_MAC_DINH } from "@/lib/boLocLuuThuan";
import { locTheoChiBao, cotChoBoLoc } from "@/lib/boLocChiBao";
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
  OSelect,
  HangBoLocChung,
  useCotHienThi,
  ChonCotHienThi,
  useLuaChonLuu,
  HangLocNhanh,
  ThanhGocNhin,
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
      <div className="flex flex-col min-w-0">
        <div className="flex items-center gap-1.5">
          <Link href={`/ma/${row.ma}`} className="hover:underline" style={{ fontFamily: "var(--font-chu)", fontWeight: 700 }}>
            {row.ma}
          </Link>
          {row.mat_than && (
            <span className="text-[11px] font-bold" style={{ color: DO }} title="Cảnh báo Mắt Thần: rủi ro đảo chiều">
              ⚠
            </span>
          )}
          <NutThamGia
            ma={row.ma}
            soNguoiThamGia={ctx.banDoThamGia[row.ma]?.soNguoiThamGia ?? 0}
            daThamGia={ctx.banDoThamGia[row.ma]?.daThamGia ?? false}
            coDangNhap={!!ctx.nguoiDung}
            moChuaDangNhap={ctx.moModalTK}
            onDoiTrangThai={ctx.doiTrangThaiThamGia}
          />
        </div>
        {row.ten_ngan && (
          <span className="block max-w-[170px] truncate text-[11px] font-normal leading-tight mt-0.5" style={{ color: MUTED, fontFamily: "var(--font-chu)" }} title={row.ten_cong_ty}>
            {row.ten_ngan}
          </span>
        )}
      </div>
    ),
  },
  tin: {
    nhan: "Tín hiệu",
    canPhai: true,
    lay: (r) => r.tin,
    // 1 nhan tin hieu + 1 nhan phu quan trong nhat (+n, re chuot xem du) - truoc day xep chong toi 7 nhan co bieu tuong.
    hien: (row, ctx) =>
      ctx.nguoiDung ? (
        <div className="flex flex-col items-end gap-1">
          <SignalPill tin={row.tin} banTheoDoiTu={row.ban_theo_doi ? row.ban_theo_doi_tu : null} webGiu={Array.isArray(row.lenh_web) && row.lenh_web.length > 0} muaTheoDoiTu={row.mua_theo_doi_tu ?? null} daChotMua={row.da_chot_mua === true} />
          {/* tp_da_cham cua ma KHONG con giu chi la lich su lan mua gan nhat - khong hien. */}
          <NhanPhuTinHieu ds={dsNhanPhu(row, { tp: laDangGiu(row) ? chamTPCaoNhat(row) : null })} />
        </div>
      ) : (
        <button type="button" onClick={ctx.moModalTK} className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-bold" style={{ background: "var(--phu)", color: MUTED }} title="Đăng ký/Đăng nhập để xem tín hiệu">
          <Lock size={10} />
          <span style={{ filter: "blur(3px)" }}>MUA</span>
        </button>
      ),
  },
};

const COT = { ...CAC_COT, ...COT_RIENG, ...COT_CHI_BAO_HIEN };

// O ket qua cua 1 dieu kien ky thuat: loai "duong" = gia tri duong + % gia cach duong; loai khac = gia tri chi bao.
function OKetQua({ d, kq }) {
  const h = hienKetQua(d, kq);
  return (
    <span className="inline-flex flex-col items-end leading-tight whitespace-nowrap">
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
  "von_hoa_ty",
  "free_float",
  "von_hoa_tu_do_ty",
  "nganh",
  "gia",
  "doi",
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
  { khoa: "thanhKhoan", nhan: "Thanh khoản & vốn hoá", cot: ["san", "von_hoa", "von_hoa_ty", "free_float", "gia", "doi", "khoi_luong_tb20", "gtgd_tb20", "uu_tien"] },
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

export default function BangBoLoc({ duLieu: duLieuTho = null, duLieuGon = null, chiBaoLuc = null }) {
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
  const [gocNhin, datGocNhin] = useLuaChonLuu("cs_goc_nhin_boloc", "tongQuan", KHOA_GOC_NHIN);
  // Bo loc chi bao ky thuat (RSI, MACD, MA...) - khung rieng, moi bo loc: { id, chiBao, dieuKien, tu, den } (xem lib/boLocChiBao.js).
  const [locChiBao, datLocChiBao] = useState([]);
  // Dieu kien ky thuat chinh duoc thong so + khung Ngay / Tuan / Thang (lib/locKyThuat.js), tinh tren nen gon tai ve khi can.
  const [locKT, datLocKT] = useState([]);
  // Cot "Tin hieu" (MUA/BAN/NAM GIU/TRUNG LAP) bi lam mo cho khach CHUA dang
  // ky/dang nhap - de mac dinh la CHUA dang nhap (an toan hon, tranh nhap
  // nhoang lo tin hieu that truoc khi fetch xong).
  const [nguoiDung, setNguoiDung] = useState(null);
  const [moModalTK, setMoModalTK] = useState(false);
  // Dien thoai: o loc chi tiet (san, nganh, von hoa, chi bao) gon sau 1 nut, mo khi can
  const [moLocChiTiet, setMoLocChiTiet] = useState(false);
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

  const soTang = duLieu.filter((r) => r.doi > 0).length;
  const soGiam = duLieu.filter((r) => r.doi < 0).length;
  const soDung = duLieu.length - soTang - soGiam;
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
    datLoc((cu) => (m.dang && m.khoa !== "tatca" ? xoaNhanh(cu) : m.ap(cu)));
    if (m.sapXep && !m.dang) setSapXep(m.sapXep);
  }

  const dsMa = useMemo(() => duLieu.map((r) => r.ma), [duLieu]);
  const locKTBat = useMemo(() => locKT.filter((d) => !d.tat), [locKT]);
  const nenGon = useNenGon(locKTBat.filter((d) => !laBang(d)).map((d) => d.khung), dsMa);
  const khoiNgoai = useKhoiNgoai(); // nhe (vai chuc KB, cache CDN 15 phut): tai san de dem mau "khoi ngoai"
  // 1 dong + 1 dieu kien -> ket qua; undefined = so lieu can chua tai xong
  const danhGiaDong = useCallback(
    (r, d) => {
      if (laBang(d)) return LOAI[d.loai].canKhoiNgoai && !khoiNgoai.ma ? undefined : danhGiaBang(r, d, khoiNgoai.ma);
      const nen = nenGon.lay(d.khung, r.ma);
      return nen ? danhGia(ghepGiaHienTai(nen, r.gia, r.cap_nhat_luc, d.khung), d) : undefined;
    },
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

  // Moi dieu kien dang bat them 1 cot ket qua (sap xep duoc: "gan duong nhat" len dau).
  const cot = useMemo(
    () => ({
      ...COT,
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
    [locKTBat, ketQuaKT]
  );
  // Cot dang sap xep khong con (vua bo / tat dieu kien) thi quay ve sap theo diem.
  const sapXepDung = cot[sapXep.khoa] ? sapXep : { khoa: "diem", chieu: "desc" };

  // Bam mau noi bat: THAY toan bo dieu kien bang bo cua mau, sap theo dieu kien dau tien; bam lai mau dang chon thi bo.
  function chonMau(mau, dangChon) {
    datLocChiBao([]);
    if (dangChon) {
      datLocKT([]);
      return;
    }
    const ds = taoTuMau(mau);
    datLocKT(ds);
    // mau co ban: von hoa lon len dau (sap theo P/E thap nhat thi toan ma nho, lai dot bien)
    if (mau.nhom === "coBan") {
      setSapXep({ khoa: "von_hoa_ty", chieu: "desc" });
      return;
    }
    const dau = ds.find((d) => !LOAI[d.loai].anCot) ?? ds[0];
    setSapXep({ khoa: `kt_${dau.id}`, chieu: chieuSapXep(dau) });
  }

  const daLoc = useMemo(() => {
    let ds = locChung(duLieu, loc);
    if (loc.tin && nguoiDung) ds = ds.filter((r) => r.tin === loc.tin);
    if (loc.chiGanDiemMua) ds = ds.filter((r) => laMaTheoDoi(r, coDuLieuMoc, loc.bienMoc));
    if (loc.chiDuDiemChuaMua) ds = ds.filter((r) => lyDoChuaCoDiemMua(r));
    ds = locTheoChiBao(ds, locChiBao);
    if (locKTBat.length) ds = ds.filter((r) => locKTBat.every((d) => ketQuaKT[d.id]?.get(r.ma)?.khop));

    const lay = cot[sapXepDung.khoa]?.lay;
    if (!lay) return ds;
    return [...ds].sort((a, b) => {
      const va = lay(a);
      const vb = lay(b);
      let so = 0;
      if (typeof va === "string" || typeof vb === "string") {
        so = String(va ?? "").localeCompare(String(vb ?? ""));
      } else {
        so = (va ?? -Infinity) - (vb ?? -Infinity);
      }
      return sapXepDung.chieu === "asc" ? so : -so;
    });
  }, [duLieu, loc, sapXepDung.khoa, sapXepDung.chieu, nguoiDung, coDuLieuMoc, locChiBao, locKTBat, ketQuaKT, cot]);

  // VE DAN: bang ~390 dong x hon chuc cot = gan 30.000 phan tu DOM, nang tren dien thoai. So dong duoc ghi gan voi bo loc + sap xep hien tai: doi bo loc / sap xep thi
  // quay ve 60 dong dau. Khoa theo bo loc + sap xep (KHONG theo danh tinh mang `daLoc`): du lieu duoc lam moi moi 60 giay nhung so dong da ve va vi tri cuon KHONG bi dat lai.
  const khoaLoc = JSON.stringify([loc, sapXep, locChiBao, locKT, !!nguoiDung]);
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
  }

  const coBoLoc = coLocChung(loc) || loc.tin || loc.chiGanDiemMua || loc.chiDuDiemChuaMua || locChiBao.length > 0 || locKT.length > 0;
  const soLocChiTiet = [loc.timKiem, loc.vonHoa, loc.san, loc.nganh].filter(Boolean).length;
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
  const cotKT = locKTBat.filter((d) => !LOAI[d.loai].anCot || sapXepDung.khoa === `kt_${d.id}`).map((d) => `kt_${d.id}`);
  const cotSan = locKTBat.filter((d) => LOAI[d.loai].anCot && !cotKT.includes(`kt_${d.id}`)).map((d) => LOAI[d.loai].truong);
  if (locKTBat.length && sapXepDung.khoa === "von_hoa_ty") cotSan.push("von_hoa_ty");
  const chen = [...cotKT, ...[...new Set(cotSan)].filter((k) => COT[k])];
  if (chen.length) {
    const conLai = dsCot.filter((k) => !chen.includes(k));
    conLai.splice(Math.max(conLai.indexOf("doi"), conLai.indexOf("gia"), 0) + 1, 0, ...chen);
    dsCot.splice(0, dsCot.length, ...conLai);
  }
  const ctx = {
    nhanNganh: NGANH_NHAN,
    nguoiDung,
    banDoThamGia,
    doiTrangThaiThamGia,
    moModalTK: () => setMoModalTK(true),
  };
  // Tren dien thoai: neu dang sap xep theo cot khong co san trong the thi hien them gia tri cot do.
  const cotSapXepThem = !["diem", "doi", "gia", "ma", "gtgd_tb20", "tin"].includes(sapXepDung.khoa) && !sapXepDung.khoa.startsWith("kt_") && cot[sapXepDung.khoa] && duocXemCot(sapXepDung.khoa) ? sapXepDung.khoa : null;

  return (
    <div>
      {/* BO LOC CA NHAN: luu bo loc, bao ve may khi co ma moi khop */}
      <KhungBoLocCuaToi loc={loc} locChiBao={locChiBao} locKyThuat={locKT} sapXep={sapXepDung} duLieu={duLieu} coBoLoc={!!coBoLoc} nguoiDung={nguoiDung} onAp={apBoLocLuu} moDangNhap={() => setMoModalTK(true)} idTuUrl={searchParams.get("loc")} />

      {/* BO LOC NHANH (1 cham ra danh sach) */}
      <HangLocNhanh
        ds={locNhanh}
        onChon={chonNhanh}
        sau={
          loc.chiGanDiemMua && coDuLieuMoc ? (
            <OSelect value={String(loc.bienMoc)} onChange={(v) => datLoc((cu) => ({ ...cu, bienMoc: Number(v) }))} placeholder="Cách mốc tối đa" options={CAC_BIEN_MOC.map((n) => [String(n), `Cách mốc ≤ ${n}%`])} />
          ) : null
        }
      />

      {/* LOC CHI TIET: tim ma, tin hieu, von hoa, xu huong, san, nganh (+ chi bao ky thuat). Dien thoai: an sau nut "Loc them". */}
      <button type="button" onClick={() => setMoLocChiTiet((v) => !v)} aria-expanded={moLocChiTiet} className="sm:hidden w-full flex items-center justify-between gap-3 text-left px-3 py-2.5 mb-3 rounded-xl border text-sm" style={{ borderColor: soLocChiTiet ? PRIMARY : VIEN, background: NEN_CARD, color: "var(--chu)", fontFamily: "var(--font-chu)" }}>
        <span>
          Lọc thêm (sàn, ngành, vốn hoá)
          {soLocChiTiet > 0 && <b style={{ color: PRIMARY }}> · {soLocChiTiet} đang bật</b>}
        </span>
        <span style={{ color: MUTED }}>{moLocChiTiet ? "Thu gọn" : "Mở"}</span>
      </button>
      <div className={moLocChiTiet ? "" : "hidden sm:block"}>
      <HangBoLocChung
        loc={loc}
        datLoc={datLoc}
        coBoLoc={coBoLoc}
        onXoa={xoaBoLoc}
        truocChon={
          nguoiDung ? (
            <OSelect
              value={loc.tin}
              onChange={(v) => datLoc((cu) => ({ ...cu, tin: v }))}
              placeholder="Tất cả tín hiệu"
              options={[
                ["MUA", "MUA"],
                ["NAM GIU", "NẮM GIỮ"],
                ["BAN", "BÁN"],
                ["TRUNG LAP", "TRUNG LẬP"],
              ]}
            />
          ) : (
            <button type="button" onClick={() => setMoModalTK(true)} className="flex items-center gap-1.5 px-3 py-2 text-sm rounded-lg" style={{ background: NEN_CARD, border: `1px solid ${VIEN}`, color: MUTED, fontFamily: "var(--font-chu)" }}>
              <Lock size={13} />
              Tất cả tín hiệu
            </button>
          )
        }
      />
      </div>

      {/* LOC THEO KY THUAT: nam NGOAI khoi "Loc them" de tren dien thoai van thay kich ban nhanh */}
      <LocKyThuat
        dsKT={locKT}
        datDsKT={datLocKT}
        dsCu={locChiBao}
        datDsCu={datLocChiBao}
        duLieu={duLieu}
        soKhop={soKhopKT}
        soKhopTatCa={daLoc.length}
        tienDo={nenGon.tienDo}
        onThuLai={nenGon.thuLai}
        demMau={demMau}
        onChonMau={chonMau}
        khoiNgoai={khoiNgoai}
        chiBaoLuc={chiBaoLuc}
      />

      {/* GOC NHIN (chi o bang may tinh; the dien thoai co noi dung co dinh) + SO KET QUA */}
      <div className="hidden sm:block">
      <ThanhGocNhin
        ds={dsGocNhin}
        dang={gocHienTai.khoa}
        onChon={datGocNhin}
        phai={
          <div className="flex items-center gap-2">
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
            {/* cot "Tin hieu" chi xuat cho nguoi da dang nhap (khach chi thay ban lam mo) */}
            <NutXuatBang cot={dsCot.filter((k) => k !== "tin" || nguoiDung).map((k) => ({ khoa: k, nhan: cot[k].nhan, lay: cot[k].xuat ?? cot[k].lay }))} hang={daLoc} ctx={ctx} />
          </div>
        }
      />
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
        <p className="text-xs" style={{ color: MUTED }}>
          <b style={{ color: "var(--chu)" }}>{daLoc.length}</b> / {duLieu.length} mã · <span style={{ color: XANH }}>{soTang} tăng</span> · <span style={{ color: DO }}>{soGiam} giảm</span> · {soDung} đứng giá
        </p>
        {/* luu ca ket qua dang loc thanh danh sach theo doi (Danh muc cua toi) */}
        <NutLuuDanhSach dsMa={daLoc.map((r) => r.ma)} coDangNhap={!!nguoiDung} moChuaDangNhap={() => setMoModalTK(true)} />
      </div>

      {/* DIEN THOAI: danh sach the (bang nhieu cot kho doc tren man hinh nho) */}
      <div className="sm:hidden">
        <label className="flex items-center gap-2 text-sm mb-2" style={{ color: MUTED }}>
          Sắp xếp
          <select value={SAP_XEP_DT.some(([k]) => k === sapXepDung.khoa) || cotKT.includes(sapXepDung.khoa) ? sapXepDung.khoa : ""} onChange={(e) => e.target.value && setSapXep({ khoa: e.target.value, chieu: e.target.value === "ma" || e.target.value.startsWith("kt_") ? "asc" : "desc" })} className="flex-1 px-2 py-1.5 rounded-lg text-sm" style={{ background: NEN_CARD, border: `1px solid ${VIEN}`, color: "var(--chu)" }}>
            {!SAP_XEP_DT.some(([k]) => k === sapXepDung.khoa) && !cotKT.includes(sapXepDung.khoa) && <option value="">{cot[sapXepDung.khoa]?.nhan ?? "—"}</option>}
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
        <div className="rounded-2xl border overflow-hidden" style={{ borderColor: VIEN, background: NEN_CARD }}>
          {daLoc.slice(0, soDong).map((r, i) => (
            <Link key={r.ma} href={`/ma/${r.ma}`} className={`flex items-center gap-3 px-3 py-2.5 ${i > 0 ? "border-t" : ""}`} style={{ borderColor: "var(--vien-nhe)" }}>
              <div className="min-w-0 flex-1">
                <p className="flex items-center gap-1.5">
                  <span className="font-bold" style={{ fontFamily: "var(--font-chu)" }}>
                    {r.ma}
                  </span>
                  {r.mat_than && <span style={{ color: DO }}>⚠</span>}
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
              {nenGon.tienDo.some((t) => t.dangTai) ? "Đang tải lịch sử giá, kết quả sẽ hiện dần…" : "Không tìm thấy mã nào khớp bộ lọc hiện tại."}
            </p>
          )}
        </div>
        {daLoc.length > soDong && (
          <div ref={canCuoiRef} className="py-3 text-center">
            <button type="button" onClick={veThem} className="text-sm px-3 py-1.5 rounded-lg border" style={{ borderColor: VIEN, color: PRIMARY }}>
              Hiện thêm ({daLoc.length - soDong} mã)
            </button>
          </div>
        )}
      </div>

      {/* MAY TINH / MAY TINH BANG: bang, tieu de cot dinh khi cuon (cuon trong khung) */}
      <div className="hidden sm:block rounded-2xl border overflow-hidden" style={{ borderColor: VIEN, background: NEN_CARD }}>
        <div className="overflow-auto bang-cuon max-h-[calc(100vh-150px)]">
          <table className="w-full text-sm" style={{ fontFamily: "var(--font-chu)" }}>
            <thead>
              <tr className="text-left" style={{ color: MUTED, fontFamily: "var(--font-chu)" }}>
                {dsCot.map((k) => {
                  const c = cot[k];
                  return (
                    <th
                      key={k}
                      className={`sticky top-0 py-2.5 px-3 font-normal select-none whitespace-nowrap border-b ${c.lay ? "cursor-pointer hover:text-[color:var(--chu)]" : ""} ${c.canPhai ? "text-right" : "text-left"} ${k === "ma" ? "left-0 z-[3]" : "z-[2]"}`}
                      style={{ background: NEN_CARD, borderColor: VIEN }}
                      onClick={() => doiSapXep(k)}
                    >
                      <span className="inline-flex items-center gap-1" data-may={`cot-${k}`}>
                        {c.nhan}
                        {c.lay &&
                          (sapXepDung.khoa === k ? (
                            sapXepDung.chieu === "desc" ? (
                              <ArrowDown size={12} color={PRIMARY} />
                            ) : (
                              <ArrowUp size={12} color={PRIMARY} />
                            )
                          ) : (
                            <ArrowUpDown size={12} opacity={0.35} />
                          ))}
                      </span>
                    </th>
                  );
                })}
              </tr>
            </thead>
            <tbody>
              {daLoc.slice(0, soDong).map((row, i) => (
                <tr key={row.ma} className={`hover:bg-[color:var(--hover-nhe)] transition-colors ${i > 0 ? "border-t" : ""}`} style={{ borderColor: "var(--vien-nhe)" }}>
                  {dsCot.map((k) => {
                    const c = cot[k];
                    return (
                      <td key={k} className={`py-2 px-3 ${c.canPhai ? "text-right" : ""} ${k === "ma" ? "sticky left-0 z-[1]" : ""}`} style={k === "ma" ? { background: NEN_CARD } : undefined}>
                        {c.hien(row, ctx)}
                      </td>
                    );
                  })}
                </tr>
              ))}
              {daLoc.length === 0 && (
                <tr>
                  <td colSpan={dsCot.length} className="py-6 text-center text-sm" style={{ color: MUTED, fontFamily: "var(--font-chu)" }}>
                    {nenGon.tienDo.some((t) => t.dangTai) ? "Đang tải lịch sử giá, kết quả sẽ hiện dần…" : "Không tìm thấy mã nào khớp bộ lọc hiện tại."}
                  </td>
                </tr>
              )}
              {daLoc.length > soDong && (
                <tr ref={canCuoiRef}>
                  <td colSpan={dsCot.length} className="py-3 text-center">
                    <button type="button" onClick={veThem} className="text-xs px-3 py-1.5 rounded-lg border" style={{ borderColor: VIEN, color: PRIMARY, fontFamily: "var(--font-chu)" }}>
                      Hiện thêm ({Math.min(SO_DONG_THEM, daLoc.length - soDong)} / còn {daLoc.length - soDong} mã)
                    </button>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
      <ModalTaiKhoan open={moModalTK} onClose={() => setMoModalTK(false)} onThanhCong={setNguoiDung} tieuDeGoiY="Đăng ký hoặc đăng nhập miễn phí để xem cột Tín hiệu (MUA/BÁN/NẮM GIỮ)." />
    </div>
  );
}

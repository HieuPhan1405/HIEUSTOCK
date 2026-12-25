"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { createPortal } from "react-dom";
import GiaiThichThem from "@/components/GiaiThichThem";
import { createChart, createTextWatermark, createSeriesMarkers, AreaSeries, BarSeries, BaselineSeries, CandlestickSeries, HistogramSeries, LineSeries, CrosshairMode, LineStyle, LineType, PriceScaleMode } from "lightweight-charts";
import { MousePointer2, TrendingUp, MoveUpRight, Minus, SeparatorVertical, Square, Ruler, Trash2, Magnet, PenLine, Undo2, Redo2, ArrowUpRight, Type, Equal, Lock, LockOpen, Spline, BarChartHorizontal, Maximize2, Minimize2, Eraser, Waypoints, Activity, Check, ChevronRight, ChevronDown, ChevronUp, Info, Slash, Compass, ArrowRight, Crosshair, ChartLine, Layers, Frame, Network, Radar, AlignJustify, Columns3, CircleDot, Orbit, Rainbow, Clock, Grid3x3, ChartSpline, Triangle, AudioWaveform, Mountain, Waves, TrendingDown, Target, ChartCandlestick, CornerUpRight, Anchor, RectangleHorizontal, CalendarRange, Scaling, Brush, Highlighter, Rotate3d, Circle, Pentagon, LineSquiggle, StickyNote, Tag, Pin, MessageSquare, MessageCircle, Signpost, Flag, ArrowBigUp, ArrowBigDown, Smile, Eye, EyeOff, LockKeyhole, Repeat, History, Play, Pause, StepForward, X, Bell, BellPlus, Settings, SlidersHorizontal, Camera, Copy, Download, ChevronsRight, RotateCcw } from "lucide-react";
import { tinhIchimoku, tinhIchimokuTuongLai, SO_BUOC_TUONG_LAI, tinhCanBangTuongLai, tinhCanBang, trungBinhDon, THAM_SO_MAC_DINH } from "@/lib/chiBaoKyThuat";
import { ema, emaChuoi, wma, rsi, macd, bollinger, stochastic, mfi, adx, vwapTrongNgay, mcdx, cvd } from "@/lib/chiBaoPhu";
import { homilyDE, homilyTE, homilyKDJ, homilyThaoBan, diemCat, CAI_HONG } from "@/lib/homily";
import { bankerRhythm } from "@/lib/bankerRhythm";
import { CO_BAN_GIA, CO_BAN_PHU, tinhCoBan } from "@/lib/chiBaoCoBan";
import { thamSo, kieuNet, hexRgba, nhanDong, docLuuTru, ghiLuuTru, CO_CAI_DAT, datThamSo, SONG_NHO, SONG_LON } from "@/lib/caiDatChiBao";
import CaiDatChiBao from "@/components/CaiDatChiBao";
import { liquidityTrap } from "@/lib/liquidityTrap";
import { avpt } from "@/lib/avpt";
import { phanKyRSI, phanKyRSISom, phanKyRSIXa } from "@/lib/phanKyRSI";
import { autoFibExt, autoFibHoi } from "@/lib/autoFib";
import { duPhong, tiLeKichBan, tiLeVungDuPhong, LUA_CHON_SO_NEN } from "@/lib/duPhong";
import { vungCungCau, chonVungDeVe } from "@/lib/vungCungCau";
import { duongXuHuong, giaDuong, vachDoiVai, fiboHaiChieu, laCoPhieu, thanhKhoanTB20, NEN_TOI_THIEU, GTGD_TOI_THIEU } from "@/lib/tuVe3TrongMot";
import { hopKhoiLuongLon } from "@/lib/hopKhoiLuongLon";
import BangTuVe, { chuXacSuat } from "@/components/BangTuVe";
import BangWyckoff from "@/components/BangWyckoff";
import { docWyckoff } from "@/lib/wyckoff";
import { docKhungTuan, sucManhTuongDoi } from "@/lib/wyckoffBoiCanh";
import { chinBaiKiem } from "@/lib/wyckoffChinBai";
import { docChuKy, doiChieuChuKy } from "@/lib/wyckoffChuKy";
import { soDoWyckoff } from "@/lib/wyckoffSoDo";
import { vungGocConHieuLuc } from "@/lib/vungCauGoc";
import Link from "next/link";

// VNINDEX khung ngay, dung chung cho bang Wyckoff (tai 1 lan, ghep voi moi ma theo ngay)
const CHI_SO_NGAY = { nen: null };
import { adaptiveSuperTrend } from "@/lib/adaptiveSuperTrend";
import { tinhBankerHienThi, MAU_BANKER } from "@/lib/dongTienBanker";
import { nhanDienMauHinh, nhanDienDangHinhThanh, ketQuaMauHinh, THONG_KE_MAU_HINH } from "@/lib/mauHinh";
import { nhanDienMauHinhNen, THONG_KE_MAU_HINH_NEN } from "@/lib/mauHinhNen";
import { LopVe } from "@/components/veBieuDoLop";
import { CONG_CU_MOI, NHOM_CONG_CU, DS_BIEU_TUONG } from "@/components/veCongCuTV";
import { tinhHoSoKhoiLuong, chonNenChoHoSo, chuanBiNenGio, timDinhKhoiLuong, chonHoTroKhangCu } from "@/lib/volumeProfile";
import { DaiMay, DaiGia, VachNgay, NhanSo, Footprint } from "@/components/bieuDoPlugin";
import { fmt } from "@/components/dungChung";
import BangThongTinBieuDo from "@/components/BangThongTinBieuDo";
import ThongTinMaBieuDo from "@/components/ThongTinMaBieuDo";
import DongTienPhienGon from "@/components/DongTienPhienGon";
import OChonMaPhongTo, { ghiGiuPhongTo, kiemGiuPhongTo, xoaGiuPhongTo } from "@/components/OChonMaPhongTo";
import PanelBenPhaiBieuDo from "@/components/PanelBenPhaiBieuDo";
import { dangTrongPhienGiaoDich } from "@/lib/khungGioVaoLenh";
import { AN_THAN_NEN, KHOA_LOAI_BIEU_DO, LOAI_BIEU_DO, dinhDayKhungNhin, heikinAshi } from "@/lib/loaiBieuDo";
import { anhBieuDo, gioChupVN, taiXuong, chiaSe, khungHinh } from "@/lib/xuatAnh";
import { ChonLoaiNen, NutChupAnh, ThanhDuoi, HopNhapNhanh, MenuChuotPhai, usePhimTatTV } from "@/components/ThanhKieuTV";
import { docCanhBao, luuCanhBao, taoCanhBao, kiemTraCanhBao, hienThongBaoGia, KHOA_CANH_BAO, SU_KIEN_CANH_BAO } from "@/lib/canhBaoGia";
import { soVN, pctVN } from "@/lib/soVN";
import { tinhCatDuoi, muaOVungCao, CAT_DUOI_PCT } from "@/lib/catDuoi";

// Mau cho phan GIAO DIEN (React) dung bien CSS de doi sang/toi; rieng bieu do ve bang canvas khong doc duoc bien CSS nen lay gia tri that qua mauTheoGiaoDien().
const VIEN = "var(--vien)";
const NEN_CARD = "var(--card)";
const TEXT = "var(--chu)";
const MUTED = "var(--mo)";
const PRIMARY = "#6C5CE7";
const XANH = "var(--xanh)";
const DO = "var(--do)";

function mauTheoGiaoDien() {
  const cs = getComputedStyle(document.documentElement);
  const l = (ten) => cs.getPropertyValue(`--${ten}`).trim();
  return { nen: l("card"), chu: l("chu"), mo: l("mo"), vien: l("vien"), luoi: l("vien-nhe"), xanh: l("xanh"), do: l("do"), ma200: l("chu-2"), diemB: l("diem-b") || "#A78BFA", diemDay: l("diem-day") || "#E8DCC4" };
}
// Doi mau bieu do ngay khi nguoi dung doi che do sang/toi (khong can tai lai trang).
function apDungMau(s) {
  const m = mauTheoGiaoDien();
  s.chart.applyOptions({
    layout: { background: { type: "solid", color: m.nen }, textColor: m.mo },
    grid: { vertLines: { color: m.luoi }, horzLines: { color: m.luoi } },
    rightPriceScale: { borderColor: m.vien },
    timeScale: { borderColor: m.vien },
  });
  mauNen(s, m);
  s.ma200.applyOptions({ color: m.ma200 });
  s.lopVe?.datMauGiaoDien({ mo: m.mo, nen: m.nen });
  s.footprint?.datMauChu(m.chu);
}

// Mau nen theo LOAI BIEU DO (lib/loaiBieuDo.js). Khi bat FOOTPRINT luon la nen chi giu VIEN than + rau de thay cac muc gia ben trong.
function mauNen(s, m = mauTheoGiaoDien()) {
  const fp = !!s.footprintBat;
  const kieu = fp ? "nen" : s.loaiNen ?? "nen";
  const an = AN_THAN_NEN.has(kieu); // thanh / duong / vung: nen trong suot, chuoi phu ve thay
  const T = "rgba(0,0,0,0)";
  const nhanGiaCuoi = !an && kieu !== "ha"; // Heikin Ashi: gia cuoi cua nen HA khong phai gia that -> dung duong "Gia that" rieng
  s.candle.applyOptions({
    upColor: an || fp || kieu === "rong" ? T : m.xanh,
    downColor: an || fp ? T : m.do,
    borderVisible: !an && (fp || kieu === "rong"),
    borderUpColor: m.xanh,
    borderDownColor: m.do,
    wickVisible: !an,
    wickUpColor: m.xanh,
    wickDownColor: m.do,
    lastValueVisible: nhanGiaCuoi,
    priceLineVisible: nhanGiaCuoi,
  });
  if (s.giaPhu) {
    if (s.giaPhuLoai === "thanh") s.giaPhu.applyOptions({ upColor: m.xanh, downColor: m.do });
    else if (s.giaPhuLoai === "duong") s.giaPhu.applyOptions({ color: "#8B7CF6" });
    else s.giaPhu.applyOptions({ lineColor: "#8B7CF6", topColor: "rgba(139,124,246,0.35)", bottomColor: "rgba(139,124,246,0.02)" });
  }
}

// Kieu "cham tron" cho duong tuong lai: tat duong noi, chi hien diem.
const CHAM = { lineVisible: false, pointMarkersVisible: true, pointMarkersRadius: 1.5 };

const MAU = {
  tenkan: "#3B9EFF",
  kijun: "#FF8C00",
  spanA: "rgba(34,197,94,0.75)",
  spanB: "rgba(239,68,68,0.75)",
  chikou: "#EAB308",
  cb1: "#A78BFA",
  cb2: "#E879F9",
  ma20: "#F472B6",
  ma50: "#2DD4BF",
  ma200: "#E5E7EB", // chi la gia tri du phong - mau that cua duong MA200 lay theo che do sang/toi (mauTheoGiaoDien().ma200)
};

const SO_NEN_DIEN_THOAI = 55;
const O_TRONG_DIEN_THOAI = 12;
// Khung TUAN tai lich su dai (kt=WD, toi 3000 phien ~ 12 nam) de xem rong duoc nhu khung thang; kt=W chi ~4 nam (Hieu, 22/12: "sao khung hinh ngan vay").
const ktGia = (kt) => (kt === "W" ? "WD" : kt);
const KHOANG = [
  { nhan: "3T", nen: 63 },
  { nhan: "6T", nen: 126 },
  { nhan: "1N", nen: 252 },
  { nhan: "3N", nen: 756 },
  { nhan: "Tất cả", nen: 0 },
];
// Khung nho trong ngay (nen 1 gio / 30 / 15 / 5 phut): thoi gian nen la giay Unix da cong 7 gio (xem lib/lichSuGia.js layNenNoiNgay) - hien dung GIO VIET NAM. So nen moi ngay giao dich: 1H = 5, 30P = 9, 15P = 16, 5P = 48.
const KHUNG_CHON = [
  { khoa: "D", nhan: "Ngày" },
  { khoa: "W", nhan: "Tuần" },
  { khoa: "MO", nhan: "Tháng" },
  { khoa: "H", nhan: "1 giờ" },
  { khoa: "M30", nhan: "30 phút" },
  { khoa: "M15", nhan: "15 phút" },
  { khoa: "M5", nhan: "5 phút" },
  { khoa: "M1", nhan: "1 phút" },
];
// Thanh khung thoi gian kieu TradingView (1 hang chu ngan): 1p 5p 15p 30p 1G Ngay Tuan
const KHUNG_NHANH = [
  { khoa: "M1", nhan: "1p", ten: "1 phút" },
  { khoa: "M5", nhan: "5p", ten: "5 phút" },
  { khoa: "M15", nhan: "15p", ten: "15 phút" },
  { khoa: "M30", nhan: "30p", ten: "30 phút" },
  { khoa: "H", nhan: "1G", ten: "1 giờ" },
  { khoa: "D", nhan: "Ngày", ten: "Khung ngày" },
  { khoa: "W", nhan: "Tuần", ten: "Khung tuần" },
  { khoa: "MO", nhan: "Tháng", ten: "Khung tháng" },
];
const NEN_MOI_NGAY = { H: 5, M30: 9, M15: 16, M5: 48, M1: 241 };
const BUOC_PHUT = { H: 60, M30: 30, M15: 15, M5: 5, M1: 1 };
const laNoiNgay = (kt) => kt in BUOC_PHUT;
const khoangNoiNgay = (kt) => [{ nhan: "1T", nen: 5 * NEN_MOI_NGAY[kt] }, { nhan: "2T", nen: 10 * NEN_MOI_NGAY[kt] }, { nhan: "1th", nen: 21 * NEN_MOI_NGAY[kt] }, { nhan: "Tất cả", nen: 0 }];
// Nen ke tiep (giay, da cong 7 gio) theo cac phien 9:00-11:30 va 13:00-14:45, bo qua T7 / CN - dung ve "may tuong lai" o khung nho.
function nenNoiNgayKeTiep(t, kt) {
  const s = BUOC_PHUT[kt];
  const d = new Date(t * 1000);
  const ph = d.getUTCHours() * 60 + d.getUTCMinutes();
  const moc = [];
  for (let m = 540; m < 690; m += s) moc.push(m);
  for (let m = 780; m < 885; m += s) moc.push(m);
  const nx = moc.find((m) => m > ph);
  if (nx != null) return t + (nx - ph) * 60;
  const e = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
  do e.setUTCDate(e.getUTCDate() + 1);
  while ([0, 6].includes(e.getUTCDay()));
  return e.getTime() / 1000 + moc[0] * 60;
}
// Nhan thoi gian cua 1 nen: nen ngay / tuan = "yyyy-mm-dd" -> "dd/mm/yyyy"; nen khung nho = giay -> "dd/mm/yyyy hh:mm" (gio Viet Nam).
const nhanThoiGian = (t) => {
  if (typeof t !== "number") return String(t).split("-").reverse().join("/");
  const d = new Date(t * 1000);
  const p = (x) => String(x).padStart(2, "0");
  return `${p(d.getUTCDate())}/${p(d.getUTCMonth() + 1)}/${d.getUTCFullYear()} ${p(d.getUTCHours())}:${p(d.getUTCMinutes())}`;
};

// Bollinger: mau CAM (de thay tren ca nen toi lan sang, khac hang Ichimoku / MA / EMA), dai tren + duoi net 2px, duong giua net dut, vung giua to nhe.
const MAU_BB = "#F59E0B";
const MAU_BB_NEN = "rgba(245,158,11,0.13)";
const MAU_VWAP = "#E879F9";
const MAU_CAT_DUOI = "#FF4FA3"; // duong cat duoi 15% cua lenh dang giu (lib/catDuoi.js)
const MLST_LEN = "#22C55E"; // ML Adaptive SuperTrend: mau duong tang / giam (hex 6 so de ghep do trong suot)
const MLST_XUONG = "#EF4444";
const CONG_TAT = [
  { khoa: "ichimoku", nhan: "Ichimoku", mau: MAU.kijun },
  { khoa: "canBang", nhan: "Cân bằng dài hạn", mau: MAU.cb1 },
  { khoa: "ma", nhan: "MA 20/50/200", mau: MAU.ma20 },
  { khoa: "ema", nhan: "EMA 9/21", mau: "#22D3EE" },
  { khoa: "boll", nhan: "Bollinger", mau: MAU_BB },
  { khoa: "vwap", nhan: "VWAP", mau: MAU_VWAP }, // chi khung trong ngay (bat dau lai moi phien)
  { khoa: "footprint", nhan: "Footprint (mua / bán chủ động)", mau: "#22C55E" }, // chi VN30F1M o khung trong ngay (tick that DNSE, lib/footprint.js)
  { khoa: "chiaNgay", nhan: "Chia ngày", mau: "#94A3B8" }, // chi khung trong ngay: vach doc net dut giua cac phien + nhan ngay
  { khoa: "vp", nhan: "Volume Profile", mau: "#F6C544" },
  { khoa: "htkc", nhan: "Hỗ trợ / Kháng cự (KL)", mau: "#38BDF8" },
  { khoa: "mlst", nhan: "ML Adaptive SuperTrend", mau: "#00C9A7" }, // lib/adaptiveSuperTrend.js - so 1/2/3 = muc bien dong (kiem dinh 17/11/2026: tin hieu doi chieu khong hon SuperTrend thuong)
  { khoa: "wyckoff", nhan: "Wyckoff: pha, cung cầu, mốc", mau: "#A855F7" }, // lib/wyckoff.js + components/BangWyckoff.js - doc cau truc, KHONG phai tin hieu (kiem dinh 21/12/2026)
  { khoa: "cungCau", nhan: "Vùng cung cầu", mau: "#F59E0B" }, // lib/vungCungCau.js - tu video VT Markets 18/11/2026, chi la cong cu ve tham khao (chua kiem dinh)
  { khoa: "vungGoc", nhan: "Cầu gốc / cung gốc", mau: "#0EA5E9" }, // lib/vungCauGoc.js - cach Duc Trong chon vung canh; kiem dinh 23/12/2026: khong hon muc gia bat ky
  { khoa: "autoFib", nhan: "Auto Fib Extension", mau: "#14B8A6" }, // lib/autoFib.js - chi la cong cu ve tham khao (kiem dinh 16/11/2026: khong du doan duoc dinh)
  { khoa: "autoFibHoi", nhan: "Auto Fib Retracement", mau: "#2962FF" }, // lib/autoFib.js autoFibHoi - chi la cong cu ve tham khao (ti le Fibonacci khong hon ti le bat ky)
  { khoa: "duPhong", nhan: "Dự phóng 10 nến", mau: "#8B5CF6" }, // lib/duPhong.js - vung 8/10 va muc dich 2 kich ban dung nhu kiem dinh; HUONG thi khong du doan duoc (~50/50)
];
// TU VE (29/11/2026, lib/tuVe3TrongMot.js + lib/hopKhoiLuongLon.js): moi cong cu mot chip rieng; ket qua kiem dinh va gioi han ghi ngay duoi bieu do (components/BangTuVe.js).
const NHOM_TU_VE = "Tự vẽ (đã kiểm định)";
const TU_VE = [
  { khoa: "tuFib", nhan: "Fibonacci 2 chiều: tăng tới / giảm tới", mau: "#8B5CF6" },
  { khoa: "tuHTKC", nhan: "Hỗ trợ / Kháng cự đổi vai", mau: "#14B8A6" },
  { khoa: "tuTL", nhan: "Đường xu hướng tự động", mau: "#84CC16" },
  { khoa: "tuKL", nhan: "Hộp hỗ trợ / kháng cự khối lượng lớn", mau: "#F97316" }, // lib/hopKhoiLuongLon.js (sua tu ChartPrime, MPL 2.0)
];
const MAU_TV_TANG = "#089981";
const MAU_TV_GIAM = "#F23645";
// Ho tro / khang cu THAM KHAO theo khoi luong: dinh khoi luong cua SO_NEN_HTKC nen gan nhat (khung ngay ~6 thang; khung tuan lay 26 tuan)
const SO_NEN_HTKC = { D: 120, W: 26, MO: 12 };
const MAU_HO_TRO = "#22C55E";
const MAU_KHANG_CU = "#EF4444";
// Chi bao PHU o cua so rieng phia duoi (moi chi bao 1 khung): bat / tat bang chip.
const CHI_BAO_PHU = [
  { khoa: "rsi", nhan: "RSI 14", mau: "#A78BFA" },
  { khoa: "macd", nhan: "MACD", mau: "#60A5FA" },
  { khoa: "stoch", nhan: "Stochastic", mau: "#FBBF24" },
  { khoa: "mfi", nhan: "MFI 14", mau: "#2DD4BF" },
  { khoa: "cvd", nhan: "CVD (ước lượng từ nến)", mau: "#F97316" }, // lib/chiBaoPhu.js cvd: delta khoi luong luy ke xap xi tu H / L / C (khong co du lieu tung lenh); khung trong ngay dat lai moi phien
  { khoa: "adx", nhan: "ADX 14", mau: "#F472B6" },
  { khoa: "mcdx", nhan: "MCDX", mau: "#EF4444" }, // Banker (do) / Hot Money (vang) / Retailer (xanh) - lib/chiBaoPhu.js mcdx
  { khoa: "bkr", nhan: "Banker Rhythm", mau: "#3B82F6" }, // lib/bankerRhythm.js: "2 rau" chi do vi tri gia trong bien do 15 phien (KHONG phai dong tien that); kiem dinh 21/11/2026: khong co loi the rieng
  { khoa: "dongTien", nhan: "Dòng tiền", mau: "#22C55E" }, // Banker Fund Flow (lib/dongTienBanker.js): chi la chi bao hien thi, KHONG phai tin hieu mua / ban
];
// HOMILY CHART (21/11/2026): bo chi bao phong theo ma cong khai cua phan mem Homily (lib/homily.js, nguon o Desktop/Homily-Code). Chi la chi bao HIEN THI / THAM KHAO:
// kiem dinh 389 ma cho thay mau nen DE / TE, giao cat, J cat 50, Taichi... khong co loi the thong ke rieng le (xem memory project_homily_kiem_dinh). Mau theo quy uoc Homily: DO = tien vao / tang, XANH LA = tien ra / giam.
const NHOM_HOMILY = "Homily Chart (tham khảo, chưa có lợi thế)";
const HOMILY_GIA = [
  { khoa: "hmTE", nhan: "TE 趋势王 (xu hướng)", mau: "#D946EF" },
  { khoa: "hmJinChu", nhan: "进出 (EMA 8 · 20)", mau: "#EAB308" },
  { khoa: "hmCaiHong", nhan: "彩虹 (16 đường EMA)", mau: "#F97316" },
  { khoa: "hmTongDao", nhan: "通道 (Bollinger 10)", mau: "#38BDF8" },
  { khoa: "hmStrong", nhan: "强势信号 (J cắt 50)", mau: "#3B82F6" },
  { khoa: "hmYeuThe", nhan: "弱势抄底", mau: "#06B6D4" },
  { khoa: "hmThaoBan", nhan: "操盘王 (买 / 卖)", mau: "#FB923C" },
  { khoa: "hmTaichi", nhan: "Taichi (RSI 9: 20 / 80)", mau: "#FACC15" },
];
const HOMILY_PHU = [
  { khoa: "hmDE", nhan: "DE 背离王 (dòng tiền)", mau: "#EF4444" }, // Deviation Expert: nen do = tien vao, xanh = tien ra; da doi chieu so voi phan mem Homily (PLX 20/11/2026 = -2,987)
  { khoa: "hmKDJ", nhan: "KDJ 9·3·3 (强势信号)", mau: "#3B82F6" },
];
// CHI BAO TRADINGVIEW DA KIEM DINH (21/11/2026): viet lai bang JS tu logic cong khai (MPL 2.0), chi la chi bao HIEN THI / THAM KHAO - ca hai KHONG co loi the khi dung de vao lenh (xem memory project_pine_liquidity_fibo_flip, project_he_thong_danh_ngan).
// Khong dua "Fibonacci Swing Flip [MarkitTick]" len vi giay phep CC BY-NC-SA 4.0 (phi thuong mai) khong hop voi trang co thu phi.
const NHOM_TV = "Chỉ báo TradingView đã kiểm định (tham khảo)";
const TV_GIA = [
  { khoa: "tvTrap", nhan: "Liquidity Trap Radar (quét thanh khoản)", mau: "#A3E635" },
  { khoa: "tvAvpt", nhan: "Anchored VWAP Pullback (AVPT)", mau: "#00E6A8" },
];
const TV_XANH = "#00E6A8";
const TV_DO = "#FF3B69";
const HM_DO = "#EF4444";
const HM_XANH = "#22C55E";
const SO_NEN_DANH_DAU_HM = 300; // chi gan nhan tren ~300 nen cuoi cho do roi
// RSI phan ky (lib/phanKyRSI.js): 2 day / dinh gia lien tiep nguoc chieu RSI - chi la DIEU KIEN THAM KHAO, nghien cuu 2026-10-16 tren 390 ma cho thay KHONG co loi the thong ke rieng le.
const CHI_BAO_PK = { khoa: "phanKy", nhan: "RSI phân kỳ", mau: "#34D399" };
// BANG CHI BAO HAI COT (24/12/2026, Hieu: "cach trinh bay bang chi bao web kia hay, hoc theo"): cot trai = lop rieng cua CloudStock, cot phai = chi bao co ban,
// nhom chi de tham khao (dong tien, Homily, TradingView) gap lai phia duoi. Moi dong: gach mau, ten, cong tac gat; dang bat va co thong so thi co nut cai dat.
const MENU_CO_BAN = ["ichimoku", "ma", "ema", "boll", "vwap", "chiaNgay", "footprint", "mlst", "rsi", "macd", "stoch", "mfi", "cvd", "adx", ...[...CO_BAN_GIA, ...CO_BAN_PHU].map((c) => c.khoa)];
const MENU_THEM = ["mcdx", "bkr", "dongTien", ...HOMILY_GIA.map((c) => c.khoa), ...HOMILY_PHU.map((c) => c.khoa), ...TV_GIA.map((c) => c.khoa)];
const MENU_DAU = ["vung", "catDuoi", "diemB", "batDay", "canBang"]; // len dau cot trai, theo thu tu nay
const SO_PK_HIEN = 8; // chi ve SO_PK_HIEN phan ky gan nhat moi loai (tranh roi bieu do)
const SO_PK_SOM_HIEN = 3; // phan ky SOM (mau vang): chi ve 3 cai gan nhat moi loai
const MAU_PK_SOM = "#FBBF24";
const SO_PK_XA_HIEN = 3; // phan ky XA (xanh da troi, net dut dai): 2 day / dinh KHONG lien ke, chi ve 3 cai gan nhat moi loai
const MAU_PK_XA = "#38BDF8";
const CHIEU_CAO_PHU = 140;
const CHI_SO = new Set(["VNINDEX", "VN30", "VN30F1M", "HNXINDEX", "UPCOMINDEX"]);
const CHIEU_CAO_THANH_DUOI = 33; // thanh khoang thoi gian duoi day (components/ThanhKieuTV.js)

// Bieu tuong Fibonacci thoai lui (4 vach ngang + duong cheo net dut) - lucide khong co
function IconFib({ size = 16, strokeWidth = 2 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M3 5h18M3 10h18M3 15h18M3 20h18" />
      <path d="M6 20 18 5" strokeDasharray="2 2.5" />
    </svg>
  );
}

// Cong cu ke ve (components/veBieuDoLop.js)
const CONG_CU_VE_GOC = [
  { khoa: "xuHuong", nhan: "Xu hướng", Icon: TrendingUp },
  { khoa: "tia", nhan: "Tia", Icon: MoveUpRight },
  { khoa: "ngang", nhan: "Ngang", Icon: Minus },
  { khoa: "doc", nhan: "Dọc", Icon: SeparatorVertical },
  { khoa: "chuNhat", nhan: "Chữ nhật", Icon: Square },
  { khoa: "fib", nhan: "Fibonacci thoái lui", Icon: IconFib },
  { khoa: "thuoc", nhan: "Thước đo", Icon: Ruler },
  { khoa: "gapKhuc", nhan: "Đường dẫn", Icon: Spline },
  { khoa: "frvp", nhan: "Volume Profile vùng chọn", Icon: BarChartHorizontal },
  { khoa: "kenh", nhan: "Kênh song song", Icon: Equal, goiY: "bấm 3 điểm để vẽ" },
  { khoa: "fibMoRong", nhan: "Fibonacci mở rộng dựa trên xu hướng", Icon: Waypoints, goiY: "bấm 3 điểm A (đầu nhịp), B (cuối nhịp), C (điểm hồi); mục tiêu = C + m × (B − A)" },
  { khoa: "mui", nhan: "Mũi tên", Icon: ArrowUpRight },
  { khoa: "chu", nhan: "Ghi chú", Icon: Type },
];
// Nhom cong cu o thanh ben trai (kieu TradingView): bam bieu tuong = dung cong cu vua dung cua nhom, bam mui ten nho = mo danh sach
const NHOM_VE = NHOM_CONG_CU; // bo tri nhom + tieu muc: components/veCongCuTV.js
// Bieu tuong cho cac cong cu thuoc bo TradingView (veCongCuTV.js)
const ICON_MOI = {
  thongTinDuong: Info, duongKeoDai: Slash, gocXuHuong: Compass, tiaNgang: ArrowRight, duongCat: Crosshair, hoiQuy: ChartLine, dinhDayPhang: Layers, kenhRoi: Frame,
  cayChia: Network, cayChiaSchiff: Network, cayChiaSchiffSua: Network, quatCayChia: Radar,
  kenhFib: AlignJustify, vungThoiGianFib: Columns3, quatFib: Radar, thoiGianFibXuHuong: Clock, vongFib: CircleDot, xoanOcFib: Orbit, cungFib: Rainbow, hopGann: Grid3x3, oVuongGann: Grid3x3, quatGann: Radar,
  xabcd: ChartSpline, cypher: ChartSpline, abcd: Waypoints, tamGiacMH: Triangle, baLucDay: AudioWaveform, vaiDauVai: Mountain,
  elliottXungLuc: Waves, elliottDieuChinh: Waves, elliottTamGiac: Waves, elliottKepDoi: Waves, elliottBaPhuc: Waves, chuKy: Repeat, chuKyThoiGian: Waves, duongSin: AudioWaveform,
  viTheMua: TrendingUp, viTheBan: TrendingDown, duBao: Target, mauThanhNen: ChartCandlestick, phepChieu: CornerUpRight, vwapNeo: Anchor, vungGia: RectangleHorizontal, vungNgay: CalendarRange, vungGiaNgay: Scaling,
  co: Brush, butDanhDau: Highlighter, chuNhatXoay: Rotate3d, tronTron: Circle, elip: Circle, tamGiacHinh: Triangle, daGiac: Pentagon, cung: Spline, duongCong: LineSquiggle, duongCongKep: LineSquiggle,
  chuNeo: Type, ghiChu: StickyNote, ghiChuGia: Tag, ghim: Pin, chuThichBong: MessageSquare, binhLuan: MessageCircle, nhanGia: Tag, bienBao: Signpost, coHieu: Flag, muiKhoi: ArrowUpRight, muiLenCT: ArrowBigUp, muiXuongCT: ArrowBigDown,
};
const CONG_CU_VE = [
  ...CONG_CU_VE_GOC,
  ...Object.entries(CONG_CU_MOI).map(([khoa, d]) => ({ khoa, nhan: d.nhan, Icon: ICON_MOI[khoa] ?? Smile, goiY: d.goiY, bieuTuong: DS_BIEU_TUONG.find((b) => b[0] === khoa)?.[1] })),
];
const MAU_VE = ["#F6C544", "#3B9EFF", "#22C55E", "#EF4444", "#E879F9", "#E5E7EB"];
// SO SANH NHIEU MA (20/11/2026): duong gia dong cua cua ma khac, quy ve CUNG DIEM XUAT PHAT voi ma chinh tai nen dau khung nhin (doi khung nhin thi quy lai) -> nhin do doc la thay manh / yeu hon.
const MAU_SO_SANH = ["#F59E0B", "#22D3EE", "#E879F9", "#A3E635"];
const THANG_GIA = [
  { khoa: "thuong", nhan: "Thường" },
  { khoa: "log", nhan: "Log" },
  { khoa: "pct", nhan: "%" },
];
// Gia cham muc canh bao: thong bao he thong (neu da cho phep) + dong chu tren bieu do.
function baoChamGia(vuaBao, setThongBao) {
  const chu = vuaBao.map((c) => `${c.ma} ${c.huong === "len" ? "≥" : "≤"} ${soVN(c.gia, 2, true)} (giá ${soVN(c.giaKhiBao, 2, true)})`).join(" · ");
  setThongBao(chu);
  for (const c of vuaBao) hienThongBaoGia(`${c.ma} chạm mức cảnh báo`, `Giá ${soVN(c.giaKhiBao, 2, true)} ${c.huong === "len" ? "≥" : "≤"} ${soVN(c.gia, 2, true)}`, `/bieu-do?ma=${c.ma}`);
}
const khoaLuu = (ma, kt) => `cs-ve|${ma}|${kt}`; // kieu cu (truoc 20/11/2026): moi khung 1 bo hinh, diem theo chi so nen cua khung do
// HINH VE DUNG CHUNG MOI KHUNG (20/11/2026): 1 bo hinh / ma, moi diem { i, p } luu them ms (thoi diem cua diem) -> mo khung khac thi doi ms ra chi so nen cua khung do.
const khoaLuuChung = (ma) => `cs-ve|${ma}|*`;
const laDiemVe = (v) => v != null && typeof v === "object" && typeof v.i === "number" && typeof v.p === "number";
function doiDiemHinh(ds, f) {
  return ds.map((h) => {
    const o = { ...h };
    for (const [k, v] of Object.entries(h)) {
      if (laDiemVe(v)) o[k] = f(v);
      else if (Array.isArray(v) && v.length > 0 && v.every(laDiemVe)) o[k] = v.map(f);
    }
    return o;
  });
}
function docLuu(k) {
  try {
    const t = localStorage.getItem(k);
    const v = t ? JSON.parse(t) : null;
    return Array.isArray(v) ? v : null;
  } catch {
    return null;
  }
}

// NUT VUONG cua THANH CONG CU VE DOC ben trai (bo cuc kieu FireAnt Charts, chi trang /bieu-do): chi bieu tuong, ten o title.
function NutDoc({ chon = false, onClick, title, disabled = false, mau, children }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      title={title}
      aria-label={title}
      aria-pressed={chon}
      className="w-9 h-9 shrink-0 rounded-lg flex items-center justify-center hover:bg-[color:var(--hover-nhe)]"
      style={{ background: chon ? "rgba(108,92,231,0.22)" : undefined, color: chon ? "var(--chu)" : mau ?? "var(--mo)", opacity: disabled ? 0.4 : 1, cursor: disabled ? "default" : "pointer" }}
    >
      {children}
    </button>
  );
}

const VachDoc = () => <span className="w-6 h-px my-1 shrink-0" style={{ background: VIEN }} aria-hidden="true" />;
// THANH CONG CU VE BEN TRAI kieu TradingView: bieu tuong rieng tung nhom (Duong / Fibonacci / Hinh / Do), mui ten nho mo danh sach; ben duoi hit gia, giu cong cu, mau, xoa.
function ThanhVeTrai({ congCu, chonCongCu, giuCongCu, setGiuCongCu, hitGia, setHitGia, chonVe, xoaChon, soHinhVe, xoaHet, mauVe, setMauVe, cao, anHet, setAnHet, khoaHet, setKhoaHet, veMoiKhung, doiVeMoiKhung, chonVeMoiKhung, doiKhungHinhChon }) {
  const [mo, setMo] = useState(null); // { khoa, top, left }; khoa = "mau" cho bang mau
  const [cuoi, setCuoi] = useState({});
  useEffect(() => {
    if (!mo) return;
    const dong = (e) => {
      if (e.target.closest?.("[data-flyout]")) return;
      setMo(null);
    };
    const esc = (e) => e.key === "Escape" && setMo(null);
    document.addEventListener("mousedown", dong);
    document.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("mousedown", dong);
      document.removeEventListener("keydown", esc);
    };
  }, [mo]);
  const dsCC = Object.fromEntries(CONG_CU_VE.map((c) => [c.khoa, c]));
  const moDs = (khoa, el) => {
    const r = el.getBoundingClientRect();
    setMo((c) => (c?.khoa === khoa ? null : { khoa, top: r.top, left: r.right + 8 }));
  };
  const nhomMo = mo && NHOM_VE.find((n) => n.khoa === mo.khoa);
  return (
    <div className="hidden md:flex flex-col items-center gap-0.5 py-2 px-1.5 border-r overflow-y-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden" style={{ borderColor: VIEN, ...(cao ? { height: cao } : {}) }} role="toolbar" aria-label="Công cụ vẽ" data-may="cong-cu-ve">
      <NutDoc chon={congCu === null} onClick={() => chonCongCu(null)} title="Con trỏ: kéo, thu phóng biểu đồ; bấm vào hình vẽ để chọn">
        <MousePointer2 size={18} strokeWidth={2} />
      </NutDoc>
      <VachDoc />
      {NHOM_VE.map((n) => {
        const dsTen = n.ds.filter((k) => !k.startsWith("#"));
        const dangDung = dsTen.includes(congCu);
        const khoaHien = dangDung ? congCu : cuoi[n.khoa] ?? dsTen[0];
        const cc = dsCC[khoaHien];
        const Icon = cc.Icon;
        return (
          <div key={n.khoa} className="relative flex items-center" data-flyout>
            <NutDoc chon={dangDung} onClick={() => chonCongCu(khoaHien)} title={`${cc.nhan}${cc.goiY ? ": " + cc.goiY : ""}`}>
              {cc.bieuTuong ? <span className="text-[16px] leading-none">{cc.bieuTuong}</span> : <Icon size={18} strokeWidth={2} />}
            </NutDoc>
            <button type="button" onClick={(e) => moDs(n.khoa, e.currentTarget.parentElement)} aria-label={`Danh sách: ${n.nhan}`} aria-expanded={mo?.khoa === n.khoa} className="absolute -right-1 top-1/2 -translate-y-1/2 w-3.5 h-6 rounded-sm flex items-center justify-center cursor-pointer hover:bg-[color:var(--hover-nhe)]" style={{ color: "var(--mo)" }}>
              <ChevronRight size={11} strokeWidth={2.5} />
            </button>
          </div>
        );
      })}
      <VachDoc />
      <NutDoc chon={hitGia} onClick={() => setHitGia((v) => !v)} title="Hít giá: điểm vẽ tự bám vào Mở / Cao / Thấp / Đóng của nến gần nhất">
        <Magnet size={17} strokeWidth={2} />
      </NutDoc>
      <NutDoc chon={giuCongCu} onClick={() => setGiuCongCu((v) => !v)} title="Giữ công cụ: vẽ xong vẫn giữ công cụ đang chọn để vẽ tiếp (Esc để thoát)">
        {giuCongCu ? <Lock size={17} strokeWidth={2} /> : <LockOpen size={17} strokeWidth={2} />}
      </NutDoc>
      <NutDoc chon={khoaHet} onClick={() => setKhoaHet((v) => !v)} title="Khóa tất cả hình vẽ: không chọn / kéo được khi đang khóa">
        <LockKeyhole size={17} strokeWidth={2} />
      </NutDoc>
      <NutDoc chon={anHet} onClick={() => setAnHet((v) => !v)} title={anHet ? "Hiện lại tất cả hình vẽ" : "Ẩn tất cả hình vẽ"}>
        {anHet ? <EyeOff size={17} strokeWidth={2} /> : <Eye size={17} strokeWidth={2} />}
      </NutDoc>
      <NutDoc chon={veMoiKhung} onClick={doiVeMoiKhung} title={veMoiKhung ? "Hình vẽ mới đang hiện ở MỌI khung thời gian. Bấm để hình mới chỉ hiện ở khung đang vẽ" : "Hình vẽ mới chỉ hiện ở khung đang vẽ. Bấm để hình mới hiện ở mọi khung thời gian"}>
        <Layers size={17} strokeWidth={2} />
      </NutDoc>
      <div className="relative" data-flyout>
        <NutDoc onClick={(e) => moDs("mau", e.currentTarget.parentElement)} title="Màu nét vẽ">
          <span className="w-4 h-4 rounded-full" style={{ background: mauVe, outline: `2px solid ${VIEN}`, outlineOffset: 1 }} />
        </NutDoc>
      </div>
      <VachDoc />
      <NutDoc disabled={!chonVe} chon={!!chonVe && chonVeMoiKhung} onClick={doiKhungHinhChon} title={!chonVe ? "Chọn 1 hình vẽ để đổi: chỉ hiện ở khung này / hiện ở mọi khung" : chonVeMoiKhung ? "Hình đang chọn hiện ở mọi khung. Bấm để chỉ hiện ở khung này" : "Hình đang chọn chỉ hiện ở khung này. Bấm để hiện ở mọi khung"}>
        <Frame size={17} strokeWidth={2} />
      </NutDoc>
      <NutDoc disabled={!chonVe} mau={chonVe ? DO : undefined} onClick={xoaChon} title="Xóa hình đang chọn (phím Delete)">
        <Trash2 size={17} strokeWidth={2} />
      </NutDoc>
      <NutDoc disabled={soHinhVe === 0} onClick={xoaHet} title={`Xóa tất cả hình vẽ của mã này${soHinhVe > 0 ? ` (${soHinhVe})` : ""}`}>
        <Eraser size={17} strokeWidth={2} />
      </NutDoc>
      {nhomMo && createPortal(
        <div data-flyout className="fixed z-[400] w-[290px] rounded-lg border shadow-xl py-1 overflow-y-auto" style={{ top: Math.max(8, Math.min(mo.top, (typeof window !== "undefined" ? window.innerHeight : 800) - 440)), left: mo.left, maxHeight: "min(430px, calc(100vh - 16px))", background: NEN_CARD, borderColor: VIEN }} role="menu" aria-label={nhomMo.nhan}>
          {nhomMo.ds.map((k) => {
            if (k.startsWith("#")) return <p key={k} className="px-3 pt-2 pb-1 text-[11px] font-semibold tracking-wide" style={{ color: MUTED, fontFamily: "'Open Sans', sans-serif" }}>{k.slice(1)}</p>;
            const c = dsCC[k], Icon = c.Icon, dang = congCu === k;
            return (
              <button key={k} type="button" role="menuitem" onClick={() => { setCuoi((x) => ({ ...x, [nhomMo.khoa]: k })); chonCongCu(k); setMo(null); }} title={c.goiY} className="w-full flex items-center gap-3 px-3 h-9 text-[13px] cursor-pointer hover:bg-[color:var(--hover-nhe)] text-left" style={{ color: dang ? TEXT : "var(--chu)", background: dang ? "rgba(108,92,231,0.18)" : undefined, fontFamily: "'Open Sans', sans-serif" }}>
                {c.bieuTuong ? <span className="text-[17px] leading-none w-[17px] text-center">{c.bieuTuong}</span> : <Icon size={17} strokeWidth={2} />}
                <span className="flex-1">{c.nhan}</span>
              </button>
            );
          })}
        </div>,
        document.body
      )}
      {mo?.khoa === "mau" && createPortal(
        <div data-flyout className="fixed z-[400] rounded-lg border shadow-xl p-2 flex gap-2" style={{ top: mo.top, left: mo.left, background: NEN_CARD, borderColor: VIEN }} role="menu" aria-label="Màu nét vẽ">
          {MAU_VE.map((m) => (
            <button key={m} type="button" onClick={() => { setMauVe(m); setMo(null); }} aria-label={`Màu ${m}`} aria-pressed={mauVe === m} className="w-6 h-6 rounded-full cursor-pointer" style={{ background: m, outline: mauVe === m ? `2px solid ${TEXT}` : "none", outlineOffset: 2 }} />
          ))}
        </div>,
        document.body
      )}
    </div>
  );
}

// Ngay giao dich ke tiep (bo qua T7/CN; khong biet ngay le) dung de ve "may tuong lai" - chi mang tinh hien thi.
function ngayTuongLai(ngayCuoi, k, tuan) {
  const d = new Date(`${ngayCuoi}T00:00:00Z`);
  if (tuan === "MO") {
    d.setUTCDate(1); // nen thang gan nhan = ngay giao dich dau thang -> nen tuong lai k = ngay 1 cua thang thu k ke tiep
    d.setUTCMonth(d.getUTCMonth() + k);
  } else if (tuan) {
    d.setUTCDate(d.getUTCDate() + 7 * k);
  } else {
    let con = k;
    while (con > 0) {
      d.setUTCDate(d.getUTCDate() + 1);
      const thu = d.getUTCDay();
      if (thu !== 0 && thu !== 6) con--;
    }
  }
  return d.toISOString().slice(0, 10);
}

function tinhChiBao(nen, khung, cd) {
  const tuan = khung === "W" ? true : khung === "MO" ? "MO" : false;
  const n = nen.length;
  const bars = nen.map((b) => ({ h: b.h, l: b.l, c: b.c }));
  const tIch = thamSo(cd, "ichimoku"), tCb = thamSo(cd, "canBang"), tMa = thamSo(cd, "ma");
  const dich = tIch.dichMay;
  const thoiGian = nen.map((b) => b.t);
  for (let k = 1; k <= dich + SO_BUOC_TUONG_LAI.spanB; k++) thoiGian.push(laNoiNgay(khung) ? nenNoiNgayKeTiep(thoiGian[thoiGian.length - 1], khung) : ngayTuongLai(nen[n - 1].t, k, tuan)); // dich: may goc; them spanB buoc de ve cham Senkou B tuong lai

  const ich = tinhIchimoku(bars, tIch);
  const tl = tinhIchimokuTuongLai(bars, tIch);
  const tlCb = tinhCanBangTuongLai(bars, tCb);
  const chamTL = (ds, dichThem) => ds.map(({ k, value }) => ({ time: thoiGian[n - 1 + k + dichThem], value })).filter((x) => x.time);
  const cb = tinhCanBang(bars, tCb);
  const dong = (mang) => {
    const kq = [];
    mang.forEach((v, i) => {
      if (v != null) kq.push({ time: thoiGian[i], value: v });
    });
    return kq;
  };
  const dai = (a, b) => {
    const kq = [];
    for (let i = 0; i < a.length; i++) if (a[i] != null && b[i] != null) kq.push({ time: thoiGian[i], a: a[i], b: b[i] });
    return kq;
  };
  const dongMA = (len) => dong(trungBinhDon(bars, len));

  return {
    n,
    tenkan: dong(ich.tenkan),
    kijun: dong(ich.kijun),
    spanA: dong(ich.spanA),
    spanB: dong(ich.spanB),
    chikou: dong(ich.chikou),
    ttTenkan: chamTL(tl.tenkan, 0),
    ttKijun: chamTL(tl.kijun, 0),
    ttSpanA: chamTL(tl.spanA, dich),
    ttSpanB: chamTL(tl.spanB, dich),
    ttCb1: chamTL(tlCb.cb1, 0),
    ttCb2: chamTL(tlCb.cb2, 0),
    may: dai(ich.spanA, ich.spanB),
    cb1: dong(cb.cb1),
    cb2: dong(cb.cb2),
    cbBand: dai(cb.cb1, cb.cb2),
    ma20: dongMA(tMa.ma1),
    ma50: dongMA(tMa.ma2),
    ma200: dongMA(tMa.ma3),
    dich,
  };
}

// Chi bao phu (EMA / Bollinger / RSI / MACD / Stochastic) theo dung nen dang hien (khung Ngay hoac Tuan) - cong thuc o lib/chiBaoPhu.js.
function tinhChiBaoPhu(nen, cd, cvdThat = null) {
  const T = (k) => thamSo(cd, k); // thong so nguoi dung da chinh (lib/caiDatChiBao.js), chua chinh = mac dinh
  const tE = T("ema"), tB = T("boll"), tM = T("macd"), tS = T("stoch"), tA = T("adx"), tR = T("rsi"), tF = T("mfi"), tX = T("mcdx"), tC = T("cvd");
  const dong = (mang) => {
    const kq = [];
    mang.forEach((v, i) => {
      if (v != null) kq.push({ time: nen[i].t, value: v });
    });
    return kq;
  };
  const close = nen.map((b) => b.c);
  const rsiMang = rsi(close, tR.n);
  const bars = nen.map((b) => ({ h: b.h, l: b.l, c: b.c }));
  const bb = bollinger(close, tB.n, tB.k);
  const mc = macd(close, tM.nhanh, tM.cham, tM.tinHieu);
  const st = stochastic(bars, tS.n, tS.k, tS.d);
  const barsV = nen.map((b) => ({ h: b.h, l: b.l, c: b.c, v: b.v ?? 0 }));
  const ad = adx(bars, tA.n);
  const ngayNen = typeof nen[0]?.t === "number" ? nen.map((b) => Math.floor((b.t + 7 * 3600) / 86400)) : null;
  // VN30F1M khung trong ngay: nhung ngay CO footprint (tick that DNSE) dung delta THAT = mua chu dong - ban chu dong cua tung nen; ngay chua co tick giu xap xi tu nen
  const deltaThat = cvdThat && ngayNen ? nen.map((b, i) => (cvdThat.ngay.has(ngayNen[i]) ? cvdThat.delta.get(b.t) ?? 0 : null)) : null;
  const cvdTinh = cvd(barsV, { khoaNgay: ngayNen && tC.datLai >= 1 ? ngayNen : null, n: tC.n, deltaGoc: deltaThat });
  const noiNgay = typeof nen[0]?.t === "number"; // VWAP chi co nghia o khung trong ngay (bat dau lai moi phien)
  // HOMILY CHART (lib/homily.js)
  const mo = nen.map((b) => b.o ?? b.c);
  const cao = nen.map((b) => b.h);
  const thap = nen.map((b) => b.l);
  const hmDE = homilyDE(close, { forcastN: T("hmDE").forcastN });
  const hmTE = homilyTE(mo, cao, thap, close);
  const hmKDJ = homilyKDJ(cao, thap, close, T("hmKDJ").n);
  const hmTB = homilyThaoBan(mo, cao, thap, close);
  const tK = T("bkr"), tL = T("tvTrap"), tV = T("tvAvpt"), tJ = T("hmJinChu"), tD = T("hmTongDao"), tT = T("hmTaichi");
  const bkr = bankerRhythm(mo, cao, thap, close, { bienDo: tK.bienDo, bridge: tK.bridge, trend: tK.trend });
  const ltr = liquidityTrap(mo, cao, thap, close, { lookback: tL.lookback, cooldown: tL.cooldown, atrBuffer: tL.atrBuffer });
  const avp = avpt(mo, cao, thap, close, nen.map((b) => b.v ?? 0), { profile: tV.profile, swing: tV.swing, minImpulseAtr: tV.minImpulse });
  const cuoiT = nen[nen.length - 1].t;
  // muc lenh cua tin hieu CUOI: [{ gia, mau, nhan, kieu }] + khoang thoi gian (tu nen tin hieu den nen ket thuc / nen cuoi)
  const mucLenh = (s, iKet, kieuTP) => {
    if (!s) return null;
    const den = iKet != null ? nen[Math.min(iKet, nen.length - 1)].t : cuoiT;
    if (den === nen[s.i].t) return null;
    const ds = [{ gia: s.entry, mau: "#60A5FA", ten: "Entry" }, { gia: s.sl, mau: TV_DO, ten: "SL" }, { gia: s.tp1, mau: TV_XANH, ten: "TP1" }, { gia: s.tp2, mau: TV_XANH, ten: "TP2" }];
    if (kieuTP === 3) ds.push({ gia: s.tp3, mau: TV_XANH, ten: "TP3" });
    return { tu: nen[s.i].t, den, ds };
  };
  const tuTv = nen.length - SO_NEN_DANH_DAU_HM;
  const ltrCuoi = ltr.signals.length ? ltr.signals[ltr.signals.length - 1] : null;
  const avpCuoi = avp.signals.length ? avp.signals[avp.signals.length - 1] : null;
  const hmE8 = ema(close, tJ.nhanh);
  const hmE20 = ema(close, tJ.cham);
  const hmBB10 = bollinger(close, tD.n, tD.k);
  const hmR9 = rsi(close, tT.n);
  const tuNen = nen.length - SO_NEN_DANH_DAU_HM;
  const danhDau = (chiSo, position, shape, color, text) => chiSo.filter((i) => i >= tuNen).map((i) => ({ time: nen[i].t, position, shape, color, text }));
  const kdCat = diemCat(hmKDJ.j, 50);
  const yeuThe = [];
  for (let i = 1; i < nen.length; i++) if (hmKDJ.k[i] > hmKDJ.d[i] && hmKDJ.k[i - 1] < hmKDJ.d[i - 1] && hmKDJ.d[i - 1] < hmKDJ.d[i] && hmKDJ.d[i] < 50) yeuThe.push(i);
  const tbCat = diemCat(hmTB.b, hmTB.d);
  const jcCat = diemCat(hmE8, hmE20);
  const r20 = [];
  const r80 = [];
  for (let i = 1; i < nen.length; i++) {
    if (hmR9[i] == null || hmR9[i - 1] == null) continue;
    if (hmR9[i - 1] <= tT.duoi && hmR9[i] > tT.duoi) r20.push(i);
    if (hmR9[i - 1] >= tT.tren && hmR9[i] < tT.tren) r80.push(i);
  }
  // Dong tien (Banker Fund Flow) hien thi giong Pine: nen giua trend va bull/bear (mau theo trang thai), nen vang "Banker In", nen mo theo trang thai, duong trend doi mau, nhan IN / OUT / ...
  const bk = tinhBankerHienThi({ open: nen.map((b) => b.o ?? b.c), high: nen.map((b) => b.h), low: nen.map((b) => b.l), close, volume: nen.map((b) => b.v ?? 0) });
  const soNenNhan = 300; // chi gan nhan tren ~300 nen cuoi cho do roi
  const nhanBk = bk.nhan.filter((l) => l.i >= nen.length - soNenNhan).map((l) => ({ time: nen[l.i].t, loai: l.loai, text: l.text }));
  // ML Adaptive SuperTrend: duong tang (xanh) / giam (do) ngat quang khi doi chieu, to mau giua than nen va duong, mui ten doi chieu, so 1/2/3 canh duong.
  const ml = adaptiveSuperTrend(nen.map((b) => b.h), nen.map((b) => b.l), close);
  const MAU_SO = { 1: [MLST_LEN, MLST_XUONG].map((m) => m + "44"), 2: [MLST_LEN, MLST_XUONG].map((m) => m + "88"), 3: [MLST_LEN, MLST_XUONG].map((m) => m + "DD") };
  const mlCuoi = ml.st.length - 1;
  return {
    // 1 duong, mau theo tung diem; thu vien noi lien cac diem nen doan nhay luc doi chieu (i - 1 -> i) phai trong suot: doan do lay mau cua diem i - 1.
    mlstDuong: nen.map((b, i) => (ml.st[i] == null ? { time: b.t } : { time: b.t, value: ml.st[i], color: ml.huong[i + 1] != null && ml.huong[i + 1] !== ml.huong[i] ? "rgba(0,0,0,0)" : ml.huong[i] === 1 ? MLST_LEN : MLST_XUONG })),
    mlstDai: nen.map((b, i) => (ml.st[i] == null ? null : { time: b.t, a: ((b.o ?? b.c) + b.c) / 2, b: ml.st[i] })).filter(Boolean),
    mlstSo: nen.map((b, i) => (ml.st[i] == null || ml.so[i] == null ? null : { time: b.t, gia: ml.st[i] - ml.huong[i] * 0.7 * (ml.atr[i] ?? 0), text: String(ml.so[i]), mau: MAU_SO[ml.so[i]][ml.huong[i] === 1 ? 0 : 1] })).filter(Boolean),
    mlstMui: nen.map((b, i) => (i > 0 && ml.huong[i] != null && ml.huong[i - 1] != null && ml.huong[i] !== ml.huong[i - 1] ? { time: b.t, position: ml.huong[i] === 1 ? "belowBar" : "aboveBar", shape: ml.huong[i] === 1 ? "arrowUp" : "arrowDown", color: ml.huong[i] === 1 ? MLST_LEN : MLST_XUONG, text: "" } : null)).filter(Boolean),
    mlstTT: mlCuoi >= 0 && ml.huong[mlCuoi] != null ? { huong: ml.huong[mlCuoi], so: ml.so[mlCuoi] } : null,
    bankerNen: bk.trend.map((v, i) => (v == null || bk.bb[i] == null || bk.mauNen[i] == null ? null : { time: nen[i].t, open: v, high: Math.max(v, bk.bb[i]), low: Math.min(v, bk.bb[i]), close: bk.bb[i], color: MAU_BANKER[bk.mauNen[i]], borderColor: MAU_BANKER[bk.mauNen[i]], wickColor: MAU_BANKER[bk.mauNen[i]] })).filter(Boolean),
    bankerVang: bk.nenVang.map((v, i) => (v ? { time: nen[i].t, open: 0, high: 50, low: 0, close: 50, color: MAU_BANKER.vang, borderColor: MAU_BANKER.vang, wickColor: MAU_BANKER.vang } : null)).filter(Boolean),
    bankerDuong: bk.trend.map((v, i) => (v == null ? null : { time: nen[i].t, value: v, color: MAU_BANKER[bk.mauDuong[i]] })).filter(Boolean),
    bankerNenTrang: bk.trend.map((v, i) => (v == null || bk.bb[i] == null ? null : { time: nen[i].t, value: 100, color: v > bk.bb[i] ? "rgba(34,197,94,0.08)" : v < bk.bb[i] ? "rgba(239,68,68,0.08)" : "rgba(0,0,0,0)" })).filter(Boolean),
    bankerThoi: nen.map((b) => b.t),
    bankerNhan: nhanBk,
    bankerNhanGia: nhanBk.filter((l) => l.loai === "TP" || l.loai === "SL"),
    bankerNhanDao: nhanBk.filter((l) => l.loai !== "TP" && l.loai !== "SL"),
    ema9: dong(ema(close, tE.e1)),
    ema21: dong(ema(close, tE.e2)),
    bbTren: dong(bb.tren),
    bbMid: dong(bb.mid),
    bbDuoi: dong(bb.duoi),
    bbBand: nen.map((b, i) => (bb.tren[i] == null ? null : { time: b.t, a: bb.tren[i], b: bb.duoi[i] })).filter(Boolean),
    rsi: dong(rsiMang),
    // 02/12/2026: EMA 9 va WMA 45 TINH TREN DUONG RSI (ve chung khung RSI)
    rsiEma: dong(emaChuoi(rsiMang, tR.emaN)),
    rsiWma: dong(wma(rsiMang, tR.wmaN)),
    macd: dong(mc.macd),
    signal: dong(mc.signal),
    hist: mc.hist.map((v, i) => (v == null ? null : { time: nen[i].t, value: v, color: v >= 0 ? "rgba(34,197,94,0.6)" : "rgba(239,68,68,0.6)" })).filter(Boolean),
    stochK: dong(st.k),
    stochD: dong(st.d),
    mfi: dong(mfi(barsV, tF.n)),
    cvd: dong(cvdTinh.cvd),
    cvdTB: dong(cvdTinh.tb),
    adx: dong(ad.adx),
    pdi: dong(ad.pdi),
    mdi: dong(ad.mdi),
    mcdxB: dong(mcdx(close, { chuKy: tX.bankerChuKy, goc: tX.bankerGoc, nhay: tX.bankerNhay })),
    mcdxH: dong(mcdx(close, { chuKy: tX.hotChuKy, goc: tX.hotGoc, nhay: tX.hotNhay })),
    // HOMILY: DE (nen khong rau tu towerc phien truoc den towerc phien nay, do = tien vao), KDJ, TE (7 duong + nen thap), 进出, 彩虹, 通道 BB10, cac nhan
    hmDE: hmDE.tw.map((v, i) => (v == null || i === 0 || hmDE.tw[i - 1] == null ? null : { time: nen[i].t, open: hmDE.tw[i - 1], high: Math.max(v, hmDE.tw[i - 1]), low: Math.min(v, hmDE.tw[i - 1]), close: v, color: hmDE.len[i] ? HM_DO : HM_XANH, borderColor: hmDE.len[i] ? HM_DO : HM_XANH, wickColor: hmDE.len[i] ? HM_DO : HM_XANH })).filter(Boolean),
    // BANKER RHYTHM: 2 rau doi xung (b / bot1), BridgeT +/- (mau theo tang / giam), cot Buy2 +/-30, nhan Buy1
    bkrTren: dong(bkr.rauTren),
    bkrDuoi: dong(bkr.rauDuoi),
    bkrCauTren: bkr.bridge.map((v, i) => (v == null ? null : { time: nen[i].t, value: v, color: bkr.bridgeTang[i] ? "#F59E0B" : "#60A5FA" })).filter(Boolean),
    bkrCauDuoi: bkr.bridge.map((v, i) => (v == null ? null : { time: nen[i].t, value: -v, color: bkr.bridgeTang[i] ? "#F59E0B" : "#60A5FA" })).filter(Boolean),
    bkrA: bkr.buyA.map((v, i) => (v > 0 ? { time: nen[i].t, value: 30, color: "rgba(34,197,94,0.6)" } : null)).filter(Boolean),
    bkrAAm: bkr.buyA.map((v, i) => (v > 0 ? { time: nen[i].t, value: -30, color: "rgba(34,197,94,0.6)" } : null)).filter(Boolean),
    bkrB: bkr.buyB.map((v, i) => (v ? { time: nen[i].t, position: "belowBar", shape: "square", color: "#22C55E", text: "" } : null)).filter(Boolean),
    // LIQUIDITY TRAP RADAR + AVPT (lib/liquidityTrap.js, lib/avpt.js)
    tvTrapMui: ltr.signals.filter((s) => s.i >= tuTv).map((s) => ({ time: nen[s.i].t, position: s.dir === 1 ? "belowBar" : "aboveBar", shape: s.dir === 1 ? "arrowUp" : "arrowDown", color: s.dir === 1 ? "#A3E635" : TV_DO, text: s.dir === 1 ? "TRAP BUY" : "TRAP SELL" })),
    tvTrapMuc: mucLenh(ltrCuoi, null, 2),
    tvAvwap: avp.avwap.map((v, i) => (v == null ? null : { time: nen[i].t, value: v, color: avp.bias[i] === -1 ? TV_DO : TV_XANH })).filter(Boolean),
    tvBandTren: dong(avp.bandTren),
    tvBandDuoi: dong(avp.bandDuoi),
    tvBandDai: nen.map((b, i) => (avp.bandTren[i] == null ? null : { time: b.t, a: avp.bandTren[i], b: avp.bandDuoi[i] })).filter(Boolean),
    tvAvptMui: avp.signals.filter((s) => s.i >= tuTv).map((s) => ({ time: nen[s.i].t, position: s.dir === 1 ? "belowBar" : "aboveBar", shape: s.dir === 1 ? "arrowUp" : "arrowDown", color: s.dir === 1 ? TV_XANH : TV_DO, text: `${s.dir === 1 ? "BUY" : "SELL"} ${Math.round(s.q)}%` })),
    tvAvptMuc: mucLenh(avpCuoi, avpCuoi?.iKetThuc ?? null, 3),
    hmK: dong(hmKDJ.k),
    hmD: dong(hmKDJ.d),
    hmJ: dong(hmKDJ.j),
    hmTEDuong: hmTE.duong.map((d) => d.map((v, i) => (v == null ? null : { time: nen[i].t, value: v, color: i > 0 && d[i - 1] != null && v < d[i - 1] ? HM_XANH : "#D946EF" })).filter(Boolean)),
    hmTEThap: hmTE.thap.map((v, i) => (v == null || i === 0 || hmTE.thap[i - 1] == null ? null : { time: nen[i].t, open: hmTE.thap[i - 1], high: Math.max(v, hmTE.thap[i - 1]), low: Math.min(v, hmTE.thap[i - 1]), close: v, color: hmTE.len[i] ? "rgba(239,68,68,0.45)" : "rgba(34,197,94,0.45)", borderColor: hmTE.len[i] ? "rgba(239,68,68,0.45)" : "rgba(34,197,94,0.45)", wickColor: hmTE.len[i] ? "rgba(239,68,68,0.45)" : "rgba(34,197,94,0.45)" })).filter(Boolean),
    hmE8: dong(hmE8),
    hmE20: dong(hmE20),
    hmJinChuDai: nen.map((b, i) => (hmE8[i] == null || hmE20[i] == null ? null : { time: b.t, a: hmE8[i], b: hmE20[i] })).filter(Boolean),
    hmJinChuMui: [...danhDau(jcCat.len, "belowBar", "arrowUp", HM_DO, "Thêm"), ...danhDau(jcCat.xuong, "aboveBar", "arrowDown", HM_XANH, "Thoát")],
    hmCaiHong: CAI_HONG.flatMap((nhom) => nhom.chuKy.map((n) => ({ mau: nhom.mau, du: dong(ema(close, n)) }))),
    hmBBTren: dong(hmBB10.tren),
    hmBBMid: dong(hmBB10.mid),
    hmBBDuoi: dong(hmBB10.duoi),
    hmStrongMui: [...danhDau(kdCat.len, "belowBar", "arrowUp", "#3B82F6", "J50"), ...danhDau(kdCat.xuong, "aboveBar", "arrowDown", "#94A3B8", "J50")],
    hmYeuTheMui: danhDau(yeuThe, "belowBar", "circle", "#06B6D4", "抄底"),
    hmThaoBanMui: [...danhDau(tbCat.len, "belowBar", "arrowUp", "#FB923C", "买"), ...danhDau(tbCat.xuong, "aboveBar", "arrowDown", "#94A3B8", "卖")],
    hmTaichiMui: [...danhDau(r20, "belowBar", "circle", "#3B82F6", "T20"), ...danhDau(r80, "aboveBar", "circle", "#FACC15", "T80")],
    vwap: noiNgay ? dong(vwapTrongNgay(nen.map((b) => ({ t: b.t, h: b.h, l: b.l, c: b.c, v: b.v ?? 0 })))) : [],
  };
}

// Vung lenh (tinhVungLenh) -> cac dai gia ve len bieu do.
function daiTuVung(vung) {
  if (!vung) return [];
  const dai = [];
  if (vung.mua) dai.push({ tu: vung.mua.tu, den: vung.mua.den, mau: "34,197,94", nhan: "Vùng mua" });
  if (vung.sl) dai.push({ tu: vung.sl.tu, den: vung.sl.den, mau: "239,68,68", nhan: "Cắt lỗ" });
  if (vung.tp) {
    dai.push({ tu: vung.tp.gan.tu, den: vung.tp.gan.den, mau: "96,165,250", nhan: "Chốt lời gần" });
    dai.push({ tu: vung.tp.xa, den: vung.tp.xa, mau: "250,204,21", nhan: "Chốt lời xa", netDut: true });
  }
  if (vung.hoaVon) dai.push({ tu: vung.hoaVon, den: vung.hoaVon, mau: "148,163,184", nhan: "Hòa vốn", netDut: true });
  return dai;
}

function timNenTruoc(nen, ngay) {
  let kq = null;
  for (const b of nen) {
    if (b.t <= ngay) kq = b.t;
    else break;
  }
  return kq;
}

// so lon (CVD, OBV): k = nghin, tr = trieu, ty = ty
const gonSo = (v) => {
  const a = Math.abs(v);
  const d = (x) => String(Math.round(x * 100) / 100).replace(".", ",");
  return a >= 1e9 ? `${d(v / 1e9)} tỷ` : a >= 1e6 ? `${d(v / 1e6)} tr` : a >= 1e3 ? `${d(v / 1e3)}k` : d(v);
};
const chuoiThoiGian = (t) => (typeof t === "object" && t ? `${t.year}-${String(t.month).padStart(2, "0")}-${String(t.day).padStart(2, "0")}` : typeof t === "number" ? t : String(t));
// SO CUA CHI BAO TREN CHU GIAI (03/12/2026, kieu TradingView: di chuot den nen nao hien so chi bao o nen do, khong tro chuot thi hien nen cuoi).
// s.giaTriChinh / s.giaTriHM / s.giaTriPhu = [{ khoa, sr }] (khoa = khoa chi bao trong menu). Tra ve { khoa: [{ v: chuoi da dinh dang, mau }] }.
const MAU_CHINH_CB = { ichimoku: ["tenkan", "kijun", "spanA", "spanB", "chikou"], canBang: ["cb1", "cb2"], ma: ["ma20", "ma50", "ma200"], ema: ["ema9", "ema21"], boll: ["bbTren", "bbMid", "bbDuoi"], vwap: ["vwap"], mlst: ["mlstDuong"], catDuoi: ["catDuoi"] };
function docGiaTriChiBao(s, p) {
  const kq = {};
  if (!s) return kq;
  let tCuoi = null;
  if (!p) {
    const dsNen = s.candle?.data() ?? [];
    tCuoi = dsNen.length ? dsNen[dsNen.length - 1].time : null;
    if (tCuoi == null) return kq;
  }
  const ds = [...(s.giaTriChinh ?? []), ...(s.giaTriHM ?? []), ...(s.giaTriPhu ?? []), ...(s.giaTriCoBan ?? [])];
  for (const { khoa, sr } of ds) {
    try {
      const op = sr.options();
      if (op.visible === false) continue;
      let d = null;
      if (p) d = p.seriesData.get(sr) ?? null;
      else {
        const du = sr.data();
        for (let i = du.length - 1; i >= 0 && i >= du.length - 80; i--) {
          if (du[i].time === tCuoi) {
            d = du[i];
            break;
          }
        }
      }
      const v = d ? (d.value ?? d.close) : null;
      if (v == null || !Number.isFinite(v)) continue;
      const mau = d.color && d.color !== "transparent" && d.color !== "rgba(0,0,0,0)" ? d.color : (op.color ?? op.upColor ?? "#94A3B8");
      // so kieu Viet Nam (27,85) nhu truc gia; series co dinh dang rieng (CVD: k / tr / ty) thi dung dinh dang do
      const chuoi = op.priceFormat?.type === "custom" && typeof op.priceFormat.formatter === "function" ? op.priceFormat.formatter(v) : soVN(v, 2, true);
      (kq[khoa] ??= []).push({ v: chuoi, mau });
    } catch {
      /* series da bi go */
    }
  }
  return kq;
}
const chuoiKL = (v) => (v >= 1e6 ? `${soVN(v / 1e6, 2, true)} tr` : v >= 1e3 ? `${soVN(v / 1e3, 0)} nghìn` : soVN(v ?? 0, 0));

// THE MAU HINH GIA (06/12/2026): hinh thu nho (gia dong cua quanh mau hinh + duong co), ten, huong, trang thai ket qua, thoi gian, thong ke lich su. Bam = ve len bieu do.
const TRANG_THAI_MH = {
  dat: { chu: "Đạt mục tiêu", mau: "#22C55E" },
  that_bai: { chu: "Thất bại", mau: "#EF4444" },
  het_han: { chu: "Hết hạn", mau: "#94A3B8" },
  dang_chay: { chu: "Đang chạy", mau: PRIMARY },
  cho_pha_vo: { chu: "Chờ phá vỡ", mau: "#F6C544" },
};
function HinhThuNhoMH({ nen, m }) {
  const n = nen.length, dangHT = m.trangThai === "dang_hinh_thanh";
  const i0 = Math.min(m.i, ...m.diem.map((d) => d.i), ...m.duong.map((d) => d.i1));
  const iHet = m.kq?.iKQ ?? (dangHT ? n - 1 : Math.min(n - 1, m.i + 10));
  const a = Math.max(0, i0 - 3), b = Math.min(n - 1, Math.max(iHet, m.i) + 2);
  if (b - a < 3) return null;
  let lo = Infinity, hi = -Infinity;
  for (let j = a; j <= b; j++) { lo = Math.min(lo, nen[j].c); hi = Math.max(hi, nen[j].c); }
  for (const d of m.duong) { lo = Math.min(lo, d.g1); hi = Math.max(hi, d.g1); }
  const R = 60, C = 38, x = (j) => 2 + ((j - a) / (b - a)) * (R - 4), y = (g) => 3 + (1 - (g - lo) / (hi - lo || 1)) * (C - 6);
  const mau = m.huong > 0 ? "#22C55E" : m.huong < 0 ? "#EF4444" : "#F6C544";
  const duongGia = [];
  for (let j = a; j <= b; j++) duongGia.push(`${x(j).toFixed(1)},${y(nen[j].c).toFixed(1)}`);
  return (
    <svg width={R} height={C} viewBox={`0 0 ${R} ${C}`} aria-hidden="true" className="shrink-0 rounded" style={{ background: "rgba(148,163,184,0.08)" }}>
      {m.duong.filter((d) => d.loai === "co").map((d, q) => (
        <line key={q} x1={x(Math.max(a, d.i1))} y1={y(d.g1)} x2={x(Math.min(b, d.i2))} y2={y(d.g2)} stroke="#F6C544" strokeWidth="1" strokeDasharray="3 2" />
      ))}
      <polyline points={duongGia.join(" ")} fill="none" stroke={mau} strokeWidth="1.5" strokeLinejoin="round" />
      {!dangHT && <circle cx={x(m.i)} cy={y(nen[m.i].c)} r="2.2" fill={mau} />}
    </svg>
  );
}
function TheMauHinh({ nen, m, chon, onClick, donVi }) {
  const dangHT = m.trangThai === "dang_hinh_thanh";
  const tt = TRANG_THAI_MH[m.kq?.ketQua ?? (dangHT ? "cho_pha_vo" : "dang_chay")];
  const tk = THONG_KE_MAU_HINH[m.khoa];
  const huong = m.huong > 0 ? { chu: "▲", ten: "Tăng", mau: XANH } : m.huong < 0 ? { chu: "▼", ten: "Giảm", mau: DO } : { chu: "◆", ten: "Hai chiều", mau: "#F6C544" };
  const thoiGian = dangHT ? `cách ${soVN(m.cachPhaVoPct, 1)}%` : m.cach === 0 ? "nến cuối" : `${m.cach} ${donVi} trước`;
  const goiY = `${m.ten} (${huong.ten}) — ${dangHT ? `đang hình thành, cách mức phá vỡ ${soVN(m.cachPhaVoPct, 1)}%` : `phá vỡ ${nhanThoiGian(m.t)}`}${tk ? `. Lịch sử 390 mã, 11 năm: chạm mục tiêu trước mức vô hiệu ${String(tk.tc).replace(".", ",")}%, đường ngẫu nhiên ${String(tk.nn).replace(".", ",")}%` : ""}`;
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={chon}
      title={goiY}
      className="flex-none w-[272px] text-left rounded-lg p-2 cursor-pointer flex gap-2 items-center transition-colors"
      style={{ border: `1px solid ${chon ? "#F6C544" : VIEN}`, background: chon ? "rgba(246,197,68,0.08)" : NEN_CARD, fontFamily: "'Open Sans', sans-serif" }}
    >
      <HinhThuNhoMH nen={nen} m={m} />
      <span className="min-w-0 flex-1">
        <span className="flex items-center gap-1 text-xs font-semibold" style={{ color: TEXT }}>
          <span className="shrink-0 text-[10px]" style={{ color: huong.mau }} aria-label={huong.ten}>{huong.chu}</span>
          <span className="truncate">{m.ten}</span>
        </span>
        <span className="mt-1 flex items-center gap-1.5 whitespace-nowrap">
          <span className="text-[10.5px] font-semibold px-1.5 py-px rounded-full" style={{ color: tt.mau, background: `color-mix(in srgb, ${tt.mau} 15%, transparent)` }}>
            {tt.chu}
            {m.kq?.ketQua === "dang_chay" && m.kq.tienDo != null ? ` · ${Math.max(0, m.kq.tienDo)}%` : ""}
          </span>
          <span className="text-[10.5px]" style={{ color: MUTED }}>{thoiGian}</span>
        </span>
        {tk && (
          <span className="block mt-0.5 text-[10.5px] whitespace-nowrap" style={{ color: MUTED }}>
            Lịch sử {String(tk.tc).replace(".", ",")}% · ngẫu nhiên {String(tk.nn).replace(".", ",")}%
          </span>
        )}
      </span>
    </button>
  );
}

function Chip({ bat, onClick, children, mau, may }) {
  return (
    <button
      type="button"
      data-may={may}
      onClick={onClick}
      aria-pressed={bat}
      className="px-2.5 py-1 rounded-md text-xs cursor-pointer transition-colors flex items-center gap-1.5"
      style={{
        background: bat ? "rgba(108,92,231,0.18)" : "transparent",
        border: `1px solid ${bat ? PRIMARY : VIEN}`,
        color: bat ? TEXT : MUTED,
        fontFamily: "'Open Sans', sans-serif",
        fontWeight: 500,
      }}
    >
      {mau && <span className="inline-block w-2 h-2 rounded-full" style={{ background: mau, opacity: bat ? 1 : 0.4 }} />}
      {children}
    </button>
  );
}

// Bieu do ky thuat kieu FireAnt/TradingView: nen Nhat + khoi luong + Ichimoku (9-17-33, may) + duong can bang dai han (65/129) + MA,
// ve them vung mua / cat lo / chot loi cua he thong (neu ma dang giu lenh). Cong thuc chi bao giong het AFL.
// Gia = gia DA DIEU CHINH co tuc/thuong CP (giong du lieu AmiBroker) de chi bao khop tin hieu; nguon qua /api/gia-lich-su.
// boCucRong (trang /bieu-do, 10/11/2026 kieu FireAnt Charts): cong cu ve thanh DOC ben trai luon hien (may tinh), o THONG TIN MA ben phai (man >= 1280px). thongTinMa: xem components/ThongTinMaBieuDo.js (app/bieu-do/page.js tao) - chi truong cong khai.
// Rut gon ten cong ty cho watermark (kieu TradingView "CTCP FPT").
const tenRutGon = (t) =>
  String(t || "")
    .replace(/^Ngân hàng Thương mại Cổ phần\s+/i, "NHTMCP ")
    .replace(/^Tổng Công ty Cổ phần\s+/i, "TCT CP ")
    .replace(/^Công ty Cổ phần\s+/i, "CTCP ");
const NHAN_KHUNG_MO = { D: "1D", W: "1W", MO: "1M", H: "1H", M30: "30m", M15: "15m", M5: "5m", M1: "1m" };

// DONG BO CON TRO giua cac o cua trang Da khung (17/11/2026): cac o cung nhom (prop dongBo) phat / nhan su kien window "cs-dong-bo-con" { nhom, nguon, ms, gran }.
// ms = thoi diem dang tro (nen ngay / tuan / thang: 0h cua ngay nhan nen, gran "ngay"; nen trong ngay: giay x 1000, gran "gio"). O nhan tim nen CUOI CUNG co thoi gian <= moc roi dat con tro vao do.
const msNen = (t) => (typeof t === "number" ? t * 1000 : Date.parse(`${t}T00:00:00Z`));
function timNenTheoMoc(nen, ms, gran) {
  if (!nen || nen.length === 0) return null;
  const soGio = typeof nen[0].t === "number";
  const dich = soGio ? (gran === "ngay" ? ms + 86399000 : ms) : Math.floor(ms / 86400000) * 86400000;
  let lo = 0, hi = nen.length - 1, kq = -1;
  while (lo <= hi) {
    const g = (lo + hi) >> 1;
    if (msNen(nen[g].t) <= dich) { kq = g; lo = g + 1; } else hi = g - 1;
  }
  return kq >= 0 ? nen[kq] : null;
}
// DONG BO ZOOM (17/11/2026): cac o cung nhom (prop dongBoZoom) phat / nhan su kien window "cs-dong-bo-zoom" { nhom, nguon, msTu, msDen, gran } khi NGUOI DUNG keo / cuon / bam nut khoang (khong phat khi bieu do tu dat khung hinh luc tai du lieu).
// Chi so logic <-> thoi gian: noi suy tuyen tinh giua cac nen; ngoai dau / cuoi (may tuong lai, khoang trong) ngoai suy theo buoc nen trung binh 10 nen gan nhat.
function buocNen(nen, cuoi) {
  const n = nen.length;
  const k = Math.min(10, n - 1);
  if (k < 1) return 86400000;
  return cuoi ? (msNen(nen[n - 1].t) - msNen(nen[n - 1 - k].t)) / k : (msNen(nen[k].t) - msNen(nen[0].t)) / k;
}
function msTuChiSo(nen, idx) {
  const n = nen.length;
  if (idx >= n - 1) return msNen(nen[n - 1].t) + (idx - (n - 1)) * buocNen(nen, true);
  if (idx <= 0) return msNen(nen[0].t) + idx * buocNen(nen, false);
  const k = Math.floor(idx), a = msNen(nen[k].t), b = msNen(nen[k + 1].t);
  return a + (b - a) * (idx - k);
}
function chiSoTuMs(nen, ms) {
  const n = nen.length;
  let lo = 0, hi = n - 1, k = -1;
  while (lo <= hi) {
    const g = (lo + hi) >> 1;
    if (msNen(nen[g].t) <= ms) { k = g; lo = g + 1; } else hi = g - 1;
  }
  if (k < 0) return (ms - msNen(nen[0].t)) / buocNen(nen, false);
  if (k >= n - 1) return n - 1 + (ms - msNen(nen[n - 1].t)) / buocNen(nen, true);
  const a = msNen(nen[k].t), b = msNen(nen[k + 1].t);
  return k + (ms - a) / (b - a);
}
let demODongBo = 0;
function danhDauTuongTac(ref) {
  ref.current = Date.now() + 500;
}

// khungMacDinh / batMacDinh (14/11/2026, trang /phai-sinh): khung thoi gian va bo chi bao bat san khi mo (vd VN30F1M mo khung 5 phut + EMA / Bollinger / VWAP / RSI / MFI).
export default function BieuDoKyThuat({ tenMa = null, ma, vung = null, ngayMua = null, chieuCao = 540, thongTin = null, layDayManHinh = false, truCao = 330, boCucRong = false, thongTinMa = null, khungMacDinh = "D", batMacDinh = null, dongBo = null, dongBoZoom = null, veTrai = false, caoCoDinh = null }) {
  const khungRef = useRef(null);
  const nenHienRef = useRef(null);
  const idDongBoRef = useRef(++demODongBo);
  const dangDatConTroRef = useRef(false);
  const dongBoRef = useRef(dongBo);
  const dongBoZoomRef = useRef(dongBoZoom);
  const tuongTacDenRef = useRef(0); // ms: den luc nay moi coi la NGUOI DUNG dang thao tac tren bieu do (keo / cuon / bam nut khoang)
  const boQuaDenRef = useRef(0); // ms: den luc nay khong phat zoom (vua nhan tu o khac)
  const veRef = useRef(null);
  const [khungTG, setKhungTG] = useState(khungMacDinh);
  const [batGoc, setBat] = useState(() => ({ ichimoku: true, canBang: true, ma: false, vung: true, catDuoi: true, ema: false, boll: false, vwap: false, footprint: false, chiaNgay: true, vp: false, htkc: false, mlst: false, cungCau: false, vungGoc: false, autoFib: false, autoFibHoi: false, duPhong: false, wyckoff: false, tuFib: false, tuHTKC: false, tuTL: false, tuKL: false, rsi: false, macd: false, stoch: false, mfi: false, cvd: false, adx: false, mcdx: false, dongTien: false, phanKy: false, mauHinh: false, nenNhat: false, diemB: true, batDay: true, ...(batMacDinh || {}) }));
  // AN / HIEN chi bao (con mat trong chu thich, kieu TradingView): chi bao bi an van con trong danh sach nhung khong ve; `bat` = bat va khong bi an
  const [an, setAn] = useState({});
  const bat = useMemo(() => {
    const o = { ...batGoc };
    for (const k of Object.keys(an)) if (an[k]) o[k] = false;
    return o;
  }, [batGoc, an]);
  // CAI DAT CHI BAO (thong so + kieu net, luu o trinh duyet - lib/caiDatChiBao.js)
  const [caiDat, setCaiDat] = useState({ thamSo: {}, kieu: {} });
  const [moCaiDat, setMoCaiDat] = useState(null); // khoa chi bao dang mo hop cai dat
  const [moCG, setMoCG] = useState(true); // danh sach chi bao tren bieu do: mo / thu gon (man hinh nho mac dinh thu gon)
  const [viTriO, setViTriO] = useState([]); // [{ khoa, tren, cao }] cac cua so chi bao phu dang hien (do lop ve bao)
  const [nhacVe, setNhacVe] = useState(""); // dong nhac ngan cua cong cu ve
  useEffect(() => {
    if (!nhacVe) return;
    const t = setTimeout(() => setNhacVe(""), 4000);
    return () => clearTimeout(t);
  }, [nhacVe]);
  useEffect(() => {
    // doc localStorage sau khi gan vao trang (tranh lech HTML may chu / trinh duyet)
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setCaiDat(docLuuTru());
    try {
      setAn(JSON.parse(localStorage.getItem("cs-chi-bao-an") ?? "{}") || {});
    } catch {
      /* khong doc duoc: giu mac dinh */
    }
    let gon = null;
    try {
      gon = localStorage.getItem("cs-chu-giai-gon");
    } catch {
      /* khong doc duoc: theo be rong man hinh */
    }
    // mac dinh: mo tren may tinh; thu gon tren man hinh nho va trong cac o nho cua trang Da khung (veTrai) cho do che nen
    setMoCG(gon === "1" ? false : gon === "0" ? true : window.innerWidth >= 640 && !veTrai);
  }, [veTrai]);
  const luuCaiDat = (cd) => {
    setCaiDat(cd);
    ghiLuuTru(cd);
  };
  const ghiAn = (doi) =>
    setAn((a) => {
      const moi = doi(a);
      try {
        localStorage.setItem("cs-chi-bao-an", JSON.stringify(moi));
      } catch {
        /* bo qua */
      }
      return moi;
    });
  const doiAn = (k) => ghiAn((a) => ({ ...a, [k]: !a[k] }));
  const datAnNhieu = (ds, v) => ghiAn((a) => ({ ...a, ...Object.fromEntries(ds.map((k) => [k, v])) }));
  const doiMoCG = () => {
    setMoCG(!moCG);
    try {
      localStorage.setItem("cs-chu-giai-gon", moCG ? "1" : "0");
    } catch {
      /* bo qua */
    }
  };
  const khoaThamSo = useMemo(() => JSON.stringify(caiDat.thamSo), [caiDat.thamSo]);
  // Auto Fib Extension: song nho (nhu TradingView, Depth 10) / song lon (zigzag loc nhip nho theo ATR) - nut chon tren chu giai + hop cai dat (04/12/2026)
  const songLonFib = thamSo(caiDat, "autoFib").song === SONG_LON;
  const soDP = Number(thamSo(caiDat, "duPhong").so); // so nen du phong: 5 / 10 / 20 / 30 (nut tren chu giai + hop cai dat)
  const tlDP = tiLeKichBan(khungTG, soDP); // [% tang, % giam] that, null o khung phut / gio
  // DIEM B (mua phuc hoi) + DIEM BAT DAY cua ma nay (chi thanh vien da duyet - xem /api/diem-bieu-do), ve thanh mui ten tren nen gia (khung Ngay / Tuan).
  const [diemSK, setDiemSK] = useState({ ma: "", b: [], batDay: [], khoa: true });
  const [congCu, setCongCuState] = useState(null); // cong cu ke ve dang chon (null = con tro)
  const [mauVe, setMauVe] = useState(MAU_VE[0]);
  const [hitGia, setHitGia] = useState(false);
  const [giuCongCu, setGiuCongCu] = useState(false);
  const [lichSuVe, setLichSuVe] = useState({ coHoanTac: false, coLamLai: false });
  const rootRef = useRef(null);
  // CHE DO TOAN MAN HINH (kieu TradingView): bieu do chiem het cua so, thanh cong cu gon 1 hang cuon ngang, bang thong tin o cot phai. Esc (khi khong dang chon cong cu ve) de thoat.
  const [toanMH, setToanMH] = useState(false);
  // GON MAC DINH (04/11/2026): chi hien khung Ngay / Tuan + 2 lop chinh cua he thong; chi bao khac va cong cu ve mo khi can (toan man hinh thi hien het).
  const [moChiBao, setMoChiBao] = useState(false);
  const [moVe, setMoVe] = useState(false);
  const [anHet, setAnHet] = useState(false);
  const [khoaHet, setKhoaHet] = useState(false);
  // HINH VE THEO KHUNG (20/11/2026, Hieu: "ve hinh ca 2 khung deu co, tat duoc ko"): moi hinh co truong khung = "*" (hien o moi khung) hoac ma khung luc ve (chi hien o khung do).
  // veMoiKhung = cach ap cho hinh MOI ve (luu o trinh duyet, mac dinh TAT = chi khung dang ve). Hinh dang chon doi duoc rieng bang nut o thanh cong cu.
  const [veMoiKhung, setVeMoiKhung] = useState(false);
  const veMoiKhungRef = useRef(false);
  const khungVeRef = useRef("D");
  const hinhKhungKhacRef = useRef([]); // hinh cua ma nay nhung khong hien o khung hien tai (giu nguyen khi luu)
  const [chonVeMoiKhung, setChonVeMoiKhung] = useState(false); // hinh dang chon co hien o moi khung khong
  const [nhomDong, setNhomDong] = useState({});
  const [timCB, setTimCB] = useState("");
  const [viTriCB, setViTriCB] = useState({ top: 0, left: 0 });
  const nutCBRef = useRef(null);
  const popCBRef = useRef(null);
  useEffect(() => {
    if (!moChiBao) return;
    const dong = (e) => {
      if (popCBRef.current?.contains(e.target) || nutCBRef.current?.contains(e.target)) return;
      setMoChiBao(false);
    };
    const esc = (e) => e.key === "Escape" && setMoChiBao(false);
    document.addEventListener("mousedown", dong);
    document.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("mousedown", dong);
      document.removeEventListener("keydown", esc);
    };
  }, [moChiBao]);
  const [caoManHinh, setCaoManHinh] = useState(900);
  // Volume Profile: nen 1 gio (tai khi can), co hinh "frvp" hay khong, va cac tham chieu de ham tinh ho so luon doc du lieu moi nhat
  const [nenGio, setNenGio] = useState({ ma: "", nen: null });
  const [coFrvp, setCoFrvp] = useState(false);
  const duLieuHoSoRef = useRef({ nen: null, nenGio: null, khungTG: "D" });
  const [chonVe, setChonVe] = useState(null);
  const [soHinhVe, setSoHinhVe] = useState(0);
  const khoaVeRef = useRef(null);
  const daNapVeRef = useRef(""); // "ma|khung" da nap hinh ve (sau khi co nen cua khung do)
  const [lanNapVe, setLanNapVe] = useState(0);
  const [ketQua, setKetQua] = useState({ khoa: "", nen: null, loi: null });
  const [tua, setTua] = useState(null); // { khoa, cut, chay, tocDo }
  const [chonTua, setChonTua] = useState(false); // dang cho bam chon nen bat dau tua lai
  const [thangGia, setThangGia] = useState("thuong"); // thuong | log | pct
  const [loaiNen, setLoaiNen] = useState("nen"); // lib/loaiBieuDo.js, nho theo trinh duyet
  const khuChupRef = useRef(null); // vung bieu do dua vao anh chup
  const yConTroRef = useRef(null);
  const [thongBaoAnh, setThongBaoAnh] = useState("");
  const [goNhanh, setGoNhanh] = useState(null); // { kieu: "ma" | "khung", dau } - hop go nhanh kieu TradingView
  const [menuPhai, setMenuPhai] = useState(null); // { x, y, gia } - menu chuot phai
  const [xaCuoi, setXaCuoi] = useState(false); // nen moi nhat dang nam ngoai khung nhin -> hien nut ve cuoi
  const viecPhimRef = useRef(null);
  const duongDan = usePathname();
  const router = useRouter();
  usePhimTatTV(viecPhimRef);
  useEffect(() => {
    queueMicrotask(() => {
      try {
        const k = localStorage.getItem(KHOA_LOAI_BIEU_DO);
        if (LOAI_BIEU_DO.some((l) => l.khoa === k)) setLoaiNen(k);
      } catch {}
    });
  }, []);
  const doiLoaiNen = (k) => {
    setLoaiNen(k);
    try {
      localStorage.setItem(KHOA_LOAI_BIEU_DO, k);
    } catch {}
  };
  const [ssMa, setSsMa] = useState([]); // cac ma dang so sanh (toi da 4)
  const [ssDuLieu, setSsDuLieu] = useState({}); // "MA|KHUNG" -> nen
  const [ssPct, setSsPct] = useState({}); // % thay doi trong khung nhin: "" = ma chinh, MA = ma so sanh
  const [moSoSanh, setMoSoSanh] = useState(false);
  const [oSoSanh, setOSoSanh] = useState("");
  const [canhBao, setCanhBao] = useState([]); // CANH BAO GIA (lib/canhBaoGia.js) - moi ma, luu o trinh duyet
  const [datCB, setDatCB] = useState(false); // dang cho bam len bieu do de dat muc canh bao
  const [moCB, setMoCB] = useState(false); // mo bang danh sach canh bao
  const [thongBaoCB, setThongBaoCB] = useState(null); // dong chu bao tren bieu do khi gia cham
  const congCuRef = useRef(null);
  const tuaRef = useRef({ moi: false }); // moi = vua chon diem bat dau -> dua khung nhin ve quanh diem do
  const khungNhinRef = useRef({ khoa: "", nen: null }); // ma|khung + nen da do len bieu do lan truoc (biet lan nay la lam moi ngam hay mo ma / khung moi)
  const mhZoomRef = useRef(""); // mau hinh da dua khung nhin toi (chi zoom khi doi mau hinh, khong zoom lai moi lan lam moi)
  const nenDuRef = useRef(null);
  const [lanThu, setLanThu] = useState(0);
  const [chuThich, setChuThich] = useState(null);
  const [giaTriCB, setGiaTriCB] = useState({}); // { khoa chi bao: [{ v, mau }] } - so tren chu giai theo nen dang tro chuot (docGiaTriChiBao)
  const dangTroRef = useRef(false);
  const [kieuMau, setKieuMau] = useState(0); // tang moi khi doi che do sang/toi de ve lai cac phan tu co mau rieng (vd mui ten MUA)

  const khoa = `${ma}|${khungTG}`;
  const noiNgay = laNoiNgay(khungTG);
  const nenDu = ketQua.khoa === khoa ? ketQua.nen : null;
  // TUA LAI NEN (replay, 20/11/2026): cat du lieu tai nen "cut" roi phat tung nen - moi chi bao tinh lai CHI tu du lieu qua khu; tin hieu he thong sau moc bi an.
  const tuaHien = tua && tua.khoa === khoa && nenDu ? tua : null;
  const catTua = tuaHien ? Math.min(tuaHien.cut, nenDu.length - 1) : null;
  const nen = useMemo(() => (nenDu && catTua != null ? nenDu.slice(0, catTua + 1) : nenDu), [nenDu, catTua]);
  // Cap nhat cac ref doc boi su kien (khong ghi ref luc render)
  useEffect(() => {
    dongBoRef.current = dongBo;
    dongBoZoomRef.current = dongBoZoom;
    nenHienRef.current = nen;
    nenDuRef.current = nenDu;
    congCuRef.current = congCu;
  });

  // Nhan khung hinh (zoom / keo) tu cac o khac cung nhom: doi thoi gian -> chi so nen cua o nay.
  useEffect(() => {
    if (!dongBoZoom) return;
    const nhan = (e) => {
      const d = e.detail;
      const s = veRef.current;
      const nen = nenHienRef.current;
      if (!d || d.nhom !== dongBoZoom || d.nguon === idDongBoRef.current || !s || !nen || nen.length < 3) return;
      const soGio = typeof nen[0].t === "number";
      const den = d.gran === "ngay" && soGio ? d.msDen + 86399000 : d.msDen;
      let tu = chiSoTuMs(nen, d.msTu), toi = chiSoTuMs(nen, den);
      if (toi - tu < 8) { const g = (tu + toi) / 2; tu = g - 4; toi = g + 4; } // o khung lon (thang / tuan) khong thu qua it nen
      boQuaDenRef.current = Date.now() + 400;
      try { s.chart.timeScale().setVisibleLogicalRange({ from: tu, to: toi }); } catch {}
    };
    window.addEventListener("cs-dong-bo-zoom", nhan);
    return () => window.removeEventListener("cs-dong-bo-zoom", nhan);
  }, [dongBoZoom]);

  // Nhan con tro tu cac o khac cung nhom (trang Da khung) - xem timNenTheoMoc.
  useEffect(() => {
    if (!dongBo) return;
    const nhan = (e) => {
      const d = e.detail;
      const s = veRef.current;
      if (!d || d.nhom !== dongBo || d.nguon === idDongBoRef.current || !s) return;
      dangDatConTroRef.current = true;
      try {
        const b = d.ms == null ? null : timNenTheoMoc(nenHienRef.current, d.ms, d.gran);
        if (b) {
          s.chart.setCrosshairPosition(b.c, b.t, s.candle);
          setChuThich({ t: chuoiThoiGian(b.t), o: b.o, h: b.h, l: b.l, c: b.c, v: b.v ?? 0 });
        } else {
          s.chart.clearCrosshairPosition();
          setChuThich(null);
        }
      } catch {}
      dangDatConTroRef.current = false;
    };
    window.addEventListener("cs-dong-bo-con", nhan);
    return () => window.removeEventListener("cs-dong-bo-con", nhan);
  }, [dongBo]);
  const dangTai = ketQua.khoa !== khoa;
  const loi = ketQua.khoa === khoa ? ketQua.loi : null;
  // eslint-disable-next-line react-hooks/exhaustive-deps -- caiDat.thamSo chi doi qua khoaThamSo
  const chiBao = useMemo(() => (nen && nen.length >= 2 ? tinhChiBao(nen, khungTG, caiDat) : null), [nen, khungTG, khoaThamSo]);
  // CVD THAT (tick DNSE) cho VN30F1M o khung trong ngay: tai /api/footprint khi bat chip CVD (cung nguon voi chip Footprint, chi thanh vien da duyet; khong tai duoc thi giu CVD uoc luong)
  const [cvdThatTai, setCvdThatTai] = useState(null);
  const cvdThatCan = !!bat.cvd && noiNgay && ma === "VN30F1M";
  useEffect(() => {
    if (!cvdThatCan) return;
    let huy = false;
    fetch(`/api/footprint?ma=VN30F1M&kt=${khungTG}`)
      .then((r) => r.json())
      .then((j) => {
        if (huy || j.trangThai !== "ok" || !Array.isArray(j.nen)) return;
        const delta = new Map();
        const ngayCo = new Set();
        for (const e of j.nen) {
          delta.set(e.t, (e.mua || 0) - (e.ban || 0));
          ngayCo.add(Math.floor((e.t + 7 * 3600) / 86400));
        }
        setCvdThatTai({ khoa: `${ma}|${khungTG}`, delta, ngay: ngayCo });
      })
      .catch(() => {});
    return () => {
      huy = true;
    };
  }, [cvdThatCan, ma, khungTG]);
  const cvdThat = cvdThatCan && cvdThatTai && cvdThatTai.khoa === `${ma}|${khungTG}` ? cvdThatTai : null;
  // eslint-disable-next-line react-hooks/exhaustive-deps -- caiDat.thamSo chi doi qua khoaThamSo
  const chiBaoPhu = useMemo(() => (nen && nen.length >= 30 ? tinhChiBaoPhu(nen, caiDat, cvdThat) : null), [nen, khoaThamSo, cvdThat]);
  // BO CHI BAO CO BAN: chi tinh nhung cai dang bat
  const khoaCoBan = [...CO_BAN_GIA, ...CO_BAN_PHU].filter((c) => bat[c.khoa]).map((c) => c.khoa).join();
  const coBan = useMemo(() => {
    if (!nen || nen.length < 2 || !khoaCoBan) return {};
    const bars = nen.map((b) => ({ h: b.h, l: b.l, c: b.c, v: b.v ?? 0 }));
    return Object.fromEntries(khoaCoBan.split(",").map((k) => [k, tinhCoBan(k, bars, thamSo(caiDat, k))]));
    // eslint-disable-next-line react-hooks/exhaustive-deps -- caiDat.thamSo chi doi qua khoaThamSo
  }, [nen, khoaCoBan, khoaThamSo]);
  const phanKy = useMemo(() => {
    if (!nen || nen.length < 60) return [];
    return phanKyRSI(nen.map((b) => ({ h: b.h, l: b.l, c: b.c })), rsi(nen.map((b) => b.c), 14), { k: 2 });
  }, [nen]);
  // Phan ky SOM (it dieu kien, co the CHUA du nen xac nhan): ve mau vang, nhan "PK↑?" / "PK↓?" (xem lib/phanKyRSI.js phanKyRSISom)
  const phanKySom = useMemo(() => {
    if (!nen || nen.length < 60) return [];
    return phanKyRSISom(nen.map((b) => ({ h: b.h, l: b.l, c: b.c })), rsi(nen.map((b) => b.c), 14), { k: 2 });
  }, [nen]);
  // Phan ky XA (02/12/2026): so day / dinh moi voi MOI day / dinh truoc trong 15-60 nen (khong chi cai sat truoc), ve xanh da troi net dut dai, nhan "PK↑ xa" / "PK↓ xa" (xem lib/phanKyRSI.js phanKyRSIXa)
  const phanKyXa = useMemo(() => {
    if (!nen || nen.length < 60) return [];
    return phanKyRSIXa(nen.map((b) => ({ h: b.h, l: b.l, c: b.c })), rsi(nen.map((b) => b.c), 14), { k: 2 });
  }, [nen]);
  // MAU HINH GIA (lib/mauHinh.js): nhan dien tren nen dang hien (ngay / tuan) ca ba day / ba dinh (chi ve); moi mau hinh da pha vo kem KET QUA (ketQuaMauHinh: dat muc tieu /
  // cham muc vo hieu / het han / dang chay, cung luat backtest 60 nen; khung tuan / thang 30 nen). Bam the de ve len bieu do, nut "Ẩn khỏi chart" de bo ve.
  const soNenKQ = khungTG === "W" || khungTG === "MO" ? 30 : 60;
  const donViMH = khungTG === "W" ? "tuần" : khungTG === "MO" ? "tháng" : laNoiNgay(khungTG) ? "nến" : "phiên";
  const dsMauHinh = useMemo(() => {
    if (!nen || nen.length < 40) return [];
    const khungMH = khungTG === "W" || khungTG === "MO" ? "tuan" : "ngay";
    const nKQ = khungMH === "tuan" ? 30 : 60;
    return [...nhanDienDangHinhThanh(nen, { khung: khungMH, them: true }).slice(0, 6), ...nhanDienMauHinh(nen, { khung: khungMH, them: true }).slice(0, 12)].map((m) => ({ ...m, kq: ketQuaMauHinh(nen, m, { soNen: nKQ }) }));
  }, [nen, khungTG]);
  // MAU HINH NEN NHAT (lib/mauHinhNen.js): chip "Mẫu hình nến" danh dau cac nen tren 120 nen gan nhat (bo doji thuong cho do roi).
  const dsNenNhat = useMemo(() => (bat.nenNhat && nen && nen.length >= 25 ? nhanDienMauHinhNen(nen, { tuoiToiDa: 120 }).filter((m) => m.khoa !== "doji") : []), [bat.nenNhat, nen]);
  const [chonMH, setChonMH] = useState({ khoa: "", idx: 0 });
  const idxMH = chonMH.khoa === khoa ? chonMH.idx : 0; // doi ma / khung -> ve lai mau hinh moi nhat
  const mauHinhVe = bat.mauHinh && idxMH >= 0 && idxMH < dsMauHinh.length ? dsMauHinh[idxMH] : null;
  const soPhu = (bat.rsi ? 1 : 0) + (bat.macd ? 1 : 0) + (bat.stoch ? 1 : 0) + (bat.mfi ? 1 : 0) + (bat.cvd ? 1 : 0) + (bat.adx ? 1 : 0) + (bat.mcdx ? 1 : 0) + (bat.bkr ? 1 : 0) + (bat.hmDE ? 1 : 0) + (bat.hmKDJ ? 1 : 0) + (bat.dongTien ? 1 : 0) + CO_BAN_PHU.filter((c) => bat[c.khoa]).length;
  // Khoa luu hinh ve cua ma + khung hien tai: cap nhat trong effect (khong ghi ref luc render). Dat TRUOC cac effect khoi tao / nap hinh ve nen chay truoc chung trong cung 1 lan cap nhat.
  useEffect(() => {
    khoaVeRef.current = { ma, khoa: `${ma}|${khungTG}` };
    khungVeRef.current = khungTG;
  }, [ma, khungTG]);
  // Che do "hinh moi hien o moi khung": nap tu trinh duyet + luu khi doi
  useEffect(() => {
    queueMicrotask(() => {
      try {
        setVeMoiKhung(localStorage.getItem("cs-ve-moi-khung") === "1");
      } catch {
        /* chan luu tru: giu mac dinh */
      }
    });
  }, []);
  useEffect(() => {
    veMoiKhungRef.current = veMoiKhung;
  }, [veMoiKhung]);
  const doiVeMoiKhung = () =>
    setVeMoiKhung((v) => {
      try {
        localStorage.setItem("cs-ve-moi-khung", v ? "0" : "1");
      } catch {
        /* khong luu duoc: chi doi trong phien */
      }
      return !v;
    });
  // Doi hinh dang chon: chi khung nay <-> moi khung
  const doiKhungHinhChon = () => {
    const lop = veRef.current?.lopVe;
    const h = lop?.hinh.find((x) => x.id === lop.chon);
    if (!h) return;
    if (h.cua && h.khung !== "*") {
      setNhacVe("Hình trên khung chỉ báo chỉ lưu cho khung thời gian đang vẽ, vì giá trị chỉ báo mỗi khung một khác.");
      return;
    }
    h.khung = h.khung === "*" ? khungTG : "*";
    setChonVeMoiKhung(h.khung === "*");
    lop._xong();
  };
  const caoGoc = layDayManHinh ? Math.max(chieuCao, caoManHinh - truCao - CHIEU_CAO_THANH_DUOI) : chieuCao; // trang Bieu do: bieu do cao toi sat day man hinh thay vi co dinh (truCao = phan dau trang + thanh cong cu phia tren bieu do)
  // caoCoDinh (03/12/2026, trang Da khung keo doi kich co o): TONG chieu cao vung ve co dinh, cac khung chi bao phu chia theo ti le (setStretchFactor) thay vi cong them 140px moi khung
  const chieuCaoTong = caoCoDinh != null ? Math.max(120, caoCoDinh) : caoGoc + soPhu * CHIEU_CAO_PHU;

  useEffect(() => {
    const doi = () => setCaoManHinh(window.innerHeight);
    doi();
    window.addEventListener("resize", doi);
    return () => window.removeEventListener("resize", doi);
  }, []);
  // Doi ma tu o nhap / watchlist luc dang PHONG TO: trang bieu do dung lai thanh phan, co ngan han (components/OChonMaPhongTo.js) giu bieu do o che do phong to.
  useEffect(() => {
    if (!kiemGiuPhongTo()) return;
    const t = setTimeout(() => {
      setToanMH(true);
      xoaGiuPhongTo();
    }, 0);
    return () => clearTimeout(t);
  }, []);
  useEffect(() => {
    if (!toanMH) return;
    const truoc = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const phim = (e) => {
      if (e.key === "Escape" && congCu === null) setToanMH(false);
    };
    window.addEventListener("keydown", phim);
    return () => {
      document.body.style.overflow = truoc;
      window.removeEventListener("keydown", phim);
    };
  }, [toanMH, congCu]);

  // 1. Tao bieu do 1 lan.
  useEffect(() => {
    const m = mauTheoGiaoDien();
    const chart = createChart(khungRef.current, {
      autoSize: true,
      layout: { background: { type: "solid", color: m.nen }, textColor: m.mo, fontFamily: "'Open Sans', sans-serif", fontSize: 11 },
      grid: { vertLines: { color: m.luoi }, horzLines: { color: m.luoi } },
      crosshair: { mode: CrosshairMode.Normal },
      rightPriceScale: { borderColor: m.vien, scaleMargins: { top: 0.06, bottom: 0.22 } },
      timeScale: { borderColor: m.vien, rightOffset: 4, minBarSpacing: 0.3 }, // 0.3: thu nho duoc de thay ca ~12 nam nen tuan / ~4 nam nen ngay
      // Gia kieu Viet Nam tren truc gia / nhan gia (25,50 thay vi 25.50).
      localization: { locale: "vi-VN", priceFormatter: (p) => (Math.abs(p) >= 1e5 ? gonSo(p) : soVN(p, 2, true)), percentageFormatter: (p) => `${p > 0 ? "+" : ""}${soVN(p, 2, true)}%` },
    });
    // Series AN (gia dong cua) tao DAU TIEN: lam goc cho thang % (xem effect THANG GIA).
    const goc = chart.addSeries(LineSeries, { visible: false, lastValueVisible: false, priceLineVisible: false, crosshairMarkerVisible: false });
    // WATERMARK (10/11/2026, kieu TradingView): "FPT, 1D" to + ten cong ty nho ben duoi, giua bieu do, mo; doi chu theo ma / khung o effect rieng ben duoi. Mau trung tinh trong suot de hop ca sang / toi.
    const thuyVan = createTextWatermark(chart.panes()[0], {
      horzAlign: "center",
      vertAlign: "center",
      lines: [{ text: "", color: "rgba(140,140,160,0.14)", fontSize: 96, fontStyle: "bold" }],
    });
    const dong = (mau, rong = 1, them = {}) =>
      chart.addSeries(LineSeries, { color: mau, lineWidth: rong, lastValueVisible: false, priceLineVisible: false, crosshairMarkerVisible: false, ...them });

    const may = new DaiMay();
    const canBang = new DaiMay({ mauTren: "rgba(167,139,250,0.10)", mauDuoi: "rgba(167,139,250,0.10)" });
    const bbBand = new DaiMay({ mauTren: MAU_BB_NEN, mauDuoi: MAU_BB_NEN }); // to mau vung giua dai tren / dai duoi Bollinger (kieu TradingView)
    const daiGia = new DaiGia();
    const vachNgay = new VachNgay();
    const dinhDang = { type: "price", precision: 2, minMove: 0.01 };

    const s = {
      chart,
      goc,
      thuyVan,
      may,
      canBang,
      bbBand,
      daiGia,
      vachNgay,
      cb1: dong(MAU.cb1, 1, { lineStyle: LineStyle.Dashed }),
      cb2: dong(MAU.cb2, 1, { lineStyle: LineStyle.Dashed }),
      ma20: dong(MAU.ma20),
      ma50: dong(MAU.ma50),
      ma200: dong(m.ma200),
      spanA: dong(MAU.spanA),
      spanB: dong(MAU.spanB),
      chikou: dong(MAU.chikou, 1, { lineStyle: LineStyle.Dotted }),
      tenkan: dong(MAU.tenkan),
      kijun: dong(MAU.kijun, 2),
      // Duong Ichimoku TUONG LAI dang cham tron (kieu chi bao Future Ichimoku Lines): chi cham, khong noi duong
      ttTenkan: dong(MAU.tenkan, 1, CHAM),
      ttKijun: dong(MAU.kijun, 1, CHAM),
      ttSpanA: dong(MAU.spanA, 1, CHAM),
      ttSpanB: dong(MAU.spanB, 1, CHAM),
      ttCb1: dong(MAU.cb1, 1, CHAM),
      ttCb2: dong(MAU.cb2, 1, CHAM),
      ema9: dong("#22D3EE", 1, { visible: false }),
      ema21: dong("#0EA5E9", 1, { visible: false }),
      bbTren: dong(MAU_BB, 2, { visible: false }),
      bbMid: dong(MAU_BB, 1, { lineStyle: LineStyle.Dashed, visible: false }),
      bbDuoi: dong(MAU_BB, 2, { visible: false }),
      vwap: dong(MAU_VWAP, 2, { visible: false }),
      mlstDuong: dong(MLST_LEN, 2, { visible: false }),
      catDuoi: dong(MAU_CAT_DUOI, 2, { visible: false, lineType: LineType.WithSteps, lastValueVisible: true, title: "Cắt đuổi" }),
      coBan: [], // series cua bo chi bao co ban tren cua so gia (lib/chiBaoCoBan.js) - tao lai moi khi bat / tat
      giaTriCoBan: [],
      phu: [], // series cua cac chi bao phu (RSI / MACD / Stochastic) dang ve o cua so rieng - tao lai moi khi bat / tat
      vol: chart.addSeries(HistogramSeries, { priceFormat: { type: "volume" }, priceScaleId: "vol", lastValueVisible: false, priceLineVisible: false }),
      candle: chart.addSeries(CandlestickSeries, {
        upColor: m.xanh,
        downColor: m.do,
        borderVisible: false,
        wickUpColor: m.xanh,
        wickDownColor: m.do,
        priceFormat: dinhDang,
      }),
    };
    s.vol.priceScale().applyOptions({ scaleMargins: { top: 0.82, bottom: 0 } });
    s.spanA.attachPrimitive(may);
    s.cb1.attachPrimitive(canBang);
    s.bbTren.attachPrimitive(bbBand);
    s.candle.attachPrimitive(daiGia);
    s.candle.attachPrimitive(vachNgay);
    s.markers = createSeriesMarkers(s.candle, []);
    s.markersCD = createSeriesMarkers(s.candle, []); // cham duong cat duoi
    s.markersPK = createSeriesMarkers(s.candle, []);
    s.markersNen = createSeriesMarkers(s.candle, []); // mau hinh NEN NHAT (chip "Mẫu hình nến")
    s.markersBanker = createSeriesMarkers(s.candle, []); // nhan TP / SL cua chi bao Dong tien (Banker Fund Flow) tren bieu do gia
    s.markersSK = createSeriesMarkers(s.candle, []); // diem B (mua phuc hoi) + diem bat day
    s.markersST = createSeriesMarkers(s.candle, []); // mui ten doi chieu ML Adaptive SuperTrend
    s.markersHM = createSeriesMarkers(s.candle, []); // nhan cua bo chi bao Homily (强势信号, 弱势抄底, 操盘王, Taichi, 进出)
    s.markersTV = createSeriesMarkers(s.candle, []); // nhan Liquidity Trap Radar + AVPT
    s.markersHop = createSeriesMarkers(s.candle, []); // cham "giu" va mui ten pha vo cua hop khoi luong lon
    s.markersDD = createSeriesMarkers(s.candle, []); // nhan gia cao nhat / thap nhat trong khung dang xem
    s.tv = []; // series cua Liquidity Trap / AVPT tren cua so gia (duong AVWAP, dai, muc lenh) - tao lai moi khi bat / tat
    s.tvDai = new DaiMay({ mauTren: "rgba(167,139,250,0.12)", mauDuoi: "rgba(167,139,250,0.12)" }); // dai gia tri AVWAP +- sigma
    s.tvDai.datHien(false);
    s.candle.attachPrimitive(s.tvDai);
    s.homily = []; // series cua cac chi bao Homily tren cua so gia (TE, 进出, 彩虹, 通道) - tao lai moi khi bat / tat
    s.homilyDai = new DaiMay({ mauTren: "rgba(239,68,68,0.14)", mauDuoi: "rgba(34,197,94,0.14)" }); // dai 进出: do khi EMA8 > EMA20 (lam mua), xanh khi nguoc lai
    s.homilyDai.datHien(false);
    s.candle.attachPrimitive(s.homilyDai);
    s.mlstDai = new DaiMay({ mauTren: "rgba(34,197,94,0.10)", mauDuoi: "rgba(239,68,68,0.10)" });
    s.mlstDai.datHien(false);
    s.mlstSo = new NhanSo();
    s.mlstSo.datHien(false);
    s.candle.attachPrimitive(s.mlstDai);
    s.candle.attachPrimitive(s.mlstSo);
    s.footprint = new Footprint();
    s.footprint.datMauChu(m.chu);
    s.candle.attachPrimitive(s.footprint);
    // Lop ke ve (canvas phu len bieu do): hinh luu o localStorage theo ma + khung thoi gian.
    s.lopVe = new LopVe({
      khung: khungRef.current,
      goc: rootRef.current,
      chart,
      series: s.candle,
      onThayDoi: (ds0) => {
        // Hinh moi ve chua co truong khung -> gan theo che do hien tai (ghi ca vao lop ve de lan luu sau giu nguyen)
        const khungMoi = veMoiKhungRef.current ? "*" : khungVeRef.current;
        // hinh tren cua so chi bao: gia tri chi bao moi khung mot khac -> luon chi thuoc khung dang ve
        const khungCua = (h) => (h.cua ? khungVeRef.current : khungMoi);
        for (const h of s.lopVe?.hinh ?? []) if (!h.khung) h.khung = khungCua(h);
        const ds = ds0.map((h) => (h.khung ? h : { ...h, khung: khungCua(h) }));
        setSoHinhVe(ds.length);
        setCoFrvp(ds.some((h) => h.loai === "frvp"));
        const nenH = nenDuRef.current; // nen DAY DU (khong bi cat khi dang tua lai)
        const k = khoaVeRef.current;
        if (!k || daNapVeRef.current !== k.khoa || !nenH?.length) return;
        try {
          localStorage.setItem(khoaLuuChung(k.ma), JSON.stringify([...hinhKhungKhacRef.current, ...doiDiemHinh(ds, (d) => ({ ...d, ms: Math.round(msTuChiSo(nenH, d.i)) }))]));
          window.dispatchEvent(new CustomEvent("cs-ve-doi", { detail: { ma: k.ma, nguon: idDongBoRef.current } })); // o khac (trang Da khung) cung ma nap lai
        } catch {
          /* tren trinh duyet an danh / chan luu tru: hinh ve chi ton tai trong phien */
        }
      },
      onCongCu: (c) => setCongCuState(c),
      onChon: (id) => {
        setChonVe(id);
        const h = id ? s.lopVe?.hinh.find((x) => x.id === id) : null;
        setChonVeMoiKhung(!!h && (h.khung ?? (veMoiKhungRef.current ? "*" : "")) === "*");
      },
      onLichSu: (t) => setLichSuVe(t),
      onNhac: (t) => setNhacVe(t),
      onViTriCuaSo: (ds) => setViTriO(ds),
    });
    s.lopVe.datMauGiaoDien({ mo: m.mo, nen: m.nen });
    s.giaTriChinh = Object.entries(MAU_CHINH_CB).flatMap(([khoa, ds]) => ds.map((k) => ({ khoa, sr: s[k] })));
    veRef.current = s;

    chart.subscribeCrosshairMove((p) => {
      if (dongBoRef.current && !dangDatConTroRef.current) {
        const ct = p.time && p.point ? { ms: msNen(p.time), gran: typeof p.time === "number" ? "gio" : "ngay" } : !p.point ? { ms: null, gran: "ngay" } : null;
        if (ct) window.dispatchEvent(new CustomEvent("cs-dong-bo-con", { detail: { nhom: dongBoRef.current, nguon: idDongBoRef.current, ...ct } }));
      }
      dangTroRef.current = !!p.time;
      yConTroRef.current = p.point && (p.paneIndex ?? 0) === 0 ? p.point.y : null;
      setGiaTriCB(docGiaTriChiBao(s, p.time ? p : null));
      if (!p.time) return setChuThich(null);
      let c = p.seriesData.get(s.candle);
      if (c && s.loaiNen === "ha") {
        // nen Heikin Ashi la gia da lam muot: chu giai van hien gia that cua phien do
        const ds = nenHienRef.current ?? [];
        const b = ds[p.logical]?.t === p.time ? ds[p.logical] : ds.find((x) => x.t === p.time);
        if (b) c = { open: b.o, high: b.h, low: b.l, close: b.c };
      }
      const v = p.seriesData.get(s.vol);
      setChuThich(c ? { t: chuoiThoiGian(p.time), o: c.open, h: c.high, l: c.low, c: c.close, v: v?.value ?? 0 } : null);
    });

    const khungVe = khungRef.current;
    const batTT = () => { tuongTacDenRef.current = Infinity; };
    const tatTT = () => { if (tuongTacDenRef.current === Infinity) tuongTacDenRef.current = Date.now() + 400; };
    const cuonTT = () => { if (tuongTacDenRef.current !== Infinity) tuongTacDenRef.current = Date.now() + 500; };
    khungVe.addEventListener("pointerdown", batTT, true);
    khungVe.addEventListener("wheel", cuonTT, { passive: true, capture: true });
    khungVe.addEventListener("touchmove", cuonTT, { passive: true, capture: true });
    window.addEventListener("pointerup", tatTT);
    window.addEventListener("pointercancel", tatTT);
    const khiDoiKhung = (r) => {
      if (!dongBoZoomRef.current || !r || Date.now() > tuongTacDenRef.current || Date.now() < boQuaDenRef.current) return;
      const nen = nenHienRef.current;
      if (!nen || nen.length < 3) return;
      window.dispatchEvent(new CustomEvent("cs-dong-bo-zoom", { detail: { nhom: dongBoZoomRef.current, nguon: idDongBoRef.current, msTu: msTuChiSo(nen, r.from), msDen: msTuChiSo(nen, r.to), gran: typeof nen[0].t === "number" ? "gio" : "ngay" } }));
    };
    chart.timeScale().subscribeVisibleLogicalRangeChange(khiDoiKhung);

    const theoDoiMau = new MutationObserver(() => {
      apDungMau(s);
      setKieuMau((x) => x + 1);
    });
    theoDoiMau.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });

    return () => {
      khungVe.removeEventListener("pointerdown", batTT, true);
      khungVe.removeEventListener("wheel", cuonTT, true);
      khungVe.removeEventListener("touchmove", cuonTT, true);
      window.removeEventListener("pointerup", tatTT);
      window.removeEventListener("pointercancel", tatTT);
      theoDoiMau.disconnect();
      veRef.current = null;
      s.lopVe.huyLop();
      chart.remove();
    };
  }, []);

  // 1a. Watermark: doi chu khi doi ma / khung / ten. Dong 1 = "MA, khung" (co tren man hinh nho thi nho hon), dong 2 = ten cong ty rut gon.
  const tenWm = tenRutGon(tenMa);
  useEffect(() => {
    const s = veRef.current;
    if (!s?.thuyVan) return;
    const nho = (khungRef.current?.clientWidth ?? 800) < 560;
    s.thuyVan.applyOptions({
      lines: [
        { text: `${ma}, ${NHAN_KHUNG_MO[khungTG] ?? "1D"}`, color: "rgba(140,140,160,0.14)", fontSize: nho ? 48 : 96, fontStyle: "bold" },
        ...(tenWm ? [{ text: tenWm, color: "rgba(140,140,160,0.14)", fontSize: nho ? 20 : 40 }] : []),
      ],
    });
  }, [ma, khungTG, tenWm]);

  // 1b. Nap hinh ve cua ma (dung chung moi khung) khi da co nen cua khung hien tai: doi ms -> chi so nen. Hinh kieu cu cua khung nay chuyen sang kho chung roi xoa.
  useEffect(() => {
    const s = veRef.current;
    if (!s) return;
    if (!nenDu?.length) {
      if (daNapVeRef.current !== khoa) {
        daNapVeRef.current = "";
        s.lopVe.datHinh([]);
        setSoHinhVe(0);
        setCoFrvp(false);
        setChonVe(null);
      }
      return;
    }
    if (daNapVeRef.current === khoa) return;
    let chung = docLuu(khoaLuuChung(ma)) ?? [];
    const cu = docLuu(khoaLuu(ma, khungTG));
    if (cu?.length) {
      chung = [...chung, ...doiDiemHinh(cu, (d) => ({ ...d, ms: Math.round(msTuChiSo(nenDu, d.i)) }))];
      try {
        localStorage.setItem(khoaLuuChung(ma), JSON.stringify(chung));
        localStorage.removeItem(khoaLuu(ma, khungTG));
      } catch {
        /* khong luu duoc: van hien */
      }
    }
    // Hinh cu (truoc khi co che do theo khung) khong co truong khung -> coi la "moi khung" nhu truoc. Hinh cua khung khac giu rieng, khong ve.
    chung = chung.map((h) => (h.khung ? h : { ...h, khung: "*" }));
    hinhKhungKhacRef.current = chung.filter((h) => h.khung !== "*" && h.khung !== khungTG);
    const ds = doiDiemHinh(chung.filter((h) => h.khung === "*" || h.khung === khungTG), (d) => (typeof d.ms === "number" ? { ...d, i: chiSoTuMs(nenDu, d.ms) } : d));
    daNapVeRef.current = khoa;
    s.lopVe.datHinh(ds);
    setSoHinhVe(ds.length);
    setCoFrvp(ds.some((h) => h.loai === "frvp"));
    setChonVe(null);
  }, [ma, khungTG, khoa, nenDu, lanNapVe]);
  // O khac cung ma vua sua hinh (trang Da khung) -> nap lai
  useEffect(() => {
    const nghe = (e) => {
      if (e.detail?.ma !== ma || e.detail?.nguon === idDongBoRef.current) return;
      daNapVeRef.current = "";
      setLanNapVe((x) => x + 1);
    };
    window.addEventListener("cs-ve-doi", nghe);
    return () => window.removeEventListener("cs-ve-doi", nghe);
  }, [ma]);

  // 1c. Dong bo cong cu / mau / hit gia voi lop ve.
  useEffect(() => {
    veRef.current?.lopVe.datCongCu(congCu);
  }, [congCu]);
  useEffect(() => {
    veRef.current?.lopVe.datMau(mauVe);
  }, [mauVe]);
  useEffect(() => {
    veRef.current?.lopVe.datHitGia(hitGia);
  }, [hitGia]);
  useEffect(() => {
    veRef.current?.lopVe.datGiu(giuCongCu);
  }, [giuCongCu]);

  // 1d. VOLUME PROFILE. Nen 1 gio chi tai khi can (bat chi bao, dang chon cong cu, hoac ma nay da co hinh vung chon); loi / khong co thi dung nen cua bieu do.
  const canNenGio = !noiNgay && (bat.vp || bat.htkc || congCu === "frvp" || coFrvp);
  useEffect(() => {
    if (!canNenGio || nenGio.ma === ma) return;
    let huy = false;
    fetch(`/api/gia-gio?ma=${encodeURIComponent(ma)}`)
      .then((r) => r.json())
      .then((j) => {
        if (!huy) setNenGio({ ma, nen: j.trangThai === "ok" ? chuanBiNenGio(j.nen) : [] });
      })
      .catch(() => {
        if (!huy) setNenGio({ ma, nen: [] });
      });
    return () => {
      huy = true;
    };
  }, [canNenGio, ma, nenGio.ma]);
  // Ham tinh ho so cho khoang nen [i1, i2] cua bieu do (chi so logic): doi ra khoang ngay roi chon nen 1 gio neu co.
  const nenGioCuaMa = nenGio.ma === ma ? nenGio.nen : null;
  useEffect(() => {
    const s = veRef.current;
    if (!s) return;
    duLieuHoSoRef.current = { nen, nenGio: nenGioCuaMa, khungTG };
    const tinh = (i1, i2, soHang = 48) => {
      const d = duLieuHoSoRef.current;
      if (!d.nen || !d.nen.length) return null;
      const a = Math.max(0, Math.ceil(Math.min(i1, i2))), b = Math.min(d.nen.length - 1, Math.floor(Math.max(i1, i2)));
      if (b < a) return null;
      if (typeof d.nen[0].t === "number") {
        // Khung trong ngay (1p / 5p / 15p / 30p / 1G): nen cua chinh khung da du min, tinh truc tiep tren cac nen trong vung xem (khong can nen 1 gio)
        const hsNgay = tinhHoSoKhoiLuong(d.nen.slice(a, b + 1), { soHang });
        return hsNgay ? { ...hsNgay, nguon: "bieuDo" } : null;
      }
      const tuan = d.khungTG === "W";
      const thang = d.khungTG === "MO";
      const denNgay = thang
        ? new Date(Date.UTC(Number(d.nen[b].t.slice(0, 4)), Number(d.nen[b].t.slice(5, 7)), 0)).toISOString().slice(0, 10)
        : tuan ? new Date(Date.parse(`${d.nen[b].t}T00:00:00Z`) + 6 * 86400e3).toISOString().slice(0, 10) : d.nen[b].t;
      const chon = chonNenChoHoSo({ nenBieuDo: d.nen, nenGio: d.nenGio, tuNgay: d.nen[a].t, denNgay, soNgayMoiNen: thang ? 22 : tuan ? 7 : 1 });
      const hs = tinhHoSoKhoiLuong(chon.nen, { soHang });
      return hs ? { ...hs, nguon: chon.nguon } : null;
    };
    s.tinhHoSo = tinh;
    s.lopVe.datNguonHoSo((i1, i2) => tinh(i1, i2, 48));
    if (!bat.vp) {
      s.lopVe.datHoSo(null);
      return;
    }
    // Ho so cua VUNG DANG XEM: tinh lai (co tre 120 ms) moi khi keo / thu phong
    let hen = null;
    const capNhat = () => {
      const r = s.chart.timeScale().getVisibleLogicalRange();
      if (!r) return;
      const cao = s.chart.paneSize ? s.chart.paneSize(0).height : 400;
      s.lopVe.datHoSo(tinh(r.from, r.to, Math.max(30, Math.min(120, Math.round(cao / 5)))));
    };
    const khiDoi = () => {
      clearTimeout(hen);
      hen = setTimeout(capNhat, 120);
    };
    capNhat();
    s.chart.timeScale().subscribeVisibleLogicalRangeChange(khiDoi);
    return () => {
      clearTimeout(hen);
      s.chart.timeScale().unsubscribeVisibleLogicalRangeChange(khiDoi);
    };
  }, [bat.vp, nen, nenGioCuaMa, khungTG, noiNgay]);

  // 1e. HO TRO / KHANG CU THAM KHAO theo khoi luong: toi da 2 dinh khoi luong gan gia nhat o moi phia, ve thanh duong gia co nhan tren truc.
  useEffect(() => {
    const s = veRef.current;
    if (!s) return;
    for (const d of s.duongHTKC || []) {
      try {
        s.candle.removePriceLine(d);
      } catch {
        /* da bi go cung bieu do */
      }
    }
    s.duongHTKC = [];
    if (!bat.htkc || noiNgay || !nen || nen.length < 30 || !s.tinhHoSo) return;
    const n = nen.length;
    const hs = s.tinhHoSo(Math.max(0, n - (SO_NEN_HTKC[khungTG] ?? 120)), n - 1, 100);
    if (!hs) return;
    const { hoTro, khangCu } = chonHoTroKhangCu(timDinhKhoiLuong(hs), nen[n - 1].c);
    const ve = (ds, mau, nhan) => {
      for (const d of ds) s.duongHTKC.push(s.candle.createPriceLine({ price: d.gia, color: mau, lineWidth: d.doManh >= 0.6 ? 2 : 1, lineStyle: LineStyle.Dashed, axisLabelVisible: true, title: nhan }));
    };
    ve(hoTro, MAU_HO_TRO, "Hỗ trợ KL");
    ve(khangCu, MAU_KHANG_CU, "Kháng cự KL");
  }, [bat.htkc, nen, nenGioCuaMa, khungTG, noiNgay]);

  // 2. Tai gia lich su khi doi ma / khung thoi gian, hoac lam moi (lanThu, xem 2b) - khoa KHONG
  // gom lanThu de lam moi trong luc da co du lieu cu khong lam bieu do nhap nhay ve trang thai "dang tai".
  useEffect(() => {
    let huy = false;
    const khoaLucGoi = `${ma}|${khungTG}`;
    fetch(`/api/gia-lich-su?ma=${encodeURIComponent(ma)}&kt=${ktGia(khungTG)}`)
      .then((r) => r.json())
      .then((j) => {
        if (huy) return;
        if (j.trangThai === "ok" && Array.isArray(j.nen) && j.nen.length >= 2) setKetQua({ khoa: khoaLucGoi, nen: j.nen, loi: null });
        // Lam moi ngam (lanThu > 0) that bai nhung da co du lieu cu cung ma/khung -> giu nguyen bieu
        // do dang hien, khong thay bang thong bao loi (chi 1 lan lam moi bi lo, se tu thu lai sau 30s).
        else
          setKetQua((cu) => (cu.khoa === khoaLucGoi && cu.nen ? cu : { khoa: khoaLucGoi, nen: null, loi: j.thongBao || "Chưa có dữ liệu giá cho mã này." }));
      })
      .catch(() => {
        if (huy) return;
        setKetQua((cu) => (cu.khoa === khoaLucGoi && cu.nen ? cu : { khoa: khoaLucGoi, nen: null, loi: "Không kết nối được máy chủ." }));
      });
    return () => {
      huy = true;
    };
  }, [ma, khungTG, lanThu]);

  // 2a. Tai diem B + diem bat day cua ma (1 lan moi ma; khach / chua duyet nhan danh sach rong).
  useEffect(() => {
    let huy = false;
    fetch(`/api/diem-bieu-do?ma=${encodeURIComponent(ma)}`)
      .then((r) => r.json())
      .then((j) => {
        if (!huy) setDiemSK({ ma, b: Array.isArray(j.b) ? j.b : [], batDay: Array.isArray(j.batDay) ? j.batDay : [], khoa: !!j.khoa });
      })
      .catch(() => {
        if (!huy) setDiemSK({ ma, b: [], batDay: [], khoa: true });
      });
    return () => {
      huy = true;
    };
  }, [ma]);

  // 2b. Trong phien giao dich: tu dong lam moi nen "hom nay" moi 30 giay (khung Ngay - nguon
  // DNSE tra ve nen hom nay dang chay, khong phai da chot) - khung Tuan khong can vi khong doi trong ngay.
  useEffect(() => {
    if (khungTG === "W" || khungTG === "MO") return;
    const hen = setInterval(() => {
      if (dangTrongPhienGiaoDich() && document.visibilityState === "visible") setLanThu((x) => x + 1);
    }, 30_000);
    return () => clearInterval(hen);
  }, [khungTG]);

  // 3. Do du lieu + chi bao len bieu do.
  useEffect(() => {
    const s = veRef.current;
    if (!s) return;
    if (!chiBao) {
      for (const k of ["goc", "candle", "vol", "tenkan", "kijun", "spanA", "spanB", "chikou", "ttTenkan", "ttKijun", "ttSpanA", "ttSpanB", "ttCb1", "ttCb2", "cb1", "cb2", "ma20", "ma50", "ma200"]) s[k].setData([]);
      s.may.datDuLieu([]);
      s.canBang.datDuLieu([]);
      s.vachNgay.datDuLieu([]);
      return;
    }
    // LAM MOI NGAM (cung ma + khung: tai lai 30 giay / lan trong phien, doi tham so chi bao, thoat tua lai): GIU khung nhin dang xem.
    // Truoc 07/12/2026 moi lan lam moi deu keo ve khung mac dinh -> Hieu: "ve do thi cu bi tu nhay nhay, loan het hinh ve".
    // Nguon tra cua so truot (nen cu nhat roi khoi / them nen o dau) thi chi so nen doi -> dich khung nhin + hinh ve theo `lech` nen.
    const ts = s.chart.timeScale();
    const truoc = khungNhinRef.current;
    const lamMoi = truoc.khoa === khoa && truoc.nen?.length > 0;
    const rCu = lamMoi ? ts.getVisibleLogicalRange() : null;
    let lech = 0;
    if (lamMoi && nen[0].t !== truoc.nen[0].t) {
      const k = nen.findIndex((b) => b.t === truoc.nen[0].t);
      if (k > 0) lech = k;
      else {
        const d = truoc.nen.findIndex((b) => b.t === nen[0].t);
        if (d > 0) lech = -d;
      }
    }
    khungNhinRef.current = { khoa, nen };
    s.goc.setData(nen.map((b) => ({ time: b.t, value: b.c })));
    s.candle.setData(nen.map((b) => ({ time: b.t, open: b.o, high: b.h, low: b.l, close: b.c })));
    s.vol.setData(nen.map((b) => ({ time: b.t, value: b.v, color: b.c >= b.o ? "rgba(34,197,94,0.45)" : "rgba(239,68,68,0.45)" })));
    for (const k of ["tenkan", "kijun", "spanA", "spanB", "chikou", "ttTenkan", "ttKijun", "ttSpanA", "ttSpanB", "ttCb1", "ttCb2", "cb1", "cb2", "ma20", "ma50", "ma200"]) s[k].setData(chiBao[k]);
    s.may.datDuLieu(chiBao.may);
    s.canBang.datDuLieu(chiBao.cbBand);
    // vach chia phien (khung trong ngay): nen dau moi ngay + nhan "T2 10/11"
    const moc = [];
    if (typeof nen[0].t === "number") {
      const p = (x) => String(x).padStart(2, "0");
      for (let i = 1; i < nen.length; i++) {
        if (Math.floor(nen[i].t / 86400) === Math.floor(nen[i - 1].t / 86400)) continue;
        const d = new Date(nen[i].t * 1000);
        const thu = d.getUTCDay();
        moc.push({ time: nen[i].t, truoc: nen[i - 1].t, nhan: `${thu === 0 ? "CN" : "T" + (thu + 1)} ${p(d.getUTCDate())}/${p(d.getUTCMonth() + 1)}` });
      }
    }
    s.vachNgay.datDuLieu(moc);
    s.lopVe.datNen(nen);
    if (lech) s.lopVe.dichChiSo((ds) => doiDiemHinh(ds, (d) => ({ ...d, i: d.i + lech })));
    if (catTua != null && tuaRef.current.moi) {
      tuaRef.current.moi = false;
      ts.setVisibleLogicalRange({ from: chiBao.n - 110, to: chiBao.n + 40 });
    } else if (catTua != null) {
      // dang phat: nen moi vuot 3/4 khung nhin thi truot theo 1 nen
      const r = ts.getVisibleLogicalRange();
      if (r && chiBao.n - 1 > r.from + 0.75 * (r.to - r.from)) ts.setVisibleLogicalRange({ from: r.from + 1, to: r.to + 1 });
    } else if (rCu) {
      ts.setVisibleLogicalRange({ from: rCu.from + lech, to: rCu.to + lech });
    } else {
      // Khung nhin luc mo. Dien thoai hien it nen hon: ~180 o tren ~300px thi moi nen chua toi 2px, mau xanh / do nhoe thanh xam. Keo / thu phong de xem them.
      const hep = window.innerWidth < 640;
      const oTrong = (chiBao.dich ?? THAM_SO_MAC_DINH.dichMay) + SO_BUOC_TUONG_LAI.spanB + 2; // cho trong ben phai cho may Ichimoku
      ts.setVisibleLogicalRange({ from: Math.max(-2, chiBao.n - (hep ? SO_NEN_DIEN_THOAI : 150)), to: chiBao.n + (hep ? Math.min(oTrong, O_TRONG_DIEN_THOAI) : oTrong) });
    }
  }, [chiBao, nen, catTua, khoa]);

  // 3a'. TUA LAI: bam chon nen bat dau (che do chonTua) + tu phat theo toc do.
  useEffect(() => {
    const s = veRef.current;
    if (!s || !chonTua) return;
    const bam = (p) => {
      if (p.logical == null) return;
      const max = (nenDuRef.current?.length ?? 0) - 1;
      if (max < 40) return;
      tuaRef.current.moi = true;
      setTua({ khoa, cut: Math.max(30, Math.min(max - 1, Math.round(p.logical))), chay: false, tocDo: 2 });
      setChonTua(false);
    };
    s.chart.subscribeClick(bam);
    return () => s.chart.unsubscribeClick(bam);
  }, [chonTua, khoa]);
  const tuaChay = !!tuaHien?.chay;
  const tocDoTua = tuaHien?.tocDo ?? 2;
  useEffect(() => {
    if (!tuaChay) return;
    const id = setInterval(() => {
      setTua((t) => {
        if (!t) return t;
        const max = (nenDuRef.current?.length ?? 0) - 1;
        return t.cut >= max ? { ...t, chay: false } : { ...t, cut: t.cut + 1 };
      });
    }, 1000 / tocDoTua);
    return () => clearInterval(id);
  }, [tuaChay, tocDoTua]);

  // 3a''. SO SANH NHIEU MA: tai nen cac ma so sanh theo khung hien tai.
  useEffect(() => {
    const thieu = ssMa.filter((m) => !ssDuLieu[`${m}|${khungTG}`]);
    if (!thieu.length) return;
    let huy = false;
    Promise.all(
      thieu.map((m) =>
        fetch(`/api/gia-lich-su?ma=${encodeURIComponent(m)}&kt=${ktGia(khungTG)}`)
          .then((r) => r.json())
          .then((j) => [m, j.trangThai === "ok" && Array.isArray(j.nen) ? j.nen : []])
          .catch(() => [m, []])
      )
    ).then((ds) => {
      if (huy) return;
      setSsDuLieu((cu) => {
        const o = { ...cu };
        for (const [m, n] of ds) o[`${m}|${khungTG}`] = n;
        return o;
      });
    });
    return () => {
      huy = true;
    };
  }, [ssMa, khungTG, ssDuLieu]);
  // Ve duong so sanh: chi lay nen co CUNG thoi gian voi ma chinh (khong chen them moc thoi gian -> khong lech chi so nen cua hinh ve / dong bo), quy ve gia dong cua ma chinh o nen dau khung nhin.
  useEffect(() => {
    const s = veRef.current;
    if (!s || !nen?.length || !ssMa.length) return;
    const coThoiGian = new Set(nen.map((b) => b.t));
    const ds = ssMa.map((m, k) => ({
      m,
      n: (ssDuLieu[`${m}|${khungTG}`] || []).filter((b) => coThoiGian.has(b.t) && b.c > 0),
      se: s.chart.addSeries(LineSeries, { color: MAU_SO_SANH[k % MAU_SO_SANH.length], lineWidth: 2, priceLineVisible: false, lastValueVisible: false, crosshairMarkerVisible: false }),
    }));
    s.ssSeries = ds;
    const ts = s.chart.timeScale();
    let hen = null;
    const capNhat = () => {
      const r = ts.getVisibleLogicalRange();
      const i0 = Math.max(0, Math.min(nen.length - 1, Math.ceil(r?.from ?? 0)));
      const i1 = Math.max(i0, Math.min(nen.length - 1, Math.floor(r?.to ?? nen.length - 1)));
      const t0 = msNen(nen[i0].t), t1 = msNen(nen[i1].t), goc = nen[i0].c;
      const pct = { "": (nen[i1].c / goc - 1) * 100 };
      for (const x of ds) {
        let j0 = -1, j1 = -1;
        for (let j = 0; j < x.n.length; j++) {
          const t = msNen(x.n[j].t);
          if (t > t1) break;
          if (t <= t0) j0 = j;
          j1 = j;
        }
        if (j0 < 0) j0 = 0;
        const hs = x.n.length ? goc / x.n[j0].c : 1;
        x.se.setData(x.n.map((b) => ({ time: b.t, value: b.c * hs })));
        pct[x.m] = x.n.length && j1 >= 0 ? (x.n[j1].c / x.n[j0].c - 1) * 100 : null;
      }
      setSsPct(pct);
    };
    const khiDoi = () => {
      clearTimeout(hen);
      hen = setTimeout(capNhat, 120);
    };
    hen = setTimeout(capNhat, 0);
    ts.subscribeVisibleLogicalRangeChange(khiDoi);
    return () => {
      clearTimeout(hen);
      ts.unsubscribeVisibleLogicalRangeChange(khiDoi);
      for (const x of ds) s.chart.removeSeries(x.se);
      s.ssSeries = [];
    };
  }, [ssMa, ssDuLieu, nen, khungTG]);
  // THANG GIA: Log / % dung che do co san cua thu vien cho truc gia chinh (cua so RSI / MACD... giu so that). Che do % lay 1 GOC CHUNG cho ca truc = gia tri dau khung nhin
  // cua series duoc them DAU TIEN -> s.goc (series an, gia dong cua) duoc tao truoc moi series khac nen goc = gia dong cua nen dau khung nhin; Ichimoku / MA / duong so sanh khop nhau.
  useEffect(() => {
    const s = veRef.current;
    if (!s) return;
    s.chart.priceScale("right").applyOptions({ mode: thangGia === "log" ? PriceScaleMode.Logarithmic : thangGia === "pct" ? PriceScaleMode.Percentage : PriceScaleMode.Normal });
  }, [thangGia]);

  // 3d. CANH BAO GIA: nap danh sach (trinh duyet nay) + nghe thay doi tu o / tab khac.
  useEffect(() => {
    const nap = () => setCanhBao(docCanhBao());
    queueMicrotask(nap);
    const nghe = (e) => {
      if (!e.key || e.key === KHOA_CANH_BAO) nap();
    };
    window.addEventListener(SU_KIEN_CANH_BAO, nap);
    window.addEventListener("storage", nghe);
    return () => {
      window.removeEventListener(SU_KIEN_CANH_BAO, nap);
      window.removeEventListener("storage", nghe);
    };
  }, []);
  // Ve duong canh bao cua ma dang xem (duong ngang net dut vang + nhan tren truc gia; da bao = xam).
  useEffect(() => {
    const s = veRef.current;
    if (!s) return;
    const dong = canhBao
      .filter((c) => c.ma === ma)
      .map((c) => ({ id: c.id, line: s.candle.createPriceLine({ price: c.gia, color: c.daBao ? "#94A3B8" : "#F59E0B", lineWidth: 1, lineStyle: LineStyle.Dashed, axisLabelVisible: true, title: c.daBao ? "đã báo" : c.huong === "len" ? "báo khi ≥" : "báo khi ≤" }) }));
    s.dongCB = dong;
    return () => {
      for (const d of dong) {
        try {
          s.candle.removePriceLine(d.line);
        } catch {
          /* bieu do da huy */
        }
      }
      s.dongCB = [];
    };
  }, [canhBao, ma]);
  // KEO THA duong canh bao: bam trong 6 px quanh duong (khong dang dung cong cu ve) -> keo len / xuong, tha thi luu gia moi (huong tinh lai theo gia hien tai, bo trang thai da bao).
  useEffect(() => {
    const el = khungRef.current;
    const s = veRef.current;
    if (!el || !s) return;
    let keo = null;
    const yCua = (e) => e.clientY - el.getBoundingClientRect().top;
    const gan = (y) => {
      for (const d of s.dongCB ?? []) {
        const yy = s.candle.priceToCoordinate(d.line.options().price);
        if (yy != null && Math.abs(yy - y) <= 6) return d;
      }
      return null;
    };
    const xuong = (e) => {
      if (congCuRef.current || e.button > 0) return;
      const d = gan(yCua(e));
      if (!d) return;
      keo = d;
      e.preventDefault();
      e.stopPropagation();
    };
    const di = (e) => {
      if (!keo) return;
      e.preventDefault();
      e.stopPropagation();
      const p = s.candle.coordinateToPrice(yCua(e));
      if (p != null) keo.line.applyOptions({ price: Math.round(p * 100) / 100 });
    };
    const len = (e) => {
      if (!keo) return;
      e.stopPropagation();
      const gia = keo.line.options().price;
      const id = keo.id;
      keo = null;
      const giaHT = nenDuRef.current?.at(-1)?.c;
      luuCanhBao(docCanhBao().map((c) => (c.id === id ? { ...c, gia, huong: giaHT != null && gia < giaHT ? "xuong" : "len", daBao: false, luc: null } : c)));
    };
    el.addEventListener("pointerdown", xuong, true);
    el.addEventListener("pointermove", di, true);
    window.addEventListener("pointerup", len, true);
    return () => {
      el.removeEventListener("pointerdown", xuong, true);
      el.removeEventListener("pointermove", di, true);
      window.removeEventListener("pointerup", len, true);
    };
  }, []);
  // Dat canh bao: bam len bieu do tai muc gia muon bao.
  useEffect(() => {
    const s = veRef.current;
    if (!s || !datCB) return;
    const bam = (p) => {
      if (!p.point) return;
      const g = s.candle.coordinateToPrice(p.point.y);
      if (g == null) return;
      luuCanhBao([...docCanhBao(), taoCanhBao(ma, Math.round(g * 100) / 100, nenDuRef.current?.at(-1)?.c)]);
      setDatCB(false);
      if (typeof Notification !== "undefined" && Notification.permission === "default") Notification.requestPermission().catch(() => {});
    };
    s.chart.subscribeClick(bam);
    return () => s.chart.unsubscribeClick(bam);
  }, [datCB, ma]);
  // Kiem tra: ma dang xem theo gia moi nhat cua bieu do (lam moi ~30 giay trong phien); cac ma KHAC co canh bao theo /api/bang-gia moi 60 giay trong phien.
  useEffect(() => {
    const g = nenDu?.at(-1)?.c;
    if (g == null || !canhBao.some((c) => c.ma === ma && !c.daBao)) return;
    const { moi, vuaBao } = kiemTraCanhBao(docCanhBao(), { [ma]: g });
    if (!vuaBao.length) return;
    queueMicrotask(() => {
      luuCanhBao(moi);
      baoChamGia(vuaBao, setThongBaoCB);
    });
  }, [nenDu, canhBao, ma]);
  useEffect(() => {
    const kiem = async () => {
      const ds = [...new Set(docCanhBao().filter((c) => !c.daBao && c.ma !== ma).map((c) => c.ma))];
      if (!ds.length || !dangTrongPhienGiaoDich()) return;
      try {
        const j = await fetch(`/api/bang-gia?ma=${ds.slice(0, 80).join(",")}`).then((r) => r.json());
        const gia = Object.fromEntries((j.ds ?? []).filter((x) => x.gia != null).map((x) => [x.ma, x.gia]));
        const { moi, vuaBao } = kiemTraCanhBao(docCanhBao(), gia);
        if (vuaBao.length) {
          luuCanhBao(moi);
          baoChamGia(vuaBao, setThongBaoCB);
        }
      } catch {
        /* mat mang: lan sau thu lai */
      }
    };
    const dau = setTimeout(kiem, 3000);
    const id = setInterval(kiem, 60000);
    return () => {
      clearTimeout(dau);
      clearInterval(id);
    };
  }, [ma]);
  useEffect(() => {
    if (!datCB) return;
    const esc = (e) => e.key === "Escape" && setDatCB(false);
    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  }, [datCB]);
  useEffect(() => {
    if (!thongBaoCB) return;
    const t = setTimeout(() => setThongBaoCB(null), 12000);
    return () => clearTimeout(t);
  }, [thongBaoCB]);

  // 3b. Chi bao phu tren cung cua so gia: EMA 9/21, Bollinger.
  useEffect(() => {
    const s = veRef.current;
    if (!s) return;
    const cp = chiBaoPhu;
    s.ema9.setData(cp ? cp.ema9 : []);
    s.ema21.setData(cp ? cp.ema21 : []);
    s.bbTren.setData(cp ? cp.bbTren : []);
    s.bbMid.setData(cp ? cp.bbMid : []);
    s.bbDuoi.setData(cp ? cp.bbDuoi : []);
    s.bbBand.datDuLieu(cp ? cp.bbBand : []);
    s.vwap.setData(cp ? cp.vwap : []);
    s.mlstDuong.setData(cp ? cp.mlstDuong : []);
    s.mlstDai.datDuLieu(cp ? cp.mlstDai : []);
    s.mlstSo.datDuLieu(cp ? cp.mlstSo : []);
  }, [chiBaoPhu]);
  useEffect(() => {
    const s = veRef.current;
    if (!s) return;
    s.mlstDuong.applyOptions({ visible: bat.mlst });
    s.mlstDai.datHien(bat.mlst);
    s.mlstSo.datHien(bat.mlst);
    s.markersST.setMarkers(bat.mlst && chiBaoPhu ? chiBaoPhu.mlstMui : []);
  }, [bat.mlst, chiBaoPhu]);
  useEffect(() => {
    const s = veRef.current;
    if (!s) return;
    // mau / do day / hien-an tung net theo cai dat nguoi dung (lib/caiDatChiBao.js)
    const nk = (khoa, k, bang, id, them = {}) => {
      const x = kieuNet(caiDat, khoa, k);
      s[id].applyOptions({ visible: !!bang && x.hien, color: x.mau, lineWidth: x.day, ...them });
    };
    nk("ema", "e1", bat.ema, "ema9");
    nk("ema", "e2", bat.ema, "ema21");
    nk("boll", "tren", bat.boll, "bbTren");
    nk("boll", "giua", bat.boll, "bbMid", { lineWidth: kieuNet(caiDat, "boll", "giua").day });
    nk("boll", "duoi", bat.boll, "bbDuoi");
    s.bbBand.datHien(bat.boll);
    nk("vwap", "vwap", bat.vwap && noiNgay, "vwap");
    s.vachNgay.datHien(bat.chiaNgay && noiNgay);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [bat.ema, bat.boll, bat.vwap, bat.chiaNgay, noiNgay, caiDat.kieu]);
  // 3b''. HOMILY tren cua so gia (TE, 进出, 彩虹, 通道 + cac nhan): tao lai series moi khi bat / tat hoac doi du lieu.
  useEffect(() => {
    const s = veRef.current;
    if (!s) return;
    for (const x of s.homily) {
      try {
        s.chart.removeSeries(x);
      } catch {
        /* da bi go cung bieu do */
      }
    }
    s.homily = [];
    s.giaTriHM = [];
    const cp = chiBaoPhu;
    s.homilyDai.datDuLieu(bat.hmJinChu && cp ? cp.hmJinChuDai : []);
    s.homilyDai.datHien(!!bat.hmJinChu);
    if (!cp) {
      s.markersHM.setMarkers([]);
      return;
    }
    const khongVe = { lastValueVisible: false, priceLineVisible: false, crosshairMarkerVisible: false };
    const duong = (du, mau, rong = 1, them = {}) => {
      const sr = s.chart.addSeries(LineSeries, { color: mau, lineWidth: rong, ...khongVe, ...them });
      sr.setData(du);
      s.homily.push(sr);
      return sr;
    };
    if (bat.hmCaiHong) for (const x of cp.hmCaiHong) duong(x.du, x.mau);
    if (bat.hmTongDao) {
      const kDai = kieuNet(caiDat, "hmTongDao", "dai");
      s.giaTriHM.push(
        { khoa: "hmTongDao", sr: duong(cp.hmBBTren, kDai.mau, kDai.day, { visible: kDai.hien }) },
        { khoa: "hmTongDao", sr: duong(cp.hmBBMid, kDai.mau, 1, { lineStyle: LineStyle.Dashed, visible: kDai.hien }) },
        { khoa: "hmTongDao", sr: duong(cp.hmBBDuoi, kDai.mau, kDai.day, { visible: kDai.hien }) },
      );
    }
    if (bat.hmJinChu) {
      const kN = kieuNet(caiDat, "hmJinChu", "nhanh"), kC = kieuNet(caiDat, "hmJinChu", "cham");
      s.giaTriHM.push({ khoa: "hmJinChu", sr: duong(cp.hmE8, kN.mau, kN.day, { visible: kN.hien }) }, { khoa: "hmJinChu", sr: duong(cp.hmE20, kC.mau, kC.day, { visible: kC.hien }) });
    }
    if (bat.hmTE) {
      const thap = s.chart.addSeries(CandlestickSeries, { borderVisible: true, wickVisible: true, ...khongVe });
      thap.setData(cp.hmTEThap);
      s.homily.push(thap);
      cp.hmTEDuong.forEach((d, k) => duong(d, "#D946EF", k === cp.hmTEDuong.length - 1 ? 2 : 1, { lineStyle: k === cp.hmTEDuong.length - 1 ? LineStyle.Solid : LineStyle.Dotted }));
    }
    const dau = [];
    if (bat.hmJinChu) dau.push(...cp.hmJinChuMui);
    if (bat.hmStrong) dau.push(...cp.hmStrongMui);
    if (bat.hmYeuThe) dau.push(...cp.hmYeuTheMui);
    if (bat.hmThaoBan) dau.push(...cp.hmThaoBanMui);
    if (bat.hmTaichi) dau.push(...cp.hmTaichiMui);
    dau.sort((a, b) => (a.time < b.time ? -1 : a.time > b.time ? 1 : 0));
    s.markersHM.setMarkers(dau);
  }, [chiBaoPhu, bat.hmTE, bat.hmJinChu, bat.hmCaiHong, bat.hmTongDao, bat.hmStrong, bat.hmYeuThe, bat.hmThaoBan, bat.hmTaichi, caiDat]);
  // 3b'''. LIQUIDITY TRAP RADAR + AVPT tren cua so gia: tao lai series moi khi bat / tat hoac doi du lieu.
  useEffect(() => {
    const s = veRef.current;
    if (!s) return;
    for (const x of s.tv) {
      try {
        s.chart.removeSeries(x);
      } catch {
        /* da bi go cung bieu do */
      }
    }
    s.tv = [];
    const cp = chiBaoPhu;
    s.tvDai.datDuLieu(bat.tvAvpt && cp ? cp.tvBandDai : []);
    s.tvDai.datHien(!!bat.tvAvpt);
    if (!cp) {
      s.markersTV.setMarkers([]);
      return;
    }
    const khongVe = { lastValueVisible: false, priceLineVisible: false, crosshairMarkerVisible: false };
    const duong = (du, mau, rong = 1, them = {}) => {
      const sr = s.chart.addSeries(LineSeries, { color: mau, lineWidth: rong, ...khongVe, ...them });
      sr.setData(du);
      s.tv.push(sr);
      return sr;
    };
    // muc lenh cua tin hieu cuoi: moi muc 1 doan ngang tu nen tin hieu den nen ket thuc / nen cuoi
    const muc = (m) => {
      if (!m) return;
      for (const d of m.ds) duong([{ time: m.tu, value: d.gia }, { time: m.den, value: d.gia }], d.mau, d.ten === "Entry" ? 1 : 1, { lineStyle: d.ten === "SL" ? LineStyle.Solid : LineStyle.Dashed, lastValueVisible: true, title: d.ten });
    };
    const dau = [];
    if (bat.tvTrap) {
      dau.push(...cp.tvTrapMui);
      muc(cp.tvTrapMuc);
    }
    if (bat.tvAvpt) {
      const kAv = kieuNet(caiDat, "tvAvpt", "avwap");
      duong(cp.tvAvwap.map((d) => (d.color === TV_XANH ? { ...d, color: kAv.mau } : d)), kAv.mau, kAv.day, { title: "AVWAP", visible: kAv.hien });
      duong(cp.tvBandTren, "rgba(167,139,250,0.55)");
      duong(cp.tvBandDuoi, "rgba(167,139,250,0.55)");
      dau.push(...cp.tvAvptMui);
      muc(cp.tvAvptMuc);
    }
    dau.sort((a, b) => (a.time < b.time ? -1 : a.time > b.time ? 1 : 0));
    s.markersTV.setMarkers(dau);
  }, [chiBaoPhu, bat.tvTrap, bat.tvAvpt, caiDat]);
  // 3b'. FOOTPRINT (chi VN30F1M, khung trong ngay): tai /api/footprint khi bat chip, gian nen ra >= 64 px de doc duoc tung muc gia.
  const coFootprint = !!bat.footprint && noiNgay && ma === "VN30F1M";
  useEffect(() => {
    const s = veRef.current;
    if (!s?.footprint) return;
    s.footprint.datHien(coFootprint);
    s.footprint.datDuLieu(null);
    s.footprintBat = coFootprint;
    mauNen(s);
    if (!coFootprint) return;
    let huy = false;
    fetch(`/api/footprint?ma=${encodeURIComponent(ma)}&kt=${khungTG}`)
      .then((r) => r.json())
      .then((j) => {
        if (huy) return;
        if (j.trangThai !== "ok") return s.footprint.datDuLieu(null, `Footprint: ${j.loi || "chưa có dữ liệu"}`);
        s.footprint.datDuLieu(j, j.nen?.length ? "" : "Footprint: chưa có dữ liệu");
        // gian nen ~64 px (du cho so) va dua cac nen CUOI vao giua man hinh (bo vung may tuong lai ben phai)
        const ts = s.chart.timeScale();
        if (ts.options().barSpacing < 64) {
          const n = s.candle.data().length;
          const rong = s.chart.paneSize?.(0)?.width ?? 800;
          if (n > 0) ts.setVisibleLogicalRange({ from: n - rong / 64, to: n + 2 });
        }
      })
      .catch(() => !huy && s.footprint.datDuLieu(null, "Footprint: lỗi tải dữ liệu"));
    return () => {
      huy = true;
    };
  }, [coFootprint, ma, khungTG]);

  // 3b". LOAI BIEU DO: chay SAU effect do du lieu (cung `nen`) nen ghi de du lieu nen khi can; khong dong toi khung nhin.
  useEffect(() => {
    const s = veRef.current;
    if (!s || !nen?.length) return;
    const kieu = coFootprint ? "nen" : loaiNen;
    s.loaiNen = kieu;
    if (s.giaPhu && s.giaPhuLoai !== kieu) {
      s.chart.removeSeries(s.giaPhu);
      s.giaPhu = null;
    }
    s.candle.setData(kieu === "ha" ? heikinAshi(nen) : nen.map((b) => ({ time: b.t, open: b.o, high: b.h, low: b.l, close: b.c })));
    if (AN_THAN_NEN.has(kieu)) {
      if (!s.giaPhu) {
        const Loai = kieu === "thanh" ? BarSeries : kieu === "duong" ? LineSeries : AreaSeries;
        s.giaPhu = s.chart.addSeries(Loai, { priceFormat: { type: "price", precision: 2, minMove: 0.01 }, ...(kieu === "thanh" ? { thinBars: false } : { lineWidth: 2 }) });
        s.giaPhuLoai = kieu;
      }
      s.giaPhu.setData(kieu === "thanh" ? nen.map((b) => ({ time: b.t, open: b.o, high: b.h, low: b.l, close: b.c })) : nen.map((b) => ({ time: b.t, value: b.c })));
    }
    if (s.dongThat) {
      s.candle.removePriceLine(s.dongThat);
      s.dongThat = null;
    }
    if (kieu === "ha") s.dongThat = s.candle.createPriceLine({ price: nen[nen.length - 1].c, color: "#8B7CF6", lineWidth: 1, lineStyle: LineStyle.Dashed, axisLabelVisible: true, title: "Giá thật" });
    mauNen(s);
  }, [loaiNen, coFootprint, nen, chiBao, catTua, khoa, kieuMau]);

  useEffect(() => {
    if (!thongBaoAnh || thongBaoAnh.endsWith("…")) return; // "Dang tao anh…" giu toi khi xong
    const t = setTimeout(() => setThongBaoAnh(""), 3500);
    return () => clearTimeout(t);
  }, [thongBaoAnh]);

  // nut "ve nen moi nhat": hien khi nen cuoi nam ngoai khung nhin
  useEffect(() => {
    const s = veRef.current;
    if (!s || !nen?.length) return;
    const ts = s.chart.timeScale();
    const xet = (r) => setXaCuoi(!!r && r.to < nen.length - 2);
    queueMicrotask(() => xet(ts.getVisibleLogicalRange()));
    ts.subscribeVisibleLogicalRangeChange(xet);
    return () => ts.unsubscribeVisibleLogicalRangeChange(xet);
  }, [nen, khoa]);

  // 3b"'. NHAN GIA CAO NHAT / THAP NHAT trong khung dang xem (cap nhat khi keo / thu phong).
  useEffect(() => {
    const s = veRef.current;
    if (!s?.markersDD || !nen?.length) return;
    const ts = s.chart.timeScale();
    let hen = null;
    const capNhat = () => {
      const r = ts.getVisibleLogicalRange();
      // kieu Duong / Vung chi ve gia dong cua: nhan cao / thap theo rau nen se lo lung nen an di
      const kq = r && loaiNen !== "duong" && loaiNen !== "vung" && dinhDayKhungNhin(nen, r.from, r.to);
      if (!kq) return s.markersDD.setMarkers([]);
      const mau = mauTheoGiaoDien().mo;
      // chu nam giua cay nen: nen sat mep thi them khoang trang de day chu vao trong, khong bi cat mat so dau
      const nhan = (i, vi, gia) => {
        const chu = soVN(gia, 2, true);
        const x = ts.logicalToCoordinate(i) ?? 0;
        const nua = chu.length * 3.5 + 2; // nua be rong chu (uoc luong)
        const dem = (thieu) => " ".repeat(Math.ceil((2 * Math.max(0, thieu)) / 3.3));
        return { time: nen[i].t, position: vi, shape: "circle", size: 0, color: mau, text: dem(nua - x) + chu + dem(x + nua - ts.width()) };
      };
      const ds = [nhan(kq.cao, "aboveBar", nen[kq.cao].h), nhan(kq.thap, "belowBar", nen[kq.thap].l)];
      s.markersDD.setMarkers(kq.cao <= kq.thap ? ds : [ds[1], ds[0]]);
    };
    const khiDoi = () => {
      clearTimeout(hen);
      hen = setTimeout(capNhat, 120);
    };
    khiDoi();
    ts.subscribeVisibleLogicalRangeChange(khiDoi);
    return () => {
      clearTimeout(hen);
      ts.unsubscribeVisibleLogicalRangeChange(khiDoi);
    };
  }, [nen, chiBao, catTua, khoa, kieuMau, loaiNen]);

  // 3b'. BO CHI BAO CO BAN tren cua so gia (SuperTrend, Parabolic SAR, Donchian, Keltner): tao lai series moi khi bat / tat hoac doi du lieu / cai dat.
  useEffect(() => {
    const s = veRef.current;
    if (!s) return;
    for (const x of s.coBan) {
      try {
        s.chart.removeSeries(x);
      } catch {
        /* da bi go cung bieu do */
      }
    }
    s.coBan = [];
    s.giaTriCoBan = [];
    if (!nen) return;
    for (const { khoa: k } of CO_BAN_GIA) {
      for (const d of coBan[k]?.duong ?? []) {
        const kieu = kieuNet(caiDat, k, d.net);
        const kieuGiam = d.netGiam ? kieuNet(caiDat, k, d.netGiam) : null;
        const sr = s.chart.addSeries(LineSeries, {
          color: kieu.mau,
          lineWidth: kieu.day,
          visible: kieu.hien,
          lastValueVisible: false,
          priceLineVisible: false,
          crosshairMarkerVisible: false,
          ...(d.cham ? { lineVisible: false, pointMarkersVisible: true, pointMarkersRadius: 1 + kieu.day * 0.6 } : {}),
        });
        sr.setData(
          nen.map((b, i) => {
            const v = d.so[i];
            if (v == null) return { time: b.t };
            if (!d.tang) return { time: b.t, value: v };
            // duong 2 mau: doan noi 2 nen lay mau cua nen truoc, nen ngay truoc luc doi chieu de trong suot (khong ve doan nhay)
            const doiSau = d.tang[i + 1] != null && d.tang[i + 1] !== d.tang[i];
            return { time: b.t, value: v, color: doiSau ? "rgba(0,0,0,0)" : d.tang[i] ? kieu.mau : kieuGiam.mau };
          }),
        );
        s.coBan.push(sr);
        s.giaTriCoBan.push({ khoa: k, sr });
      }
    }
  }, [coBan, nen, caiDat]);

  // 3c. Chi bao phu o CUA SO RIENG (RSI / MACD / Stochastic): tao lai cac series moi khi bat / tat hoac doi du lieu.
  useEffect(() => {
    const s = veRef.current;
    if (!s) return;
    for (const x of s.phu) {
      try {
        s.chart.removeSeries(x);
      } catch {
        /* da bi go cung bieu do */
      }
    }
    s.phu = [];
    s.giaTriPhu = [];
    const cp = chiBaoPhu;
    if (!cp) {
      s.lopVe?.datCuaSo([]);
      return;
    }
    let cuaSo = 1;
    const cuaSoVe = []; // series chinh cua tung cua so phu: lop ve dung de doi toa do, giao dien dung de dat chu thich
    const khoaTheoO = {}; // cua so so o -> khoa chi bao (ghiCua goi ngay sau `const o = cuaSo++` nen o = cuaSo - 1)
    const dsSo = []; // series co so hien tren chu giai: [{ o, sr }] theo thu tu tao
    const ghiCua = (khoaCua, series) => {
      cuaSoVe.push({ khoa: khoaCua, series });
      khoaTheoO[cuaSo - 1] = khoaCua;
    };
    const dong = (mau, du, o, them = {}) => {
      const sr = s.chart.addSeries(LineSeries, { color: mau, lineWidth: 1, lastValueVisible: true, priceLineVisible: false, crosshairMarkerVisible: false, ...them }, o);
      sr.setData(du);
      s.phu.push(sr);
      dsSo.push({ o, sr });
      return sr;
    };
    const khoang0_100 = { autoscaleInfoProvider: () => ({ priceRange: { minValue: 0, maxValue: 100 } }) };
    const vach = (sr, gia, mau) => sr.createPriceLine({ price: gia, color: mau, lineWidth: 1, lineStyle: LineStyle.Dashed, axisLabelVisible: false, title: "" });
    if (bat.rsi) {
      const o = cuaSo++;
      const kR = kieuNet(caiDat, "rsi", "rsi"), tR = thamSo(caiDat, "rsi");
      const sr = dong(kR.mau, cp.rsi, o, { title: nhanDong("rsi", caiDat, "RSI 14"), lineWidth: kR.day, visible: kR.hien, ...khoang0_100 });
      ghiCua("rsi", sr);
      const kRE = kieuNet(caiDat, "rsi", "ema"), kRW = kieuNet(caiDat, "rsi", "wma");
      dong(kRE.mau, cp.rsiEma, o, { title: `EMA ${tR.emaN}`, lineWidth: kRE.day, visible: kRE.hien, ...khoang0_100 });
      dong(kRW.mau, cp.rsiWma, o, { title: `WMA ${tR.wmaN}`, lineWidth: kRW.day, visible: kRW.hien, ...khoang0_100 });
      vach(sr, tR.mua, "rgba(239,68,68,0.6)");
      vach(sr, tR.ban, "rgba(34,197,94,0.6)");
      // RSI phan ky: noi 2 day (hoac 2 dinh) tren gia va tren RSI, danh dau nen dinh / day thu hai
      if (bat.phanKy && nen) {
        const mauTang = "#22C55E", mauGiam = "#EF4444";
        const gan = [...phanKy.filter((e) => e.loai === "tang").slice(-SO_PK_HIEN), ...phanKy.filter((e) => e.loai === "giam").slice(-SO_PK_HIEN)];
        const nhan = [];
        for (const e of gan) {
          const mau = e.loai === "tang" ? mauTang : mauGiam;
          const doan = (o2, a, b, y1, y2) => {
            const dg = s.chart.addSeries(LineSeries, { color: mau, lineWidth: 2, lineStyle: LineStyle.Solid, lastValueVisible: false, priceLineVisible: false, crosshairMarkerVisible: false }, o2);
            dg.setData([{ time: nen[a].t, value: y1 }, { time: nen[b].t, value: y2 }]);
            s.phu.push(dg);
          };
          doan(0, e.i1, e.i2, e.gia1, e.gia2);
          doan(o, e.j1 ?? e.i1, e.j2 ?? e.i2, e.rsi1, e.rsi2); // 03/12: khung RSI noi DUNG day / dinh RSI (j), co the lech 1-2 nen so voi day / dinh gia (i)
          nhan.push({ time: nen[e.i2].t, position: e.loai === "tang" ? "belowBar" : "aboveBar", color: mau, shape: e.loai === "tang" ? "arrowUp" : "arrowDown", text: e.loai === "tang" ? "PK↑" : "PK↓" });
        }
        // PK SOM (vang, net dut): it dieu kien hon, co the chua xac nhan
        const somGan = [...phanKySom.filter((e) => e.loai === "tang").slice(-SO_PK_SOM_HIEN), ...phanKySom.filter((e) => e.loai === "giam").slice(-SO_PK_SOM_HIEN)];
        for (const e of somGan) {
          const doanSom = (o2, a, b, y1, y2) => {
            const dg = s.chart.addSeries(LineSeries, { color: MAU_PK_SOM, lineWidth: 2, lineStyle: LineStyle.Dashed, lastValueVisible: false, priceLineVisible: false, crosshairMarkerVisible: false }, o2);
            dg.setData([{ time: nen[a].t, value: y1 }, { time: nen[b].t, value: y2 }]);
            s.phu.push(dg);
          };
          doanSom(0, e.i1, e.i2, e.gia1, e.gia2);
          doanSom(o, e.j1 ?? e.i1, e.j2 ?? e.i2, e.rsi1, e.rsi2);
          if (!nhan.some((m) => m.time === nen[e.i2].t)) nhan.push({ time: nen[e.i2].t, position: e.loai === "tang" ? "belowBar" : "aboveBar", color: MAU_PK_SOM, shape: e.loai === "tang" ? "arrowUp" : "arrowDown", text: e.loai === "tang" ? "PK↑?" : "PK↓?" });
        }
        // PK XA (xanh da troi, net dut dai): 2 day / dinh khong lien ke, co day / dinh nho nam giua lam dut chuoi "so voi cai sat truoc"
        const xaGan = [...phanKyXa.filter((e) => e.loai === "tang").slice(-SO_PK_XA_HIEN), ...phanKyXa.filter((e) => e.loai === "giam").slice(-SO_PK_XA_HIEN)];
        for (const e of xaGan) {
          const doanXa = (o2, a, b, y1, y2) => {
            const dg = s.chart.addSeries(LineSeries, { color: MAU_PK_XA, lineWidth: 2, lineStyle: LineStyle.LargeDashed, lastValueVisible: false, priceLineVisible: false, crosshairMarkerVisible: false }, o2);
            dg.setData([{ time: nen[a].t, value: y1 }, { time: nen[b].t, value: y2 }]);
            s.phu.push(dg);
          };
          doanXa(0, e.i1, e.i2, e.gia1, e.gia2);
          doanXa(o, e.j1 ?? e.i1, e.j2 ?? e.i2, e.rsi1, e.rsi2);
          if (!nhan.some((m) => m.time === nen[e.i2].t)) nhan.push({ time: nen[e.i2].t, position: e.loai === "tang" ? "belowBar" : "aboveBar", color: MAU_PK_XA, shape: e.loai === "tang" ? "arrowUp" : "arrowDown", text: e.loai === "tang" ? "PK↑ xa" : "PK↓ xa" });
        }
        nhan.sort((a, b) => (a.time < b.time ? -1 : a.time > b.time ? 1 : 0));
        s.markersPK.setMarkers(nhan);
      } else {
        s.markersPK.setMarkers([]);
      }
    } else {
      s.markersPK.setMarkers([]);
    }
    if (bat.macd) {
      const o = cuaSo++;
      const h = s.chart.addSeries(HistogramSeries, { priceLineVisible: false, lastValueVisible: false, title: nhanDong("macd", caiDat, "MACD 12·26·9") }, o);
      h.setData(cp.hist);
      s.phu.push(h);
      dsSo.push({ o, sr: h });
      const kM = kieuNet(caiDat, "macd", "macd"), kS = kieuNet(caiDat, "macd", "signal");
      ghiCua("macd", dong(kM.mau, cp.macd, o, { lineWidth: kM.day, visible: kM.hien }));
      dong(kS.mau, cp.signal, o, { lineWidth: kS.day, visible: kS.hien });
    }
    if (bat.stoch) {
      const o = cuaSo++;
      const kK = kieuNet(caiDat, "stoch", "k"), kD = kieuNet(caiDat, "stoch", "d");
      const sr = dong(kK.mau, cp.stochK, o, { title: nhanDong("stoch", caiDat, "Stoch 14·3·3"), lineWidth: kK.day, visible: kK.hien, ...khoang0_100 });
      ghiCua("stoch", sr);
      dong(kD.mau, cp.stochD, o, { lineWidth: kD.day, visible: kD.hien, ...khoang0_100 });
      vach(sr, 80, "rgba(239,68,68,0.6)");
      vach(sr, 20, "rgba(34,197,94,0.6)");
    }
    if (bat.mfi) {
      const o = cuaSo++;
      const kF = kieuNet(caiDat, "mfi", "mfi"), tF = thamSo(caiDat, "mfi");
      const sr = dong(kF.mau, cp.mfi, o, { title: nhanDong("mfi", caiDat, "MFI 14"), lineWidth: kF.day, visible: kF.hien, ...khoang0_100 });
      ghiCua("mfi", sr);
      vach(sr, tF.mua, "rgba(239,68,68,0.6)");
      vach(sr, tF.ban, "rgba(34,197,94,0.6)");
    }
    if (bat.cvd) {
      // CVD UOC LUONG (lib/chiBaoPhu.js cvd): duong cam = delta khoi luong luy ke (khung trong ngay: dat lai dau moi phien), duong xanh nhat = trung binh trong phien; vach 0. Khong co du lieu tung lenh nen chi la xap xi.
      const o = cuaSo++;
      const kC = kieuNet(caiDat, "cvd", "cvd"), kT = kieuNet(caiDat, "cvd", "tb");
      // tieu de trung thuc: co tick that o phien CUOI thi "tick that" (ngay chua co tick giu xap xi), neu phien cuoi chua co tick thi noi ro tick that chi co den ngay nao
      const ngayCuoiKey = Math.floor((nen[nen.length - 1].t + 7 * 3600) / 86400);
      const maxKey = cvdThat ? Math.max(...cvdThat.ngay) : null;
      const tieuDeCvd = !cvdThat ? nhanDong("cvd", caiDat, "CVD (ước lượng)") : cvdThat.ngay.has(ngayCuoiKey) ? "CVD (tick thật; phiên chưa có tick dùng ước lượng)" : `CVD (ước lượng; tick thật chỉ đến ${new Date(maxKey * 86400e3).toISOString().slice(8, 10)}/${new Date(maxKey * 86400e3).toISOString().slice(5, 7)})`;
      const dinhDang = { priceFormat: { type: "custom", minMove: 1, formatter: gonSo } }; // truc / nhan gia gon: k = nghin, tr = trieu, ty = ty (co phieu / hop dong)
      const sr = dong(kC.mau, cp.cvd, o, { title: tieuDeCvd, lineWidth: kC.day, visible: kC.hien, ...dinhDang });
      ghiCua("cvd", sr);
      dong(kT.mau, cp.cvdTB, o, { lineWidth: kT.day, visible: kT.hien, ...dinhDang });
      vach(sr, 0, "rgba(148,163,184,0.5)");
    }
    if (bat.adx) {
      // ADX (do manh xu huong, hong dam) + DI+ (xanh) / DI- (do); vach 20 / 25 = nguong xu huong thuong dung
      const o = cuaSo++;
      const kA = kieuNet(caiDat, "adx", "adx"), kP = kieuNet(caiDat, "adx", "pdi"), kN = kieuNet(caiDat, "adx", "mdi"), tA = thamSo(caiDat, "adx");
      const sr = dong(kA.mau, cp.adx, o, { title: nhanDong("adx", caiDat, "ADX 14"), lineWidth: kA.day, visible: kA.hien });
      ghiCua("adx", sr);
      dong(kP.mau, cp.pdi, o, { title: "DI+", lineWidth: kP.day, visible: kP.hien });
      dong(kN.mau, cp.mdi, o, { title: "DI−", lineWidth: kN.day, visible: kN.hien });
      vach(sr, tA.nguong1, "rgba(148,163,184,0.6)");
      vach(sr, tA.nguong2, "rgba(148,163,184,0.35)");
    }
    if (bat.mcdx) {
      // MCDX (FireAnt): 3 cot chong len nhau tren thang 0-20: Retailer xanh (hang so 20) o duoi cung, Hot Money vang, Banker do o tren; vach 5 / 10 / 15 = 25% / 50% / 75%
      const o = cuaSo++;
      const rangCot = { priceLineVisible: false, lastValueVisible: false, crosshairMarkerVisible: false };
      const cot = (mau, du, them = {}) => {
        const sr = s.chart.addSeries(HistogramSeries, { color: mau, ...rangCot, ...them }, o);
        sr.setData(du);
        s.phu.push(sr);
        return sr;
      };
      const xanh = cp.mcdxB.map((d) => ({ time: d.time, value: 20 }));
      cot("rgba(34,197,94,0.75)", xanh, { autoscaleInfoProvider: () => ({ priceRange: { minValue: 0, maxValue: 20 } }) });
      dsSo.push({ o, sr: cot("rgba(250,204,21,0.95)", cp.mcdxH) });
      const sr = cot("rgba(239,68,68,0.95)", cp.mcdxB, { title: "MCDX", lastValueVisible: true });
      dsSo.push({ o, sr });
      ghiCua("mcdx", sr);
      for (const [g, n] of [[5, "25%"], [10, "50%"], [15, "75%"]]) sr.createPriceLine({ price: g, color: "rgba(148,163,184,0.55)", lineWidth: 1, lineStyle: LineStyle.Dashed, axisLabelVisible: false, title: n });
    }
    if (bat.bkr) {
      // BANKER RHYTHM (lib/bankerRhythm.js, ma cong khai "bkr"): 2 rau xanh doi xung quanh 0 (tach ra = gia gan dinh bien do 15 phien, thu vao = gan day), BridgeT +/- (cam khi tang, xanh nhat khi giam),
      // cot xanh +/-30 = BuySignal-A, o vuong xanh = BuySignal-B (trend cat len 5). Chi la chi bao hien thi: kiem dinh 21/11/2026 khong co loi the rieng le.
      const o = cuaSo++;
      const cot = s.chart.addSeries(HistogramSeries, { priceLineVisible: false, lastValueVisible: false, crosshairMarkerVisible: false }, o);
      cot.setData(cp.bkrA);
      s.phu.push(cot);
      const cotAm = s.chart.addSeries(HistogramSeries, { priceLineVisible: false, lastValueVisible: false, crosshairMarkerVisible: false }, o);
      cotAm.setData(cp.bkrAAm);
      s.phu.push(cotAm);
      const kRau = kieuNet(caiDat, "bkr", "rau"), kCau = kieuNet(caiDat, "bkr", "bridge");
      // BridgeT: nhan cam = dang tang (mau theo cai dat), xanh nhat = dang giam
      const mauCau = (d) => (d.color === "#F59E0B" ? { ...d, color: kCau.mau } : d);
      dong(kCau.mau, cp.bkrCauTren.map(mauCau), o, { lineWidth: kCau.day, visible: kCau.hien });
      dong(kCau.mau, cp.bkrCauDuoi.map(mauCau), o, { lineWidth: kCau.day, visible: kCau.hien });
      const sr = dong(kRau.mau, cp.bkrTren, o, { title: "Banker Rhythm", lineWidth: kRau.day, visible: kRau.hien });
      ghiCua("bkr", sr);
      dong(kRau.mau, cp.bkrDuoi, o, { lineWidth: kRau.day, visible: kRau.hien });
      vach(sr, 0, "rgba(148,163,184,0.5)");
      createSeriesMarkers(sr, cp.bkrB);
    }
    if (bat.hmDE) {
      // HOMILY DE 背离王 (lib/homily.js): nen khong rau tu towerc phien truoc den towerc phien nay; DO = tien vao (towerc >= phien truoc), XANH LA = tien ra; vach 0.
      const o = cuaSo++;
      const kUp = kieuNet(caiDat, "hmDE", "len"), kDown = kieuNet(caiDat, "hmDE", "xuong");
      const sr = s.chart.addSeries(CandlestickSeries, { upColor: kUp.mau, downColor: kDown.mau, borderVisible: false, priceLineVisible: false, lastValueVisible: true, crosshairMarkerVisible: false, title: "DE (đỏ = tiền vào)" }, o);
      ghiCua("hmDE", sr);
      sr.setData(cp.hmDE.map((d) => { const m = d.color === HM_DO ? kUp.mau : kDown.mau; return { ...d, color: m, borderColor: m, wickColor: m }; }));
      s.phu.push(sr);
      dsSo.push({ o, sr });
      sr.createPriceLine({ price: 0, color: "rgba(148,163,184,0.7)", lineWidth: 1, lineStyle: LineStyle.Dashed, axisLabelVisible: false, title: "" });
    }
    if (bat.hmKDJ) {
      // KDJ 9,3,3 cua Tongdaxin: J cat len 50 = "强势信号" cua Homily; vach 50 (manh / yeu), 20 / 80.
      const o = cuaSo++;
      const kJ = kieuNet(caiDat, "hmKDJ", "j"), kKk = kieuNet(caiDat, "hmKDJ", "k"), kDd = kieuNet(caiDat, "hmKDJ", "d");
      const sr = dong(kJ.mau, cp.hmJ, o, { title: `J (KDJ ${thamSo(caiDat, "hmKDJ").n}·3·3)`, lineWidth: kJ.day, visible: kJ.hien });
      ghiCua("hmKDJ", sr);
      dong(kKk.mau, cp.hmK, o, { title: "K", lineWidth: kKk.day, visible: kKk.hien });
      dong(kDd.mau, cp.hmD, o, { title: "D", lineWidth: kDd.day, visible: kDd.hien });
      vach(sr, 50, "rgba(148,163,184,0.7)");
      vach(sr, 80, "rgba(239,68,68,0.45)");
      vach(sr, 20, "rgba(34,197,94,0.45)");
    }
    if (bat.dongTien) {
      // GIONG PINE ([blackcat] L3 Banker Fund Flow): nen mo theo trang thai (xanh / do), vung 10-20 va 80-90 to mau, nen vang "Banker In", nen giua trend va bull/bear,
      // duong trend doi mau, vach cham 80 / 20 / 10 / 90, nhan Banker In / IN / OUT / SI / SO / RL / RS tren cua so nay, nhan TP / SL tren bieu do gia.
      const o = cuaSo++;
      const khongVe = { priceLineVisible: false, lastValueVisible: false, crosshairMarkerVisible: false };
      const nenMo = s.chart.addSeries(HistogramSeries, { ...khongVe }, o);
      nenMo.setData(cp.bankerNenTrang);
      s.phu.push(nenMo);
      const vung = (day, dinh, rgba) => {
        const sr = s.chart.addSeries(BaselineSeries, { baseValue: { type: "price", price: day }, topLineColor: "rgba(0,0,0,0)", topFillColor1: rgba, topFillColor2: rgba, bottomLineColor: "rgba(0,0,0,0)", bottomFillColor1: "rgba(0,0,0,0)", bottomFillColor2: "rgba(0,0,0,0)", lineWidth: 1, ...khongVe }, o);
        sr.setData(cp.bankerThoi.map((t) => ({ time: t, value: dinh })));
        s.phu.push(sr);
      };
      vung(10, 20, "rgba(250,204,21,0.3)");
      vung(80, 90, "rgba(217,70,239,0.3)");
      const nenCfg = { upColor: "rgba(0,0,0,0)", downColor: "rgba(0,0,0,0)", borderVisible: false, wickVisible: false, ...khongVe };
      const nenVang = s.chart.addSeries(CandlestickSeries, nenCfg, o);
      nenVang.setData(cp.bankerVang);
      s.phu.push(nenVang);
      const nenThan = s.chart.addSeries(CandlestickSeries, nenCfg, o);
      nenThan.setData(cp.bankerNen);
      s.phu.push(nenThan);
      const sr = dong("#22C55E", cp.bankerDuong, o, { title: "Dòng tiền", lineWidth: 2, autoscaleInfoProvider: () => ({ priceRange: { minValue: -5, maxValue: 105 } }) });
      ghiCua("dongTien", sr);
      const vachCham = (gia, mau) => sr.createPriceLine({ price: gia, color: mau, lineWidth: 1, lineStyle: LineStyle.Dotted, axisLabelVisible: false, title: "" });
      vachCham(80, "rgba(239,68,68,0.8)");
      vachCham(20, "rgba(250,204,21,0.8)");
      vachCham(10, "rgba(132,204,22,0.8)");
      vachCham(90, "rgba(217,70,239,0.8)");
      const kieuNhan = {
        bankerIn: ["belowBar", "arrowUp", MAU_BANKER.vang],
        IN: ["belowBar", "arrowUp", "#84CC16"],
        OUT: ["aboveBar", "arrowDown", "#FB923C"],
        SI: ["aboveBar", "arrowDown", "#D946EF"],
        SO: ["belowBar", "arrowUp", "#3B82F6"],
        RL: ["belowBar", "arrowUp", "#14B8A6"],
        RS: ["aboveBar", "arrowDown", "#A855F7"],
      };
      createSeriesMarkers(sr, cp.bankerNhanDao.map((l) => ({ time: l.time, position: kieuNhan[l.loai][0], shape: kieuNhan[l.loai][1], color: kieuNhan[l.loai][2], text: l.text })));
      s.markersBanker.setMarkers(cp.bankerNhanGia.map((l) => ({ time: l.time, position: l.loai === "TP" ? "aboveBar" : "belowBar", shape: l.loai === "TP" ? "arrowDown" : "arrowUp", color: l.loai === "TP" ? "#14B8A6" : "#9F1239", text: l.text })));
    } else {
      s.markersBanker.setMarkers([]);
    }
    // BO CHI BAO CO BAN o cua so rieng (Stochastic RSI, CCI, Williams %R, ROC, ATR, OBV, CMF)
    for (const c of CO_BAN_PHU) {
      const kq = coBan[c.khoa];
      if (!kq) continue;
      const o = cuaSo++;
      const them = {
        ...(kq.khoang ? { autoscaleInfoProvider: () => ({ priceRange: { minValue: kq.khoang[0], maxValue: kq.khoang[1] } }) } : {}),
        ...(kq.khoiLuong ? { priceFormat: { type: "custom", minMove: 1, formatter: gonSo } } : {}),
      };
      let chinh = null;
      for (const d of kq.duong) {
        const kieu = kieuNet(caiDat, c.khoa, d.net);
        const du = [];
        d.so.forEach((v, i) => {
          if (v != null && nen?.[i]) du.push({ time: nen[i].t, value: v });
        });
        const sr = dong(kieu.mau, du, o, { lineWidth: kieu.day, visible: kieu.hien, ...(chinh ? {} : { title: nhanDong(c.khoa, caiDat, c.nhan) }), ...them });
        chinh ??= sr;
      }
      ghiCua(c.khoa, chinh);
      for (const g of kq.vach ?? []) vach(chinh, g, "rgba(148,163,184,0.55)");
    }
    // cua so gia lon hon cac cua so chi bao
    const panes = s.chart.panes();
    panes.forEach((p, i) => p.setStretchFactor(i === 0 ? 3.2 : 1));
    s.lopVe?.datCuaSo(cuaSoVe);
    s.giaTriPhu = dsSo.filter((x) => khoaTheoO[x.o]).map((x) => ({ khoa: khoaTheoO[x.o], sr: x.sr }));
  }, [bat.rsi, bat.macd, bat.stoch, bat.mfi, bat.cvd, cvdThat, bat.adx, bat.mcdx, bat.bkr, bat.hmDE, bat.hmKDJ, bat.dongTien, bat.phanKy, chiBaoPhu, phanKy, phanKySom, phanKyXa, nen, caiDat, coBan]);

  // 3d. So chi bao tren chu giai khi KHONG tro chuot = so cua nen cuoi; tinh lai moi khi chi bao / du lieu / cai dat / an hien doi (tro chuot thi crosshair tu cap nhat).
  useEffect(() => {
    const s = veRef.current;
    if (!s || dangTroRef.current) return;
    setGiaTriCB(docGiaTriChiBao(s, null));
  }, [chiBaoPhu, coBan, bat, an, caiDat, nen]);

  // 4. Vung lenh + diem MUA.
  useEffect(() => {
    const s = veRef.current;
    if (!s) return;
    s.daiGia.datDuLieu(catTua != null ? [] : daiTuVung(vung), nen ? nen[nen.length - 1].c : null);
    const ngay = ngayMua ? new Date(ngayMua).toISOString().slice(0, 10) : null;
    const nenMua = nen && ngay && !noiNgay && !(catTua != null && ngay > nen[nen.length - 1].t) ? timNenTruoc(nen, ngay) : null;
    s.markers.setMarkers(nenMua ? [{ time: nenMua, position: "belowBar", color: mauTheoGiaoDien().xanh, shape: "arrowUp", text: "MUA" }] : []);
  }, [vung, ngayMua, nen, kieuMau, noiNgay, catTua]);

  // 4'. CAT DUOI 15% (lib/catDuoi.js): chi lenh dang giu, khung Ngay, khong tua lai. Duong bac thang tu phien sau nen mua, keo them 1 phien = muc cho phien toi.
  const catDuoi = useMemo(() => {
    if (!nen || khungTG !== "D" || catTua != null || !vung?.goc || !ngayMua) return null;
    const t = timNenTruoc(nen, new Date(ngayMua).toISOString().slice(0, 10));
    const iMua = t == null ? -1 : nen.findIndex((b) => b.t === t);
    const kq = iMua < 0 ? null : tinhCatDuoi(nen, iMua, vung.goc);
    return kq && { ...kq, vungCao: muaOVungCao(nen, iMua), loaiVao: vung.goc.loaiVao, gia: nen[nen.length - 1].c, ngayCuoi: nen[nen.length - 1].t };
  }, [nen, khungTG, catTua, vung, ngayMua]);
  useEffect(() => {
    const s = veRef.current;
    if (!s) return;
    const hien = !!catDuoi && bat.catDuoi;
    const du = hien ? catDuoi.diem.map((p) => ({ time: p.t, value: p.v })) : [];
    if (hien && catDuoi.mucToi) du.push({ time: ngayTuongLai(catDuoi.ngayCuoi, 1, false), value: catDuoi.mucToi });
    s.catDuoi.setData(du);
    s.catDuoi.applyOptions({ visible: hien, lastValueVisible: hien && !catDuoi.ban, title: hien && !catDuoi.ban ? "Cắt đuổi" : "" }); // da ban thi bo nhan tren truc gia
    s.markersCD.setMarkers(hien && catDuoi.ban ? [{ time: catDuoi.ban.t, position: "aboveBar", color: MAU_CAT_DUOI, shape: "arrowDown", text: "Cắt đuổi" }] : []);
  }, [catDuoi, bat.catDuoi]);

  // 4a. Diem B (mui ten tim "B") + diem bat day (cham be "Đáy") tren nen gia: moi su kien dat vao nen cung ngay (hoac nen tuan chua ngay do); chi khung Ngay / Tuan.
  const sk = diemSK.ma === ma ? diemSK : null;
  useEffect(() => {
    const s = veRef.current;
    if (!s || !s.markersSK) return;
    if (!nen || !sk || noiNgay) return s.markersSK.setMarkers([]);
    const m = mauTheoGiaoDien();
    const ds = [];
    const cuoiTua = catTua != null ? nen[nen.length - 1].t : null;
    const them = (ngay, kieu) => {
      if (cuoiTua != null && ngay > cuoiTua) return; // dang tua lai: chua "biet" tin hieu sau moc
      const t = ngay ? timNenTruoc(nen, ngay) : null;
      if (t) ds.push({ time: t, kieu });
    };
    if (bat.diemB) for (const x of sk.b) them(x.ngay, "B");
    if (bat.batDay) for (const x of sk.batDay) them(x.ngay, "day");
    const thuTu = (t) => (typeof t === "number" ? t : Date.parse(`${t}T00:00:00Z`));
    ds.sort((a, c) => thuTu(a.time) - thuTu(c.time) || (a.kieu < c.kieu ? -1 : 1));
    const daCo = new Set();
    const nhan = [];
    for (const d of ds) {
      const k = `${d.time}|${d.kieu}`;
      if (daCo.has(k)) continue;
      daCo.add(k);
      nhan.push(
        d.kieu === "B"
          ? { time: d.time, position: "belowBar", color: m.diemB, shape: "arrowUp", text: "B" }
          : { time: d.time, position: "belowBar", color: m.diemDay, shape: "circle", text: "Đáy" }
      );
    }
    s.markersSK.setMarkers(nhan);
  }, [sk, nen, bat.diemB, bat.batDay, noiNgay, kieuMau, ma, catTua]);

  // An / khoa tat ca hinh ve (nut mat / o khoa o thanh ben trai)
  useEffect(() => {
    veRef.current?.lopVe?.datAn(anHet);
  }, [anHet]);
  useEffect(() => {
    veRef.current?.lopVe?.datKhoaHet(khoaHet);
  }, [khoaHet]);

  // 4a1. TU VE 3 TRONG 1: tinh lai tu cac nen dang hien (ke ca khi tua lai - chi dung du lieu toi nen cuoi dang hien, khong ve lai).
  const tuVe = useMemo(() => {
    if (!bat.tuFib && !bat.tuHTKC && !bat.tuTL && !bat.tuKL) return null;
    if (!nen || nen.length < NEN_TOI_THIEU) return { thieuNen: true };
    const h = nen.map((b) => b.h), l = nen.map((b) => b.l), c = nen.map((b) => b.c);
    const fib = bat.tuFib ? fiboHaiChieu(h, l, c) : undefined;
    return {
      thieuNen: bat.tuFib && !fib,
      fib,
      dv: bat.tuHTKC ? vachDoiVai(h, l, c) : null,
      tl: bat.tuTL ? { tang: duongXuHuong(h, l, c, 1), giam: duongXuHuong(h, l, c, -1) } : null,
      // undefined = chip tat; null = chua du nen cho ATR 200
      kl: bat.tuKL ? hopKhoiLuongLon(h, l, c, nen.map((b) => b.v)) : undefined,
    };
  }, [nen, bat.tuFib, bat.tuHTKC, bat.tuTL, bat.tuKL]);
  // Xac suat chi do tren co phieu khung ngay
  const tuVeCoXacSuat = khungTG === "D" && laCoPhieu(ma);
  const tuVeThanhKhoanThap = useMemo(() => {
    if (!tuVeCoXacSuat || !nen) return false;
    const v = thanhKhoanTB20(nen);
    return v != null && v < GTGD_TOI_THIEU;
  }, [tuVeCoXacSuat, nen]);

  // WYCKOFF: doc lai tu cac nen dang hien (tua lai thi chi dung du lieu toi nen do)
  const wk = useMemo(() => (bat.wyckoff && nen ? docWyckoff(nen) : null), [nen, bat.wyckoff]);
  const [wkDuong, setWkDuong] = useState(true); // ve duong dien bien len / xuong tren bieu do
  const [wkSach, setWkSach] = useState(true); // khi xem Wyckoff: tam an Ichimoku / can bang / duong trung binh cho de doc (khong doi cai dat da luu)
  const [wkThuocChon, setWkThuoc] = useState(null); // thuoc 1-2-3 lan be rong: null = tu dong (hien khi gia da roi vung)
  const wkThuoc = wkThuocChon ?? !!wk?.thoat;
  // Cau goc / cung goc: chi khung ngay (swing 10%) va tuan (swing 20%); khung khac khong ve
  const vungGoc = useMemo(() => (bat.vungGoc && nen && (khungTG === "D" || khungTG === "W") ? vungGocConHieuLuc(nen, khungTG === "D" ? 0.1 : 0.2) : null), [nen, bat.vungGoc, khungTG]);
  const soDo = useMemo(
    () => (wk && nen ? soDoWyckoff(nen, wk, { ma, coTiLe: khungTG === "D" && laCoPhieu(ma), coUoc: khungTG === "D" && !laCoPhieu(ma), chiSo: !laCoPhieu(ma), donViThoiGian: khungTG === "W" ? "tuần" : khungTG === "MO" ? "tháng" : "phiên" }) : null),
    [wk, nen, ma, khungTG],
  );
  // Boi canh cho bang Wyckoff (chi khung ngay): nen tuan cua ma + VNINDEX ngay
  const [wkBc, setWkBc] = useState({ ma: "", tuan: null, chiSo: null });
  useEffect(() => {
    if (!bat.wyckoff || khungTG !== "D") return;
    let huy = false;
    const layNen = (m, kt) =>
      fetch(`/api/gia-lich-su?ma=${encodeURIComponent(m)}&kt=${kt}`)
        .then((r) => r.json())
        .then((j) => (j.trangThai === "ok" && Array.isArray(j.nen) ? j.nen : null))
        .catch(() => null);
    // WD = nen tuan tu lich su dai (toi 3000 phien, ~13 nam): chu ky lon Wyckoff doc het lich su, khong chi 4 nam cua nen tuan thuong
    Promise.all([layNen(ma, "WD"), ma === "VNINDEX" ? null : CHI_SO_NGAY.nen ?? layNen("VNINDEX", "D")]).then(([tuan, chiSo]) => {
      if (huy) return;
      if (chiSo) CHI_SO_NGAY.nen = chiSo;
      setWkBc({ ma, tuan, chiSo });
    });
    return () => {
      huy = true;
    };
  }, [bat.wyckoff, khungTG, ma]);
  const boiCanh = useMemo(() => {
    if (!bat.wyckoff || khungTG !== "D" || !nen || !wk) return null;
    if (wkBc.ma !== ma) return { dangTai: true, chinBai: chinBaiKiem(nen, wk, null) };
    const rs = ma === "VNINDEX" ? null : sucManhTuongDoi(nen, wkBc.chiSo, wk.vung.iSC);
    const chuKy = docChuKy(wkBc.tuan); // chu ky lon tren TOAN BO lich su khung tuan, khong cat 500 nen
    return { dangTai: false, laChiSo: ma === "VNINDEX", tuan: docKhungTuan(wkBc.tuan), rs, chinBai: chinBaiKiem(nen, wk, rs), chuKy, doiChieu: doiChieuChuKy(wk, nen, chuKy, wkBc.tuan) };
  }, [bat.wyckoff, khungTG, nen, wk, wkBc, ma]);
  const chinBai = boiCanh?.chinBai ?? null;
  const chuKy = boiCanh?.chuKy ?? null;
  // TONG THE tren bieu do TUAN: nen dang hien da la lich su dai nen doc chu ky tu chinh no (tua lai thi chi dung du lieu toi nen do)
  const ckTuan = useMemo(() => (bat.wyckoff && khungTG === "W" && nen ? docChuKy(nen) : null), [bat.wyckoff, khungTG, nen]);
  const [wkTong, setWkTong] = useState(true); // khung tuan: ve ca chuoi giai doan (true) hay chi tiet vung dang chay (false)
  const tongThe = wkTong && !!ckTuan?.hienTai;
  // xem tong the nhieu nam: gia chenh vai lan nen dung thang log (chi trong luc xem, khong doi nut Thuong / Log cua nguoi dung)
  const tongLog = khungTG === "W" && tongThe && thangGia === "thuong";
  useEffect(() => {
    if (!tongLog) return;
    const truc = veRef.current?.chart.priceScale("right");
    truc?.applyOptions({ mode: PriceScaleMode.Logarithmic });
    return () => truc?.applyOptions({ mode: PriceScaleMode.Normal });
  }, [tongLog]);
  const xemTongThe = () => {
    setWkTong(khungTG === "W" ? (v) => !v : true);
    if (khungTG !== "W") setKhungTG("W");
    requestAnimationFrame(() => khungRef.current?.scrollIntoView({ block: "center", behavior: "smooth" }));
  };

  // 4a1b. Tin hieu cua hop khoi luong lon: hien DUNG tai nen biet duoc (khong lui nen nao).
  useEffect(() => {
    const s = veRef.current;
    if (!s || !s.markersHop) return;
    const r = tuVe?.kl;
    if (!r || !nen) return s.markersHop.setMarkers([]);
    const m = mauTheoGiaoDien();
    const KIEU = {
      htGiu: ["belowBar", "circle", m.xanh, ""],
      kcThanhHT: ["belowBar", "circle", m.xanh, ""],
      kcGiu: ["aboveBar", "circle", m.do, ""],
      htThanhKC: ["aboveBar", "circle", m.do, ""],
      phaKC: ["belowBar", "arrowUp", m.xanh, "Phá KC"],
      phaHT: ["aboveBar", "arrowDown", m.do, "Phá HT"],
    };
    s.markersHop.setMarkers(
      r.tinHieu
        .filter((t) => t.i >= nen.length - 500 && nen[t.i])
        .map((t) => {
          const [position, shape, color, text] = KIEU[t.loai];
          return { time: nen[t.i].t, position, shape, color, text, size: shape === "circle" ? 0.6 : 1 };
        }),
    );
  }, [tuVe, nen, kieuMau]);

  // 4a2. AUTO FIB EXTENSION (chip "Auto Fib Extension"): ve bang lop ve nhu cong cu Fibonacci mo rong cua TradingView (hop to mau tung muc, nhan ben trai, doan A-B-C net dut), keo dai den het truc gia, chi doc. Chi la cong cu tham khao.
  useEffect(() => {
    const s = veRef.current;
    if (!s || !s.lopVe) return;
    // Hinh ve ngoai gom: Auto Fib Extension + VUNG CUNG CAU (datHinhNgoai thay ca danh sach nen phai gop 1 lan).
    // Truc gia KEO RONG de chua du cac muc fib (17/11/2026, Hieu: "fibo van thieu diem" - muc 1,272 / 1,618 nam ngoai vung gia dang thay nen bi cat mat): provider autoscale cong them khoang [thap, cao] cua cac muc.
    const giaFibRef = (s.giaFib = s.giaFib || { khoang: null });
    const apKhoang = (kh) => {
      giaFibRef.khoang = kh;
      s.candle.applyOptions({
        autoscaleInfoProvider: (goc) => {
          const res = goc();
          const e0 = giaFibRef.khoang, e1 = giaFibRef.khoangMH;
          const e = e0 && e1 ? [Math.min(e0[0], e1[0]), Math.max(e0[1], e1[1])] : e0 || e1;
          if (!res || !e) return res;
          // 04/12/2026: keo rong toi da 0,6 lan khoang gia dang thay moi phia - song lon (VD VHM muc 2,618 = 7,97) khong ep nen thanh vach mong; muc xa hon van ve, keo truc gia de xem
          const lo = res.priceRange.minValue, hi = res.priceRange.maxValue, du = (hi - lo) * 0.6;
          return { ...res, priceRange: { minValue: Math.min(lo, Math.max(e[0], lo - du)), maxValue: Math.max(hi, Math.min(e[1], hi + du)) } };
        },
      });
    };
    const ds = [];
    let khoangFib = null;
    if (nen && nen.length >= 40 && bat.autoFib) {
      const r = autoFibExt(nen.map((b) => b.h), nen.map((b) => b.l), { depth: 10, close: nen.map((b) => b.c), locSong: songLonFib });
      if (r && nen[r.A.i] && nen[r.B.i] && nen[r.C.i]) {
        // 29/11/2026 (Hieu: "auto fibo hien tat ca cac duong"): ve du 12 muc; bo muc co gia <= 0 (song giam dai)
        const mucHien = r.muc.filter((x) => x.gia > 0);
        const giaMuc = mucHien.map((x) => x.gia);
        khoangFib = [Math.min(r.C.v, ...giaMuc), Math.max(r.C.v, ...giaMuc)];
        ds.push({ id: "_autoFib", loai: "fibMoRong", p1: { i: r.A.i, p: r.A.v }, p2: { i: r.B.i, p: r.B.v }, p3: { i: r.C.i, p: r.C.v }, mau: "#787B86", keoDai: true, mucChon: mucHien.map((x) => x.m) });
      }
    }
    if (nen && nen.length >= 40 && bat.autoFibHoi) {
      const r = autoFibHoi(nen.map((b) => b.h), nen.map((b) => b.l), nen.map((b) => b.c), { depth: 10, deviation: 3 });
      if (r && nen[r.A.i] && nen[r.B.i]) {
        const mucHien = r.muc.filter((x) => x.gia > 0);
        const can = mucHien.map((x) => x.gia).concat(khoangFib ?? []);
        khoangFib = [Math.min(...can), Math.max(...can)];
        ds.push({ id: "_autoFibHoi", loai: "fib", p1: { i: r.B.i, p: r.B.v }, p2: { i: r.A.i, p: r.A.v }, mau: "#787B86", keoDai: true, nhanTrai: true, mucChon: mucHien.map((x) => x.m) });
      }
    }
    if (nen && nen.length >= 40 && bat.cungCau) {
      const vung = chonVungDeVe(vungCungCau(nen.map((b) => b.o), nen.map((b) => b.h), nen.map((b) => b.l), nen.map((b) => b.c)));
      for (const z of vung) {
        const cau = z.loai === "cau";
        const nhan = `${cau ? "Cầu" : "Cung"}${z.fvg ? " · FVG" : ""}${z.soCham === 0 ? " · mới" : ` · chạm ${z.soCham} lần${z.soCham >= 2 ? " (yếu)" : ""}`}`;
        ds.push({ id: `_cc${z.loai}${z.i}`, loai: "vungCC", p1: { i: z.i, p: z.top }, p2: { i: z.i, p: z.bot }, mau: cau ? "#22C55E" : "#EF4444", alpha: z.soCham === 0 ? 0.2 : z.soCham === 1 ? 0.14 : 0.08, nhan });
      }
    }
    // CAU GOC / CUNG GOC (lib/vungCauGoc.js): chan nhip tang da vuot dinh cu (cau) / dinh nhip giam da thung day cu (cung), con hieu luc
    if (vungGoc) {
      for (const [loai, ten, mau] of [["cau", "Cầu gốc", "#0EA5E9"], ["cung", "Cung gốc", "#F97316"]]) {
        for (const z of vungGoc[loai]) {
          const nhan = `${ten} ${soVN(z.lo, 2, true)} – ${soVN(z.hi, 2, true)} · từ ${nhanThoiGian(nen[z.i].t)} · ${z.lanVe ? `đã về ${z.lanVe} lần` : "chưa quay lại"}`;
          ds.push({ id: `_vg${loai}${z.i}`, loai: "vungCC", p1: { i: z.i, p: z.hi }, p2: { i: z.i, p: z.lo }, mau, alpha: z.lanVe ? 0.1 : 0.18, nhan });
        }
      }
      // keo truc gia cho thay vung gan nhat moi phia neu khong qua xa gia hien tai (25%)
      const giaCuoi = nen[nen.length - 1].c;
      const gan = [vungGoc.cau[0], vungGoc.cung[0]].filter((z) => z && Math.abs(z.lo / giaCuoi - 1) <= 0.25).flatMap((z) => [z.lo, z.hi]);
      if (gan.length) {
        const can = gan.concat(khoangFib ?? []);
        khoangFib = [Math.min(...can), Math.max(...can)];
      }
    }
    // WYCKOFF TONG THE (khung tuan, lib/wyckoffChuKy.js): ca chuoi giai doan tren toan bo du lieu - hop cho vung di ngang, mui ten cho doan tang / giam
    if (tongThe && nen) {
      const n = nen.length;
      const doan = (id, i1, p1, i2, p2, them) => ds.push({ id, loai: "tuDoan", p1: { i: i1, p: p1 }, p2: { i: i2, p: p2 }, ...them });
      const cacDoan = ckTuan.giaiDoan.filter((g) => !g.ngan);
      for (const g of cacDoan) {
        const giua = Math.round((g.tuI + g.denI) / 2);
        if (g.lo != null) {
          const mau = g.huong > 0 ? "#16A34A" : g.huong < 0 ? "#DC2626" : "#7C3AED";
          ds.push({ id: `_wkTTh${g.tuI}`, loai: "tuHop", p1: { i: g.tuI, p: g.hi }, p2: { i: g.denI, p: g.lo }, mau, alpha: 0.14 });
          ds.push({ id: `_wkTTn${g.tuI}`, loai: "wkNhan", p1: { i: giua, p: g.hi }, tren: true, muiTen: false, mau, dong: [g.ten] });
        } else {
          // doan tang / giam: neu giua chung co cu di NGUOC hon 25% (vd sap 2020) thi mui ten gay qua day / dinh do, khong noi thang hai dau
          const len = g.doi >= 0;
          let k = g.tuI;
          for (let t = g.tuI; t <= g.denI; t++) if (len ? nen[t].l < nen[k].l : nen[t].h > nen[k].h) k = t;
          const cuc = len ? nen[k].l : nen[k].h;
          const nguoc = k > g.tuI && k < g.denI && (len ? cuc < g.giaTu * 0.75 : cuc > g.giaTu * 1.25);
          const khuc = nguoc ? [[g.tuI, g.giaTu, k, cuc], [k, cuc, g.denI, g.giaDen]] : [[g.tuI, g.giaTu, g.denI, g.giaDen]];
          khuc.forEach(([i1, p1, i2, p2], m) => {
            const doi = p2 / p1 - 1, mau = doi >= 0 ? "#16A34A" : "#DC2626";
            doan(`_wkTTd${g.tuI}_${m}`, i1, p1, i2, p2, { mau, day: 2, net: g.dangChay ? [6, 4] : [], dauMui: true });
            ds.push({ id: `_wkTTm${g.tuI}_${m}`, loai: "wkNhan", p1: { i: Math.round((i1 + i2) / 2), p: (p1 + p2) / 2 }, tren: doi < 0, muiTen: false, mau, dong: [`${doi >= 0 ? "Tăng giá +" : "Giảm giá −"}${Math.round(Math.abs(doi) * 100)}%`] });
          });
        }
      }
      const h = ckTuan.hienTai;
      if (h.lo != null && h.dangChay) {
        for (const [id, p, ten, duoi] of [["_wkTTtren", h.hi, "Trần", false], ["_wkTTduoi", h.lo, "Sàn", true]]) doan(id, h.tuI, p, n - 1, p, { keoPhai: true, mau: "#7C3AED", day: 1.2, net: [10, 5], nhan: `${ten} ${soVN(p, 2, true)}`, nhanDuoi: duoi });
      }
    }
    // WYCKOFF (lib/wyckoff.js + lib/wyckoffSoDo.js): so do chu thich - hop vung, 2 bien, moc ghi gia + khoi luong, dich, ba kich ban di ra phia truoc
    if (wk && nen && soDo && !tongThe) {
      const n = nen.length, { lo, hi, iSC } = wk.vung;
      const iCuoi = wk.thoat ? wk.thoat.i : n - 1;
      const doan = (id, i1, p1, i2, p2, them) => ds.push({ id, loai: "tuDoan", p1: { i: i1, p: p1 }, p2: { i: i2, p: p2 }, ...them });
      if (wkDuong && soDo.kichBan.length) ds.push({ id: "_wkNen", loai: "wkNen", p1: { i: n - 0.5, p: hi } });
      ds.push({ id: "_wkHop", loai: "tuHop", p1: { i: iSC, p: hi }, p2: { i: iCuoi, p: lo }, keoPhai: !wk.thoat, mau: "#3B82F6", alpha: 0.07 });
      for (const [id, b, duoi] of [["_wkTren", soDo.bien.hi, false], ["_wkDuoi", soDo.bien.lo, true]]) {
        doan(id, iSC, b.p, n + 40, b.p, { mau: b.mau, day: 1.4, net: [6, 4] });
        ds.push({ id: `${id}N`, loai: "mhChu", anKhiHep: true, p1: { i: iSC, p: b.p }, viTri: duoi ? "duoi" : "tren", canh: "phai", lech: 2, kieu: "chu", mau: b.mau, chu: b.chu });
      }
      if (soDo.dich) {
        doan("_wkDich", iSC, soDo.dich.p, n + 40, soDo.dich.p, { mau: soDo.dich.mau, day: 1.2, net: [9, 4, 2, 4] });
        ds.push({ id: "_wkDichN", loai: "mhChu", anKhiHep: true, p1: { i: iSC, p: soDo.dich.p }, viTri: "tren", canh: "trai", lech: 2, kieu: "chu", mau: soDo.dich.mau, chu: soDo.dich.chu });
      }
      // THUOC NHAN QUA: muc 2, 3 lan be rong (muc 1 lan chinh la duong "Dich" o tren); khi con trong vung thi ve ca hai chieu
      const th = wkThuoc ? soDo.thuoc : null;
      const mucThuoc = !th ? [] : th.huong ? th.muc.filter((m) => !(m.k === 1 && soDo.dich)).map((m) => ({ ...m, len: th.huong > 0 })) : [...th.len.map((m) => ({ ...m, len: true })), ...th.xuong.map((m) => ({ ...m, len: false }))];
      for (const m of mucThuoc) {
        const id = `_wkThuoc${m.len ? "L" : "X"}${m.k}`;
        doan(id, iSC, m.p, n + 40, m.p, { mau: "#94A3B8", day: 1, net: [2, 3] });
        ds.push({ id: `${id}N`, loai: "mhChu", anKhiHep: true, p1: { i: iSC, p: m.p }, viTri: m.len ? "tren" : "duoi", canh: "trai", lech: 2, kieu: "chu", mau: "#94A3B8", chu: `${m.k} lần bề rộng ≈ ${soVN(m.p, 2, true)}${m.daCham ? " · đã tới" : ""}` });
      }
      if (wk.moc.hoTroB != null && !wk.thoat) {
        // nhan dat o DAU vach (ben trai): dau phai la cho ba duong kich ban di ra
        doan("_wkHT", wk.iB ?? iSC, wk.moc.hoTroB, n - 1, wk.moc.hoTroB, { keoPhai: true, mau: "#F59E0B", day: 1.2, net: [3, 4] });
        ds.push({ id: "_wkHTN", loai: "mhChu", anKhiHep: true, p1: { i: wk.iB ?? iSC, p: wk.moc.hoTroB }, viTri: "tren", canh: "phai", lech: 2, kieu: "chu", mau: "#F59E0B", chu: `${wk.loai === "tich" ? "Hỗ trợ trong vùng" : "Kháng cự trong vùng"} ${soVN(wk.moc.hoTroB, 2, true)}` });
      }
      // vach chia pha: chi ve cac pha ma cach doc hien tai cong nhan
      const chia = [[iSC, "A"]];
      const toi = (ds2) => ds2.includes(wk.pha);
      if (wk.iB != null) chia.push([wk.iB, "B"]);
      // thu tu pha (Hieu, 22/12): chi ve vach C, D khi buoc do da XONG (lib/wyckoff.js thuTu.tienDo)
      if (wk.iC != null && wk.thuTu.tienDo[2].xong && toi(["C", "D", "E"])) chia.push([wk.iC, "C"]);
      if (wk.iD != null && wk.thuTu.tienDo[3].xong && toi(["D", "E"]) && wk.iD > wk.iC) chia.push([wk.iD, "D"]);
      if (wk.thoat) chia.push([wk.thoat.i, wk.pha === "vo" ? "vỡ" : "E"]);
      const nhanPha = []; // ve SAU cac moc de tu tranh ra
      chia.forEach(([i, ten], k) => {
        if (k) doan(`_wkC${ten}`, i, lo, i, hi, { mau: "#94A3B8", day: 1, net: [2, 4] });
        if (ten === "vỡ" || ten === "E") return; // phan ra khoi vung da co nhan "Thủng / Vượt"
        const het = chia[k + 1]?.[0] ?? iCuoi;
        const tenPha = { A: "Pha A · chặn đà", B: "Pha B · tích nguyên nhân", C: "Pha C · phép thử", D: wk.loai === "tich" ? "Pha D · cầu lộ diện" : "Pha D · cung lộ diện" }[ten];
        nhanPha.push({ id: `_wkP${ten}`, loai: "wkNhan", p1: { i: Math.round((i + het) / 2), p: hi }, tren: false, muiTen: false, mau: "#94A3B8", dong: [tenPha] });
      });
      // duong cung (vung sau giam) / duong cau (vung sau tang): bai kiem 4 / 5 cua Wyckoff - chi khi con trong vung
      const dc = chinBai?.duong;
      if (dc && !wk.thoat) doan("_wkDuongCung", dc.i0, dc.p0, dc.iAR, dc.pAR, { mau: "#64748B", day: 1.2, net: [8, 4], nhan: wk.loai === "tich" ? "Đường cung (nối đỉnh thấp dần)" : "Đường cầu (nối đáy cao dần)", nhanDuoi: wk.loai !== "tich" });
      // vung lon cua khung TUAN (chu ky lon) dang chay: hai bien net dut tim, de thay vung ngay nam o dau trong buc tranh lon
      const hl = chuKy?.hienTai;
      if (hl && (hl.loai === "tich" || hl.loai === "phan") && hl.dangChay && hl.lo != null && String(nen[iSC]?.t).slice(0, 10) !== hl.ngayTu) {
        const i0 = Math.max(0, nen.findIndex((b) => String(b.t).slice(0, 10) >= hl.ngayTu));
        for (const [id, p, ten, duoi] of [["_wkLonTren", hl.hi, "Trần vùng tuần", false], ["_wkLonDuoi", hl.lo, "Sàn vùng tuần", true]]) doan(id, i0, p, n - 1, p, { keoPhai: true, mau: "#7C3AED", day: 1.2, net: [10, 5], nhan: `${ten} ${soVN(p, 2, true)}`, nhanDuoi: duoi });
      }
      // vung ru / spring: to giua moc bi vuot va day (dinh) cua cu ru
      if (wk.ru) ds.push({ id: "_wkRu", loai: "tuHop", p1: { i: Math.max(iSC, wk.ru.i - 4), p: wk.ru.moc }, p2: { i: Math.min(n - 1, wk.ru.i + 4), p: wk.ru.p }, mau: "#F59E0B", alpha: 0.22 });
      // ba kich ban: kich ban troi han theo so da kiem (chinh) net dut dam, hai duong con lai net cham. Nhan ve SAU tat ca cac duong de khong bi duong khac cat ngang.
      if (wkDuong) {
        const nhanKB = [];
        for (const kb of soDo.kichBan) {
          const net = kb.chinh ? [9, 6] : [2, 5], day = kb.chinh ? 2.6 : 2.2;
          for (let k = 1; k < kb.pts.length; k++) doan(`_wkK${kb.ma}${k}`, n - 1 + kb.pts[k - 1][0], kb.pts[k - 1][1], n - 1 + kb.pts[k][0], kb.pts[k][1], { mau: kb.mau, day, net, dauTron: k > 1, dauMui: k === kb.pts.length - 1 });
          const cuoi = kb.pts[kb.pts.length - 1];
          nhanKB.push({ id: `_wkKN${kb.ma}`, loai: "wkNhan", p1: { i: n - 1 + cuoi[0], p: cuoi[1] }, tren: kb.tren, canh: "phai", muiTen: false, hop: true, mau: kb.mau, dong: kb.dongVe ?? kb.dong });
        }
        ds.push(...nhanKB);
      }
      // moc (ghi gia + khoi luong) ve SAU cung de nam tren cac duong
      for (const d of soDo.nhan) ds.push({ id: `_wkD${d.khoa}${d.i}`, loai: "wkNhan", p1: { i: d.i, p: d.p }, tren: d.tren, mau: d.mau, dong: d.dong });
      ds.push(...nhanPha);
      const giaKB = wkDuong ? soDo.kichBan.flatMap((k) => k.pts.map((x) => x[1])) : [];
      const tatCa = [lo, hi, ...giaKB, ...(soDo.dich ? [soDo.dich.p] : []), ...mucThuoc.map((m) => m.p)];
      const can = [Math.min(...tatCa) - 0.3 * (hi - lo), Math.max(...tatCa) + 0.3 * (hi - lo)].concat(khoangFib ?? []); // chua cho cho nhan moc va kich ban
      khoangFib = [Math.min(...can), Math.max(...can)];
    }
    // TU VE 3 TRONG 1
    if (tuVe && nen && nen.length >= NEN_TOI_THIEU) {
      const n = nen.length;
      const doan = (id, i1, p1, i2, p2, them) => ds.push({ id, loai: "tuDoan", p1: { i: i1, p: p1 }, p2: { i: i2, p: p2 }, ...them });
      if (tuVe.tl) {
        for (const [ten, kq, mau, nhan] of [["tang", tuVe.tl.tang, "#22C55E", "Đường tăng"], ["giam", tuVe.tl.giam, "#EF4444", "Đường giảm"]]) {
          kq.daGay.slice(-2).forEach((d, k) => doan(`_tlG${ten}${k}`, d.x1, d.y1, d.het, giaDuong(d, d.het), { mau: "#94A3B8", day: 1.2, net: [5, 4], dauX: true }));
          const d = kq.dangCo;
          if (d) doan(`_tl${ten}`, d.x1, d.y1, n + 4, giaDuong(d, n + 4), { mau, day: 2, nhan });
        }
      }
      if (tuVe.dv) {
        // moi muc la mot doan ngang rieng (khong noi thang dung giua hai muc); phan tu n = muc ap dung cho phien ke tiep -> keo sang phai va ghi nhan
        for (const [ten, a, nhan] of [["d", tuVe.dv.dinh, "Đỉnh cũ đã vượt"], ["y", tuVe.dv.day, "Đáy cũ đã thủng"]]) {
          let dau = Math.max(0, n - 260);
          for (let t = dau + 1; t <= n + 1; t++) {
            if (t <= n && a[t] === a[dau]) continue;
            const cuoi = t > n;
            if (a[dau] != null) doan(`_dv${ten}${dau}`, dau - 0.5, a[dau], cuoi ? n + 5 : t - 0.5, a[dau], { mau: "#14B8A6", day: 2.2, alpha: 0.85, nhan: cuoi ? `${nhan} ${soVN(a[dau], 2, true)}` : undefined });
            dau = t;
          }
        }
      }
      if (tuVe.kl) {
        // Hop chi bat dau tu nen xac nhan; duong cham tu dinh / day toi do chi de biet dinh / day nam o dau.
        for (const z of tuVe.kl.hop.filter((x) => (x.x1 ?? n) >= n - 500)) {
          const ht = z.loai === "ht", dung = z.x1 == null;
          const xanh = ht !== z.doiVai; // ho tro dang giu, hoac khang cu da bi vuot
          doan(`_klV${z.loai}${z.x0}`, z.xGoc, z.gia, z.x0, z.gia, { mau: "#94A3B8", day: 1, net: [2, 3] });
          // DAM NHAT theo khoi luong tai dinh / day (nhu ban goc to mau theo khoi luong): 1,5 lan = nhat nhat, tu 3,5 lan = dam nhat; hop da bi xuyen = nhat co dinh
          const doDam = Math.min(1, Math.max(0, (z.tiLeKL - 1.5) / 2));
          ds.push({
            id: `_klH${z.loai}${z.x0}`, loai: "tuHop", p1: { i: z.x0, p: z.gia }, p2: { i: dung ? n : z.x1, p: z.giaKia },
            keoPhai: dung, mau: xanh ? "#22C55E" : "#EF4444", alpha: z.doiVai ? 0.06 : 0.1 + 0.34 * doDam, net: z.doiVai ? [5, 4] : null,
            nhan: `${ht ? "HT" : "KC"} · KL tại ${ht ? "đáy" : "đỉnh"} ${soVN(z.tiLeKL, 1)}x${z.doiVai ? " · đã bị xuyên" : ""}`,
          });
        }
        // keo truc gia du de thay hop dang dung neu no khong qua xa gia hien tai (25%)
        const giaCuoi = nen[n - 1].c;
        const gan = [tuVe.kl.ht, tuVe.kl.kc].filter((z) => z && Math.abs(z.gia / giaCuoi - 1) <= 0.25).flatMap((z) => [z.gia, z.giaKia]).concat(khoangFib ?? []);
        if (gan.length) khoangFib = [Math.min(...gan), Math.max(...gan)];
      }
      const f = tuVe.fib;
      if (f) {
        doan("_fibSong", f.x0, f.P0, f.x1, f.P1, { mau: "#8B5CF6", day: 2.4, dauTron: true });
        const nhanDs = [];
        for (const [chieu, dsMuc, mau] of [["t", f.tang, MAU_TV_TANG], ["g", f.giam, MAU_TV_GIAM]]) {
          dsMuc.forEach((m, k) => {
            doan(`_fib${chieu}${k}`, f.x1, m.gia, f.x1, m.gia, { mau, day: 1, alpha: 0.7, keoPhai: true });
            nhanDs.push({ p: m.gia, mau, chu: `${m.ten} ${soVN(m.gia, 2, true)}${tuVeCoXacSuat ? ` · ${chuXacSuat(m.p20)}` : ""}` });
          });
        }
        ds.push({ id: "_fibNhan", loai: "tuNhan", p1: { i: f.x1, p: f.P1 }, ds: nhanDs });
        // keo truc gia du de thay hai muc gan nhat moi phia
        const can = [...f.tang.slice(0, 2), ...f.giam.slice(0, 2)].map((m) => m.gia).concat(khoangFib ?? []); // gom ca khoang cua hop KL neu dang bat
        if (can.length) khoangFib = [Math.min(...can), Math.max(...can)];
      }
    }
    // DU PHONG (lib/duPhong.js): 2 kich ban tang / giam (net dut) + vung mo ve noi sau nen cuoi. % la ti le tang / giam THAT do tren qua khu (tiLeKichBan).
    const dp = nen && bat.duPhong ? duPhong(nen.map((b) => b.c), soDP) : null;
    if (dp) {
      const n = nen.length, gia = nen[n - 1].c, cuoi = dp.duong[dp.duong.length - 1];
      const moc = `${khungTG === "D" ? "T+" : "+"}${cuoi.h}${khungTG === "D" ? "" : khungTG === "W" ? " tuần" : " nến"}`;
      const tl = tiLeKichBan(khungTG, soDP);
      const dongKB = (ten, pt, g) => (g == null ? [] : [`${tl ? `${ten} ${pt}%` : `Nếu ${ten.toLowerCase()}`} · thường về ${soVN(g, 2, true)} (${pctVN((g / gia - 1) * 100, 1)})`]);
      ds.push({
        id: "_duPhong", loai: "duPhong", p1: { i: n - 1, p: gia }, mau: "#7C3AED",
        ds: [{ i: n - 1, thap: gia, cao: gia, tang: gia, giam: gia }, ...dp.duong.map((d) => ({ i: n - 1 + d.h, thap: d.thap, cao: d.cao, tang: d.tang, giam: d.giam }))],
        nhanTang: dongKB("Tăng", tl?.[0], cuoi.tang),
        nhanGiam: [...dongKB("Giảm", tl?.[1], cuoi.giam), `${moc}: ${tiLeVungDuPhong(khungTG, soDP)} lần trong ${soVN(cuoi.thap, 2, true)} – ${soVN(cuoi.cao, 2, true)}`],
      });
      const can = dp.duong.flatMap((d) => [d.thap, d.cao]).concat(khoangFib ?? []);
      khoangFib = [Math.min(...can), Math.max(...can)];
    }
    apKhoang(khoangFib);
    s.lopVe.datHinhNgoai(ds);
  }, [bat.autoFib, bat.autoFibHoi, bat.cungCau, vungGoc, bat.duPhong, soDP, tuVe, tuVeCoXacSuat, wk, wkDuong, wkThuoc, soDo, chinBai, chuKy, tongThe, ckTuan, nen, khungTG, kieuMau, songLonFib]);

  // Du phong: khi vua bat / doi so nen / doi ma, khung thi truot khung nhin sang phai cho du thay (dien thoai chi chua san 12 o). KHONG lam khi du lieu tu lam moi.
  const dpZoomRef = useRef("");
  useEffect(() => {
    if (!bat.duPhong || !nen) {
      dpZoomRef.current = "";
      return;
    }
    const dich = `${khoa}|${soDP}`;
    if (dpZoomRef.current === dich) return;
    // cho 1 khung hinh: khung nhin mac dinh cua ma / khung moi duoc bieu do ap dung tre
    const id = requestAnimationFrame(() => {
      const ts = veRef.current?.chart.timeScale();
      const r = ts?.getVisibleLogicalRange();
      if (!r) return;
      dpZoomRef.current = dich;
      const can = nen.length + soDP + 2;
      if (r.to < can) ts.setVisibleLogicalRange({ from: r.from + (can - r.to), to: can });
    });
    return () => cancelAnimationFrame(id);
  }, [bat.duPhong, soDP, nen, khoa]);

  // Wyckoff: khi vua bat / doi ma, khung thi lui khung nhin cho thay tron vung (khong lam khi du lieu tu lam moi)
  const wkZoomRef = useRef("");
  useEffect(() => {
    if (!bat.wyckoff || !nen) {
      wkZoomRef.current = "";
      return;
    }
    const dich = `${khoa}|${tongThe ? "tong" : "vung"}`;
    if ((!tongThe && !wk) || wkZoomRef.current === dich) return;
    const id = requestAnimationFrame(() => {
      const ts = veRef.current?.chart.timeScale();
      if (!ts?.getVisibleLogicalRange()) return;
      wkZoomRef.current = dich;
      if (tongThe) {
        const dau = ckTuan.giaiDoan.find((g) => !g.ngan)?.tuI ?? 0;
        ts.setVisibleLogicalRange({ from: dau - 8, to: nen.length + 16 });
        return;
      }
      // thay ca nhip truoc vung (~45 nen) va cho ben phai cho hai kich ban
      ts.setVisibleLogicalRange({ from: soDo ? soDo.tuDau : Math.max(0, wk.vung.iSC - 45), to: nen.length + 48 });
    });
    return () => cancelAnimationFrame(id);
  }, [bat.wyckoff, wk, soDo, nen, khoa, tongThe, ckTuan]);

  // 4b. Tu ve MAU HINH GIA (06/12/2026 ve gon trong pham vi mau hinh, kieu the): duong gap qua cac dinh / day, duong co / bien net dut co nhan (Kháng cự / Hỗ trợ / Đường cổ),
  // nhan Đáy 1/2/3..., "Phá vỡ lên / xuống" tai nen pha vo, doan Mục tiêu / Vô hiệu tu nen pha vo toi nen co ket qua (✓ / ✗), dong chu thich duoi mau hinh.
  // Ve tren lop canvas (LopVe.datHinhMauHinh) - khong them series / vach gia ngang ca bieu do; truc gia keo rong de thay du muc tieu / vo hieu (dung chung provider voi Auto Fib).
  useEffect(() => {
    const s = veRef.current;
    if (!s || !s.lopVe) return;
    const giaRef = (s.giaFib = s.giaFib || { khoang: null });
    if (!mauHinhVe || !nen) {
      if (giaRef.khoangMH) s.chart.priceScale("right").applyOptions({ autoScale: true });
      giaRef.khoangMH = null;
      mhZoomRef.current = "";
      s.lopVe.datHinhMauHinh([]);
      return;
    }
    const m = mauHinhVe, n = nen.length, kq = m.kq || {};
    const dangHT = m.trangThai === "dang_hinh_thanh";
    // giao dien sang: vang / xanh / do dam hon de chu tren nen trang van doc duoc
    const sang = document.documentElement.dataset.theme === "light";
    const VANG_MH = sang ? "#B7791F" : "#F6C544", XANH_MH = sang ? "#16A34A" : "#22C55E", DO_MH = sang ? "#DC2626" : "#EF4444", XAM_MH = "#94A3B8";
    const mauHuong = m.huong > 0 ? XANH_MH : m.huong < 0 ? DO_MH : VANG_MH;
    const ngay = (t) => nhanThoiGian(t).replace(/\/\d{4}/, "");
    const ds = [];
    let k = 0;
    const id = () => `_mh${k++}`;
    const doan = (i1, g1, i2, g2, mau, them = {}) => ds.push({ id: id(), loai: "tuDoan", p1: { i: i1, p: g1 }, p2: { i: i2, p: g2 }, mau, day: 1.4, ...them });
    const chu = (i, p, noiDung, them = {}) => ds.push({ id: id(), loai: "mhChu", p1: { i, p }, chu: noiDung, ...them });
    const diem = m.diem.filter((d) => nen[d.i]).sort((a, b) => a.i - b.i);
    const laDay = (d) => Math.abs(d.gia - nen[d.i].l) <= Math.abs(d.gia - nen[d.i].h);
    const iCuoiHinh = dangHT ? n - 1 : m.i;
    const i0 = Math.min(iCuoiHinh, ...diem.map((d) => d.i), ...m.duong.map((d) => d.i1));
    // 1. Duong gap qua cac dinh / day (mau hinh dao chieu): chen dinh (day) cao (thap) nhat giua 2 day (dinh) lien tiep, ket thuc o gia dong cua nen pha vo / nen cuoi
    if (["day_doi", "dinh_doi", "ba_day", "ba_dinh", "vai_dau_vai", "vai_dau_vai_nguoc"].includes(m.khoa) && diem.length >= 2) {
      const gap = [];
      diem.forEach((d, q) => {
        const tr = diem[q - 1];
        if (tr && laDay(tr) === laDay(d)) {
          let kk = tr.i;
          for (let j = tr.i; j <= d.i; j++) if (laDay(d) ? nen[j].h > nen[kk].h : nen[j].l < nen[kk].l) kk = j;
          gap.push({ i: kk, p: laDay(d) ? nen[kk].h : nen[kk].l });
        }
        gap.push({ i: d.i, p: d.gia });
      });
      gap.push({ i: iCuoiHinh, p: nen[iCuoiHinh].c });
      ds.push({ id: id(), loai: "mhGap", ds: gap, mau: mauHuong, day: 1.6, alpha: 0.85, net: dangHT ? [5, 4] : [] });
    }
    // 2. Duong co / bien / canh: chi trong pham vi mau hinh (toi nen pha vo + 2 nen); duong ngang cua mau hinh dao chieu keo ve trai toi diem dau
    const ngang = m.duong.filter((d) => d.loai === "co");
    for (const d of m.duong) {
      if (d.i2 < d.i1 || !nen[d.i1]) continue;
      const iDau = d.loai === "co" && Math.abs(d.g1 - d.g2) < 1e-9 && diem.length ? Math.min(d.i1, diem[0].i) : d.i1;
      const iCuoi = Math.min(d.i2, iCuoiHinh) + 2;
      const g2 = d.g1 + ((d.g2 - d.g1) * (iCuoi - d.i1)) / Math.max(1, d.i2 - d.i1);
      if (d.loai === "co") {
        doan(iDau, d.g1, iCuoi, g2, VANG_MH, { net: [6, 4], day: 1.5 });
        const tren = ngang.length > 1 ? d.g1 >= Math.max(...ngang.map((x) => x.g1)) : m.huong >= 0;
        const ten = m.khoa.startsWith("vai_dau_vai") ? "Đường cổ" : tren ? "Kháng cự" : "Hỗ trợ";
        chu(iDau, d.g1, ten, { viTri: tren ? "tren" : "duoi", canh: "trai", kieu: "chu", mau: VANG_MH, lech: 3 });
      } else if (d.loai === "phu") doan(d.i1, d.g1, d.i2, d.g2, XAM_MH, { net: [2, 3], day: 1.2, alpha: 0.9 });
      else doan(d.i1, d.g1, iCuoi, g2, m.huong === 0 ? VANG_MH : mauHuong, { day: 1.4, alpha: 0.85, net: dangHT ? [5, 4] : [] });
    }
    // 3. Nhan cac dinh / day chinh (Đáy 1, Đầu, Vành phải...) - dinh / day khong ten (tam giac, nem) chi cham tron
    for (const d of diem) {
      const day = laDay(d);
      const ten = /giữa$/.test(d.nhan) ? "" : d.nhan; // Đỉnh giữa / Đáy giữa nam tren duong co da co nhan Kháng cự / Hỗ trợ -> chi cham
      chu(d.i, d.gia, ten || "", { viTri: day ? "duoi" : "tren", kieu: "vien", mau: VANG_MH, lech: 7, cham: !ten });
    }
    // 4. Pha vo + muc tieu / vo hieu
    const iMuc = dangHT ? n - 1 : m.i;
    const iHet = kq.iKQ != null ? kq.iKQ : dangHT ? n - 1 + 8 : Math.max(n - 1, m.i + 3) + 5;
    const mucDoan = (gia, len, mau, noiDung, ketThuc) => {
      doan(iMuc, gia, iHet, gia, mau, { net: [4, 3], day: 1.3 });
      chu(iHet, gia, noiDung, { viTri: len ? "tren" : "duoi", canh: "phai", kieu: ketThuc ? "dac" : "vien", mau, lech: 3 });
      if (ketThuc) chu(kq.iKQ, gia, "", { cham: true, mau });
    };
    const mauVoHieu = (h) => (h > 0 ? DO_MH : XANH_MH);
    const muc = [];
    if (dangHT) {
      for (const kb of m.kichBan) {
        doan(iMuc - 1, kb.mucPhaVo, iHet, kb.mucPhaVo, kb.huong > 0 ? XANH_MH : DO_MH, { net: [2, 3], day: 1.2 });
        chu(iHet, kb.mucPhaVo, `Phá vỡ ${kb.huong > 0 ? "lên >" : "xuống <"} ${soVN(kb.mucPhaVo, 2, true)}`, { viTri: kb.huong > 0 ? "tren" : "duoi", canh: "phai", kieu: "vien", mau: kb.huong > 0 ? XANH_MH : DO_MH, lech: 3 });
        muc.push(kb.mucPhaVo);
        if (m.kichBan.length === 1) {
          mucDoan(kb.mucTieu, kb.huong > 0, kb.huong > 0 ? XANH_MH : DO_MH, `Mục tiêu ${soVN(kb.mucTieu, 2, true)}`, false);
          mucDoan(kb.catLo, kb.huong < 0, mauVoHieu(kb.huong), `Vô hiệu ${soVN(kb.catLo, 2, true)}`, false);
          muc.push(kb.mucTieu, kb.catLo);
        }
      }
    } else {
      const b = nen[m.i];
      chu(m.i, m.huong > 0 ? b.l : b.h, m.huong > 0 ? "▲ Phá vỡ lên" : "▼ Phá vỡ xuống", { viTri: m.huong > 0 ? "duoi" : "tren", kieu: "dac", mau: mauHuong, lech: 8 });
      mucDoan(m.mucTieu, m.huong > 0, mauHuong, `Mục tiêu ${soVN(m.mucTieu, 2, true)}${kq.ketQua === "dat" ? " ✓" : ""}`, kq.ketQua === "dat");
      mucDoan(m.catLo, m.huong < 0, mauVoHieu(m.huong), `Vô hiệu ${soVN(m.catLo, 2, true)}${kq.ketQua === "that_bai" ? " ✗" : ""}`, kq.ketQua === "that_bai");
      muc.push(m.mucTieu, m.catLo);
    }
    // 5. Dong chu thich duoi mau hinh (tran ra ngoai khung duoi thi len tren dinh cao nhat)
    let thap = Infinity, cao = 0;
    for (let j = Math.max(0, i0); j <= Math.min(n - 1, iCuoiHinh); j++) {
      thap = Math.min(thap, nen[j].l);
      cao = Math.max(cao, nen[j].h);
    }
    const ketQuaChu = dangHT
      ? `đang hình thành · cách mức phá vỡ ${soVN(m.cachPhaVoPct, 1)}%`
      : `${/phá/.test(m.ten) ? "phá vỡ" : m.huong > 0 ? "phá lên" : "phá xuống"} ${ngay(m.t)}` +
        (kq.ketQua === "dat" ? `, đạt mục tiêu ${ngay(kq.tKQ)}` : kq.ketQua === "that_bai" ? `, chạm mức vô hiệu ${ngay(kq.tKQ)}` : kq.ketQua === "het_han" ? `, hết ${kq.soNenKQ} ${donViMH} chưa tới mục tiêu` : kq.tienDo != null ? `, đang đi ${Math.max(0, kq.tienDo)}% quãng tới mục tiêu` : "");
    const iGiua = Math.round((i0 + iCuoiHinh) / 2);
    // dat duoi ca muc vo hieu / muc tieu nam duoi mau hinh (khong de len nhan cua chung)
    ds.push({ id: id(), loai: "mhChu", p1: { i: iGiua, p: Math.min(thap, ...muc) }, p2: { i: iGiua, p: Math.max(cao, ...muc) }, chu: `${m.ten} · ${ketQuaChu}`, viTri: "duoi", kieu: "chu", dam: false, lech: 30 });
    s.lopVe.datHinhMauHinh(ds);
    giaRef.khoangMH = [Math.min(thap, ...muc), Math.max(cao, ...muc)];
    const dauHinh = Math.min(i0, ...diem.map((d) => d.i));
    // Chi dua khung nhin toi mau hinh khi CHON mau hinh khac (khong zoom lai moi lan lam moi 30 giay / doi sang-toi - truoc 07/12/2026 lam bieu do tu nhay)
    const khoaZoom = `${khoa}|${m.khoa}|${m.trangThai}|${nen[dauHinh]?.t ?? ""}`;
    if (mhZoomRef.current !== khoaZoom) {
      mhZoomRef.current = khoaZoom;
      s.chart.timeScale().setVisibleLogicalRange({ from: Math.max(-2, dauHinh - 12), to: Math.min(n + 14, Math.max(iHet, iCuoiHinh) + 12) });
    }
  }, [mauHinhVe, nen, donViMH, kieuMau, khoa]);

  // 4b'. Mau hinh NEN NHAT: mui ten tren / duoi nen cuoi cua mau hinh (tang: duoi nen, xanh; giam: tren nen, do).
  useEffect(() => {
    const s = veRef.current;
    if (!s || !s.markersNen) return;
    const nhan = dsNenNhat
      .filter((m) => nen && nen[m.i])
      .map((m) => ({ time: nen[m.i].t, position: m.huong >= 0 ? "belowBar" : "aboveBar", color: m.huong > 0 ? "#22C55E" : m.huong < 0 ? "#EF4444" : "#94A3B8", shape: m.huong >= 0 ? "arrowUp" : "arrowDown", text: m.ten }));
    nhan.sort((a, b) => (a.time < b.time ? -1 : a.time > b.time ? 1 : 0));
    s.markersNen.setMarkers(nhan);
  }, [dsNenNhat, nen]);

  // 4c. Khung nho: truc thoi gian hien gio (HH:MM).
  useEffect(() => {
    veRef.current?.chart.applyOptions({ timeScale: { timeVisible: noiNgay, secondsVisible: false } });
  }, [noiNgay]);

  // 5. Bat/tat chi bao.
  useEffect(() => {
    const s = veRef.current;
    if (!s) return;
    // Ichimoku / can bang / MA: hien-an, mau, do day theo cai dat nguoi dung
    const dat = (khoa, k, bang, ids, goc = {}, alpha = 1) => {
      const x = kieuNet(caiDat, khoa, k);
      const mau = alpha < 1 ? hexRgba(x.mau, alpha) : x.mau;
      for (const [id, chiMau] of ids) s[id].applyOptions({ visible: !!bang && x.hien, color: x.daSua || khoa !== "ma" || k !== "ma3" ? mau : mauTheoGiaoDien().ma200, ...(chiMau ? {} : { lineWidth: x.day }), ...goc });
    };
    // xem Wyckoff dang so do: tam an cac duong khac cho de doc (cai dat cua nguoi dung giu nguyen)
    const sach = bat.wyckoff && wkSach;
    const ichi = bat.ichimoku && !sach, canB = bat.canBang && !sach, tbinh = bat.ma && !sach;
    dat("ichimoku", "tenkan", ichi, [["tenkan"], ["ttTenkan", 1]]);
    dat("ichimoku", "kijun", ichi, [["kijun"], ["ttKijun", 1]]);
    dat("ichimoku", "chikou", ichi, [["chikou"]]);
    dat("ichimoku", "spanA", ichi, [["spanA"], ["ttSpanA", 1]], {}, 0.75);
    dat("ichimoku", "spanB", ichi, [["spanB"], ["ttSpanB", 1]], {}, 0.75);
    s.may.datHien(ichi);
    dat("canBang", "cb1", canB, [["cb1"], ["ttCb1", 1]]);
    dat("canBang", "cb2", canB, [["cb2"], ["ttCb2", 1]]);
    s.canBang.datHien(canB);
    dat("ma", "ma1", tbinh, [["ma20"]]);
    dat("ma", "ma2", tbinh, [["ma50"]]);
    dat("ma", "ma3", tbinh, [["ma200"]]);
    s.daiGia.datHien(bat.vung);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [bat, caiDat.kieu, wkSach]);

  function datKhoang(soNen) {
    const s = veRef.current;
    if (!s || !chiBao) return;
    const from = soNen ? chiBao.n - soNen : -2;
    danhDauTuongTac(tuongTacDenRef); // bam nut khoang = thao tac cua nguoi dung -> dong bo sang cac o khac
    s.chart.timeScale().setVisibleLogicalRange({ from, to: chiBao.n + (chiBao.dich ?? THAM_SO_MAC_DINH.dichMay) + SO_BUOC_TUONG_LAI.spanB + 2 });
  }

  const conVung = vung && (vung.mua || vung.sl || vung.tp);
  const idx = nen && chuThich ? nen.findIndex((b) => b.t === chuThich.t) : (nen?.length ?? 0) - 1;
  const hienTai = chuThich ?? (nen && nen.length ? { t: nen[nen.length - 1].t, o: nen[nen.length - 1].o, h: nen[nen.length - 1].h, l: nen[nen.length - 1].l, c: nen[nen.length - 1].c, v: nen[nen.length - 1].v } : null);
  const truoc = nen && idx > 0 ? nen[idx - 1].c : null;
  const doiPct = hienTai && truoc ? ((hienTai.c - truoc) / truoc) * 100 : null;
  const mauDoi = doiPct == null ? MUTED : doiPct >= 0 ? XANH : DO;
  const veDoc = boCucRong || toanMH || veTrai; // veTrai: thanh cong cu ve doc cho o nho (trang Da khung) ma khong can o thong tin ben phai
  // CHUP ANH BIEU DO (lib/xuatAnh.js anhBieuDo): ghep cac lop ve + chu giai, them dai tieu de (ma, khung, loai) va chan trang ghi nguon.
  const tenKhungAnh = KHUNG_CHON.find((k) => k.khoa === khungTG)?.nhan ?? khungTG;
  const chupBieuDo = async () => {
    const node = khuChupRef.current;
    if (!node) throw new Error("Không tìm thấy biểu đồ");
    veRef.current?.chart.clearCrosshairPosition();
    await khungHinh(); // doi bieu do ve lai khong con duong tam ngam
    await khungHinh();
    const m = mauTheoGiaoDien();
    const goc = getComputedStyle(document.documentElement);
    const nenAnh = goc.getPropertyValue("--card").trim() || m.nen;
    const mauThat = (c) => (String(c).startsWith("var(") ? goc.getPropertyValue(c.slice(4, -1).split(",")[0].trim()).trim() || m.chu : c);
    const mo = m.mo;
    const chu = m.chu;
    const dongChu = [];
    // gia: nen moi nhat (khong phai nen dang tro, vi duong tam ngam da xoa)
    const cuoi = nen?.at(-1);
    if (cuoi) {
      const truocDo = nen.at(-2)?.c;
      const pct = truocDo ? ((cuoi.c - truocDo) / truocDo) * 100 : null;
      const mauGia = mauThat(pct == null ? MUTED : pct >= 0 ? XANH : DO);
      const cap = (nhan, gia, mau = chu) => [{ chu: nhan, mau: mo, cach: 3 }, { chu: gia, mau, dam: true, cach: 11 }];
      dongChu.push({
        y: 18,
        doan: [
          { chu: ma, mau: chu, dam: true, cach: 11 },
          { chu: nhanThoiGian(cuoi.t), mau: mo, cach: 11 },
          ...cap("M", fmt(cuoi.o)),
          ...cap("C", fmt(cuoi.h)),
          ...cap("T", fmt(cuoi.l)),
          ...cap("Đ", fmt(cuoi.c), mauGia),
          ...(pct == null ? [] : [{ chu: pctVN(pct, 2), mau: mauGia, dam: true, cach: 11 }]),
          ...cap("KL", chuoiKL(cuoi.v)),
        ],
      });
    }
    // chi bao: ten + gia tri (o nen moi nhat), dung cho dang hien tren man hinh
    const giaTri = veRef.current ? docGiaTriChiBao(veRef.current, null) : {};
    const dongCB = (x, y) => ({ y, doan: [{ chu: "●", mau: mauThat(x.mau), cach: 5 }, { chu: x.nhan, mau: mo, cach: 7 }, ...(giaTri[x.khoa] ?? []).map((g) => ({ chu: g.v, mau: mauThat(g.mau), dam: true, cach: 6 }))] });
    let y = 40;
    if (moCG) for (const x of dsChuGiaiChinh) if (!x.an) { dongChu.push(dongCB(x, y)); y += 18; }
    for (const v of viTriO) {
      const x = dsDangBat.find((i) => i.khoa === v.khoa);
      if (x && !x.an) dongChu.push(dongCB(x, v.tren + 15));
    }
    const kieu = LOAI_BIEU_DO.find((l) => l.khoa === loaiNen);
    return anhBieuDo(node, {
      dongChu,
      tieuDe: `${ma} · Khung ${tenKhungAnh.toLowerCase()}${loaiNen !== "nen" && kieu ? ` · ${kieu.nhan}` : ""}`,
      phai: tenMa ?? "",
      chanTrai: "CloudStock · cloudstock.id.vn",
      chanPhai: `Chụp lúc ${gioChupVN()} · Không phải khuyến nghị đầu tư`,
      nen: nenAnh,
      chu,
      mo,
      phong: getComputedStyle(document.body).fontFamily,
    });
  };

  const xuatAnhBD = async (kieu) => {
    const tenTep = `${ma}-${khungTG}.png`;
    setThongBaoAnh("Đang tạo ảnh…");
    try {
      // sao chep: dua thang loi hua anh cho bo nho tam ngay luc bam (Safari / Chrome doi thao tac cua nguoi dung)
      if (kieu === "chep") await navigator.clipboard.write([new ClipboardItem({ "image/png": chupBieuDo() })]);
      else {
        const blob = await chupBieuDo();
        if (kieu === "chiaSe") await chiaSe(blob, tenTep, `${ma} · CloudStock`);
        else taiXuong(blob, tenTep);
      }
      setThongBaoAnh(kieu === "chep" ? "Đã sao chép ảnh — dán thẳng vào Facebook / Messenger" : kieu === "tai" ? "Đã tải ảnh về máy" : "");
    } catch (e) {
      setThongBaoAnh(e?.name === "AbortError" ? "" : kieu === "chep" ? "Trình duyệt không cho sao chép ảnh — hãy dùng Tải ảnh" : "Không tạo được ảnh");
    }
  };

  // doi ma tai cho: giu dung trang dang xem
  const doiMa = (m) => {
    if (m === ma) return;
    if (toanMH) ghiGiuPhongTo();
    router.push(duongDan?.startsWith("/bieu-do/da-khung") ? `/bieu-do/da-khung?ma=${m}` : duongDan?.startsWith("/ma/") && !CHI_SO.has(m) ? `/ma/${m}` : `/bieu-do?ma=${m}`);
  };

  const soNenHien = chiBao?.n ?? 0;
  const choTuongLai = () => (chiBao?.dich ?? THAM_SO_MAC_DINH.dichMay) + SO_BUOC_TUONG_LAI.spanB + 2;
  // Dat lai bieu do: khung nhin mac dinh luc mo + truc gia tu co
  const datLaiNhin = () => {
    const s = veRef.current;
    if (!s || !soNenHien) return;
    const hep = window.innerWidth < 640;
    danhDauTuongTac(tuongTacDenRef);
    s.chart.priceScale("right").applyOptions({ autoScale: true });
    s.chart.timeScale().setVisibleLogicalRange({ from: Math.max(-2, soNenHien - (hep ? SO_NEN_DIEN_THOAI : 150)), to: soNenHien + (hep ? Math.min(choTuongLai(), O_TRONG_DIEN_THOAI) : choTuongLai()) });
  };
  // Ve nen moi nhat, giu nguyen do thu phong
  const veCuoi = () => {
    const ts = veRef.current?.chart.timeScale();
    const r = ts?.getVisibleLogicalRange();
    if (!r || !soNenHien) return;
    const rong = r.to - r.from;
    const den = soNenHien + Math.min(choTuongLai(), rong * 0.2);
    danhDauTuongTac(tuongTacDenRef);
    ts.setVisibleLogicalRange({ from: den - rong, to: den });
  };
  const denNgay = (chuoi) => {
    const ts = veRef.current?.chart.timeScale();
    const r = ts?.getVisibleLogicalRange();
    if (!r || !nen?.length) return;
    const dich = Date.parse(`${chuoi}T00:00:00Z`);
    let i = nen.findIndex((b) => msNen(b.t) >= dich);
    if (i < 0) i = nen.length - 1;
    const rong = Math.min(r.to - r.from, 260);
    danhDauTuongTac(tuongTacDenRef);
    ts.setVisibleLogicalRange({ from: i - rong / 2, to: i + rong / 2 });
  };
  const themCanhBaoTai = (gia) => {
    if (gia == null) return;
    luuCanhBao([...docCanhBao(), taoCanhBao(ma, gia, nen?.at(-1)?.c)]);
    setThongBaoAnh(`Đã đặt cảnh báo ${ma} tại ${soVN(gia, 2, true)}`);
    if (typeof Notification !== "undefined" && Notification.permission === "default") Notification.requestPermission().catch(() => {});
  };

  const giaTaiY = (y) => {
    const s = veRef.current;
    const h = s?.chart.paneSize?.(0)?.height;
    if (!s || y == null || y < 0 || (h && y > h)) return null;
    const g = s.candle.coordinateToPrice(y);
    return g == null || g <= 0 ? null : Math.round(g * 100) / 100;
  };
  const moMenuPhai = (e) => {
    // hinh ve da tu xu ly chuot phai cua no (chan su kien truoc khi toi day); man hinh cam ung giu nguyen thao tac giu de xem tam ngam
    if (e.defaultPrevented || !window.matchMedia("(pointer: fine)").matches || e.target.closest?.("button, input, [role='dialog']")) return;
    e.preventDefault();
    const r = khungRef.current.getBoundingClientRect();
    setMenuPhai({ x: e.clientX, y: e.clientY, muc: mucMenuPhai(giaTaiY(e.clientY - r.top)) });
  };
  const dongMenuPhai = useCallback(() => setMenuPhai(null), []);
  const mucMenuPhai = (gia) => {
    const chuGia = gia == null ? "" : soVN(gia, 2, true);
    return [
      { icon: <RotateCcw size={15} />, nhan: "Đặt lại biểu đồ", phim: "Alt+R", onClick: datLaiNhin },
      ...(gia == null
        ? []
        : [
            "-",
            { icon: <Bell size={15} />, nhan: `Đặt cảnh báo tại ${chuGia}`, phim: "Alt+A", onClick: () => themCanhBaoTai(gia) },
            { icon: <Minus size={15} />, nhan: `Vẽ đường ngang tại ${chuGia}`, onClick: () => veRef.current?.lopVe.themNgang(gia) },
            { icon: <Copy size={15} />, nhan: `Sao chép giá ${chuGia}`, onClick: () => navigator.clipboard?.writeText(chuGia) },
          ]),
      "-",
      { icon: <Camera size={15} />, nhan: "Sao chép ảnh biểu đồ", phim: "Ctrl+Shift+S", onClick: () => xuatAnhBD("chep") },
      { icon: <Download size={15} />, nhan: "Tải ảnh biểu đồ", phim: "Ctrl+Alt+S", onClick: () => xuatAnhBD("tai") },
      { icon: toanMH ? <Minimize2 size={15} /> : <Maximize2 size={15} />, nhan: toanMH ? "Thu nhỏ" : "Toàn màn hình", onClick: () => setToanMH((v) => !v) },
      ...(dsDangBat.length ? ["-", { icon: anHetChiBao ? <Eye size={15} /> : <EyeOff size={15} />, nhan: anHetChiBao ? "Hiện lại chỉ báo" : "Ẩn tất cả chỉ báo", onClick: () => datAnNhieu(dsDangBat.map((x) => x.khoa), !anHetChiBao) }] : []),
    ];
  };

  const chieuNgang = boCucRong || veTrai; // than bieu do chiem het chieu ngang con lai ben canh thanh ve // thanh cong cu ve doc ben trai (may tinh; ca khi xem toan man hinh)
  const benPhai = boCucRong && !toanMH; // o thong tin ma ben phai (man >= 1280px)
  // Noi dung O THONG TIN MA: dung chung cho o ben phai (boCucRong) va khung ben phai khi xem toan man hinh.
  const noiDungThongTin = (
    <>
      {hienTai && (
        <div>
          <p className="text-lg" style={{ fontFamily: "var(--font-chu)", fontWeight: 800 }}>{ma}</p>
          <p className="text-3xl" style={{ fontFamily: "var(--font-chu)", fontWeight: 800, color: mauDoi }}>{fmt(hienTai.c)}</p>
          {doiPct != null && <p className="text-sm font-bold" style={{ color: mauDoi }}>{pctVN(doiPct, 2)}</p>}
          <dl className="mt-2 grid grid-cols-2 gap-x-3 gap-y-1 text-xs" style={{ fontFamily: "var(--font-chu)" }}>
            {[["Mở", hienTai.o], ["Cao", hienTai.h], ["Thấp", hienTai.l], ["Tham chiếu", truoc]].map(([k, v]) => (
              <div key={k} className="flex justify-between"><dt style={{ color: MUTED }}>{k}</dt><dd style={{ color: TEXT, fontWeight: 600 }}>{v != null ? fmt(v) : "—"}</dd></div>
            ))}
            <div className="flex justify-between col-span-2"><dt style={{ color: MUTED }}>KL</dt><dd style={{ color: TEXT, fontWeight: 600 }}>{chuoiKL(hienTai.v)}</dd></div>
            <div className="flex justify-between col-span-2"><dt style={{ color: MUTED }}>Nến</dt><dd style={{ color: TEXT, fontWeight: 600 }}>{nhanThoiGian(hienTai.t)}</dd></div>
          </dl>
        </div>
      )}
      <DongTienPhienGon ma={ma} />
      {thongTinMa && <ThongTinMaBieuDo ma={ma} du={thongTinMa} />}
      {thongTin && (
        <div className="border-t pt-3" style={{ borderColor: VIEN }}>
          <p className="text-[11px] mb-1.5" style={{ color: MUTED }}>Tín hiệu hệ thống</p>
          <BangThongTinBieuDo tt={thongTin} />
        </div>
      )}
      {conVung && (
        <div className="text-xs border-t pt-3" style={{ borderColor: VIEN, fontFamily: "var(--font-chu)" }}>
          <p className="text-[11px] mb-1.5" style={{ color: MUTED }}>Vùng lệnh</p>
          {daiTuVung(vung).map((d) => (
            <div key={d.nhan} className="flex justify-between py-0.5"><span style={{ color: `rgb(${d.mau})` }}>{d.nhan}</span><b>{d.tu === d.den ? fmt(d.tu) : `${fmt(d.tu)} – ${fmt(d.den)}`}</b></div>
          ))}
        </div>
      )}
    </>
  );
  const cbMa = canhBao.filter((c) => c.ma === ma);
  // Danh sach chi bao cho MENU "Chi bao" (kieu TradingView) va chu thich tren bieu do: moi muc co khoa, nhan, mau, nhom, ma "data-may" (huong dan cua May) va ham bam.
  const bamBat = (k) => () => setBat((b) => ({ ...b, [k]: !b[k] }));
  const dsMenu = [
    ...CONG_TAT.filter((c) => !(noiNgay && c.khoa === "htkc") && !(!noiNgay && (c.khoa === "vwap" || c.khoa === "chiaNgay")) && !(c.khoa === "footprint" && !(noiNgay && ma === "VN30F1M"))).map((c) => ({ khoa: c.khoa, nhan: c.nhan, mau: c.mau, nhom: "Lớp trên biểu đồ giá", may: `chip-${c.khoa}`, bam: c.khoa === "footprint" ? () => setBat((b) => ({ ...b, footprint: !b.footprint, ...(!b.footprint ? { ichimoku: false, canBang: false } : {}) })) : bamBat(c.khoa) })),
    conVung && { khoa: "vung", nhan: "Vùng lệnh", mau: XANH, nhom: "Tín hiệu hệ thống", may: "chip-vung", bam: bamBat("vung") },
    catDuoi && { khoa: "catDuoi", nhan: `Cắt đuổi ${CAT_DUOI_PCT}%`, mau: MAU_CAT_DUOI, nhom: "Tín hiệu hệ thống", may: "chip-catDuoi", bam: bamBat("catDuoi") },
    !noiNgay && sk && sk.b.length > 0 && { khoa: "diemB", nhan: `Điểm B (${sk.b.length})`, mau: "var(--diem-b)", nhom: "Tín hiệu hệ thống", may: "chip-diemB", bam: bamBat("diemB") },
    !noiNgay && sk && sk.batDay.length > 0 && { khoa: "batDay", nhan: `Bắt đáy (${sk.batDay.length})`, mau: "var(--diem-day)", nhom: "Tín hiệu hệ thống", may: "chip-batDay", bam: bamBat("batDay") },
    ...CO_BAN_GIA.map((c) => ({ khoa: c.khoa, nhan: c.nhan, mau: c.mau, nhom: "Lớp trên biểu đồ giá", may: `chip-${c.khoa}`, bam: bamBat(c.khoa) })),
    ...TU_VE.map((c) => ({ khoa: c.khoa, nhan: c.nhan, mau: c.mau, nhom: NHOM_TU_VE, may: `chip-${c.khoa}`, bam: bamBat(c.khoa) })),
    ...CHI_BAO_PHU.map((c) => ({ khoa: c.khoa, nhan: c.nhan, mau: c.mau, nhom: "Chỉ báo phụ (cửa sổ riêng)", may: `chip-${c.khoa}`, bam: bamBat(c.khoa) })),
    ...CO_BAN_PHU.map((c) => ({ khoa: c.khoa, nhan: c.nhan, mau: c.mau, nhom: "Chỉ báo phụ (cửa sổ riêng)", may: `chip-${c.khoa}`, bam: bamBat(c.khoa) })),
    ...[...HOMILY_PHU, ...HOMILY_GIA].map((c) => ({ khoa: c.khoa, nhan: c.nhan, mau: c.mau, nhom: NHOM_HOMILY, may: `chip-${c.khoa}`, bam: bamBat(c.khoa) })),
    ...TV_GIA.map((c) => ({ khoa: c.khoa, nhan: c.nhan, mau: c.mau, nhom: NHOM_TV, may: `chip-${c.khoa}`, bam: bamBat(c.khoa) })),
    { khoa: "mauHinh", nhan: "Mẫu hình giá", mau: "#F6C544", nhom: "Nhận diện tự động", may: "mau-hinh", bam: bamBat("mauHinh") },
    { khoa: "nenNhat", nhan: "Mẫu hình nến", mau: "#38BDF8", nhom: "Nhận diện tự động", may: "mau-hinh-nen", bam: bamBat("nenNhat") },
    { khoa: "phanKy", nhan: CHI_BAO_PK.nhan, mau: CHI_BAO_PK.mau, nhom: "Nhận diện tự động", may: "chip-phanKy", bam: () => setBat((b) => ({ ...b, phanKy: !b.phanKy, rsi: !b.phanKy ? true : b.rsi })) },
  ]
    .filter(Boolean)
    .map((x) => ({ ...x, nhan: nhanDong(x.khoa, caiDat, x.nhan), bat: !!batGoc[x.khoa], an: !!an[x.khoa] }));
  const dsDangBat = dsMenu.filter((x) => x.bat && x.khoa !== "chiaNgay");
  // CHU GIAI TREN BIEU DO (kieu TradingView): lop ve tren cua so gia + chi bao dang tat tam nam o danh sach chinh; chi bao co cua so rieng dang hien thi co chu thich ngay tren cua so do.
  const dsChuGiaiChinh = dsDangBat.filter((x) => !viTriO.some((v) => v.khoa === x.khoa));
  const anHetChiBao = dsDangBat.length > 0 && dsDangBat.every((x) => x.an);
  const caoChuGiai = viTriO.length ? Math.max(48, Math.min(...viTriO.map((v) => v.tren)) - 64) : undefined;
  const nutCG = "items-center justify-center w-6 h-6 rounded shrink-0 cursor-pointer hover:bg-[color:var(--hover-nhe)] hover:text-[color:var(--chu)]";
  const nutPhuCG = `hidden group-hover:inline-flex group-focus-within:inline-flex [@media(hover:none)]:inline-flex ${nutCG}`;
  const dongChuGiai = (x) => (
    <span key={x.khoa} data-chu-giai={x.khoa} className={`group inline-flex items-center gap-1 rounded pl-1.5 h-6 whitespace-nowrap ${congCu ? "pointer-events-none" : "pointer-events-auto"}`} style={{ color: MUTED, background: `color-mix(in srgb, ${NEN_CARD} 80%, transparent)` }}>
      <span className="inline-block w-1.5 h-1.5 rounded-full shrink-0" style={{ background: x.mau, opacity: x.an ? 0.4 : 1 }} />
      <span style={{ opacity: x.an ? 0.5 : 1 }}>{x.nhan}</span>
      {!x.an && giaTriCB[x.khoa]?.length > 0 && (
        <span className="inline-flex items-center gap-1.5 tabular-nums" data-so-chi-bao={x.khoa}>
          {giaTriCB[x.khoa].map((g, i) => (
            <b key={i} style={{ color: g.mau }}>{g.v}</b>
          ))}
        </span>
      )}
      {x.khoa === "mlst" && !x.an && chiBaoPhu?.mlstTT && (
        <b style={{ color: chiBaoPhu.mlstTT.huong === 1 ? MLST_LEN : MLST_XUONG }}>
          {chiBaoPhu.mlstTT.huong === 1 ? "Tăng" : "Giảm"} · biến động {chiBaoPhu.mlstTT.so} ({["", "thấp", "vừa", "cao"][chiBaoPhu.mlstTT.so]})
        </b>
      )}
      {x.khoa === "duPhong" && !x.an && (
        <span className="inline-flex items-center rounded border overflow-hidden" role="group" aria-label="Dự phóng: số nến vẽ tới" style={{ borderColor: VIEN }} data-may="du-phong-so-nen">
          {LUA_CHON_SO_NEN.map((v) => (
            <button key={v} type="button" aria-pressed={v === soDP} title={`Vẽ tới ${v} nến`} onClick={() => v !== soDP && luuCaiDat(datThamSo(caiDat, "duPhong", "so", String(v)))} className="h-5 px-1.5 text-[11px] font-semibold cursor-pointer" style={{ color: v === soDP ? TEXT : MUTED, background: v === soDP ? "color-mix(in srgb, #8B5CF6 35%, transparent)" : "transparent" }}>
              {v}
            </button>
          ))}
        </span>
      )}
      {x.khoa === "autoFib" && !x.an && (
        <span className="inline-flex items-center rounded border overflow-hidden" role="group" aria-label="Auto Fib Extension chọn đỉnh / đáy theo" style={{ borderColor: VIEN }} data-may="auto-fib-song">
          {[
            [SONG_NHO, "Như TradingView: đỉnh / đáy cao, thấp nhất trong 5 nến mỗi bên (Depth 10), bắt cả nhịp nhỏ"],
            [SONG_LON, "Bỏ các nhịp nhỏ hơn 3 lần biên độ trung bình (ATR 10), giống Auto Fib Retracement"],
          ].map(([v, moTa]) => {
            const dangChon = (v === SONG_LON) === songLonFib;
            return (
              <button key={v} type="button" aria-pressed={dangChon} title={`${v}: ${moTa}`} onClick={() => !dangChon && luuCaiDat(datThamSo(caiDat, "autoFib", "song", v))} className="h-5 px-1.5 text-[11px] font-semibold cursor-pointer" style={{ color: dangChon ? TEXT : MUTED, background: dangChon ? "color-mix(in srgb, #14B8A6 28%, transparent)" : "transparent" }}>
                {v}
              </button>
            );
          })}
        </span>
      )}
      <button type="button" data-khong-chup onClick={() => doiAn(x.khoa)} aria-pressed={!x.an} aria-label={x.an ? `Bật lại ${x.nhan}` : `Tắt tạm ${x.nhan}`} title={x.an ? `Bật lại ${x.nhan}` : `Tắt tạm ${x.nhan} (vẫn giữ trong danh sách)`} className={`inline-flex ${nutCG}`} style={{ color: x.an ? "#F59E0B" : TEXT }}>
        {x.an ? <EyeOff size={14} strokeWidth={2} /> : <Eye size={14} strokeWidth={2} />}
      </button>
      {CO_CAI_DAT(x.khoa) && (
        <button type="button" data-khong-chup onClick={() => setMoCaiDat(x.khoa)} aria-label={`Cài đặt ${x.nhan}`} title={`Cài đặt thông số ${x.nhan}`} className={nutPhuCG}>
          <Settings size={13} strokeWidth={2} />
        </button>
      )}
      <button type="button" data-khong-chup onClick={x.bam} aria-label={`Gỡ ${x.nhan}`} title={`Gỡ ${x.nhan} khỏi biểu đồ`} className={nutPhuCG}>
        <X size={13} strokeWidth={2} />
      </button>
    </span>
  );
  const moMenuChiBao = () => {
    const r = nutCBRef.current?.getBoundingClientRect();
    if (r) setViTriCB({ top: r.bottom + 6, left: Math.max(8, Math.min(r.left, window.innerWidth - Math.min(660, window.innerWidth - 16) - 8)) });
    setTimCB("");
    setMoChiBao((v) => !v);
  };
  // viec cho phim tat (usePhimTatTV doc qua ref nen luon thay gia tri moi nhat)
  useEffect(() => {
    viecPhimRef.current = {
      dangHoat: () => toanMH || boCucRong || !!veRef.current?.lopVe?.hoat,
      hoatRo: () => toanMH || !!veRef.current?.lopVe?.hoat,
      congCu: (k) => setCongCuState(k),
      datLai: datLaiNhin,
      canhBao: () => {
        const y = yConTroRef.current;
        if (y == null) return setDatCB(true); // chua tro vao bieu do: chuyen sang che do bam de dat
        themCanhBaoTai(giaTaiY(y));
      },
      log: () => setThangGia((t) => (t === "log" ? "thuong" : "log")),
      phanTram: () => setThangGia((t) => (t === "pct" ? "thuong" : "pct")),
      taiAnh: () => xuatAnhBD("tai"),
      chepAnh: () => xuatAnhBD("chep"),
      cuon: (n) => {
        const ts = veRef.current?.chart.timeScale();
        const r = ts?.getVisibleLogicalRange();
        if (!r) return;
        danhDauTuongTac(tuongTacDenRef);
        ts.setVisibleLogicalRange({ from: r.from + n, to: r.to + n });
      },
      goNhanh: (kieu, dau) => setGoNhanh((g) => ({ kieu, dau, lan: (g?.lan ?? 0) + 1 })),
    };
  });

  const timMenu = timCB.trim().toLowerCase();
  const dsTim = dsMenu.filter((x) => x.nhan.toLowerCase().includes(timMenu));
  const thuTuDau = (x) => (MENU_DAU.includes(x.khoa) ? MENU_DAU.indexOf(x.khoa) : MENU_DAU.length);
  const cotHeThong = dsTim.filter((x) => !MENU_CO_BAN.includes(x.khoa) && !MENU_THEM.includes(x.khoa)).sort((a, b) => thuTuDau(a) - thuTuDau(b));
  const cotCoBan = dsTim.filter((x) => MENU_CO_BAN.includes(x.khoa));
  const dsThem = dsTim.filter((x) => MENU_THEM.includes(x.khoa));
  const moThem = !!timMenu || (nhomDong.them ?? dsThem.some((x) => x.bat));
  const dongMenu = (x, i, ds) => (
    <div key={x.khoa} className="flex items-center gap-1 min-h-9 rounded-lg pr-2 hover:bg-[color:var(--hover-nhe)]" style={i > 0 && ds[i - 1].nhom !== x.nhom ? { borderTop: `1px solid ${VIEN}`, borderRadius: 0 } : undefined}>
      <span className="w-6 shrink-0 flex justify-center">
        {x.bat && CO_CAI_DAT(x.khoa) && (
          <button type="button" onClick={() => { setMoChiBao(false); setMoCaiDat(x.khoa); }} aria-label={`Cài đặt ${x.nhan}`} title={`Cài đặt ${x.nhan}`} className="w-6 h-6 rounded inline-flex items-center justify-center cursor-pointer hover:bg-[color:var(--hover-nhe)]" style={{ color: MUTED }}>
            <SlidersHorizontal size={13} strokeWidth={2} />
          </button>
        )}
      </span>
      <button type="button" data-may={x.may} onClick={x.bam} role="switch" aria-checked={x.bat} className="flex-1 min-w-0 min-h-9 py-1 flex items-center gap-2.5 text-left cursor-pointer">
        <span aria-hidden="true" className="w-3 h-[3px] rounded-full shrink-0" style={{ background: x.mau, opacity: x.bat ? 1 : 0.6 }} />
        <span className="flex-1 min-w-0 text-[13px] leading-tight" style={{ color: x.bat ? TEXT : "var(--chu)", fontWeight: x.bat ? 600 : 500 }}>{x.nhan}</span>
        <span aria-hidden="true" className="relative w-8 h-[18px] rounded-full shrink-0 transition-colors" style={{ background: x.bat ? PRIMARY : "var(--hover-nhe)", boxShadow: x.bat ? "none" : `inset 0 0 0 1px ${VIEN}` }}>
          <span className="absolute top-[3px] w-3 h-3 rounded-full transition-[left]" style={{ left: x.bat ? 17 : 3, background: x.bat ? "#fff" : "var(--mo)" }} />
        </span>
      </button>
    </div>
  );
  const cotMenu = (ten, ds) =>
    ds.length > 0 && (
      <section className="min-w-0" aria-label={ten}>
        <h3 className="pl-7 pb-1 text-[12px] font-semibold" style={{ color: MUTED }}>{ten}</h3>
        {ds.map(dongMenu)}
      </section>
    );
  const hienVe = toanMH || moVe || congCu != null;

  return (
    <div ref={rootRef} className={toanMH ? "fixed inset-0 z-[300] flex flex-col overflow-hidden" : "rounded-2xl border overflow-hidden"} style={{ borderColor: VIEN, background: NEN_CARD }}>
      <div className="flex items-center gap-0.5 px-2 py-1 border-b overflow-x-auto flex-nowrap [&>*]:shrink-0 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden" style={{ borderColor: VIEN }}>
        {toanMH && (
          <>
            <OChonMaPhongTo ma={ma} />
            <span className="text-sm font-bold px-1.5" style={{ color: TEXT, fontFamily: "var(--font-chu)" }} title={tenMa ?? undefined}>{ma}</span>
            <span className="w-px h-5 mx-1.5" style={{ background: VIEN }} aria-hidden="true" />
          </>
        )}
        <div className="flex items-center" role="tablist" aria-label="Khung thời gian">
          {KHUNG_NHANH.map((k) => {
            const dang = khungTG === k.khoa;
            return (
              <button key={k.khoa} type="button" role="tab" aria-selected={dang} onClick={() => setKhungTG(k.khoa)} title={k.ten} className="h-8 px-1.5 xl:px-2.5 rounded-md text-[13px] cursor-pointer hover:bg-[color:var(--hover-nhe)]" style={{ background: dang ? "rgba(108,92,231,0.22)" : undefined, color: dang ? TEXT : MUTED, fontWeight: dang ? 700 : 500, fontFamily: "'Open Sans', sans-serif" }}>
                {k.nhan}
              </button>
            );
          })}
        </div>
        <span className="w-px h-5 mx-1.5" style={{ background: VIEN }} aria-hidden="true" />
        <ChonLoaiNen loai={loaiNen} doi={doiLoaiNen} khoa={coFootprint} />
        <button ref={nutCBRef} type="button" onClick={moMenuChiBao} aria-expanded={moChiBao} aria-haspopup="dialog" data-may="chip-menu" title="Chỉ báo và lớp hiển thị" className="h-8 px-2.5 rounded-md text-[13px] cursor-pointer inline-flex items-center gap-1.5 hover:bg-[color:var(--hover-nhe)]" style={{ background: moChiBao ? "rgba(108,92,231,0.22)" : undefined, color: moChiBao ? TEXT : "var(--chu)", fontWeight: 500, fontFamily: "'Open Sans', sans-serif" }}>
          <Activity size={16} strokeWidth={2} />
          Chỉ báo
          <span className="text-[11px] min-w-[18px] h-[18px] px-1 rounded-full inline-flex items-center justify-center" style={{ background: "rgba(108,92,231,0.28)", color: TEXT }}>{dsDangBat.length}</span>
        </button>
        <button type="button" onClick={() => setMoSoSanh((v) => !v)} aria-expanded={moSoSanh} data-may="so-sanh" title="So sánh với mã khác / chỉ số (tối đa 4) - các đường quy về cùng điểm xuất phát ở nến đầu khung nhìn" className="h-8 px-2.5 rounded-md text-[13px] cursor-pointer inline-flex items-center gap-1.5 hover:bg-[color:var(--hover-nhe)]" style={{ background: moSoSanh || ssMa.length ? "rgba(108,92,231,0.22)" : undefined, color: "var(--chu)", fontWeight: 500, fontFamily: "'Open Sans', sans-serif" }}>
          <Layers size={16} strokeWidth={2} />
          <span className="hidden xl:inline">So sánh</span>
        </button>
        <button type="button" onClick={() => (datCB ? setDatCB(false) : setMoCB((v) => !v))} aria-expanded={moCB} data-may="canh-bao-gia" title="Cảnh báo giá: đặt đường giá trên biểu đồ (kéo để đổi), giá chạm thì báo" className="h-8 px-2.5 rounded-md text-[13px] cursor-pointer inline-flex items-center gap-1.5 hover:bg-[color:var(--hover-nhe)]" style={{ background: moCB || datCB ? "rgba(108,92,231,0.22)" : undefined, color: "var(--chu)", fontWeight: 500, fontFamily: "'Open Sans', sans-serif" }}>
          <Bell size={16} strokeWidth={2} />
          <span className="hidden xl:inline">Cảnh báo</span>
          {cbMa.some((c) => !c.daBao) && <span className="text-[11px] min-w-[18px] h-[18px] px-1 rounded-full inline-flex items-center justify-center" style={{ background: "rgba(245,158,11,0.3)", color: TEXT }}>{cbMa.filter((c) => !c.daBao).length}</span>}
        </button>
        <button type="button" onClick={() => (tuaHien ? setTua(null) : setChonTua((v) => !v))} aria-pressed={!!tuaHien || chonTua} data-may="tua-lai" title="Tua lại nến (replay): bấm chọn 1 nến trong quá khứ rồi phát từng nến để tập đọc biểu đồ" className="h-8 px-2.5 rounded-md text-[13px] cursor-pointer inline-flex items-center gap-1.5 hover:bg-[color:var(--hover-nhe)]" style={{ background: tuaHien || chonTua ? "rgba(108,92,231,0.22)" : undefined, color: "var(--chu)", fontWeight: 500, fontFamily: "'Open Sans', sans-serif" }}>
          <History size={16} strokeWidth={2} />
          <span className="hidden xl:inline">{tuaHien ? "Thoát tua lại" : "Tua lại"}</span>
        </button>
        {moSoSanh && ssMa.length < 4 && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const m = oSoSanh.trim().toUpperCase();
              if (/^[A-Z0-9]{2,12}$/.test(m) && m !== ma && !ssMa.includes(m)) setSsMa((d) => [...d, m].slice(0, 4));
              setOSoSanh("");
              setMoSoSanh(false);
            }}
            className="inline-flex items-center gap-1"
          >
            <input autoFocus value={oSoSanh} onChange={(e) => setOSoSanh(e.target.value)} placeholder="Mã / VNINDEX…" aria-label="Mã cần so sánh" className="h-8 w-28 rounded-md px-2 text-[12px] uppercase" style={{ background: NEN_CARD, color: TEXT, border: `1px solid ${VIEN}`, fontFamily: "'Open Sans', sans-serif" }} />
            {["VNINDEX", "VN30"].filter((m) => m !== ma && !ssMa.includes(m)).map((m) => (
              <button key={m} type="button" onClick={() => { setSsMa((d) => [...d, m].slice(0, 4)); setMoSoSanh(false); }} className="h-8 px-2 rounded-md text-[11px] cursor-pointer hover:bg-[color:var(--hover-nhe)]" style={{ color: MUTED, border: `1px solid ${VIEN}` }}>
                + {m}
              </button>
            ))}
          </form>
        )}
        {!toanMH && !boCucRong && (
          <button type="button" onClick={() => setMoVe((v) => !v)} aria-expanded={moVe || congCu != null} className="md:hidden h-8 px-2.5 rounded-md text-[13px] cursor-pointer inline-flex items-center gap-1.5" style={{ background: moVe || congCu != null ? "rgba(108,92,231,0.22)" : undefined, color: moVe || congCu != null ? TEXT : "var(--chu)", fontWeight: 500, fontFamily: "'Open Sans', sans-serif" }}>
            <PenLine size={15} strokeWidth={2} /> Công cụ vẽ
          </button>
        )}
        {!toanMH && boCucRong && (
          <button type="button" onClick={() => setMoVe((v) => !v)} aria-expanded={moVe || congCu != null} className="md:hidden h-8 px-2.5 rounded-md text-[13px] cursor-pointer inline-flex items-center gap-1.5" style={{ background: moVe || congCu != null ? "rgba(108,92,231,0.22)" : undefined, color: moVe || congCu != null ? TEXT : "var(--chu)", fontWeight: 500, fontFamily: "'Open Sans', sans-serif" }}>
            <PenLine size={15} strokeWidth={2} /> Công cụ vẽ
          </button>
        )}
        {/* 02/12/2026 (Hieu: "nut phong to de ra do thi cho ve"): o trang ma (khong co thanh ve ben trai) tren may tinh chi co nut phong to nam tit ben phai va hay bi khuat -> them nut "Vẽ" ngay tren thanh cong cu: bam la mo toan man hinh co du cong cu ve. */}
        {!toanMH && !veDoc && (
          <button type="button" onClick={() => setToanMH(true)} data-may="toan-man-hinh" title="Vẽ trên biểu đồ: mở toàn màn hình có đủ công cụ vẽ (Esc để thu nhỏ)" className="hidden md:inline-flex h-8 px-2.5 rounded-md text-[13px] cursor-pointer items-center gap-1.5 hover:bg-[color:var(--hover-nhe)]" style={{ color: "var(--chu)", fontWeight: 500, fontFamily: "'Open Sans', sans-serif" }}>
            <PenLine size={15} strokeWidth={2} /> Vẽ
          </button>
        )}
        {veDoc && (
          <div className="hidden md:flex items-center ml-0.5">
            <span className="w-px h-5 mx-1.5" style={{ background: VIEN }} aria-hidden="true" />
            <NutDoc disabled={!lichSuVe.coHoanTac} onClick={() => veRef.current?.lopVe.hoanTac()} title="Hoàn tác (Ctrl+Z)">
              <Undo2 size={17} strokeWidth={2} />
            </NutDoc>
            <NutDoc disabled={!lichSuVe.coLamLai} onClick={() => veRef.current?.lopVe.lamLai()} title="Làm lại (Ctrl+Y)">
              <Redo2 size={17} strokeWidth={2} />
            </NutDoc>
          </div>
        )}
        <div className="flex items-center gap-0.5 ml-auto">
          <button type="button" onClick={() => setToanMH((v) => !v)} aria-pressed={toanMH} data-may="toan-man-hinh" title={toanMH ? "Thu nhỏ (Esc)" : "Xem biểu đồ toàn màn hình"} aria-label={toanMH ? "Thu nhỏ" : "Toàn màn hình"} className="w-9 h-8 rounded-md cursor-pointer inline-flex items-center justify-center hover:bg-[color:var(--hover-nhe)]" style={{ background: toanMH ? "rgba(108,92,231,0.22)" : undefined, color: toanMH ? TEXT : "var(--chu)" }}>
            {toanMH ? <Minimize2 size={17} strokeWidth={2} /> : <Maximize2 size={17} strokeWidth={2} />}
          </button>
          <NutChupAnh onTai={() => xuatAnhBD("tai")} onChep={() => xuatAnhBD("chep")} onChiaSe={() => xuatAnhBD("chiaSe")} />
        </div>
      </div>
      {moChiBao && createPortal(
        <div ref={popCBRef} className="fixed z-[400] w-[660px] max-w-[calc(100vw-16px)] rounded-2xl border shadow-2xl flex flex-col" style={{ top: viTriCB.top, left: viTriCB.left, background: NEN_CARD, borderColor: VIEN, maxHeight: `min(76vh, 640px, calc(100vh - ${viTriCB.top + 8}px))`, fontFamily: "'Open Sans', sans-serif" }} role="dialog" aria-label="Chỉ báo">
          <div className="flex items-center justify-between gap-3 px-4 pt-3 pb-2">
            <h2 className="text-[16px] font-bold" style={{ color: TEXT }}>Chỉ báo</h2>
            <input value={timCB} onChange={(e) => setTimCB(e.target.value)} placeholder="Tìm chỉ báo…" autoFocus aria-label="Tìm chỉ báo" className="w-44 sm:w-52 h-8 px-3 rounded-lg text-[13px] outline-none" style={{ background: "var(--hover-nhe)", color: "var(--chu)", border: `1px solid ${VIEN}` }} />
          </div>
          <div className="overflow-y-auto px-2 pb-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-3 items-start">
              {cotMenu("Của CloudStock", cotHeThong)}
              {cotMenu("Cơ bản", cotCoBan)}
            </div>
            {dsThem.length > 0 && (
              <div className="mt-2 border-t pt-1" style={{ borderColor: VIEN }}>
                <button type="button" onClick={() => setNhomDong((c) => ({ ...c, them: !moThem }))} aria-expanded={moThem} className="w-full flex items-center gap-1 h-8 pl-1 rounded-lg text-[12px] font-semibold cursor-pointer text-left hover:bg-[color:var(--hover-nhe)]" style={{ color: MUTED }}>
                  <ChevronDown size={14} strokeWidth={2.5} style={{ transform: moThem ? undefined : "rotate(-90deg)", transition: "transform .15s" }} />
                  Tham khảo thêm, chưa thấy lợi thế ({dsThem.length})
                </button>
                {moThem && <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 items-start">{[0, 1].map((k) => <div key={k} className="min-w-0">{dsThem.filter((_, i) => (i < Math.ceil(dsThem.length / 2)) === (k === 0)).map((x) => dongMenu(x, 0, []))}</div>)}</div>}
              </div>
            )}
          </div>
        </div>,
        document.body
      )}

      {bat.nenNhat && (
        <div className="px-3 py-2 border-b" style={{ borderColor: VIEN }} data-may="mau-hinh-nen" aria-label="Mẫu hình nến Nhật">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px]" style={{ fontFamily: "'Open Sans', sans-serif", color: MUTED }}>
            <span style={{ color: TEXT, fontWeight: 600 }}>Mẫu hình nến ({dsNenNhat.length} trên 120 nến gần nhất)</span>
            <span style={{ color: XANH }}>▲ đảo chiều tăng</span>
            <span style={{ color: DO }}>▼ đảo chiều giảm</span>
            {dsNenNhat.slice(-6).reverse().map((m) => {
              const tk = THONG_KE_MAU_HINH_NEN[m.khoa];
              return (
                <span key={`${m.khoa}-${m.i}`} style={{ color: m.huong > 0 ? XANH : m.huong < 0 ? DO : MUTED }} title={tk ? `Lịch sử: sau 10 phiên lãi TB ${tk.r10.toFixed(1).replace(".", ",")}% theo hướng mẫu hình (cơ sở ${tk.cs10.toFixed(1).replace(".", ",")}%, ${tk.n} lần)` : undefined}>
                  {nhanThoiGian(m.t)} {m.ten}
                </span>
              );
            })}
          </div>
          <p className="text-[11px] mt-1" style={{ color: MUTED, fontFamily: "'Open Sans', sans-serif" }}>
            Mẫu hình đảo chiều chỉ tính sau nhịp giảm (tăng) hoặc nhịp tăng (giảm). Thống kê 11 năm trên ~390 mã: hầu hết mẫu hình nến <b>không hơn</b> việc mua / bán ngẫu nhiên (chỉ &quot;Búa ngược&quot; và &quot;Ba chàng lính&quot; nhỉnh hơn) — dùng để xác nhận cùng các tín hiệu khác, không phải tín hiệu mua bán riêng.
          </p>
        </div>
      )}

      {bat.mauHinh && (() => {
        const donVi = khungTG === "W" ? "tuần" : khungTG === "MO" ? "tháng" : noiNgay ? "nến" : "phiên";
        const tenKhung = khungTG === "W" ? "khung tuần" : khungTG === "MO" ? "khung tháng" : noiNgay ? `khung ${KHUNG_CHON.find((k) => k.khoa === khungTG).nhan.toLowerCase()}` : "khung ngày";
        const ds = dsMauHinh.map((m, k) => ({ m, k }));
        const nhom = [
          ["Đang vẽ trên chart", ds.filter((x) => x.k === idxMH)],
          ["Hiện tại", ds.filter((x) => x.k !== idxMH && ["cho_pha_vo", "dang_chay"].includes(x.m.kq?.ketQua))],
          ["Trước đó", ds.filter((x) => x.k !== idxMH && ["dat", "that_bai", "het_han"].includes(x.m.kq?.ketQua))],
        ];
        const m = mauHinhVe, kq = m?.kq ?? {};
        const ngayDu = (t) => nhanThoiGian(t);
        return (
          <div className="px-3 py-2 border-b" style={{ borderColor: VIEN, fontFamily: "'Open Sans', sans-serif" }} data-may="mau-hinh" aria-label="Nhận diện mẫu hình giá">
            <div className="flex items-center justify-between gap-2 mb-1.5">
              <span className="text-xs font-semibold" style={{ color: TEXT }}>
                Mẫu hình giá{" "}
                <span className="font-normal" style={{ color: MUTED }}>
                  · {tenKhung} · bấm thẻ để vẽ lên chart
                </span>
              </span>
              {m && (
                <button type="button" onClick={() => setChonMH({ khoa, idx: -1 })} className="shrink-0 text-[11px] px-2 py-0.5 rounded-md cursor-pointer" style={{ border: `1px solid ${VIEN}`, color: MUTED }}>
                  Ẩn khỏi chart
                </button>
              )}
            </div>
            {dsMauHinh.length === 0 && <p className="text-xs" style={{ color: MUTED }}>{dangTai ? "Đang tải…" : "Không thấy mẫu hình nào trong dữ liệu này."}</p>}
            <div className="flex gap-3 overflow-x-auto pb-1.5 [scrollbar-width:thin]">
              {nhom
                .filter(([, ds2]) => ds2.length)
                .map(([ten, ds2], q) => (
                  <div key={ten} className="flex-none" style={q ? { borderLeft: `1px solid ${VIEN}`, paddingLeft: 12 } : undefined}>
                    <div className="text-[11px] mb-1" style={{ color: MUTED }}>
                      {ten} <span style={{ opacity: 0.7 }}>({ds2.length})</span>
                    </div>
                    <div className="flex gap-2">
                      {ds2.map(({ m: mh, k }) => (
                        <TheMauHinh key={`${mh.khoa}|${mh.trangThai ?? "xong"}|${mh.i}`} nen={nen} m={mh} chon={k === idxMH} donVi={donVi} onClick={() => setChonMH({ khoa, idx: k === idxMH ? -1 : k })} />
                      ))}
                    </div>
                  </div>
                ))}
            </div>
            {m && m.trangThai === "dang_hinh_thanh" && (
              <div className="mt-1 text-xs leading-relaxed" style={{ color: MUTED }}>
                <span style={{ color: TEXT, fontWeight: 600 }}>{m.ten} — đang hình thành, chưa phá vỡ.</span> {m.ghiChu}. Giá hiện tại {soVN(m.gia, 2, true)}.{" "}
                {m.kichBan.map((k) => (
                  <span key={k.huong} className="mr-2">
                    Nếu phá vỡ <span style={{ color: k.huong > 0 ? XANH : DO }}>{k.huong > 0 ? "lên" : "xuống"}</span> (đóng cửa {k.huong > 0 ? "trên" : "dưới"} {soVN(k.mucPhaVo, 2, true)}): mục tiêu <span style={{ color: XANH }}>{soVN(k.mucTieu, 2, true)}</span>, mức vô hiệu{" "}
                    <span style={{ color: DO }}>{soVN(k.catLo, 2, true)}</span>.
                  </span>
                ))}
                <br />
                Thống kê lịch sử (khung ngày, 390 mã): mẫu hình đang hình thành chỉ phá vỡ đúng hướng trong 20 phiên tiếp theo khoảng 40–50% trường hợp, và khoảng 30–55% chạm mức vô hiệu trước (gần ngang tung đồng xu). Chưa phá vỡ thì chưa phải tín hiệu. Chỉ để tham khảo, không phải khuyến nghị mua bán.{noiNgay ? " Thống kê trên là của khung ngày; khung nhỏ chưa được kiểm chứng và nhiễu hơn." : ""}
              </div>
            )}
            {m && m.trangThai !== "dang_hinh_thanh" && (
              <div className="mt-1 text-xs leading-relaxed" style={{ color: MUTED }}>
                <span style={{ color: TEXT, fontWeight: 600 }}>{m.ten}</span> — phá vỡ {ngayDu(m.t)} tại {soVN(m.gia, 2, true)}; mục tiêu đo từ mẫu hình <span style={{ color: XANH }}>{soVN(m.mucTieu, 2, true)}</span>, mức vô hiệu (cắt lỗ theo mẫu hình){" "}
                <span style={{ color: DO }}>{soVN(m.catLo, 2, true)}</span> (lãi/lỗ tiềm năng {(((m.huong > 0 ? m.mucTieu - m.gia : m.gia - m.mucTieu) / Math.abs(m.gia - m.catLo)) || 0).toFixed(1).replace(".", ",")}R).{" "}
                <span style={{ color: TEXT }}>
                  {kq.ketQua === "dat"
                    ? `Kết quả: đạt mục tiêu ${ngayDu(kq.tKQ)}, sau ${kq.soNenKQ} ${donVi}.`
                    : kq.ketQua === "that_bai"
                      ? `Kết quả: chạm mức vô hiệu ${ngayDu(kq.tKQ)} (sau ${kq.soNenKQ} ${donVi}) trước khi tới mục tiêu.`
                      : kq.ketQua === "het_han"
                        ? `Kết quả: hết ${soNenKQ} ${donVi} chưa chạm mục tiêu lẫn mức vô hiệu.`
                        : `Đang chạy: ${kq.soNenKQ} ${donVi} sau phá vỡ${kq.tienDo != null ? `, giá đóng cửa đã đi ${Math.max(0, kq.tienDo)}% quãng tới mục tiêu` : ""}.`}
                </span>{" "}
                {(() => {
                  const tk = THONG_KE_MAU_HINH[m.khoa];
                  return tk ? (
                    <>
                      Thống kê lịch sử (390 mã, 11 năm, khung ngày): chạm mục tiêu trước mức vô hiệu {String(tk.tc).replace(".", ",")}% (đường ngẫu nhiên {String(tk.nn).replace(".", ",")}%)
                      {tk.r10 != null ? <>; sau 10 phiên giá {m.huong > 0 ? "tăng" : "giảm"} TB {String(tk.r10).replace(".", ",")}% (thị trường chung +0,7%)</> : null}.{" "}
                    </>
                  ) : null;
                })()}
                Chỉ để tham khảo, không phải khuyến nghị mua bán.
              </div>
            )}
          </div>
        );
      })()}

      {hienVe && (
        <>
        {/* THANH CONG CU KE VE: chon cong cu roi bam / bam hai lan len bieu do; bam vao hinh de chon, keo diem dau mut de sua, Delete de xoa; Esc huy. */}
        <div className={`flex items-center gap-x-1.5 gap-y-1.5 px-3 py-2 border-b ${toanMH ? "shrink-0 overflow-x-auto flex-nowrap [&>*]:shrink-0" : "flex-wrap max-sm:flex-nowrap max-sm:overflow-x-auto max-sm:[&>*]:shrink-0 max-sm:[scrollbar-width:none]"}${veDoc ? " md:hidden" : ""}`} style={{ borderColor: VIEN }} data-may="cong-cu-ve">
          <span className="text-[11px] mr-1 hidden sm:inline" style={{ color: MUTED, fontFamily: "'Open Sans', sans-serif" }}>
            Công cụ vẽ
          </span>
          <button
            type="button"
            onClick={() => setCongCuState(null)}
            aria-pressed={congCu === null}
            title="Con trỏ: kéo, thu phóng biểu đồ; bấm vào hình vẽ để chọn"
            className="px-2.5 py-1 rounded-md text-xs cursor-pointer flex items-center gap-1.5"
            style={{ background: congCu === null ? "rgba(108,92,231,0.18)" : "transparent", border: `1px solid ${congCu === null ? PRIMARY : VIEN}`, color: congCu === null ? TEXT : MUTED, fontFamily: "'Open Sans', sans-serif" }}
          >
            <MousePointer2 size={13} strokeWidth={2} />
            Con trỏ
          </button>
          {CONG_CU_VE_GOC.map(({ khoa: k, nhan, Icon, goiY }) => (
            <button
              key={k}
              type="button"
              onClick={() => setCongCuState((c) => (c === k ? null : k))}
              aria-pressed={congCu === k}
              title={`${nhan}: ${goiY || "bấm 2 lần (hoặc bấm - kéo - thả) lên biểu đồ để vẽ"}`}
              className="px-2.5 py-1 rounded-md text-xs cursor-pointer flex items-center gap-1.5"
              style={{ background: congCu === k ? "rgba(108,92,231,0.18)" : "transparent", border: `1px solid ${congCu === k ? PRIMARY : VIEN}`, color: congCu === k ? TEXT : MUTED, fontFamily: "'Open Sans', sans-serif" }}
            >
              {Icon ? <Icon size={13} strokeWidth={2} /> : <span className="text-[11px] font-bold leading-none">Fib</span>}
              {nhan}
            </button>
          ))}
          <span className="w-px h-4 mx-1" style={{ background: VIEN }} aria-hidden="true" />
          <div className="flex items-center gap-1" aria-label="Màu nét vẽ">
            {MAU_VE.map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setMauVe(m)}
                aria-label={`Màu ${m}`}
                aria-pressed={mauVe === m}
                className="w-4 h-4 rounded-full cursor-pointer"
                style={{ background: m, outline: mauVe === m ? `2px solid ${TEXT}` : "none", outlineOffset: 1 }}
              />
            ))}
          </div>
          <button
            type="button"
            onClick={() => setGiuCongCu((v) => !v)}
            aria-pressed={giuCongCu}
            title="Giữ công cụ: vẽ xong vẫn giữ công cụ đang chọn để vẽ tiếp (Esc để thoát)"
            className="px-2.5 py-1 rounded-md text-xs cursor-pointer flex items-center gap-1.5"
            style={{ background: giuCongCu ? "rgba(108,92,231,0.18)" : "transparent", border: `1px solid ${giuCongCu ? PRIMARY : VIEN}`, color: giuCongCu ? TEXT : MUTED, fontFamily: "'Open Sans', sans-serif" }}
          >
            {giuCongCu ? <Lock size={13} strokeWidth={2} /> : <LockOpen size={13} strokeWidth={2} />}
            Giữ công cụ
          </button>
          <button
            type="button"
            onClick={() => setHitGia((v) => !v)}
            aria-pressed={hitGia}
            title="Hít giá: điểm vẽ tự bám vào Mở / Cao / Thấp / Đóng của nến gần nhất"
            className="px-2.5 py-1 rounded-md text-xs cursor-pointer flex items-center gap-1.5"
            style={{ background: hitGia ? "rgba(108,92,231,0.18)" : "transparent", border: `1px solid ${hitGia ? PRIMARY : VIEN}`, color: hitGia ? TEXT : MUTED, fontFamily: "'Open Sans', sans-serif" }}
          >
            <Magnet size={13} strokeWidth={2} />
            Hít giá
          </button>
          <button
            type="button"
            disabled={!lichSuVe.coHoanTac}
            onClick={() => veRef.current?.lopVe.hoanTac()}
            title="Hoàn tác (Ctrl+Z)"
            className="px-2.5 py-1 rounded-md text-xs flex items-center gap-1.5"
            style={{ border: `1px solid ${VIEN}`, color: MUTED, opacity: lichSuVe.coHoanTac ? 1 : 0.45, cursor: lichSuVe.coHoanTac ? "pointer" : "default", fontFamily: "'Open Sans', sans-serif" }}
          >
            <Undo2 size={13} strokeWidth={2} />
            Hoàn tác
          </button>
          <button
            type="button"
            disabled={!lichSuVe.coLamLai}
            onClick={() => veRef.current?.lopVe.lamLai()}
            title="Làm lại (Ctrl+Y hoặc Ctrl+Shift+Z)"
            className="px-2.5 py-1 rounded-md text-xs flex items-center gap-1.5"
            style={{ border: `1px solid ${VIEN}`, color: MUTED, opacity: lichSuVe.coLamLai ? 1 : 0.45, cursor: lichSuVe.coLamLai ? "pointer" : "default", fontFamily: "'Open Sans', sans-serif" }}
          >
            <Redo2 size={13} strokeWidth={2} />
            Làm lại
          </button>
          <button
            type="button"
            onClick={doiVeMoiKhung}
            aria-pressed={veMoiKhung}
            title={veMoiKhung ? "Hình vẽ mới đang hiện ở mọi khung thời gian. Bấm để hình mới chỉ hiện ở khung đang vẽ" : "Hình vẽ mới chỉ hiện ở khung đang vẽ. Bấm để hình mới hiện ở mọi khung thời gian"}
            className="px-2.5 py-1 rounded-md text-xs flex items-center gap-1.5 cursor-pointer"
            style={{ border: `1px solid ${VIEN}`, color: veMoiKhung ? TEXT : MUTED, background: veMoiKhung ? "rgba(108,92,231,0.18)" : undefined, fontFamily: "'Open Sans', sans-serif" }}
          >
            <Layers size={13} strokeWidth={2} />
            Hình mới: {veMoiKhung ? "mọi khung" : "khung này"}
          </button>
          <button
            type="button"
            disabled={!chonVe}
            onClick={doiKhungHinhChon}
            title="Hình đang chọn: chỉ hiện ở khung này hoặc hiện ở mọi khung"
            className="px-2.5 py-1 rounded-md text-xs flex items-center gap-1.5"
            style={{ border: `1px solid ${VIEN}`, color: chonVe ? TEXT : MUTED, opacity: chonVe ? 1 : 0.45, cursor: chonVe ? "pointer" : "default", fontFamily: "'Open Sans', sans-serif" }}
          >
            <Frame size={13} strokeWidth={2} />
            {chonVe && chonVeMoiKhung ? "Chỉ hiện khung này" : "Hiện mọi khung"}
          </button>
          <button
            type="button"
            disabled={!chonVe}
            onClick={() => veRef.current?.lopVe.xoaChon()}
            title="Xóa hình đang chọn (phím Delete)"
            className="px-2.5 py-1 rounded-md text-xs flex items-center gap-1.5"
            style={{ border: `1px solid ${VIEN}`, color: chonVe ? DO : MUTED, opacity: chonVe ? 1 : 0.45, cursor: chonVe ? "pointer" : "default", fontFamily: "'Open Sans', sans-serif" }}
          >
            <Trash2 size={13} strokeWidth={2} />
            Xóa hình
          </button>
          <button
            type="button"
            disabled={soHinhVe === 0}
            onClick={() => {
              if (soHinhVe > 0 && window.confirm(`Xóa tất cả ${soHinhVe} hình vẽ đang hiện của ${ma} ở khung này?`)) veRef.current?.lopVe.xoaHet();
            }}
            title="Xóa tất cả hình vẽ của mã này"
            className="px-2.5 py-1 rounded-md text-xs flex items-center gap-1.5"
            style={{ border: `1px solid ${VIEN}`, color: MUTED, opacity: soHinhVe > 0 ? 1 : 0.45, cursor: soHinhVe > 0 ? "pointer" : "default", fontFamily: "'Open Sans', sans-serif" }}
          >
            <PenLine size={13} strokeWidth={2} />
            Xóa hết{soHinhVe > 0 ? ` (${soHinhVe})` : ""}
          </button>
        </div>

        {/* Dong goi y luon hien, cao co dinh: neu chi hien khi chon cong cu thi bieu do bi day xuong, lech vi tri con tro */}
        <div className={`px-3 h-7 flex items-center text-[11px] border-b truncate${veDoc ? " md:hidden" : ""}`} style={{ borderColor: VIEN, color: congCu ? TEXT : MUTED, fontFamily: "'Open Sans', sans-serif" }}>
          {congCu ? (
            <span>
              {congCu === "gapKhuc" ? (
                <>Đường dẫn: bấm <b>chuột trái</b> để thêm từng đoạn, <b>chuột phải</b> (hoặc bấm đúp / Enter) để kết thúc. </>
              ) : congCu === "frvp" ? (
                <>Volume Profile vùng chọn: bấm nến <b>bắt đầu</b> rồi bấm nến <b>kết thúc</b> (hoặc bấm - kéo - thả). </>
              ) : (
                <>Đang vẽ: bấm 2 lần hoặc bấm - kéo - thả. </>
              )}
              Giữ <b>Space</b> để kéo biểu đồ, <b>Esc</b> để thoát.
            </span>
          ) : (
            <span>
              Chọn công cụ để vẽ. Bấm vào hình để chọn (chuột phải cũng được), kéo để di chuyển; <b>Ctrl+Z</b> hoàn tác, <b>Delete</b> xóa.
            </span>
          )}
        </div>
        </>
      )}
      {thongTin && !toanMH && (
        <div className={`${boCucRong ? "xl:hidden" : "min-[1340px]:hidden"} px-3 py-2 border-b`} style={{ borderColor: VIEN }}>
          <BangThongTinBieuDo tt={thongTin} />
        </div>
      )}
      {/* tieu de so do Wyckoff: nam TREN bieu do de khong de len nhan o bat ky co man hinh nao */}
      {soDo && !(khungTG === "W" && tongThe) && (
        <div className="px-3 py-1.5 border-b text-center text-balance" style={{ borderColor: VIEN, fontFamily: "'Open Sans', sans-serif" }}>
          <div className="text-[13.5px] font-bold leading-snug" style={{ color: TEXT }}>{soDo.tieuDe[0]}</div>
          <div className="text-[11.5px]" style={{ color: MUTED }}>{soDo.tieuDe[1]}</div>
        </div>
      )}
      <div className={toanMH ? "flex flex-1 min-h-0" : chieuNgang ? "flex" : ""}>
      {veDoc && (
        <ThanhVeTrai
          congCu={congCu}
          chonCongCu={(k) => setCongCuState((c) => (k === null ? null : c === k ? null : k))}
          giuCongCu={giuCongCu}
          setGiuCongCu={setGiuCongCu}
          hitGia={hitGia}
          setHitGia={setHitGia}
          chonVe={chonVe}
          xoaChon={() => veRef.current?.lopVe.xoaChon()}
          soHinhVe={soHinhVe}
          xoaHet={() => {
            if (soHinhVe > 0 && window.confirm(`Xóa tất cả ${soHinhVe} hình vẽ đang hiện của ${ma} ở khung này?`)) veRef.current?.lopVe.xoaHet();
          }}
          mauVe={mauVe}
          setMauVe={setMauVe}
          cao={toanMH ? undefined : chieuCaoTong}
          anHet={anHet}
          setAnHet={setAnHet}
          khoaHet={khoaHet}
          setKhoaHet={setKhoaHet}
          veMoiKhung={veMoiKhung}
          doiVeMoiKhung={doiVeMoiKhung}
          chonVeMoiKhung={chonVeMoiKhung}
          doiKhungHinhChon={doiKhungHinhChon}
        />
      )}
      <div ref={khuChupRef} onContextMenu={moMenuPhai} className={toanMH || chieuNgang ? "relative flex-1 min-w-0" : "relative"} style={toanMH ? undefined : { height: chieuCaoTong }}>
        <div ref={khungRef} className="absolute inset-0" />
        {xaCuoi && (
          <button type="button" data-khong-chup onClick={veCuoi} title="Về nến mới nhất" aria-label="Về nến mới nhất" className="absolute right-[68px] bottom-9 z-10 w-8 h-8 rounded-md border cursor-pointer inline-flex items-center justify-center hover:text-[color:var(--chu)]" style={{ color: MUTED, borderColor: VIEN, background: NEN_CARD }}>
            <ChevronsRight size={17} strokeWidth={2} />
          </button>
        )}
        {goNhanh && <HopNhapNhanh key={goNhanh.lan} kieu={goNhanh.kieu} dau={goNhanh.dau} tenKhung={(k) => KHUNG_CHON.find((x) => x.khoa === k)?.nhan} onMa={doiMa} onKhung={setKhungTG} onDong={() => setGoNhanh(null)} />}
        {thongBaoAnh && (
          <div role="status" data-khong-chup className="absolute left-1/2 -translate-x-1/2 bottom-10 z-20 max-w-[calc(100%-24px)] text-[12px] rounded-md px-3 py-1.5 pointer-events-none shadow-lg text-center" style={{ background: "#6C5CE7", color: "#fff", fontFamily: "'Open Sans', sans-serif", fontWeight: 600 }}>
            {thongBaoAnh}
          </div>
        )}
        {menuPhai && <MenuChuotPhai x={menuPhai.x} y={menuPhai.y} muc={menuPhai.muc} onDong={dongMenuPhai} />}
        {datCB && (
          <div className="absolute left-1/2 -translate-x-1/2 top-10 z-10 text-[12px] rounded-md px-3 py-1.5 pointer-events-none" style={{ background: "rgba(245,158,11,0.95)", color: "#111", fontFamily: "'Open Sans', sans-serif" }}>
            Bấm lên biểu đồ tại mức giá muốn được báo (Esc / bấm lại nút để huỷ)
          </div>
        )}
        {thongBaoCB && (
          <div role="status" className="absolute left-1/2 -translate-x-1/2 top-10 z-20 text-[13px] rounded-md pl-3 pr-1 py-1 flex items-center gap-2 shadow-lg" style={{ background: "#F59E0B", color: "#111", fontFamily: "'Open Sans', sans-serif", fontWeight: 600 }}>
            <Bell size={15} /> Chạm mức cảnh báo: {thongBaoCB}
            <button type="button" onClick={() => setThongBaoCB(null)} aria-label="Đóng" className="w-6 h-6 rounded inline-flex items-center justify-center cursor-pointer">
              <X size={14} />
            </button>
          </div>
        )}
        {moCB && (
          <div className="absolute top-2 left-14 z-20 w-[300px] max-w-[calc(100%-24px)] rounded-lg border shadow-xl p-3 text-[12px]" style={{ background: NEN_CARD, borderColor: VIEN, color: TEXT, fontFamily: "'Open Sans', sans-serif" }}>
            <div className="flex items-center justify-between mb-2">
              <b className="text-[13px]">Cảnh báo giá</b>
              <button type="button" onClick={() => setMoCB(false)} aria-label="Đóng" className="w-6 h-6 rounded inline-flex items-center justify-center cursor-pointer hover:bg-[color:var(--hover-nhe)]" style={{ color: MUTED }}>
                <X size={14} />
              </button>
            </div>
            <button type="button" onClick={() => { setDatCB(true); setMoCB(false); }} className="w-full h-8 rounded-md inline-flex items-center justify-center gap-1.5 cursor-pointer font-semibold" style={{ background: PRIMARY, color: "#fff" }}>
              <BellPlus size={15} /> Đặt cảnh báo cho {ma} (bấm lên biểu đồ)
            </button>
            {canhBao.length > 0 ? (
              <ul className="mt-2 max-h-56 overflow-y-auto divide-y" style={{ borderColor: VIEN }}>
                {[...canhBao].sort((a, b) => (a.ma === ma ? -1 : 0) - (b.ma === ma ? -1 : 0) || a.ma.localeCompare(b.ma) || b.gia - a.gia).map((c) => (
                  <li key={c.id} className="flex items-center gap-2 py-1.5" style={{ borderColor: VIEN }}>
                    <b className="w-14 shrink-0" style={{ color: c.ma === ma ? TEXT : MUTED }}>{c.ma}</b>
                    <span className="tabular-nums flex-1">{c.huong === "len" ? "≥" : "≤"} {soVN(c.gia, 2, true)}</span>
                    <span className="text-[11px]" style={{ color: c.daBao ? MUTED : "#F59E0B" }}>{c.daBao ? "đã báo" : "đang chờ"}</span>
                    <button type="button" onClick={() => luuCanhBao(docCanhBao().filter((x) => x.id !== c.id))} aria-label={`Xoá cảnh báo ${c.ma} ${c.gia}`} className="w-6 h-6 rounded inline-flex items-center justify-center cursor-pointer hover:bg-[color:var(--hover-nhe)]" style={{ color: MUTED }}>
                      <Trash2 size={13} />
                    </button>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-2" style={{ color: MUTED }}>Chưa có cảnh báo nào.</p>
            )}
            {canhBao.some((c) => c.daBao) && (
              <button type="button" onClick={() => luuCanhBao(docCanhBao().filter((x) => !x.daBao))} className="mt-1 text-[11px] underline cursor-pointer" style={{ color: MUTED }}>
                Xoá các cảnh báo đã báo
              </button>
            )}
            <p className="mt-2 text-[11px] leading-snug" style={{ color: MUTED }}>
              Kéo đường vàng trên biểu đồ để đổi mức giá. Cảnh báo lưu trên trình duyệt này và chỉ báo khi có một trang Biểu đồ đang mở (kiểm tra khoảng mỗi phút trong phiên). Cho phép thông báo để nhận cả khi đang ở tab khác.
            </p>
          </div>
        )}
        {ssMa.length > 0 && (
          <div className="absolute top-1.5 right-[72px] z-10 flex items-center gap-1 flex-wrap justify-end max-w-[70%] pointer-events-auto" style={{ fontFamily: "'Open Sans', sans-serif" }}>
            {ssPct[""] != null && (
              <span className="text-[11px] px-1.5 h-7 inline-flex items-center gap-1 rounded-md tabular-nums" style={{ color: TEXT, background: `color-mix(in srgb, ${NEN_CARD} 85%, transparent)` }} title="Thay đổi trong khung nhìn">
                {ma} <b style={{ color: ssPct[""] >= 0 ? XANH : DO }}>{pctVN(ssPct[""], 1)}</b>
              </span>
            )}
            {ssMa.map((m, k) => (
              <span key={m} className="inline-flex items-center gap-1 h-7 pl-2 pr-1 rounded-md text-[11px] tabular-nums" style={{ border: `1px solid ${MAU_SO_SANH[k % MAU_SO_SANH.length]}`, color: TEXT, background: `color-mix(in srgb, ${NEN_CARD} 85%, transparent)` }}>
                <span style={{ color: MAU_SO_SANH[k % MAU_SO_SANH.length], fontWeight: 700 }}>{m}</span>
                {ssPct[m] != null ? <b style={{ color: ssPct[m] >= 0 ? XANH : DO }}>{pctVN(ssPct[m], 1)}</b> : ssDuLieu[`${m}|${khungTG}`]?.length === 0 ? <span style={{ color: MUTED }}>không có dữ liệu</span> : null}
                <button type="button" onClick={() => setSsMa((d) => d.filter((x) => x !== m))} aria-label={`Bỏ so sánh ${m}`} className="w-5 h-5 rounded inline-flex items-center justify-center cursor-pointer hover:bg-[color:var(--hover-nhe)]" style={{ color: MUTED }}>
                  <X size={12} />
                </button>
              </span>
            ))}
          </div>
        )}
        {chonTua && !tuaHien && (
          <div className="absolute left-1/2 -translate-x-1/2 top-10 z-10 text-[12px] rounded-md px-3 py-1.5 pointer-events-none" style={{ background: "rgba(108,92,231,0.92)", color: "#fff", fontFamily: "'Open Sans', sans-serif" }}>
            Bấm vào nến muốn bắt đầu tua lại (các nến sau đó sẽ bị ẩn)
          </div>
        )}
        {tuaHien && nen && (
          <div className="absolute left-1/2 -translate-x-1/2 bottom-9 z-10 flex items-center gap-1 rounded-lg border px-1.5 py-1 shadow-lg whitespace-nowrap max-w-[calc(100%-16px)] overflow-x-auto" style={{ background: NEN_CARD, borderColor: VIEN, fontFamily: "'Open Sans', sans-serif" }}>
            <button type="button" onClick={() => setTua((t) => ({ ...t, chay: !t.chay }))} title={tuaHien.chay ? "Tạm dừng" : "Phát"} aria-label={tuaHien.chay ? "Tạm dừng" : "Phát"} className="w-8 h-8 rounded-md inline-flex items-center justify-center cursor-pointer hover:bg-[color:var(--hover-nhe)]" style={{ color: TEXT }}>
              {tuaHien.chay ? <Pause size={16} /> : <Play size={16} />}
            </button>
            <button type="button" onClick={() => setTua((t) => ({ ...t, chay: false, cut: Math.min(t.cut + 1, (nenDu?.length ?? 1) - 1) }))} title="Tiến 1 nến" aria-label="Tiến 1 nến" className="w-8 h-8 rounded-md inline-flex items-center justify-center cursor-pointer hover:bg-[color:var(--hover-nhe)]" style={{ color: TEXT }}>
              <StepForward size={16} />
            </button>
            <select value={tuaHien.tocDo} onChange={(e) => setTua((t) => ({ ...t, tocDo: Number(e.target.value) }))} aria-label="Tốc độ phát" className="h-8 rounded-md px-1 text-[12px] cursor-pointer" style={{ background: NEN_CARD, color: TEXT, border: `1px solid ${VIEN}` }}>
              {[1, 2, 5, 10].map((v) => (
                <option key={v} value={v}>
                  {v} nến/giây
                </option>
              ))}
            </select>
            <button type="button" onClick={() => setChonTua(true)} title="Chọn lại điểm bắt đầu" className="h-8 px-2 rounded-md text-[12px] cursor-pointer hover:bg-[color:var(--hover-nhe)]" style={{ color: MUTED }}>
              Chọn lại
            </button>
            <span className="text-[12px] px-1.5 tabular-nums" style={{ color: MUTED }}>
              {nhanThoiGian(nen[nen.length - 1].t)} · còn {(nenDu?.length ?? 0) - nen.length} nến
            </span>
            <button type="button" onClick={() => setTua(null)} title="Thoát tua lại" aria-label="Thoát tua lại" className="w-8 h-8 rounded-md inline-flex items-center justify-center cursor-pointer hover:bg-[color:var(--hover-nhe)]" style={{ color: MUTED }}>
              <X size={16} />
            </button>
          </div>
        )}
        {veDoc && congCu && (
          <div className="hidden md:block absolute left-3 bottom-8 z-10 pointer-events-none text-[11px] rounded px-2 py-1" style={{ background: `color-mix(in srgb, ${NEN_CARD} 85%, transparent)`, color: TEXT, fontFamily: "'Open Sans', sans-serif" }}>
            {congCu === "gapKhuc" ? "Đường dẫn: chuột trái thêm đoạn, chuột phải / bấm đúp để kết thúc." : congCu === "frvp" ? "Bấm nến bắt đầu rồi nến kết thúc (hoặc kéo - thả)." : congCu === "fibMoRong" ? "Bấm 3 điểm: A (đầu nhịp), B (cuối nhịp), C (điểm hồi)." : congCu === "kenh" ? "Bấm 3 điểm để vẽ kênh." : "Bấm 2 lần hoặc bấm - kéo - thả để vẽ."} Esc để thoát.
          </div>
        )}
        {thongTin && !toanMH && !boCucRong && (
          <div className="hidden min-[1340px]:block absolute right-[76px] top-2 z-10 pointer-events-none">
            <BangThongTinBieuDo tt={thongTin} />
          </div>
        )}
        {/* chu giai gia + chu giai chi bao xep chung 1 cot: o hep dong gia xuong 2 hang thi danh sach chi bao tu day xuong, khong de len nhau */}
        <div className="absolute left-3 right-[70px] top-2 z-10 flex flex-col items-start gap-1 pointer-events-none">
        {hienTai && (
          <div
            className="text-[11px] leading-5 flex flex-wrap gap-x-3 rounded px-1.5"
            style={{ fontFamily: "'Open Sans', sans-serif", color: MUTED, background: `color-mix(in srgb, ${NEN_CARD} 78%, transparent)` }}
          >
            <b style={{ color: TEXT, fontFamily: "'Open Sans', sans-serif" }}>{ma}</b>
            <span>{nhanThoiGian(hienTai.t)}</span>
            <span>
              M <b style={{ color: TEXT }}>{fmt(hienTai.o)}</b>
            </span>
            <span>
              C <b style={{ color: TEXT }}>{fmt(hienTai.h)}</b>
            </span>
            <span>
              T <b style={{ color: TEXT }}>{fmt(hienTai.l)}</b>
            </span>
            <span>
              Đ <b style={{ color: mauDoi }}>{fmt(hienTai.c)}</b>
            </span>
            {doiPct != null && <b style={{ color: mauDoi }}>{pctVN(doiPct, 2)}</b>}
            <span>
              KL <b style={{ color: TEXT }}>{chuoiKL(hienTai.v)}</b>
            </span>
          </div>
        )}
        {dsDangBat.length > 0 && (
          <div className="flex flex-col items-start gap-0.5 text-[11px]" style={{ fontFamily: "'Open Sans', sans-serif" }} aria-label="Chỉ báo đang bật">
            {moCG && dsChuGiaiChinh.length > 0 && (
              <div className="flex flex-col flex-wrap content-start items-start gap-x-1.5 gap-y-0.5" style={{ maxHeight: caoChuGiai }}>
                {dsChuGiaiChinh.map(dongChuGiai)}
              </div>
            )}
            <div data-khong-chup className={`flex items-center gap-1 ${congCu ? "pointer-events-none" : "pointer-events-auto"}`}>
              <button type="button" onClick={doiMoCG} aria-expanded={moCG} data-may="chu-giai-gon" title={moCG ? "Thu gọn danh sách chỉ báo" : "Mở danh sách chỉ báo để bật / tắt"} className="inline-flex items-center gap-1 h-6 px-1.5 rounded border cursor-pointer hover:text-[color:var(--chu)]" style={{ color: MUTED, borderColor: VIEN, background: `color-mix(in srgb, ${NEN_CARD} 85%, transparent)` }}>
                {moCG ? <ChevronUp size={13} strokeWidth={2} /> : <ChevronDown size={13} strokeWidth={2} />}
                {!moCG && <span>{dsDangBat.length} chỉ báo</span>}
              </button>
              {moCG && (
                <button type="button" onClick={() => datAnNhieu(dsDangBat.map((x) => x.khoa), !anHetChiBao)} title={anHetChiBao ? "Bật lại tất cả chỉ báo trong danh sách" : "Tắt tạm tất cả để xem nến trơn"} className="inline-flex items-center gap-1 h-6 px-1.5 rounded border cursor-pointer hover:text-[color:var(--chu)]" style={{ color: MUTED, borderColor: VIEN, background: `color-mix(in srgb, ${NEN_CARD} 85%, transparent)` }}>
                  {anHetChiBao ? <Eye size={13} strokeWidth={2} /> : <EyeOff size={13} strokeWidth={2} />}
                  {anHetChiBao ? "Bật hết" : "Tắt hết"}
                </button>
              )}
            </div>
          </div>
        )}
        </div>
        {viTriO.map((v) => {
          const x = dsDangBat.find((i) => i.khoa === v.khoa);
          return x ? (
            <div key={v.khoa} className="absolute left-3 z-10 flex text-[11px] pointer-events-none" style={{ top: v.tren + 3, fontFamily: "'Open Sans', sans-serif" }}>
              {dongChuGiai(x)}
            </div>
          ) : null;
        })}
        {nhacVe && (
          <div role="status" className="absolute left-1/2 -translate-x-1/2 top-10 z-20 max-w-[calc(100%-24px)] text-[12px] rounded-md px-3 py-1.5 pointer-events-none shadow-lg" style={{ background: "#F59E0B", color: "#111", fontFamily: "'Open Sans', sans-serif", fontWeight: 600 }}>
            {nhacVe}
          </div>
        )}
        {moCaiDat && <CaiDatChiBao key={moCaiDat} khoa={moCaiDat} cd={caiDat} nhan={dsMenu.find((x) => x.khoa === moCaiDat)?.nhan ?? moCaiDat} onLuu={luuCaiDat} onDong={() => setMoCaiDat(null)} />}
        {(dangTai || loi) && (
          <div className="absolute inset-0 z-20 flex flex-col items-center justify-center gap-3 text-sm" style={{ background: "color-mix(in srgb, var(--card) 85%, transparent)", color: MUTED }}>
            {dangTai && <span>Đang tải biểu đồ…</span>}
            {loi && (
              <>
                <span style={{ color: DO }}>{loi}</span>
                <button
                  type="button"
                  onClick={() => setLanThu((x) => x + 1)}
                  className="px-3 py-1.5 rounded-md text-xs cursor-pointer"
                  style={{ background: "#6C5CE7", color: "#FFFFFF" }}
                >
                  Thử lại
                </button>
              </>
            )}
          </div>
        )}
      </div>
      {benPhai && (
        <aside className="hidden xl:flex w-[300px] shrink-0 flex-col gap-3 overflow-y-auto border-l p-3" style={{ borderColor: VIEN, height: chieuCaoTong }} aria-label="Thông tin mã">
          <PanelBenPhaiBieuDo ma={ma}>{noiDungThongTin}</PanelBenPhaiBieuDo>
        </aside>
      )}
      {toanMH && (
        <aside className="hidden md:flex w-[300px] shrink-0 flex-col gap-3 overflow-y-auto border-l p-3" style={{ borderColor: VIEN }} aria-label="Thông tin mã">
          <PanelBenPhaiBieuDo ma={ma} phongTo>{noiDungThongTin}</PanelBenPhaiBieuDo>
          <p className="text-[11px] leading-relaxed" style={{ color: MUTED }}>Esc: thu nhỏ. Chỉ để tham khảo, không phải khuyến nghị mua bán.</p>
        </aside>
      )}
      </div>
      <ThanhDuoi khoang={noiNgay ? khoangNoiNgay(khungTG) : KHOANG} onKhoang={datKhoang} onDenNgay={denNgay} thangGia={thangGia} onThang={setThangGia} onTuDong={() => veRef.current?.chart.priceScale("right").applyOptions({ autoScale: true })} />

      {bat.catDuoi && catDuoi && !toanMH && (
        <div className="px-3 py-2 border-t text-[12px] leading-relaxed space-y-0.5" style={{ borderColor: VIEN, color: MUTED, fontFamily: "'Open Sans', sans-serif" }} data-may="ghi-chu-cat-duoi">
          <p style={{ color: TEXT }}>
            <b style={{ color: MAU_CAT_DUOI }}>Cắt đuổi {CAT_DUOI_PCT}%: </b>
            {catDuoi.ban
              ? <>theo cách này lệnh đã bán ngày {nhanThoiGian(catDuoi.ban.t)}, khoảng <b>{fmt(catDuoi.ban.gia)}</b>.</>
              : catDuoi.choBanSom
                ? <>giá đã thủng cắt lỗ khi hàng chưa về: bán ở phiên đầu tiên bán được.</>
                : <>mức cho phiên tới <b>{fmt(catDuoi.mucToi)}</b>{catDuoi.gia > 0 && catDuoi.mucToi ? ` (cách giá hiện tại ${pctVN(((catDuoi.mucToi - catDuoi.gia) / catDuoi.gia) * 100, 1)})` : ""}, {catDuoi.theo === "duoi" ? <>bằng đỉnh {fmt(catDuoi.dinh)} trừ {CAT_DUOI_PCT}%</> : catDuoi.theo === "hoaVon" ? "đang là giá mua, vì giá đã chạm TP2" : "đang là mức cắt lỗ của hệ"}. Giá chạm mức này thì bán; mức chỉ đi lên, không chốt lời từng phần.</>}
          </p>
          <p>
            {catDuoi.loaiVao
              ? "Đây là lệnh mua lại / mua muộn: cách này chưa được thử cho loại lệnh đó."
              : catDuoi.vungCao === false
                ? "Lúc mua, giá không ở vùng cao biên độ 6 tháng: cách này chỉ được thử cho lệnh ở vùng cao (★), lệnh này nằm ngoài nhóm đó."
                : catDuoi.vungCao
                  ? "Lúc mua, giá ở vùng cao biên độ 6 tháng (★): đúng nhóm lệnh đã thử."
                  : "Chưa đủ dữ liệu để biết lúc mua giá có ở vùng cao biên độ 6 tháng không."}
            {" "}Thử trên các lệnh MUA có ★ (không tính mua lại, mua muộn) 2015–2026, danh mục 10 mã: cắt đuổi {CAT_DUOI_PCT}% khoảng 18,9%/năm, sụt sâu nhất 15%; cách chốt đang hiện trên web khoảng 7,8%/năm, sụt 12%. Cách được chọn trên chính dữ liệu đó nên thực tế có thể thấp hơn. Chỉ để tham khảo, không phải khuyến nghị.
          </p>
        </div>
      )}
      {bat.vungGoc && !toanMH && nen && (
        <p className="px-3 py-2 border-t text-[11.5px] leading-relaxed" style={{ borderColor: VIEN, color: MUTED }} data-may="ghi-chu-vung-goc">
          {!vungGoc
            ? "Cầu gốc / cung gốc chỉ vẽ ở khung Ngày và Tuần."
            : `Cầu gốc: chân nhịp tăng đã đóng cửa vượt đỉnh trước đó. Cung gốc: đỉnh nhịp giảm đã đóng cửa thủng đáy trước đó. Chỉ vẽ vùng chưa bị đóng cửa xuyên qua, tối đa 2 vùng mỗi phía${vungGoc.cau.length + vungGoc.cung.length ? "" : " (mã này hiện không có vùng nào)"}. `}
          {khungTG === "D" && laCoPhieu(ma)
            ? "Kiểm 385 mã (2013–2026): lần đầu quay về, giá đảo chiều tại vùng không nhiều hơn tại mức giá bất kỳ (cầu 53% so 54% và 44% so 46%; cung 41% so 41% và 45% so 47%, hai giai đoạn 2013–2021 và 2022–2026). Dùng để biết chỗ đáng theo dõi, không phải điểm mua bán."
            : vungGoc ? "Khung hoặc mã này chưa kiểm riêng. Dùng để theo dõi, không phải điểm mua bán." : ""}
          {vungGoc?.cau[0] && laCoPhieu(ma) && (
            <>
              {" "}
              <Link href={`/so-kich-ban?ma=${ma}&lo=${vungGoc.cau[0].lo.toFixed(2)}&hi=${vungGoc.cau[0].hi.toFixed(2)}`} className="underline" style={{ color: "var(--tim-chu)" }}>
                Ghi vùng cầu gần nhất vào sổ kịch bản
              </Link>
            </>
          )}
        </p>
      )}

      {bat.wyckoff && !toanMH && nen && (
        <BangWyckoff
          ma={ma}
          wk={wk}
          boiCanh={boiCanh}
          ckTuan={ckTuan}
          tongThe={khungTG === "W" && tongThe}
          xemTongThe={khungTG === "D" || khungTG === "W" ? xemTongThe : null}
          veDuong={wkDuong}
          doiVeDuong={() => setWkDuong((v) => !v)}
          sach={wkSach}
          kbSoDo={soDo?.kichBan}
          tiLe={soDo?.tiLeDung}
          uoc={soDo?.uocTinh}
          thuoc={soDo?.thuoc}
          hienThuoc={wkThuoc}
          doiThuoc={() => setWkThuoc(!wkThuoc)}
          doiSach={() => setWkSach((v) => !v)}
          thieuNen={nen.length < 120}
          coTiLe={khungTG === "D" && laCoPhieu(ma)}
          nhanKhung={(KHUNG_CHON.find((k) => k.khoa === khungTG)?.nhan ?? khungTG).toLowerCase()}
          ngayCua={(i) => (nen[i] ? nhanThoiGian(nen[i].t) : "")}
        />
      )}

      {tuVe && !toanMH && (
        <BangTuVe
          ma={ma}
          duLieu={tuVe}
          coXacSuat={tuVeCoXacSuat}
          lyDoKhongXacSuat={laCoPhieu(ma) ? "Xác suất chạm chỉ được đo trên khung ngày, nên ở khung này chỉ vẽ các mức." : "Xác suất chạm chỉ được đo trên cổ phiếu cơ sở, nên mã này chỉ vẽ các mức."}
          thanhKhoanThap={tuVeThanhKhoanThap}
          khungNgay={khungTG === "D"}
          soNen={nen?.length ?? 0}
        />
      )}

      {/* 10/11/2026: doan ghi chu dai (cach tinh chi bao, phan ky, Volume Profile...) thu vao 1 dong mo / dong - bieu do kieu FireAnt khong co khoi chu duoi bieu do. */}
      {!toanMH && (
      <div className="px-3 py-2 border-t" style={{ borderColor: VIEN }}>
      <GiaiThichThem nhanMo="Ghi chú dữ liệu và chỉ báo">
        <p style={{ color: MUTED }}>
        {bat.duPhong && <>Dự phóng {soDP} nến: hai đường nét đứt cho biết nếu giá tăng (hoặc giảm) thì đến từng phiên thường ở đâu, tính từ mọi đoạn quá khứ của mã đang xem; vùng mờ là khoảng giá đóng cửa đã rơi vào khoảng {tiLeVungDuPhong(khungTG, soDP)} lần khi kiểm trên quá khứ. {tlDP ? "Phần trăm là tỷ lệ tăng / giảm đo trên quá khứ của gần 390 mã, không tính riêng cho mã đang xem (phần còn lại là đứng giá)." : "Khung phút / giờ chưa đủ dữ liệu dài nên không ghi phần trăm."} Không biết trước kịch bản nào xảy ra. </>}
        Giá đã điều chỉnh cổ tức/thưởng cổ phiếu (giống dữ liệu AmiBroker), khối lượng khớp lệnh; chỉ báo tính giống hệ thống tín hiệu (Ichimoku 9-17-33, mây dịch 26
        phiên, đường cân bằng dài hạn 65/129); EMA, Bollinger, SuperTrend, Parabolic SAR, Donchian, Keltner, RSI, MACD, Stochastic, Stochastic RSI, CCI, Williams %R, ROC, ATR, OBV, CMF là chỉ báo tham khảo thông dụng (các chỉ báo từ SuperTrend đến Keltner và từ Stochastic RSI đến CMF dùng thông số mặc định của TradingView). RSI phân kỳ (PK↑ đáy sau thấp hơn nhưng RSI cao hơn; PK↓ đỉnh sau cao hơn nhưng RSI thấp hơn) chỉ xác nhận sau 2 nến (màu xanh / đỏ); nét đứt MÀU VÀNG PK↑? / PK↓? là phân kỳ SỚM: ít điều kiện hơn (RSI chỉ cần cao hơn đáy trước, không cần ≤ 40) hoặc đáy / đỉnh mới chưa đủ 2 nến xác nhận, dễ báo sai hơn. Nét đứt dài MÀU XANH DA TRỜI PK↑ xa / PK↓ xa là phân kỳ XA: so với đáy / đỉnh cách 15–60 nến chứ không chỉ cái sát trước, nên bắt được ca có một đáy / đỉnh nhỏ nằm giữa (cần giá chênh ≥ 2% và RSI chênh ≥ 3 điểm). Cả ba chỉ là điều kiện tham khảo, không phải tín hiệu mua bán: thống kê 390 mã cho thấy không có lợi thế riêng lẻ rõ rệt (phân kỳ xa nghiêng nhẹ đúng chiều nhưng chưa đủ ý nghĩa thống kê). Volume Profile là ước lượng: khối lượng mỗi nến chia đều theo khoảng giá của nến đó (dùng nến 1 giờ khi có, từ khoảng 10/2023; trước đó dùng nến của biểu đồ), không phải dữ liệu khớp lệnh theo từng mức giá. Hỗ trợ / Kháng cự (KL) là các vùng giá có khối lượng giao dịch lớn trong khoảng 6 tháng gần nhất (nét đậm = vùng lớn), chỉ để tham khảo: kiểm tra lịch sử cho thấy giá giữ được ở các mức này khoảng một nửa số lần. Hình vẽ lưu trên trình duyệt này theo từng mã và khung thời gian. Trong phiên, nến hôm nay cập nhật theo giá khớp thực tế, web tự làm mới mỗi 30 giây, không dùng để đặt lệnh khớp từng giây.
        </p>
      </GiaiThichThem>
      </div>
      )}
    </div>
  );
}

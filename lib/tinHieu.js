import { withDb, daoDamBangTinHieu, daoDamBangLenhDaDong, daoDamBangLenhMuaChot, daoDamBangXuatHien } from "@/lib/db";
import { SO_CP_LUU_HANH } from "@/lib/soCoPhieuLuuHanh";
import { TEN_CONG_TY } from "@/lib/tenCongTy";
import { freeFloatCuaMa } from "@/lib/freeFloat";
import { chuDeCuaMa } from "@/lib/nhomChuDe";
import { layTangLenhCacMa } from "@/lib/tangLenhDb";
import { sanHienTai } from "@/lib/sanGiaoDich";

// vung_tham_gia KHONG con doc/ghi - tinh nang da bi bo trong ban FULL v16.
const CAC_COT = `ma, tin, diem, trend, mom, dt, adx, gia, doi, rs_vni, breadth_nganh,
                  kijun, gg_top, gg_bot, dinh_52t,
                  stop_loss, mat_than, tp1, tp2, tp3, gtgd_tb20, fvg_ok,
                  so_phien_giu, lai_lo_pct, sanyaku, kumo_twist, ngay_bien_doi, von_hoa,
                  gia_mua, ngay_mua, ban_bot, san, nganh, tp_da_cham,
                  diem_rank, diem_confidence, khoi_luong_tb20, giai_ngan,
                  gia_kich_hoat, moc_kich_hoat, moc_gia, moc_loai, moc_cach_pct, diem_neu_vuot,
                  gia_vao_web, thoi_diem_vao_web, vao_stop_loss, vao_tp1, vao_tp2, vao_tp3, che_do_vao, loai_vao, cho_phien_sau,
                  mua_moi, dang_giu_moi, cat_moi, gia_mua_moi, stop_moi, tp1_moi, tp2_moi, tp3_moi, ngay_mua_moi,
                  ly_do_ban, dang_bao_ve_lai, stop_bao_ve,
                  mua_giua, dang_giu_giua, cat_giua, gia_mua_giua, stop_giua, tp1_giua, tp2_giua, tp3_giua, ngay_mua_giua, tp_da_cham_giua,
                  rs_vni_60, atr_pct, ti_le_mua, kl_mua3, kl_ban3, vi_tri_120,
                  cap_nhat_luc`;

// Bo sung cot tinh them cho moi dong:
// - Von hoa (ty dong) = gia (nghin dong) x so co phieu luu hanh / 1.000.000.
//   So co phieu la ban chup tinh (lib/soCoPhieuLuuHanh.js, cap nhat bang
//   scripts/capNhatSoCoPhieu.mjs) nen von hoa chay theo gia hien tai moi lan
//   upload. Ma chua co so co phieu -> null (bo loc von hoa se loai ma do ra).
// - GIA MUA GHI NHAN: neu web da ghi nhan gia luc ma lan dau chuyen sang MUA
//   (gia_vao_web, xem upload-signals) thi lay lam gia mua va tinh lai lai/lo
//   tu gia do - khong doi theo cac lan upload sau trong phien. Gia goc cua
//   AmiBroker van giu o gia_mua_amibroker. Chua co ban ghi thi dung gia_mua AFL.
// Loai moc AFL xuat: "MAY", "GIA" hoac ten duong can bang dai han (dang xuat ban cu co
// ten khac) kem/khong kem "MAY+" - chuan hoa ve "CAN BANG" / "MAY+CAN BANG" de web chi
// can 1 bang nhan, khong phu thuoc AFL da Explore lai hay chua.
function chuanLoaiMoc(v) {
  if (v == null || v === "" || v === "MAY" || v === "GIA") return v ?? null;
  return v.includes("MAY") ? "MAY+CAN BANG" : "CAN BANG";
}

function chuanHoaHang(row) {
  const soCP = SO_CP_LUU_HANH[row.ma];
  const ten = TEN_CONG_TY[row.ma];
  const ff = freeFloatCuaMa(row.ma); // free float DNSE (lib/freeFloat.js), null neu khong co
  const ketQua = {
    ...row,
    san: sanHienTai(row.san), // dong cu trong DB con ghi HNX
    ten_cong_ty: ten ? ten[0] : null,
    ten_ngan: ten ? ten[1] : null,
    von_hoa_ty: soCP && row.gia != null ? (row.gia * soCP) / 1e6 : null,
    free_float: ff ? ff.pct : null,
    chu_de: chuDeCuaMa(row.ma), // nhom chu de (vd dau_tu_cong), lib/nhomChuDe.js
    von_hoa_tu_do_ty: ff && row.gia != null ? (row.gia * ff.coPhieuTuDo) / 1e6 : null,
    moc_loai: chuanLoaiMoc(row.moc_loai),
    moc_kich_hoat: chuanLoaiMoc(row.moc_kich_hoat),
  };
  const dangGiu = row.tin === "MUA" || row.tin === "NAM GIU";
  if (dangGiu && row.gia_vao_web > 0 && row.gia != null) {
    ketQua.gia_mua_amibroker = row.gia_mua;
    ketQua.gia_mua = row.gia_vao_web;
    ketQua.lai_lo_pct = (row.gia / row.gia_vao_web - 1) * 100;
    ketQua.gia_mua_ghi_nhan = true;
    // Stop-loss/TP cung dong bang tai luc do (neu co ban ghi) - khong troi theo gia moi nhat.
    if (row.vao_stop_loss != null && row.vao_tp1 != null) {
      ketQua.stop_loss_amibroker = row.stop_loss;
      ketQua.stop_loss = row.vao_stop_loss;
      ketQua.tp1 = row.vao_tp1;
      ketQua.tp2 = row.vao_tp2;
      ketQua.tp3 = row.vao_tp3;
      ketQua.sl_tp_ghi_nhan = true;
    }
    // BAO VE LAI (hoa von sau TP2 / rong tu dinh sau TP1): AFL da doi Stop-loss noi bo len cao hon luc backtest -
    // web hien THI mac cao hon do lam Stop-loss hien tai (khong con y nghia neu van hien muc SL cu, thap hon).
    if (row.dang_bao_ve_lai && row.stop_bao_ve > 0 && row.stop_bao_ve > (ketQua.stop_loss ?? 0)) {
      ketQua.stop_loss_truoc_bao_ve = ketQua.stop_loss;
      ketQua.stop_loss = row.stop_bao_ve;
      ketQua.bao_ve_lai_kich_hoat = true;
    }
  }
  // Cach "3 moc KET THUC O TP3" (chi khi AFL bat cong tac KetThucTaiTP3, mac dinh TAT): phien vua khop TP3 (AFL/engine bao BAN voi ly_do_ban = 5) la KET THUC LENH, khong con nam
  // vi the nen hien TRUNG LAP (khong phai BAN). ket_thuc_tp3_moi = true dung cho cot "Ban bot" o trang dau (chi hien trong ngay). Cach 2 TP + giu den BAN (mac dinh): TP3 chi la
  // moc tham khao, lenh van con giu nen KHONG chuyen trang thai.
  // Lenh ban dang THEO DOI (ngoai khung gio, chua chot) chi co nghia khi ma khong con giu lenh dau (BAN / TRUNG LAP) - nhan THEO DOI do o SignalPill.
  ketQua.ban_theo_doi = row.ban_theo_doi_tu != null && (row.tin === "BAN" || row.tin === "TRUNG LAP");
  const vuaKhopTP3 = row.tin === "BAN" && Number(row.ly_do_ban) === 5;
  if (vuaKhopTP3) {
    ketQua.tin = "TRUNG LAP";
    ketQua.ket_thuc_tp3 = true;
    ketQua.ket_thuc_tp3_moi = vuaKhopTP3;
  }
  return ketQua;
}

// Dung chung cho: API /api/signals, trang Tong quan thi truong, trang Lenh
// dang mo, va trang chi tiet 1 ma - tranh lap SQL o nhieu noi.
// VNINDEX bi LOAI khoi day - no khong phai co phieu, chi duoc AFL xuat them
// de lay PTKT rieng cho chinh chi so (xem layChiSoVNIndex() ben duoi).
//
// TOC DO: du lieu chi doi khi co lan upload moi (sau moi phien) nen doc 1 lan CA BANG (ke ca VNINDEX) va nho 30 giay trong bo nho
// cua instance - moi trang (Tong quan, Bo loc, So lenh, Chi tiet ma, API) dung chung, khong con truy van DB lap lai moi request.
// Nhieu request cung luc khi chua co bo nho se gop thanh 1 truy van. Upload xoa bo nho ngay (xoaBoNhoTinHieu).
const HAN_BO_NHO_MS = 30_000;
let boNho = { luc: 0, hang: null, dangTai: null };
let theHe = 0; // tang moi lan xoa: truy van dang chay tu TRUOC lan xoa khong duoc ghi de bo nho

export function xoaBoNhoTinHieu() {
  theHe++;
  boNho = { luc: 0, hang: null, dangTai: null };
}

async function layBangTinHieu() {
  if (boNho.hang && Date.now() - boNho.luc < HAN_BO_NHO_MS) return boNho.hang;
  if (boNho.dangTai) return boNho.dangTai;
  const heLucBatDau = theHe;
  const dangTai = withDb(async (client) => {
    await daoDamBangTinHieu(client);
    await daoDamBangLenhDaDong(client);
    await daoDamBangLenhMuaChot(client);
    await daoDamBangXuatHien(client);
    // ban_theo_doi_tu: lenh ban / cat lo cua ma dang THEO DOI (ghi ngoai khung gio vao lenh, chua chot) tu luc nao - null neu khong co (xem lib/khungGioVaoLenh.js).
    const { rows } = await client.query(
      `SELECT ${CAC_COT}, (SELECT MIN(d.tao_luc) FROM lenh_da_dong d WHERE d.ma = tin_hieu.ma AND d.chot_luc IS NULL) AS ban_theo_doi_tu
       FROM tin_hieu ORDER BY diem DESC NULLS LAST`
    );
    // lenh_web: lenh da mua trong khung gio ma tin hieu mat trong phien, web dang tu giu (lib/lenhMuaChot.js) - hien o danh sach lenh dang mo (lenhDangMo).
    const { rows: webGiu } = await client.query(
      `SELECT ma, loai, to_char(ngay_mua, 'YYYY-MM-DD') AS ngay_mua, gia_mua, gia_kich_hoat, stop_loss, tp1, tp2, tp3, tp_da_cham
       FROM lenh_mua_chot WHERE trang_thai = 'mo' AND web_giu ORDER BY ngay_mua`
    );
    const webTheoMa = new Map();
    for (const w of webGiu) webTheoMa.set(w.ma, [...(webTheoMa.get(w.ma) ?? []), w]);
    // mua_theo_doi_tu: lenh dau he thong dang giu ma web CHUA chot mua (khong co lenh_mua_chot) - luc lan dau thay tin hieu MUA (tin_hieu_xuat_hien). Tin hieu hien ngoai khung
    // gio thi con THEO DOI den gio mo khung ke tiep (lib/khungGioVaoLenh.js muaDangTheoDoi).
    // da_chot_mua: web da chot mua lenh dau nay trong khung gio (co lenh_mua_chot) - nhan / thong bao khong con THEO DOI du tin hieu MUA con hien sau khung.
    const { rows: trangThaiMua } = await client.query(
      `SELECT t.ma, x.luc_hien,
              EXISTS (SELECT 1 FROM lenh_mua_chot l WHERE l.ma = t.ma AND l.loai = 'goc' AND l.ngay_mua = t.ngay_mua) AS da_chot
       FROM tin_hieu t LEFT JOIN tin_hieu_xuat_hien x ON x.ma = t.ma AND x.loai = 'goc' AND x.ngay_mua = t.ngay_mua
       WHERE t.tin IN ('MUA', 'NAM GIU')`
    );
    const muaTheoMa = new Map(trangThaiMua.map((c) => [c.ma, c]));
    return rows.map((r) => {
      const m = muaTheoMa.get(r.ma);
      return chuanHoaHang({
        ...r,
        ...(webTheoMa.has(r.ma) && { lenh_web: webTheoMa.get(r.ma) }),
        da_chot_mua: m?.da_chot === true,
        mua_theo_doi_tu: m && !m.da_chot ? (m.luc_hien ?? null) : null,
      });
    });
  })
    .then((hang) => {
      if (theHe === heLucBatDau) boNho = { luc: Date.now(), hang, dangTai: null };
      return hang;
    })
    .catch((loi) => {
      if (theHe === heLucBatDau) boNho.dangTai = null;
      throw loi;
    });
  boNho.dangTai = dangTai;
  return dangTai;
}

export async function layTatCaTinHieu() {
  const hang = (await layBangTinHieu()).filter((r) => r.ma !== "VNINDEX");
  // Tang lenh A / A+ / A++ (lib/tangLenh.js): chi gan cho vai ma dang MUA / vua MUA; nguon cham / loi thi bo qua (khong chan trang). Tra ban sao (filter) de trang nao sap xep tai cho cung khong lam hong bo nho dung chung.
  let tang = null;
  try {
    tang = await layTangLenhCacMa(hang);
  } catch {
    tang = null;
  }
  if (!tang?.size) return hang;
  return hang.map((r) => (tang.has(r.ma) ? { ...r, tang_lenh: tang.get(r.ma) } : r));
}

// Rieng cho the PTKT VNINDEX o trang Tong quan - dung chung cong thuc
// Ichimoku/duong can bang dai han/diem so nhu tung co phieu, chi khac o cho ma = "VNINDEX".
export async function layChiSoVNIndex() {
  return layTinHieuTheoMa("VNINDEX");
}

export async function layTinHieuTheoMa(ma) {
  if (!ma) return null;
  const hang = await layBangTinHieu();
  const maHoa = ma.toUpperCase();
  return hang.find((r) => r.ma === maHoa) ?? null;
}

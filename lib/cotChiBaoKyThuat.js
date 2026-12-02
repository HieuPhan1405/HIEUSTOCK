// Danh sach COT so cua bang chi_bao_ky_thuat - dung chung cho engine (xuat CSV), route upload (doc CSV + ghi DB), lib doc DB va trang Bo loc.
// Them chi bao moi = them ten cot vao day (bang tu ALTER ... ADD COLUMN IF NOT EXISTS o lib/db.js).
// "rsi_pk_cach" / "rsi_pk_tuan_cach" = RSI phan ky gan nhat (khung ngay / tuan, xem lib/phanKyRSI.js), ma hoa nhu _cat_cach: phan ky TANG co day moi k nen truoc = +k, phan ky GIAM (dinh moi k nen truoc) = -(k + 1), don vi la phien (ngay) hoac tuan.
// 03/12/2026: TAT CA cot phan ky (chat / som / xa, ngay / tuan / 1H) dem "cach" TU DAY / DINH MOI (i2, cho mui ten tren bieu do), khong con dem tu nen xac nhan (chat / xa xac nhan sau 2 nen nen cach >= 2).
// "rsi_pkx_cach" / "rsi_pkx_tuan_cach" = RSI phan ky XA (phanKyRSIXa, xanh da troi tren bieu do: so voi day / dinh cach 15-60 nen, khong lien ke), cung cach ma hoa.
// "rsi_pks_cach" / "rsi_pks_tuan_cach" = RSI phan ky SOM (mau vang tren bieu do, phanKyRSISom: it dieu kien + cho phep day / dinh chua du nen xac nhan): so nen tu day / dinh MOI den nen cuoi (0 = chinh nen cuoi), TANG = +cach, GIAM = -(cach + 1).
// Quy uoc: "_pct" = phan tram; "_cat_cach" = lan cat gan nhat (~60 phien cuoi), ma hoa huong + so phien: cat LEN k phien truoc = +k (0 = hom nay), cat XUONG = -(k + 1); null = khong co.
import { COT_MAU_HINH_NGAY, COT_MAU_HINH_TUAN } from "./mauHinh.js";
import { COT_MAU_HINH_NEN } from "./mauHinhNen.js";
// "mh_<khoa>" / "mh_<khoa>_tuan" = MAU HINH GIA (lib/mauHinh.js, khung ngay / tuan): so nen (phien / tuan) tu nen pha vo gan nhat den nen cuoi (0 = hom nay / tuan nay), null = khong co trong 10 phien / 6 tuan gan nhat.
export const COT_CHI_BAO = [
  // CHECKLIST BAT DAY hien tai (engine/loi/checklistBatDay.js tinhChecklistHienTai, phien cuoi): bd_diem = tong diem (nguong bao tin hieu 5), bd_c1 chiet khau >= 20% so dinh 252 phien (1d), bd_c2 qua ban RSI<35 / MFI<30 (0 / 0,5 / 1d),
  // bd_c3 Williams %R < -80 (1d), bd_c4 duoi MA200 >= 12% (1d), bd_c6 capitulation (1d), bd_c7 phan ky RSI tai day (1d), bd_c8 day sau cao hon (1d), bd_c9 follow-through day (2d), bd_chiet_khau = % chiet khau so dinh 252 phien.
  "bd_diem", "bd_c1", "bd_c2", "bd_c3", "bd_c4", "bd_c6", "bd_c7", "bd_c8", "bd_c9", "bd_chiet_khau",
  "rsi14", "rsi_pk_cach", "rsi_pk_tuan_cach", "rsi_pks_cach", "rsi_pks_tuan_cach", "rsi_pkx_cach", "rsi_pkx_tuan_cach",
  "macd", "macd_signal", "macd_hist", "macd_cat_cach",
  "stoch_k", "stoch_d", "stoch_cat_cach",
  "boll_pct_b", "boll_rong_pct",
  "cach_ma20_pct", "cach_ma50_pct", "cach_ma200_pct",
  "ma20_ma50_pct", "ma20_50_cat_cach", "ma50_ma200_pct", "ma50_200_cat_cach",
  "cci20", "will_r14", "mfi14",
  "adx14", "di_plus", "di_tru",
  "atr_pct",
  "doi_1t_pct", "doi_1th_pct", "doi_3th_pct", "doi_6th_pct",
  "cach_dinh_52t_pct", "cach_day_52t_pct",
  "kl_ty_le",
  "gia_so_may", "tenkan_tren_kijun", "cach_kijun_pct", "cach_tenkan_pct",
  ...COT_MAU_HINH_NGAY, ...COT_MAU_HINH_TUAN,
  // MAU HINH NEN NHAT (lib/mauHinhNen.js, khung ngay): nen_<khoa> = so phien tu nen cuoi cua mau hinh gan nhat den nen cuoi (0 = hom nay), null = khong co trong 5 phien gan nhat.
  ...COT_MAU_HINH_NEN,
  "rsi_h1", "rsi_h1_pk_cach",
  // DIEM MUA PHUC HOI (diem B, engine/loi/diemMuaPhucHoi.js): so phien tu diem B gan nhat (0 = hom nay, null = khong co trong 10 phien) + gia vao / muc giam / day 20 phien / KL quanh day (KL lon nhat 5 phien quanh day / TB20 truoc day) / cat lo (gia B - 2,5 ATR) / TP1-3 theo cong thuc binh thuong cua he thong; pb_vao = gia vao (mo cua nen ke tiep, null neu chua co), pb_cat = 1 neu tu khi vao gia da cham cat lo (lenh da cat).
  "pb_cach", "pb_gia", "pb_giam", "pb_day", "pb_kl_day", "pb_vao", "pb_cat", "pb_sl", "pb_tp1", "pb_tp2", "pb_tp3",
  // pb_dong_tien: 1 = dong tien da quay len (Banker Fund Flow, lib/dongTienBanker.js) tai nen diem B, 0 = con yeu (chi la nhan thong tin).
  "pb_dong_tien",
  // HOI SAU GIAM DAI (engine/loi/hoiSauGiamDai.js): 4 dieu kien checklist (1/0: giam dai, GTGD >= 3 ty, day sau cao hon, tren Tenkan + Kijun) + vi the cam het nhip hoi neu dang mo
  // (hg_cach = so phien tu tin hieu vao, 0 = hom nay; gia vao, SL -10%, MA50 hien tai = moc thoat, dinh - 4 ATR = moc tham khao; hg_ban = 1 khi vua dong cua duoi MA50).
  "hg_giam_dai", "hg_gtgd_ok", "hg_day_cao", "hg_tren_tk_kj", "hg_cach", "hg_gia_vao", "hg_sl", "hg_ma50", "hg_ch4", "hg_ban",
];
// RSI khung 1 GIO (engine/loi/rsiH1.js): do job rieng engine/dich-vu/dayRsiH1.mjs day len (CSV chi co cac cot nay) - engine chinh KHONG gui, route chi ghi cac cot co trong header.
export const COT_CHI_BAO_H1 = ["rsi_h1", "rsi_h1_pk_cach"];

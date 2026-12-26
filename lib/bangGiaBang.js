// HAM THUAN cho trang Bang gia (/bang-gia): mo goi du lieu, loc, sap xep, thong ke. Import tuong doi de test tay: engine/test/bangGiaBang.test.mjs.
// Don vi: gia = nghin dong; khoi luong = co phieu; gt (gia tri giao dich) = ty dong; nnr (khoi ngoai rong) = trieu dong.
import { loaiGia } from "./bangGia.js";
import { klDuKien, KL_DOT_BIEN, KL_TB20_TOI_THIEU, NN_TOI_THIEU_TY } from "./phienNay.js";
import { nganhCuaMa } from "../engine/danh-sach/nganh.js";
import { sanHienTai } from "./sanGiaoDich.js";

const tron2 = (x) => Math.round(x * 100) / 100;

export function giaiGoi(goi) {
  if (!Array.isArray(goi?.cot) || !Array.isArray(goi.ma)) return [];
  return goi.ma.map((d) => {
    const r = {};
    goi.cot.forEach((c, i) => {
      r[c] = d[i] ?? null;
    });
    r.san = sanHienTai(r.san); // goi luu truoc khi chuyen san con ghi HNX
    r.kl = Number(r.kl) || 0;
    r.doi = r.gia != null && r.tc != null ? tron2(r.gia - r.tc) : null;
    r.pct = r.doi != null ? (r.doi / r.tc) * 100 : null;
    const giaTinh = r.tb ?? r.gia;
    r.gt = giaTinh ? (r.kl * giaTinh) / 1e6 : 0;
    r.nganh = nganhCuaMa(r.ma) ?? "Khac";
    r.klTb = r.tb20 ? r.kl / r.tb20 : null;
    r.klDk = klDuKien(r.klTb, goi.luc, goi.ngay);
    r.loai = loaiGia(r.gia, { tc: r.tc, tran: r.tran, san: r.gsan });
    r.dau = d.join("|"); // dau van tay cua dong: khong doi thi bang khong ve lai dong do
    return r;
  });
}

// Cac nut loc nhanh tren bang (dem so ma dat theo bo loc san / nganh dang chon).
export const NUT_NHANH = [
  { k: "tang", nhan: "Tăng", mau: "tang", khop: (r) => r.loai === "tang" || r.loai === "tran" },
  { k: "giam", nhan: "Giảm", mau: "giam", khop: (r) => r.loai === "giam" || r.loai === "san" },
  { k: "tran", nhan: "Trần", mau: "tran", khop: (r) => r.loai === "tran" },
  { k: "san", nhan: "Sàn", mau: "san", khop: (r) => r.loai === "san" },
  { k: "dung", nhan: "Đứng giá", mau: "tc", khop: (r) => r.loai === "tc" },
  { k: "kl", nhan: "KL đột biến", moTa: `Khối lượng cả phiên dự kiến từ ${KL_DOT_BIEN} lần trung bình 20 phiên (mã từ ${KL_TB20_TOI_THIEU / 1000} nghìn cổ phiếu/phiên). Trong phiên là số ước tính, có từ khoảng 10:00.`, khop: (r) => r.klDk >= KL_DOT_BIEN && r.tb20 >= KL_TB20_TOI_THIEU },
  { k: "nnMua", nhan: "NN mua ròng", mau: "tang", moTa: `Khối ngoại mua ròng từ ${NN_TOI_THIEU_TY} tỷ đồng.`, khop: (r) => r.nnr != null && r.nnr >= NN_TOI_THIEU_TY * 1000 },
  { k: "nnBan", nhan: "NN bán ròng", mau: "giam", moTa: `Khối ngoại bán ròng từ ${NN_TOI_THIEU_TY} tỷ đồng.`, khop: (r) => r.nnr != null && r.nnr <= -NN_TOI_THIEU_TY * 1000 },
];

// Loc theo danh sach (san / VN30 / theo doi), nganh va o tim ma. tim: "HPG, VN" = ma bat dau bang HPG hoac VN.
export function locDanhSach(ds, { nhom = "tatCa", nganh = "", tim = "", dsTheoDoi = null } = {}) {
  const tu = String(tim).toUpperCase().split(/[^A-Z0-9]+/).filter(Boolean);
  return ds.filter((r) => {
    if (tu.length && !tu.some((t) => r.ma.startsWith(t))) return false;
    if (nganh && r.nganh !== nganh) return false;
    if (nhom === "VN30") return r.vn30 === 1;
    if (nhom === "theoDoi") return !!dsTheoDoi?.has(r.ma);
    if (nhom === "tatCa") return true;
    return r.san === nhom;
  });
}

export const locNhanh = (ds, khoa) => {
  const m = NUT_NHANH.find((x) => x.k === khoa);
  return m ? ds.filter(m.khop) : ds;
};
export const demNut = (ds) => Object.fromEntries(NUT_NHANH.map((n) => [n.k, ds.filter(n.khop).length]));

// Sap xep theo 1 cot; ma chua co so luon nam cuoi du tang hay giam.
export function sapXep(ds, { cot = "ma", chieu = 1 } = {}) {
  return [...ds].sort((a, b) => {
    const x = a[cot], y = b[cot];
    if (x == null && y == null) return a.ma.localeCompare(b.ma);
    if (x == null) return 1;
    if (y == null) return -1;
    const kq = typeof x === "string" ? x.localeCompare(y) : x - y;
    return kq * chieu || a.ma.localeCompare(b.ma);
  });
}

// Toan canh cua 1 danh sach ma: do rong, gia tri theo chieu, theo nganh (% nganh = binh quan theo gia tri giao dich).
export function thongKe(ds) {
  const kq = { so: ds.length, tang: 0, dung: 0, giam: 0, tran: 0, san: 0, gtTang: 0, gtDung: 0, gtGiam: 0, gt: 0, nnr: 0, coNN: false };
  const nganh = new Map();
  for (const r of ds) {
    kq.gt += r.gt;
    if (r.nnr != null) {
      kq.nnr += r.nnr;
      kq.coNN = true;
    }
    if (r.pct == null) continue;
    if (r.doi > 0) {
      kq.tang++;
      kq.gtTang += r.gt;
    } else if (r.doi < 0) {
      kq.giam++;
      kq.gtGiam += r.gt;
    } else {
      kq.dung++;
      kq.gtDung += r.gt;
    }
    if (r.loai === "tran") kq.tran++;
    if (r.loai === "san") kq.san++;
    const n = nganh.get(r.nganh) ?? { nganh: r.nganh, so: 0, gt: 0, gtPct: 0 };
    n.so++;
    n.gt += r.gt;
    n.gtPct += r.gt * r.pct;
    nganh.set(r.nganh, n);
  }
  kq.theoNganh = [...nganh.values()].map((n) => ({ nganh: n.nganh, so: n.so, gt: n.gt, pct: n.gt ? n.gtPct / n.gt : 0 })).sort((a, b) => b.gt - a.gt);
  return kq;
}

// Cot "Nhom": VN30 dung dau, sau do cac nganh theo gia tri giao dich; trong moi nhom ma tang manh xep tren.
export function nhomTheoNganh(ds) {
  const theoPct = (a) => sapXep(a, { cot: "pct", chieu: -1 });
  const tb = (a) => {
    const co = a.filter((r) => r.pct != null);
    return co.length ? co.reduce((s, r) => s + r.pct, 0) / co.length : null;
  };
  const vn30 = ds.filter((r) => r.vn30 === 1);
  const kq = vn30.length ? [{ khoa: "VN30", ds: theoPct(vn30), pct: tb(vn30) }] : [];
  for (const n of thongKe(ds).theoNganh) {
    const con = ds.filter((r) => r.nganh === n.nganh);
    kq.push({ khoa: n.nganh, ds: theoPct(con), pct: tb(con) });
  }
  return kq;
}

// Cac o gia / khoi luong vua doi so voi goi truoc (de nhay nen): Set "MA:cot".
const COT_NHAY = ["gia", "klk", "kl", "mg1", "mk1", "mg2", "mk2", "mg3", "mk3", "bg1", "bk1", "bg2", "bk2", "bg3", "bk3"];
export function oVuaDoi(truoc, moi) {
  const kq = new Set();
  if (!truoc?.length) return kq;
  const cu = new Map(truoc.map((r) => [r.ma, r]));
  for (const r of moi) {
    const c = cu.get(r.ma);
    if (!c) continue;
    for (const k of COT_NHAY) if (c[k] !== r[k]) kq.add(`${r.ma}:${k}`);
  }
  return kq;
}

// Khoi luong gon cho o hep: 12,35tr · 45,6k · 620.
export function klGon(v) {
  const n = Number(v);
  if (v == null || !Number.isFinite(n) || n === 0) return "";
  const so = (x, chuSo) => x.toFixed(chuSo).replace(/\.?0+$/, "").replace(".", ",");
  if (Math.abs(n) >= 1e6) return `${so(n / 1e6, 2)}tr`;
  if (Math.abs(n) >= 1e3) return `${so(n / 1e3, 1)}k`;
  return String(Math.round(n));
}

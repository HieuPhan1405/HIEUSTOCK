// LOP VE (cong cu ke ve) tren bieu do ky thuat (2026-10-13, nang cap cung ngay): canvas phu len bieu do lightweight-charts, luu hinh theo (chi so nen logic, gia) nen khong lech khi keo / thu phong.
// Khong phai React: BieuDoKyThuat tao 1 doi tuong LopVe sau khi tao chart, chi goi cac ham datXxx; moi thay doi (them / sua / xoa) goi onThayDoi(danhSach) de React luu localStorage.
// Cong cu: xuHuong, tia, ngang, doc, chuNhat, fib, thuoc, mui (mui ten), chu (ghi chu), kenh (kenh song song, 3 diem), frvp (Volume Profile cua vung chon: 2 diem = 2 mep thoi gian), gapKhuc (duong dan: bam trai them tung doan, chuot phai / bam dup / Enter ket thuc).
// Ve duoc ca tren CUA SO CHI BAO PHU (RSI, MACD...): hinh do co them truong cua = khoa chi bao, toa do tinh rieng trong cua so do (goc tren trai cua cua so), nen phan hinh hoc dung chung voi cua so gia.
// Cach ve: bam 2 lan, HOAC bam - keo - tha (nhu TradingView). Giu Space (hoac chuot giua) de keo bieu do khi dang chon cong cu. Esc thoat.
// Chinh sua: bam vao hinh de chon, keo than / dau mut; thanh nho hien canh hinh (do day / nhan ban / xoa); Delete xoa; chuot phai chon; Ctrl+Z hoan tac, Ctrl+Y / Ctrl+Shift+Z lam lai.
import { soVN, pctVN } from "@/lib/soVN";
import { CONG_CU_MOI, MAU_MUC_FIB } from "./veCongCuTV";

export const MUC_FIB = [0, 0.236, 0.382, 0.5, 0.618, 0.786, 1];
// FIBONACCI MO RONG DUA TREN XU HUONG (kieu TradingView "Trend-Based Fib Extension", 3 diem A - B - C, tu ve tay): muc = C + m.(B - A). Chi la cong cu ve tham khao.
export const MUC_FIB_MO_RONG = [0, 0.236, 0.382, 0.5, 0.618, 0.786, 1, 1.272, 1.618, 2.618, 3.618, 4.236];
const LA_3_DIEM = (loai) => loai === "kenh" || loai === "fibMoRong";
const LOAI_1_DIEM = ["ngang", "doc", "chu"];
const KHOANG_CHON = 10; // px (chuot); cam ung dung 18
const KHOANG_HIT_GIA = 14; // px: hit nam cham gia O/H/L/C
const NGUONG_KEO = 6; // px: keo xa hon muc nay thi tinh la "bam - keo - tha"
const TOI_DA_LICH_SU = 100;
// Cong cu can du lieu nen (gia / khoi luong) hoac la lenh mua ban: chi co nghia tren cua so gia
export const CHI_VE_TREN_GIA = new Set(["frvp", "hoiQuy", "vwapNeo", "mauThanhNen", "viTheMua", "viTheBan"]);

let boDem = 0;
const taoId = () => `v${Date.now().toString(36)}${(boDem++).toString(36)}`;
const sao = (v) => JSON.parse(JSON.stringify(v));

function khoangCachDoan(px, py, x1, y1, x2, y2, keoDai = false) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const d2 = dx * dx + dy * dy;
  let t = d2 === 0 ? 0 : ((px - x1) * dx + (py - y1) * dy) / d2;
  t = keoDai ? Math.max(0, t) : Math.max(0, Math.min(1, t));
  return Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy));
}

export class LopVe {
  constructor({ khung, goc, chart, series, onThayDoi, onCongCu, onChon, onLichSu, onNhac, onViTriCuaSo }) {
    this.khung = khung; // div chua bieu do (position: relative)
    this.goc = goc || khung; // phan tu goc cua ca khoi bieu do: bam trong do thi phim tat (Ctrl+Z, Delete...) moi co hieu luc
    this.chart = chart;
    this.series = series; // series nen (dung cho truc gia)
    this.onThayDoi = onThayDoi || (() => {});
    this.onCongCu = onCongCu || (() => {}); // goi khi ve xong -> React doi ve con tro
    this.onChon = onChon || (() => {});
    this.onLichSu = onLichSu || (() => {});
    this.onNhac = onNhac || (() => {}); // dong chu nhac ngan (vd cong cu khong dung duoc o cua so phu)
    this.onViTriCuaSo = onViTriCuaSo || (() => {}); // [{ khoa, tren, cao }] moi khi cua so phu doi vi tri / chieu cao
    this.cacO = []; // cua so chi bao phu ve duoc: [{ khoa, series }] - React dua vao moi khi dung lai cac cua so
    this.o = null; // cua so phu dang tinh toa do (null = cua so gia)
    this.cuaVe = null; // khoa cua so cua hinh dang ve do (null = cua so gia)
    this.sigViTri = "";
    this.nhip = 0;
    this.hinh = [];
    this.an = false; // an tat ca hinh ve
    this.khoaHet = false; // khoa: khong chon / keo hinh
    this.bamTuDo = false;
    this.congCu = null; // null = con tro
    this.giu = false; // true: ve xong van giu cong cu de ve tiep
    this.mau = "#F6C544";
    this.nen = [];
    this.hitGia = false; // mac dinh TAT (nam cham gia chi bat khi nguoi dung chon)
    this.chon = null;
    this.dangVe = null; // { loai, p1, p2, p3, buoc }
    this.xuongTai = null; // vi tri bam dau tien (de nhan ra "keo")
    this.keo = null;
    this.space = false;
    this.hoat = false;
    this.tol = KHOANG_CHON;
    this.mauChu = "#9ca3af";
    this.mauNen = "#111827";
    this.sig = "";
    this.huy = false;
    this.ls = [JSON.stringify([])];
    this.vt = 0;
    // VOLUME PROFILE: hoSo = ho so cua vung dang xem (React tinh roi dua vao); nguonHoSo(i1, i2) = ham tinh ho so cho hinh "frvp" (vung chon)
    this.hoSo = null;
    this.nguonHoSo = null;
    this.pbHoSo = 0;
    this.boNhoHoSo = new Map();
    this.canvas = document.createElement("canvas");
    Object.assign(this.canvas.style, { position: "absolute", inset: "0", pointerEvents: "none", zIndex: "5" });
    khung.appendChild(this.canvas);
    this._taoThanh();
    this.xuLyXuong = (e) => this._xuong(e);
    this.xuLyDiChuyen = (e) => this._diChuyen(e);
    this.xuLyLen = (e) => this._len(e);
    this.xuLyPhim = (e) => this._phim(e);
    this.xuLyNha = (e) => this._nhaPhim(e);
    this.xuLyToanCuc = (e) => {
      this.hoat = this.goc.contains(e.target);
    };
    this.xuLyMenu = (e) => this._menu(e);
    this.xuLyMat = () => {
      this.space = false;
    };
    khung.addEventListener("pointerdown", this.xuLyXuong, true);
    khung.addEventListener("pointermove", this.xuLyDiChuyen, true);
    khung.addEventListener("contextmenu", this.xuLyMenu, true);
    window.addEventListener("pointerdown", this.xuLyToanCuc, true);
    window.addEventListener("pointerup", this.xuLyLen, true);
    window.addEventListener("keydown", this.xuLyPhim);
    window.addEventListener("keyup", this.xuLyNha);
    window.addEventListener("blur", this.xuLyMat);
    this.ro = new ResizeObserver(() => this._doiKichThuoc());
    this.ro.observe(khung);
    this._doiKichThuoc();
    const vong = () => {
      if (this.huy) return;
      this._ve(false);
      if (this.nhip++ % 5 === 0) this._baoViTri();
      this.raf = requestAnimationFrame(vong);
    };
    this.raf = requestAnimationFrame(vong);
  }

  // ---------- API cho React ----------
  datCuaSo(ds) {
    this.cacO = Array.isArray(ds) ? ds : [];
    this._ve(true);
    this._baoViTri();
  }
  // Hinh VE NGOAI chi doc (khong chon / keo / luu duoc), vd Auto Fib Extension cua chi bao: ds = [{ id, loai, p1, p2, p3, mau, keoDai }]
  datHinhNgoai(ds) {
    this.hinhNgoai = ds || [];
    this._ve(true);
  }
  // MAU HINH GIA dang chon (chip "Mẫu hình giá"): danh sach RIENG de khong thay mat hinh ngoai cua Auto Fib / cung cau / tu ve (cung chi doc). Loai: mhGap, mhChu, tuDoan.
  datHinhMauHinh(ds) {
    this.hinhMH = ds || [];
    this._ve(true);
  }
  datAn(v) {
    this.an = !!v;
    if (this.an && this.chon) this._chonHinh(null);
    this._ve(true);
  }
  datKhoaHet(v) {
    this.khoaHet = !!v;
    if (this.khoaHet && this.chon) this._chonHinh(null);
    this._ve(true);
  }
  // Ve duong ngang tai 1 gia (menu chuot phai cua bieu do)
  themNgang(gia) {
    if (!this.nen?.length) return;
    this.cuaVe = null;
    this._hoanTat(this._hinhMoi("ngang", { i: this.nen.length - 1, p: gia }));
    this._ve(true);
  }

  datHinh(ds) {
    this.hinh = Array.isArray(ds) ? ds : [];
    if (!this.hinh.some((h) => h.id === this.chon)) this.chon = null;
    this.dangVe = null;
    this.ls = [JSON.stringify(this.hinh)];
    this.vt = 0;
    this._baoLichSu();
    this._ve(true);
  }
  datNen(nen) {
    this.nen = nen || [];
  }
  // Du lieu lam moi bi doi dau (nen cu nhat roi khoi cua so nguon / them nen o dau): `doi(ds)` doi chi so nen moi diem.
  // Ap cho hinh dang co, hinh dang ve / dang keo va ca lich su hoan tac, KHONG ghi them lich su, khong bao luu (diem van dung thoi diem cu).
  dichChiSo(doi) {
    this.hinh = doi(this.hinh);
    this.ls = this.ls.map((c) => JSON.stringify(doi(JSON.parse(c))));
    if (this.dangVe) this.dangVe = doi([this.dangVe])[0];
    if (this.keo?.goc) this.keo = { ...this.keo, goc: doi([this.keo.goc])[0] };
    this._ve(true);
  }
  // Ho so khoi luong cua vung dang xem (null = tat). Ve o mep phai cua so gia.
  datHoSo(hs) {
    this.hoSo = hs || null;
    this._ve(true);
  }
  // Ham (i1, i2) => ho so khoi luong cho khoang nen [i1, i2] - dung cho hinh "frvp". Goi lai moi khi du lieu doi de xoa bo nho dem.
  datNguonHoSo(fn) {
    this.nguonHoSo = fn || null;
    this.pbHoSo++;
    this.boNhoHoSo.clear();
    this._ve(true);
  }
  datCongCu(c) {
    this.congCu = c || null;
    this.dangVe = null;
    this._capNhatCon();
    this._ve(true);
  }
  datGiu(v) {
    this.giu = !!v;
  }
  datMau(m) {
    this.mau = m;
    if (this.chon) {
      const h = this.hinh.find((x) => x.id === this.chon);
      if (h) {
        h.mau = m;
        this._xong();
      }
    }
  }
  datHitGia(v) {
    this.hitGia = !!v;
  }
  datMauGiaoDien({ mo, nen }) {
    this.mauChu = mo || this.mauChu;
    this.mauNen = nen || this.mauNen;
    this._kieuThanh();
    this._ve(true);
  }
  xoaChon() {
    if (!this.chon) return false;
    this.hinh = this.hinh.filter((h) => h.id !== this.chon);
    this.chon = null;
    this.onChon(null);
    this._xong();
    return true;
  }
  xoaHet() {
    if (!this.hinh.length) return;
    this.hinh = [];
    this.chon = null;
    this.onChon(null);
    this._xong();
  }
  nhanBan() {
    const h = this.hinh.find((x) => x.id === this.chon);
    if (!h) return;
    const b = sao(h);
    b.id = taoId();
    b.p1.i += 3;
    if (b.p2) b.p2.i += 3;
    if (b.p3) b.p3.i += 3;
    if (b.ds) {
      for (const q of b.ds) q.i += 3;
      b.p1 = b.ds[0];
    }
    this.hinh.push(b);
    this.chon = b.id;
    this.onChon(b.id);
    this._xong();
  }
  doiDam() {
    const h = this.hinh.find((x) => x.id === this.chon);
    if (!h) return;
    const cur = h.dam || 1.5;
    h.dam = cur < 1.6 ? 2.5 : cur < 2.6 ? 4 : 1.5;
    this._xong();
  }
  hoanTac() {
    if (this.vt <= 0) return false;
    this.vt--;
    this._ap(this.ls[this.vt]);
    return true;
  }
  lamLai() {
    if (this.vt >= this.ls.length - 1) return false;
    this.vt++;
    this._ap(this.ls[this.vt]);
    return true;
  }
  huyLop() {
    this.huy = true;
    cancelAnimationFrame(this.raf);
    this.khung.removeEventListener("pointerdown", this.xuLyXuong, true);
    this.khung.removeEventListener("pointermove", this.xuLyDiChuyen, true);
    this.khung.removeEventListener("contextmenu", this.xuLyMenu, true);
    window.removeEventListener("pointerdown", this.xuLyToanCuc, true);
    window.removeEventListener("pointerup", this.xuLyLen, true);
    window.removeEventListener("keydown", this.xuLyPhim);
    window.removeEventListener("keyup", this.xuLyNha);
    window.removeEventListener("blur", this.xuLyMat);
    this.ro.disconnect();
    this.canvas.remove();
    this.thanh.remove();
    this.khung.style.touchAction = "";
  }

  // ---------- noi bo ----------
  _ap(chuoi) {
    this.hinh = JSON.parse(chuoi);
    if (!this.hinh.some((h) => h.id === this.chon)) {
      this.chon = null;
      this.onChon(null);
    }
    this.dangVe = null;
    this.onThayDoi(this.hinh.map((h) => ({ ...h })));
    this._baoLichSu();
    this._ve(true);
  }
  _baoLichSu() {
    this.onLichSu({ coHoanTac: this.vt > 0, coLamLai: this.vt < this.ls.length - 1 });
  }
  // Ghi nhan 1 thay doi da hoan tat: luu lich su (neu co doi that su), bao React luu localStorage.
  _xong() {
    const s = JSON.stringify(this.hinh);
    if (s !== this.ls[this.vt]) {
      this.ls = this.ls.slice(0, this.vt + 1);
      this.ls.push(s);
      if (this.ls.length > TOI_DA_LICH_SU) this.ls.shift();
      this.vt = this.ls.length - 1;
    }
    this.onThayDoi(this.hinh.map((h) => ({ ...h })));
    this._baoLichSu();
    this._ve(true);
  }
  _capNhatCon() {
    this.khung.style.cursor = this.congCu ? (this.space ? "grab" : "crosshair") : "";
    // cam ung: dang ve / dang chon hinh thi khong de trinh duyet cuon trang
    this.khung.style.touchAction = this.congCu || this.chon ? "none" : "";
  }
  _doiKichThuoc() {
    const r = this.khung.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;
    this.rong = r.width;
    this.cao = r.height;
    // Kich thuoc CSS PHAI dat ro (canvas la phan tu thay the, "inset: 0" khong keo gian no): neu khong, man hinh phong to 125% / 150% se ve lech hinh so voi con tro.
    this.canvas.style.width = `${r.width}px`;
    this.canvas.style.height = `${r.height}px`;
    this.canvas.width = Math.max(1, Math.round(r.width * dpr));
    this.canvas.height = Math.max(1, Math.round(r.height * dpr));
    this.dpr = dpr;
    this._ve(true);
  }
  _x(i) {
    // chi so LE (hinh ve dung chung moi khung: diem doi tu thoi diem sang chi so nen co the nam giua 2 nen) - logicalToCoordinate chi dung voi so nguyen -> noi suy
    const ts = this.chart.timeScale();
    const k = Math.floor(i);
    if (k === i) {
      const x = ts.logicalToCoordinate(i);
      return x == null ? null : x;
    }
    const a = ts.logicalToCoordinate(k), b = ts.logicalToCoordinate(k + 1);
    return a == null || b == null ? null : a + (b - a) * (i - k);
  }
  // series quyet dinh truc doc cua cua so dang tinh toa do
  _truc() {
    return this.o ? this.o.series : this.series;
  }
  _y(p) {
    const y = this._truc().priceToCoordinate(p);
    return y == null ? null : y;
  }

  // ---------- cua so chi bao phu ----------
  // vi tri (px, tinh trong this.khung) cua 1 cua so phu; null = dang khong hien
  _khungO(khoa) {
    const c = this.cacO.find((v) => v.khoa === khoa);
    if (!c) return null;
    try {
      const el = c.series.getPane().getHTMLElement();
      if (!el) return null;
      const r = el.getBoundingClientRect(), k = this.khung.getBoundingClientRect();
      return r.height > 0 ? { khoa, series: c.series, tren: r.top - k.top, cao: r.height } : null;
    } catch {
      return null; // series vua bi go
    }
  }
  // chay fn trong he toa do cua cua so o (null = cua so gia)
  _trong(o, fn) {
    const cu = this.o;
    this.o = o;
    try {
      return fn();
    } finally {
      this.o = cu;
    }
  }
  // cua so nam tai diem y (px trong this.khung): null = cua so gia, undefined = vach ngan / truc thoi gian
  _oTai(y) {
    if (y <= this._chuKhungGia().H) return null;
    for (const c of this.cacO) {
      const o = this._khungO(c.khoa);
      if (o && y >= o.tren && y <= o.tren + o.cao) return o;
    }
    return undefined;
  }
  // cua so theo khoa cua hinh: null = cua so gia, undefined = cua so do khong con hien
  _oCua(khoa) {
    return khoa ? this._khungO(khoa) ?? undefined : null;
  }
  // doi y trong this.khung sang y trong cua so o; o cua so phu thi giu diem nam trong cua so
  _yTrong(o, y) {
    return o ? Math.max(0, Math.min(o.cao, y - o.tren)) : y;
  }
  _baoViTri() {
    const ds = [];
    for (const c of this.cacO) {
      const o = this._khungO(c.khoa);
      if (o) ds.push({ khoa: c.khoa, tren: Math.round(o.tren), cao: Math.round(o.cao) });
    }
    const sig = ds.map((v) => `${v.khoa}:${v.tren}:${v.cao}`).join(";");
    if (sig !== this.sigViTri) {
      this.sigViTri = sig;
      this.onViTriCuaSo(ds);
    }
  }
  _toaDo(e) {
    const r = this.khung.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  }
  _chiDiem(x, y, hit = true) {
    const l = this.chart.timeScale().coordinateToLogical(x);
    const p = this._truc().coordinateToPrice(y);
    if (l == null || p == null) return null;
    if (hit && this.hitGia && !this.o) {
      const idx = Math.round(l);
      const b = this.nen[idx];
      if (b) {
        let tot = null;
        for (const gia of [b.o, b.h, b.l, b.c]) {
          const yy = this._y(gia);
          if (yy != null) {
            const d = Math.abs(yy - y);
            if (d < KHOANG_HIT_GIA && (tot == null || d < tot.d)) tot = { d, gia };
          }
        }
        if (tot) return { i: idx, p: tot.gia };
      }
    }
    return { i: l, p };
  }
  _diemPx(pt) {
    if (!pt) return null;
    const x = this._x(pt.i);
    const y = this._y(pt.p);
    return x == null || y == null ? null : { x, y };
  }
  _chuKhungGia() {
    const k = this.chart.paneSize ? this.chart.paneSize(0) : null;
    return { W: k?.width ?? this.rong, H: k?.height ?? this.cao };
  }
  // kich thuoc cua so dang tinh toa do
  _chuKhungVe() {
    const g = this._chuKhungGia();
    return this.o ? { W: g.W, H: this.o.cao } : g;
  }
  _rongChu(h) {
    const ctx = this.canvas.getContext("2d");
    ctx.font = "600 13px 'Open Sans', sans-serif";
    return ctx.measureText(h.chu || "").width;
  }
  // doan song song thu 2 cua kenh: tra ve { a2, b2 } theo px
  _kenh2(h, a, b) {
    const c = this._diemPx(h.p3);
    if (!c) return null;
    const m = b.x === a.x ? 0 : (b.y - a.y) / (b.x - a.x);
    const dy = c.y - (a.y + m * (c.x - a.x));
    return { a2: { x: a.x, y: a.y + dy }, b2: { x: b.x, y: b.y + dy }, c };
  }

  // hit test mot hinh: tra ve { cham: 'p1'|'p2'|'p3'|'than' } hoac null
  _hit(h, x, y) {
    const dm = CONG_CU_MOI[h.loai];
    if (dm && h.ds) return this._hitMoi(h, dm, x, y);
    if (h.loai === "frvp") {
      const k = this._khungFrvp(h);
      if (!k) return null;
      if (Math.hypot(x - k.a.x, y - k.yGiua) <= this.tol + 2) return { cham: "p1" };
      if (Math.hypot(x - k.b.x, y - k.yGiua) <= this.tol + 2) return { cham: "p2" };
      return x >= k.x1 - this.tol && x <= k.x2 + this.tol && y >= k.yTren - this.tol && y <= k.yDuoi + this.tol ? { cham: "than" } : null;
    }
    if (h.loai === "gapKhuc") {
      const px = (h.ds || []).map((p) => this._diemPx(p));
      for (let k = 0; k < px.length; k++) if (px[k] && Math.hypot(x - px[k].x, y - px[k].y) <= this.tol + 2) return { cham: `d${k}` };
      for (let k = 1; k < px.length; k++) if (px[k - 1] && px[k] && khoangCachDoan(x, y, px[k - 1].x, px[k - 1].y, px[k].x, px[k].y) <= this.tol) return { cham: "than" };
      return null;
    }
    const a = this._diemPx(h.p1);
    if (!a) return null;
    const T = this.tol;
    if (Math.hypot(x - a.x, y - a.y) <= T + 2) return { cham: "p1" };
    const { W } = this._chuKhungVe();
    if (h.loai === "ngang") return Math.abs(y - a.y) <= T ? { cham: "than" } : null;
    if (h.loai === "doc") return Math.abs(x - a.x) <= T ? { cham: "than" } : null;
    if (h.loai === "chu") {
      const w = this._rongChu(h);
      return x >= a.x - 4 && x <= a.x + w + 6 && Math.abs(y - a.y) <= 11 ? { cham: "than" } : null;
    }
    const b = h.p2 ? this._diemPx(h.p2) : null;
    if (!b) return null;
    if (Math.hypot(x - b.x, y - b.y) <= T + 2) return { cham: "p2" };
    // Thuoc do kieu TradingView = hinh chu nhat: bam ben trong (hoac sat vien) la chon / keo ca hinh
    if (h.loai === "thuoc") return x >= Math.min(a.x, b.x) - T && x <= Math.max(a.x, b.x) + T && y >= Math.min(a.y, b.y) - T && y <= Math.max(a.y, b.y) + T ? { cham: "than" } : null;
    if (h.loai === "xuHuong" || h.loai === "mui") return khoangCachDoan(x, y, a.x, a.y, b.x, b.y) <= T ? { cham: "than" } : null;
    if (h.loai === "tia") return khoangCachDoan(x, y, a.x, a.y, b.x, b.y, true) <= T ? { cham: "than" } : null;
    if (h.loai === "kenh") {
      const k = this._kenh2(h, a, b);
      if (!k) return khoangCachDoan(x, y, a.x, a.y, b.x, b.y) <= T ? { cham: "than" } : null;
      if (Math.hypot(x - k.c.x, y - k.c.y) <= T + 2) return { cham: "p3" };
      if (khoangCachDoan(x, y, a.x, a.y, b.x, b.y) <= T || khoangCachDoan(x, y, k.a2.x, k.a2.y, k.b2.x, k.b2.y) <= T) return { cham: "than" };
      return null;
    }
    if (h.loai === "fibMoRong") {
      const c = h.p3 ? this._diemPx(h.p3) : null;
      if (!c) return khoangCachDoan(x, y, a.x, a.y, b.x, b.y) <= T ? { cham: "than" } : null;
      if (Math.hypot(x - c.x, y - c.y) <= T + 2) return { cham: "p3" };
      const { W: Wc } = this._chuKhungVe();
      if (khoangCachDoan(x, y, a.x, a.y, b.x, b.y) <= T || khoangCachDoan(x, y, b.x, b.y, c.x, c.y) <= T) return { cham: "than" };
      const xa = Math.min(a.x, b.x, c.x), xb = Math.max(a.x, b.x, c.x);
      for (const m of h.mucChon ?? MUC_FIB_MO_RONG) {
        const yy = this._y(h.p3.p + (h.p2.p - h.p1.p) * m);
        if (yy != null && x >= xa - T && x <= Math.min(xb + T, Wc)) if (Math.abs(y - yy) <= T) return { cham: "than" };
      }
      return null;
    }
    if (h.loai === "chuNhat") {
      const x1 = Math.min(a.x, b.x), x2 = Math.max(a.x, b.x), y1 = Math.min(a.y, b.y), y2 = Math.max(a.y, b.y);
      const trong = x >= x1 - T && x <= x2 + T && y >= y1 - T && y <= y2 + T;
      // chon duoc ca khi bam vao BEN TRONG hinh (de tim hon la chi canh vien)
      return trong ? { cham: "than" } : null;
    }
    if (h.loai === "fib") {
      const x1 = Math.min(a.x, b.x), x2 = Math.max(a.x, b.x);
      for (const m of MUC_FIB) {
        const yy = this._y(h.p1.p + (h.p2.p - h.p1.p) * m);
        if (yy != null && x >= x1 - T && x <= Math.min(x2 + T, W)) if (Math.abs(y - yy) <= T) return { cham: "than" };
      }
      if (khoangCachDoan(x, y, a.x, a.y, b.x, b.y) <= T) return { cham: "than" };
    }
    return null;
  }
  _hitMoi(h, dm, x, y) {
    const px = h.ds.map((q) => this._diemPx(q));
    if (px.some((q) => !q)) return null;
    const T = this.tol;
    if (!dm.tuDo) for (let k = px.length - 1; k >= 0; k--) if (Math.hypot(x - px[k].x, y - px[k].y) <= T + 2) return { cham: `d${k}` };
    const nt = this._hinhHocAnToan(dm, h, px);
    return this._hitNguyenThuy(nt, x, y, T) ? { cham: "than" } : null;
  }
  _timHinh(x, y) {
    if (this.an || this.khoaHet) return null;
    // uu tien hinh dang chon, roi tu tren xuong (hinh moi nhat truoc)
    const khoaO = this.o?.khoa ?? null;
    const ds = this.hinh.filter((h) => (h.cua ?? null) === khoaO).reverse();
    if (this.chon) ds.sort((a, b) => (a.id === this.chon ? -1 : b.id === this.chon ? 1 : 0));
    for (const h of ds) {
      const k = this._hit(h, x, y);
      if (k) return { h, ...k };
    }
    return null;
  }
  _chonHinh(id) {
    this.chon = id;
    this.onChon(id);
    this._capNhatCon();
  }
  _hoanTat(h) {
    if (this.cuaVe) h.cua = this.cuaVe;
    this.cuaVe = null;
    this.hinh.push(h);
    this.dangVe = null;
    this._chonHinh(h.id);
    if (!this.giu) {
      this.congCu = null;
      this.onCongCu(null);
    }
    this._capNhatCon();
    this._xong();
  }
  _hinhMoi(loai, p1, p2, p3) {
    const h = { id: taoId(), loai, p1, mau: this.mau, dam: 1.5 };
    if (p2) h.p2 = p2;
    if (p3) h.p3 = p3;
    return h;
  }

  _xuong(e) {
    if (this.huy || e.button !== 0) return;
    if (this.thanh.contains(e.target)) return; // bam vao thanh nho: de nut xu ly
    const g = this._toaDo(e);
    const { W, H } = this._chuKhungGia();
    if (g.x > W + 2) return; // vung truc gia: de bieu do xu ly
    this.tol = e.pointerType === "touch" ? 18 : KHOANG_CHON;
    let o;
    if (this.congCu && this.dangVe) {
      // dang ve do: cac diem sau phai nam trong dung cua so da bat dau
      o = this._oCua(this.cuaVe);
      if (o === undefined) return;
      if (o ? g.y < o.tren || g.y > o.tren + o.cao : g.y > H) return;
    } else o = this._oTai(g.y);
    if (o === undefined) {
      // vach ngan giua cac cua so / truc thoi gian: de bieu do xu ly
      if (!this.congCu && this.chon) {
        this._chonHinh(null);
        this._ve(true);
      }
      return;
    }
    this._trong(o, () => this._xuongTrong(e, g.x, o ? g.y - o.tren : g.y));
  }
  _xuongTrong(e, x, y) {
    if (this.congCu) {
      if (this.space) return; // giu Space: keo bieu do
      if (this.o && CHI_VE_TREN_GIA.has(this.congCu)) {
        e.stopPropagation();
        e.preventDefault();
        this.onNhac("Công cụ này cần dữ liệu nến nên chỉ dùng trên khung giá.");
        return;
      }
      if (!this.dangVe) this.cuaVe = this.o?.khoa ?? null;
      e.stopPropagation();
      e.preventDefault();
      const pt = this._chiDiem(x, y);
      if (!pt) return;
      const c = this.congCu;
      const dm = CONG_CU_MOI[c];
      if (dm) {
        this._xuongMoi(dm, c, pt, x, y);
        return;
      }
      if (LOAI_1_DIEM.includes(c)) {
        const h = this._hinhMoi(c, pt);
        if (c === "chu") {
          const t = window.prompt("Nội dung ghi chú:", "");
          if (!t || !t.trim()) {
            this.dangVe = null;
            this._ve(true);
            return;
          }
          h.chu = t.trim().slice(0, 80);
        }
        this._hoanTat(h);
        return;
      }
      if (c === "gapKhuc") {
        // duong dan: moi lan bam trai them 1 diem (1 doan); chuot phai / bam dup / Enter moi dung
        if (!this.dangVe) {
          this.dangVe = { loai: c, p1: pt, p2: pt, ds: [pt], cur: pt, buoc: 3 };
        } else {
          const cuoi = this._diemPx(this.dangVe.ds[this.dangVe.ds.length - 1]);
          if (cuoi && Math.hypot(x - cuoi.x, y - cuoi.y) < 4) this._ketThucGapKhuc(); // bam dup tai diem cuoi = ket thuc
          else this.dangVe.ds.push(pt);
        }
        this._ve(true);
        return;
      }
      if (!this.dangVe) {
        this.dangVe = { loai: c, p1: pt, p2: pt, p3: null, buoc: 1 };
        this.xuongTai = { x, y };
      } else if (this.dangVe.buoc === 1) {
        const a = this._diemPx(this.dangVe.p1);
        if (a && Math.hypot(x - a.x, y - a.y) < 3) return; // bam trung diem dau: bo qua
        this._datDiem2(pt);
      } else {
        this.dangVe.p3 = pt;
        const d = this.dangVe;
        this._hoanTat(this._hinhMoi(d.loai, d.p1, d.p2, d.p3));
        return;
      }
      this._ve(true);
      return;
    }
    // khong co cong cu: chon / keo hinh co san
    const k = this._timHinh(x, y);
    if (k) {
      e.stopPropagation();
      e.preventDefault();
      this._chonHinh(k.h.id);
      const cua = this.o?.khoa ?? null;
      if (k.cham === "p1" || k.cham === "p2" || k.cham === "p3" || /^d\d+$/.test(k.cham)) this.keo = { id: k.h.id, diem: k.cham, loai: "diem", cua };
      else this.keo = { id: k.h.id, diem: "than", loai: "than", x0: x, y0: y, goc: sao(k.h), cua };
      this._ve(true);
    } else if (this.chon) {
      this._chonHinh(null);
      this._ve(true);
    }
  }
  _esNhieu() {
    const d = this.dangVe;
    return !!d && (d.loai === "gapKhuc" || !!d.nhieu);
  }
  // Tao hinh cho cong cu thuoc bo moi (veCongCuTV.js): 1 diem / n diem co dinh / nhieu diem (khep kin) / ve tu do
  _xuongMoi(dm, c, pt, x, y) {
    if (dm.tuDo) {
      this.dangVe = { loai: c, p1: pt, ds: [pt], tuDo: true, buoc: 9 };
      this.bamTuDo = true;
      this._ve(true);
      return;
    }
    if (dm.n === 1) {
      const h = { id: taoId(), loai: c, p1: pt, ds: [pt], mau: this.mau, dam: 1.5 };
      if (dm.hoiChu) {
        const t = window.prompt(dm.hoiChu, "");
        if ((!t || !t.trim()) && !dm.chuTuyChon) {
          this.dangVe = null;
          this._ve(true);
          return;
        }
        if (t && t.trim()) h.chu = t.trim().slice(0, 80);
      }
      this._hoanTat(h);
      return;
    }
    if (dm.n === "nhieu") {
      if (!this.dangVe) this.dangVe = { loai: c, p1: pt, ds: [pt], cur: pt, buoc: 3, nhieu: true };
      else {
        const cuoi = this._diemPx(this.dangVe.ds[this.dangVe.ds.length - 1]);
        if (cuoi && Math.hypot(x - cuoi.x, y - cuoi.y) < 4) this._ketThucGapKhuc();
        else this.dangVe.ds.push(pt);
      }
      this._ve(true);
      return;
    }
    if (!this.dangVe) {
      this.dangVe = { loai: c, p1: pt, ds: [pt, pt], moi: true, buoc: 1, n: dm.n };
      this.xuongTai = { x, y };
      this._ve(true);
      return;
    }
    const d = this.dangVe;
    const truoc = this._diemPx(d.ds[d.ds.length - 2]);
    if (truoc && Math.hypot(x - truoc.x, y - truoc.y) < 3) return; // bam trung diem truoc: bo qua
    this._datDiem2(pt);
    this._ve(true);
  }
  _hinhNhieu(d) {
    const dm = CONG_CU_MOI[d.loai];
    const h = { id: taoId(), loai: d.loai, p1: d.ds[0], ds: d.ds.slice(0, d.n ?? d.ds.length), mau: this.mau, dam: dm?.tuDo ? 2 : 1.5 };
    if (dm?.hoiChu) {
      const t = window.prompt(dm.hoiChu, "");
      if (t && t.trim()) h.chu = t.trim().slice(0, 80);
      else if (!dm.chuTuyChon) return null;
    }
    return h;
  }
  _ketThucGapKhuc() {
    const d = this.dangVe;
    if (!d || !(d.loai === "gapKhuc" || d.nhieu)) return false;
    const toiThieu = d.nhieu && CONG_CU_MOI[d.loai]?.dong ? 3 : 2;
    if (d.ds.length < toiThieu) {
      this.dangVe = null;
      this._ve(true);
      return false;
    }
    const h = { id: taoId(), loai: d.loai, p1: d.ds[0], ds: d.ds, mau: this.mau, dam: 1.5 };
    this._hoanTat(h);
    return true;
  }
  // dat diem thu 2: kenh song song can them diem thu 3, cac hinh con lai hoan tat
  _datDiem2(pt) {
    const d = this.dangVe;
    if (d.moi) {
      d.ds[d.ds.length - 1] = pt;
      if (d.ds.length >= d.n) {
        const h = this._hinhNhieu(d);
        if (h) this._hoanTat(h);
        else {
          this.dangVe = null;
          this._ve(true);
        }
        return;
      }
      d.ds.push(pt);
      d.buoc = 2;
      this.xuongTai = null;
      return;
    }
    d.p2 = pt;
    if (LA_3_DIEM(d.loai)) {
      d.buoc = 2;
      d.p3 = pt;
      this.xuongTai = null;
      return;
    }
    this._hoanTat(this._hinhMoi(d.loai, d.p1, d.p2));
  }
  _diChuyen(e) {
    if (this.huy) return;
    const g = this._toaDo(e);
    this.tol = e.pointerType === "touch" ? 18 : KHOANG_CHON;
    // toa do tinh theo cua so cua hinh dang ve / dang keo; chi re chuot thi theo cua so duoi con tro
    let o;
    if (this.congCu && this.dangVe) o = this._oCua(this.cuaVe);
    else if (this.keo) o = this._oCua(this.keo.cua);
    else if (this.congCu) return;
    else o = this._oTai(g.y);
    if (o === undefined) {
      if (!this.keo && !this.dangVe) this.khung.style.cursor = "";
      return;
    }
    this._trong(o, () => this._diChuyenTrong(e, g.x, this._yTrong(o, g.y)));
  }
  _diChuyenTrong(e, x, y) {
    if (this.congCu && this.dangVe) {
      const pt = this._chiDiem(x, y);
      const dv = this.dangVe;
      if (dv.tuDo) {
        if (this.bamTuDo && pt) {
          const cuoi = this._diemPx(dv.ds[dv.ds.length - 1]);
          if (!cuoi || Math.hypot(x - cuoi.x, y - cuoi.y) > 2.5) dv.ds.push(pt);
        }
        this._ve(true);
        return;
      }
      if (dv.nhieu) {
        if (pt) dv.cur = pt;
        this._ve(true);
        return;
      }
      if (dv.moi) {
        if (pt) dv.ds[dv.ds.length - 1] = pt;
        this._ve(true);
        return;
      }
      if (this.dangVe.loai === "gapKhuc") {
        if (pt) this.dangVe.cur = pt;
        this._ve(true);
        return;
      }
      if (pt) {
        if (this.dangVe.buoc === 2) this.dangVe.p3 = pt;
        else this.dangVe.p2 = pt;
      }
      this._ve(true);
      return;
    }
    if (this.keo) {
      e.stopPropagation();
      const h = this.hinh.find((v) => v.id === this.keo.id);
      if (!h) return;
      if (this.keo.loai === "diem") {
        const pt = this._chiDiem(x, y);
        if (pt) {
          if (/^d\d+$/.test(this.keo.diem) && h.ds) {
            h.ds[Number(this.keo.diem.slice(1))] = pt;
            h.p1 = h.ds[0];
          } else h[this.keo.diem] = pt;
        }
      } else {
        const l0 = this.chart.timeScale().coordinateToLogical(this.keo.x0);
        const l1 = this.chart.timeScale().coordinateToLogical(x);
        const p0 = this._truc().coordinateToPrice(this.keo.y0);
        const p1 = this._truc().coordinateToPrice(y);
        if (l0 != null && l1 != null && p0 != null && p1 != null) {
          const di = l1 - l0;
          const dp = p1 - p0;
          for (const k of ["p1", "p2", "p3"]) if (this.keo.goc[k]) h[k] = { i: this.keo.goc[k].i + di, p: this.keo.goc[k].p + dp };
          if (this.keo.goc.ds) {
            h.ds = this.keo.goc.ds.map((q) => ({ i: q.i + di, p: q.p + dp }));
            h.p1 = h.ds[0];
          }
        }
      }
      this._ve(true);
      return;
    }
    if (!this.congCu) {
      const { W, H } = this._chuKhungVe();
      const k = x <= W && y <= H ? this._timHinh(x, y) : null;
      this.khung.style.cursor = k ? (k.cham === "than" ? "move" : "grab") : "";
    }
  }
  _len(e) {
    if (this.bamTuDo) {
      this.bamTuDo = false;
      const d = this.dangVe;
      if (d?.tuDo) {
        if (d.ds.length >= 2) this._hoanTat({ id: taoId(), loai: d.loai, p1: d.ds[0], ds: d.ds, mau: this.mau, dam: d.loai === "butDanhDau" ? 1.5 : 2 });
        else {
          this.dangVe = null;
          this._ve(true);
        }
      }
    }
    if (this.keo) {
      this.keo = null;
      this._xong();
    }
    // bam - keo - tha: tha chuot xa diem bam dau thi chot diem 2
    if (this.xuongTai && this.dangVe && this.dangVe.buoc === 1 && this.congCu) {
      const g = this._toaDo(e);
      const o = this._oCua(this.cuaVe);
      if (o !== undefined)
        this._trong(o, () => {
          const x = g.x, y = this._yTrong(o, g.y);
          if (Math.hypot(x - this.xuongTai.x, y - this.xuongTai.y) > NGUONG_KEO) {
            const pt = this._chiDiem(x, y);
            if (pt) this._datDiem2(pt);
          }
        });
    }
    this.xuongTai = null;
  }
  _menu(e) {
    // chuot phai len hinh: chon hinh + hien thanh nho, khong mo menu cua trinh duyet
    const g = this._toaDo(e);
    const { W } = this._chuKhungGia();
    const o = this._oTai(g.y);
    if (this.congCu) {
      // dang ve: chuot phai khong mo menu trinh duyet; voi duong dan thi la lenh KET THUC
      if (g.x <= W && o !== undefined) {
        e.preventDefault();
        e.stopPropagation();
        if (this._esNhieu()) this._ketThucGapKhuc();
      }
      return;
    }
    if (g.x > W || o === undefined) return;
    const k = this._trong(o, () => this._timHinh(g.x, o ? g.y - o.tren : g.y));
    if (k) {
      e.preventDefault();
      e.stopPropagation();
      this._chonHinh(k.h.id);
      this._ve(true);
    }
  }
  _trongONhap() {
    const t = document.activeElement?.tagName;
    return t === "INPUT" || t === "TEXTAREA" || t === "SELECT";
  }
  _phim(e) {
    if (this.huy) return;
    const trongONhap = this._trongONhap();
    if (e.code === "Space" && this.hoat && this.congCu && !trongONhap) {
      e.preventDefault(); // khong cuon trang
      if (!this.space) {
        this.space = true;
        this._capNhatCon();
      }
      return;
    }
    if ((e.ctrlKey || e.metaKey) && !trongONhap && this.hoat) {
      const k = e.key.toLowerCase();
      if (k === "z" && !e.shiftKey) {
        e.preventDefault();
        this.hoanTac();
        return;
      }
      if (k === "y" || (k === "z" && e.shiftKey)) {
        e.preventDefault();
        this.lamLai();
        return;
      }
    }
    if (e.key === "Enter" && this._esNhieu() && !trongONhap) {
      e.preventDefault();
      this._ketThucGapKhuc();
      return;
    }
    if (e.key === "Escape") {
      if (this._esNhieu() && this.dangVe.ds.length >= 2 && this._ketThucGapKhuc()) return; // Esc chot duong dan dang ve
      if (this.dangVe || this.congCu) {
        this.dangVe = null;
        this.congCu = null;
        this._capNhatCon();
        this.onCongCu(null);
        this._ve(true);
      } else if (this.chon) {
        this._chonHinh(null);
        this._ve(true);
      }
      return;
    }
    if ((e.key === "Delete" || e.key === "Backspace") && this.chon && !trongONhap && (this.hoat || this.chon)) {
      e.preventDefault();
      this.xoaChon();
    }
  }
  _nhaPhim(e) {
    if (e.code === "Space" && this.space) {
      e.preventDefault(); // nut dang duoc focus khong bi "bam" bang phim Space
      this.space = false;
      this._capNhatCon();
    }
  }

  // thanh nho canh hinh dang chon
  _taoThanh() {
    const t = document.createElement("div");
    Object.assign(t.style, { position: "absolute", zIndex: "11", display: "none", gap: "2px", padding: "3px", borderRadius: "8px", font: "600 11px 'Open Sans', sans-serif", userSelect: "none", boxShadow: "0 4px 14px rgba(0,0,0,0.35)" });
    const nut = (nhan, tieuDe, fn, doNguyHiem) => {
      const b = document.createElement("button");
      b.type = "button";
      b.textContent = nhan;
      b.title = tieuDe;
      Object.assign(b.style, { padding: "3px 8px", borderRadius: "6px", border: "0", cursor: "pointer", background: "transparent", font: "inherit", color: doNguyHiem ? "#EF4444" : "inherit" });
      b.addEventListener("click", (e) => {
        e.stopPropagation();
        fn();
      });
      t.appendChild(b);
    };
    nut("Dày nét", "Đổi độ dày nét", () => this.doiDam());
    nut("Nhân bản", "Sao chép hình này", () => this.nhanBan());
    nut("Xóa", "Xóa hình (phím Delete)", () => this.xoaChon(), true);
    this.thanh = t;
    this._kieuThanh();
    this.khung.appendChild(t);
  }
  _kieuThanh() {
    if (!this.thanh) return;
    Object.assign(this.thanh.style, { background: this.mauNen, border: `1px solid ${this.mauChu}`, color: this.mauChu === "#9ca3af" ? "#e5e7eb" : this.mauChu });
  }
  _datThanh(W, H, ds) {
    const h = this.chon && !this.keo && !this.dangVe ? ds.find((v) => v.id === this.chon) : null;
    const o = h ? this._oCua(h.cua) : null;
    if (o === undefined) {
      this.thanh.style.display = "none";
      return;
    }
    this._trong(o, () => this._datThanhTrong(h, W, o ? o.cao : H, o ? o.tren : 0, ds));
  }
  _datThanhTrong(h, W, H, tren, ds) {
    const a = h ? this._diemPx(h.p1) : null;
    if (!h || !a || !ds) {
      this.thanh.style.display = "none";
      return;
    }
    let ax = a.x, ay = a.y;
    if (h.loai === "ngang") ax = W / 2;
    if (h.loai === "doc") ay = 30;
    if (h && h.ds && CONG_CU_MOI[h.loai]) {
      const ps = h.ds.map((q) => this._diemPx(q)).filter(Boolean);
      if (ps.length) {
        const t = ps.reduce((m, q) => (q.y < m.y ? q : m));
        ax = t.x;
        ay = t.y;
      }
    }
    if (h.p2) {
      const b = this._diemPx(h.p2);
      if (b && b.y < ay) {
        ax = b.x;
        ay = b.y;
      }
    }
    this.thanh.style.display = "flex";
    const w = this.thanh.offsetWidth || 190;
    const left = Math.max(4, Math.min(ax - w / 2, W - w - 4));
    const top = ay - 40 < 4 ? ay + 14 : ay - 40;
    this.thanh.style.left = `${left}px`;
    this.thanh.style.top = `${tren + Math.max(4, Math.min(top, H - 34))}px`;
  }

  // ---------- volume profile ----------
  _hoSoHinh(h) {
    if (!this.nguonHoSo || !h.p2) return null;
    const i1 = Math.round(Math.min(h.p1.i, h.p2.i)), i2 = Math.round(Math.max(h.p1.i, h.p2.i));
    const khoa = `${i1}|${i2}|${this.pbHoSo}`;
    if (this.boNhoHoSo.has(khoa)) return this.boNhoHoSo.get(khoa);
    let hs = null;
    try {
      hs = this.nguonHoSo(i1, i2);
    } catch {
      hs = null;
    }
    if (this.boNhoHoSo.size > 60) this.boNhoHoSo.clear();
    this.boNhoHoSo.set(khoa, hs);
    return hs;
  }
  // Khung hinh hoc cua hinh "frvp": 2 mep doc + dai gia cua ho so (de ve va de bat chuot)
  _khungFrvp(h) {
    const a = this._diemPx(h.p1), b = h.p2 ? this._diemPx(h.p2) : null;
    if (!a || !b) return null;
    const hs = this._hoSoHinh(h);
    let yTren = Math.min(a.y, b.y), yDuoi = Math.max(a.y, b.y);
    if (hs) {
      const y1 = this._y(hs.giaCao), y2 = this._y(hs.giaThap);
      if (y1 != null && y2 != null) {
        yTren = y1;
        yDuoi = y2;
      }
    }
    return { a, b, hs, x1: Math.min(a.x, b.x), x2: Math.max(a.x, b.x), yTren, yDuoi, yGiua: (yTren + yDuoi) / 2 };
  }
  // Ve 1 ho so: cac thanh ngang (xanh = KL nen tang, do = KL nen giam; trong vung gia tri dam hon), duong POC, VAH, VAL.
  //   neoPhai = true : thanh moc tu xGoc keo sang TRAI (ho so vung dang xem, mep phai cua so gia), duong POC / VAH / VAL chay het be ngang [xDuong1, xDuong2]
  //   neoPhai = false: thanh moc tu xGoc keo sang PHAI (ho so vung chon)
  _veHoSo(ctx, hs, { xGoc, rongToiDa, neoPhai, xDuong1, xDuong2, nhanTrai }) {
    if (!hs || !(hs.klLonNhat > 0)) return;
    for (let k = 0; k < hs.hang.length; k++) {
      const r = hs.hang[k];
      if (!(r.kl > 0)) continue;
      const y1 = this._y(r.den), y2 = this._y(r.tu);
      if (y1 == null || y2 == null) continue;
      const cao = Math.max(1, y2 - y1 - (y2 - y1 > 3 ? 1 : 0));
      const trongVA = k >= hs.iVal && k <= hs.iVah;
      const alpha = k === hs.iPoc ? 0.85 : trongVA ? 0.5 : 0.22;
      const wT = (r.tang / hs.klLonNhat) * rongToiDa, wG = (r.giam / hs.klLonNhat) * rongToiDa;
      ctx.fillStyle = `rgba(38,166,154,${alpha})`;
      ctx.fillRect(neoPhai ? xGoc - wT : xGoc, y1, wT, cao);
      ctx.fillStyle = `rgba(239,83,80,${alpha})`;
      ctx.fillRect(neoPhai ? xGoc - wT - wG : xGoc + wT, y1, wG, cao);
    }
    const duong = (gia, mau, net, nhan) => {
      const y = this._y(gia);
      if (y == null) return;
      ctx.strokeStyle = mau;
      ctx.lineWidth = nhan === "POC" ? 1.5 : 1;
      ctx.setLineDash(net);
      ctx.beginPath();
      ctx.moveTo(xDuong1, y);
      ctx.lineTo(xDuong2, y);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.font = "10px 'Open Sans', sans-serif";
      ctx.textBaseline = "middle";
      const chu = `${nhan} ${soVN(gia, 2, true)}`;
      const w = ctx.measureText(chu).width;
      const x = nhanTrai != null ? nhanTrai : xGoc - rongToiDa - w - 8;
      ctx.fillStyle = this.mauNen;
      ctx.globalAlpha = 0.75;
      ctx.fillRect(x - 2, y - 13, w + 4, 12);
      ctx.globalAlpha = 1;
      ctx.fillStyle = mau;
      ctx.fillText(chu, x, y - 7);
    };
    duong(hs.vah, this.mauChu, [3, 3], "VAH");
    duong(hs.val, this.mauChu, [3, 3], "VAL");
    duong(hs.poc, "#F6C544", [], "POC");
  }

  // ---------- ve ----------
  _ve(ep) {
    if (this.huy || !this.rong) return;
    this._trong(null, () => this._veTatCa(ep)); // co the duoc goi khi dang tinh toa do o cua so phu
  }
  _veTatCa(ep) {
    // cac cua so phu can ve: co hinh, hoac dang ve do
    const khoaCan = new Set(this.an ? [] : this.hinh.filter((h) => h.cua).map((h) => h.cua));
    if (this.dangVe && this.cuaVe) khoaCan.add(this.cuaVe);
    const oCoHinh = [...khoaCan].map((k) => this._khungO(k)).filter(Boolean);
    const sigO = oCoHinh.map((o) => `${o.khoa}:${o.tren}:${o.cao}:${o.series.priceToCoordinate(0)}:${o.series.priceToCoordinate(100)}`).join(";");
    // Chi ve lai khi co thay doi (hinh / truc toa do): chu ky = vi tri 2 diem tham chieu + so hinh.
    const sig = `${this.hinh.length}|${this.an}|${this.khoaHet}|${this.chon}|${!!this.dangVe}|${this._x(0)}|${this._x(100)}|${this.series.priceToCoordinate(1)}|${this.series.priceToCoordinate(100)}|${this.rong}|${this.cao}|${sigO}`;
    if (!ep && sig === this.sig) return;
    this.sig = sig;
    const ctx = this.canvas.getContext("2d");
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    ctx.clearRect(0, 0, this.rong, this.cao);
    const { W, H } = this._chuKhungVe();
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, W, H);
    ctx.clip();
    if (this.hoSo) {
      const rongToiDa = Math.min(W * 0.28, 260);
      this._veHoSo(ctx, this.hoSo, { xGoc: W, rongToiDa, neoPhai: true, xDuong1: 0, xDuong2: W });
      // ghi nguon du lieu (trung thuc: day la uoc luong, khong phai du lieu khop lenh tung muc gia)
      const chu = this.hoSo.nguon === "gio" ? "KL theo giá · nến 1 giờ" : this.hoSo.nguon === "ghep" ? "KL theo giá · nến 1 giờ + nến biểu đồ" : "KL theo giá · ước lượng từ nến biểu đồ";
      ctx.font = "10px 'Open Sans', sans-serif";
      ctx.textBaseline = "middle";
      const w = ctx.measureText(chu).width;
      ctx.fillStyle = this.mauNen;
      ctx.globalAlpha = 0.75;
      // dat o goc duoi phai cua so gia (goc tren da co dong chu thich gia cua bieu do)
      ctx.fillRect(W - w - 10, H - 18, w + 8, 14);
      ctx.globalAlpha = 1;
      ctx.fillStyle = this.mauChu;
      ctx.fillText(chu, W - w - 6, H - 11);
    }
    const hinhHien = this.an ? [] : this.hinh;
    const goc = this.hinhNgoai?.length || this.hinhMH?.length ? [...hinhHien, ...(this.hinhNgoai ?? []), ...(this.hinhMH ?? [])] : hinhHien;
    const ds = this.dangVe ? [...goc, { id: "_tam", ...this.dangVe, cua: this.cuaVe ?? undefined, mau: this.mau, tam: true }] : goc;
    this._wkO = []; // o nhan so do Wyckoff da dat trong khung hinh nay (de nhan sau tranh ra)
    for (const h of ds) if (!h.cua) this._veHinh(ctx, h, W, H);
    ctx.restore();
    if (this.hoSo) this._nhanGia(ctx, { p1: { p: this.hoSo.poc }, mau: "#F6C544" }, W);
    // nhan gia o truc phai cho duong ngang
    for (const h of ds) if (h.loai === "ngang" && !h.cua) this._nhanGia(ctx, h, W);
    // hinh o cac cua so phu: doi goc toa do ve goc tren trai cua cua so, cat theo khung cua so
    for (const o of oCoHinh) {
      const cuaNay = ds.filter((h) => h.cua === o.khoa);
      ctx.save();
      ctx.translate(0, o.tren);
      this._trong(o, () => {
        ctx.save();
        ctx.beginPath();
        ctx.rect(0, 0, W, o.cao);
        ctx.clip();
        for (const h of cuaNay) this._veHinh(ctx, h, W, o.cao);
        ctx.restore();
        for (const h of cuaNay) if (h.loai === "ngang") this._nhanGia(ctx, h, W);
      });
      ctx.restore();
    }
    this._datThanh(W, H, ds);
  }
  _nhanGia(ctx, h, W) {
    const y = this._y(h.p1.p);
    if (y == null) return;
    const chu = soVN(h.p1.p, 2, true);
    ctx.font = "11px 'Open Sans', sans-serif";
    const w = ctx.measureText(chu).width + 10;
    ctx.fillStyle = h.mau;
    ctx.fillRect(W + 1, y - 9, Math.min(w, this.rong - W - 1), 18);
    ctx.fillStyle = "#111827";
    ctx.textBaseline = "middle";
    ctx.fillText(chu, W + 6, y);
  }
  // VUNG CUNG CAU (chip "Vung cung cau"): hop tu gia tren (p1.p) toi gia duoi (p2.p), tu nen goc (p1.i) keo dai sang phai; nhan o goc tren trai. Chi ve, khong chon / keo duoc.
  _veVungCC(ctx, h, W) {
    const x0 = this._x(h.p1.i), yT = this._y(h.p1.p), yB = this._y(h.p2.p);
    if (x0 == null || yT == null || yB == null) return;
    const x1 = Math.max(0, x0), y1 = Math.min(yT, yB), hh = Math.abs(yB - yT);
    if (W - x1 <= 0 || y1 > this.cao + 50 || y1 + hh < -50) return;
    ctx.save();
    ctx.globalAlpha = h.alpha ?? 0.16;
    ctx.fillStyle = h.mau;
    ctx.fillRect(x1, y1, W - x1, Math.max(hh, 1));
    ctx.globalAlpha = Math.min(0.9, (h.alpha ?? 0.16) + 0.5);
    ctx.strokeStyle = h.mau;
    ctx.lineWidth = 1;
    ctx.strokeRect(x1 + 0.5, y1 + 0.5, W - x1 - 1, Math.max(hh, 1));
    ctx.globalAlpha = 1;
    if (h.nhan) {
      ctx.font = "600 11px 'Open Sans', sans-serif";
      ctx.textBaseline = "middle";
      ctx.textAlign = "left";
      ctx.fillStyle = h.mau;
      ctx.fillText(h.nhan, Math.max(x1 + 6, 6), y1 + Math.min(hh / 2, 9) + 1);
    }
    ctx.restore();
  }
  // TU VE 3 TRONG 1 (lib/tuVe3TrongMot.js): doan thang tu (p1) toi (p2); keoPhai = vach ngang keo het be rong; dauX = dau "gay duong". Chi ve, khong chon / keo duoc.
  _veTuDoan(ctx, h, W) {
    const x1 = this._x(h.p1.i), y1 = this._y(h.p1.p);
    const x2 = h.keoPhai ? W : this._x(h.p2.i), y2 = this._y(h.p2.p);
    if (x1 == null || y1 == null || x2 == null || y2 == null) return;
    if (h.keoPhai && x1 >= W) return;
    ctx.save();
    ctx.globalAlpha = h.alpha ?? 1;
    ctx.strokeStyle = h.mau;
    ctx.lineWidth = h.day ?? 1.2;
    ctx.setLineDash(h.net ?? []);
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
    ctx.setLineDash([]);
    if (h.dauMui) {
      // mui ten o cuoi doan, theo huong doan
      const g = Math.atan2(y2 - y1, x2 - x1);
      ctx.fillStyle = h.mau;
      ctx.beginPath();
      ctx.moveTo(x2, y2);
      ctx.lineTo(x2 - 10 * Math.cos(g - 0.42), y2 - 10 * Math.sin(g - 0.42));
      ctx.lineTo(x2 - 10 * Math.cos(g + 0.42), y2 - 10 * Math.sin(g + 0.42));
      ctx.closePath();
      ctx.fill();
    }
    if (h.dauX) {
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(x2 - 4, y2 - 4);
      ctx.lineTo(x2 + 4, y2 + 4);
      ctx.moveTo(x2 + 4, y2 - 4);
      ctx.lineTo(x2 - 4, y2 + 4);
      ctx.stroke();
    }
    if (h.dauTron) {
      ctx.fillStyle = h.mau;
      for (const [x, y] of [[x1, y1], [x2, y2]]) {
        ctx.beginPath();
        ctx.arc(x, y, 3.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    if (h.nhan) {
      ctx.font = "600 11px 'Open Sans', sans-serif";
      ctx.textBaseline = "middle";
      ctx.textAlign = "left";
      const w = ctx.measureText(h.nhan).width;
      const x = Math.max(4, Math.min(x2, W - 6) - w - 4);
      const y = h.nhanDuoi ? y2 + 10 : y2 - 10;
      ctx.fillStyle = this.mauNen;
      ctx.globalAlpha = 0.82;
      ctx.fillRect(x - 3, y - 8, w + 6, 15);
      ctx.globalAlpha = 1;
      ctx.fillStyle = h.mau;
      ctx.fillText(h.nhan, x, y);
    }
    ctx.restore();
  }
  // HOP KHOI LUONG LON (lib/hopKhoiLuongLon.js): hop tu gia p1.p toi p2.p, tu nen xac nhan p1.i toi nen bi thay p2.i (hop dang dung: keo het be rong). Chi ve.
  _veTuHop(ctx, h, W) {
    const x1 = this._x(h.p1.i), yA = this._y(h.p1.p), yB = this._y(h.p2.p);
    const x2 = h.keoPhai ? W : this._x(h.p2.i);
    if (x1 == null || x2 == null || yA == null || yB == null) return;
    const trai = Math.max(0, x1), phai = Math.min(W, x2), y = Math.min(yA, yB), cao = Math.max(1, Math.abs(yB - yA));
    if (phai <= trai || y > this.cao + 50 || y + cao < -50) return;
    ctx.save();
    ctx.fillStyle = h.mau;
    ctx.globalAlpha = h.alpha;
    ctx.fillRect(trai, y, phai - trai, cao);
    ctx.globalAlpha = Math.min(0.9, h.alpha + 0.5);
    ctx.strokeStyle = h.mau;
    ctx.lineWidth = 1;
    ctx.setLineDash(h.net ?? []);
    ctx.strokeRect(trai + 0.5, y + 0.5, Math.max(1, phai - trai - 1), cao);
    ctx.setLineDash([]);
    if (h.nhan) {
      ctx.font = "600 10px 'Open Sans', sans-serif";
      const w = ctx.measureText(h.nhan).width;
      // hop cu qua hep thi khong ghi nhan (tranh de chu len nhau)
      if (h.keoPhai || phai - trai > w + 8) {
        const x = Math.max(3, Math.min(trai + 5, W - w - 5));
        const yc = y + Math.min(cao / 2, 8);
        ctx.globalAlpha = 0.8;
        ctx.fillStyle = this.mauNen;
        ctx.fillRect(x - 2, yc - 7, w + 4, 13);
        ctx.globalAlpha = 1;
        ctx.fillStyle = h.mau;
        ctx.textBaseline = "middle";
        ctx.textAlign = "left";
        ctx.fillText(h.nhan, x, yc);
      }
    }
    ctx.restore();
  }
  // Nhan cac muc Fibonacci hai chieu: sat mep phai, tu tach ra khi hai muc qua gan nhau
  _veTuNhan(ctx, h, W, H) {
    const ds = h.ds
      .map((m) => ({ ...m, y: this._y(m.p) }))
      .filter((m) => m.y != null && m.y > -4 && m.y < H + 4)
      .sort((a, b) => a.y - b.y);
    if (!ds.length) return;
    let truoc = -Infinity;
    ctx.save();
    ctx.font = "11px 'Open Sans', sans-serif";
    ctx.textBaseline = "middle";
    ctx.textAlign = "left";
    for (const m of ds) {
      const y = Math.max(m.y - 7, truoc + 14);
      truoc = y;
      const w = ctx.measureText(m.chu).width;
      const x = Math.max(4, W - w - 8);
      ctx.globalAlpha = 0.82;
      ctx.fillStyle = this.mauNen;
      ctx.fillRect(x - 3, y - 7, w + 6, 13);
      ctx.globalAlpha = 1;
      ctx.fillStyle = m.mau;
      ctx.fillText(m.chu, x, y);
    }
    ctx.restore();
  }
  // MAU HINH GIA: duong gap khuc qua cac dinh / day (h.ds = [{ i, p }]), cham tron o moi dinh. Chi ve.
  _veMhGap(ctx, h) {
    const pts = (h.ds || []).map((d) => [this._x(d.i), this._y(d.p)]).filter(([x, y]) => x != null && y != null);
    if (pts.length < 2) return;
    ctx.save();
    ctx.globalAlpha = h.alpha ?? 1;
    ctx.strokeStyle = h.mau;
    ctx.lineWidth = h.day ?? 1.5;
    ctx.lineJoin = "round";
    ctx.setLineDash(h.net ?? []);
    ctx.beginPath();
    pts.forEach(([x, y], k) => (k ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = h.mau;
    for (const [x, y] of pts.slice(0, -1)) {
      ctx.beginPath();
      ctx.arc(x, y, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
  // DU PHONG (lib/duPhong.js): vung mo giua duong cao / thap, 2 kich ban net dut (tang xanh, giam do), moi kich ban 1 nhan. h.ds = [{ i, thap, cao, tang, giam }], diem dau = nen hien tai; h.nhanTang / h.nhanGiam. Chi ve.
  _veDuPhong(ctx, h, W) {
    const yHoacNull = (p) => (p == null ? null : this._y(p));
    const pts = (h.ds || []).map((d) => ({ x: this._x(d.i), tren: this._y(d.cao), duoi: this._y(d.thap), tang: yHoacNull(d.tang), giam: yHoacNull(d.giam) })).filter((d) => d.x != null && d.tren != null && d.duoi != null);
    if (pts.length < 2) return;
    ctx.save();
    ctx.globalAlpha = 0.16;
    ctx.fillStyle = h.mau;
    ctx.beginPath();
    pts.forEach((d, k) => (k ? ctx.lineTo(d.x, d.tren) : ctx.moveTo(d.x, d.tren)));
    for (let k = pts.length - 1; k >= 0; k--) ctx.lineTo(pts[k].x, pts[k].duoi);
    ctx.closePath();
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.lineJoin = "round";
    ctx.font = "600 11px 'Open Sans', sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    // 2 kich ban: duong net dut + cham cuoi + nhan (tang nam phia tren duong tang, giam nam phia duoi duong giam)
    for (const kb of [{ k: "tang", mau: "#16A34A", nhan: h.nhanTang, tren: true }, { k: "giam", mau: "#DC2626", nhan: h.nhanGiam, tren: false }]) {
      const duong = pts.filter((d) => d[kb.k] != null);
      if (duong.length < 2) continue;
      ctx.strokeStyle = kb.mau;
      ctx.fillStyle = kb.mau;
      ctx.lineWidth = 1.8;
      ctx.setLineDash([5, 4]);
      ctx.beginPath();
      duong.forEach((d, k) => (k ? ctx.lineTo(d.x, d[kb.k]) : ctx.moveTo(d.x, d[kb.k])));
      ctx.stroke();
      ctx.setLineDash([]);
      const cuoi = duong[duong.length - 1];
      ctx.beginPath();
      ctx.arc(cuoi.x, cuoi[kb.k], 4, 0, Math.PI * 2);
      ctx.fill();
      const dong = kb.nhan || [];
      if (!dong.length) continue;
      const rong = Math.max(...dong.map((s) => ctx.measureText(s).width)) + 14;
      const cao = dong.length * 15 + 6;
      const x = Math.max(4, Math.min(cuoi.x - rong / 2, W - rong - 4));
      // khong de len duong cua chinh no trong doan ma nhan chiem ngang
      const ys = duong.filter((d) => d.x >= x && d.x <= x + rong).map((d) => d[kb.k]).concat(cuoi[kb.k]);
      const y = kb.tren ? Math.max(2, Math.min(...ys) - cao - 8) : Math.max(...ys) + 8;
      ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(x, y, rong, cao, 6);
      else ctx.rect(x, y, rong, cao);
      ctx.fill();
      ctx.fillStyle = "#fff";
      dong.forEach((s, k) => ctx.fillText(s, x + rong / 2, y + 3 + 7.5 + k * 15));
    }
    ctx.restore();
  }
  // MAU HINH GIA: nhan chu dang vien thuoc tai (p1.i, p1.p). kieu: "dac" (nen mau, chu trang), "vien" (nen bieu do, vien + chu mau), "chu" (chu tren nen mo).
  // viTri "tren" / "duoi" / "giua" so voi diem, cach `lech` px; canh "giua" / "trai" / "phai" theo x. cham = cham tron tai diem. Neu nhan roi ra ngoai khung duoi va co p2 thi ve "tren" tai p2.
  _veMhChu(ctx, h, W, H) {
    let x = this._x(h.p1.i), y = this._y(h.p1.p);
    if (x == null || y == null) return;
    // nhan gan voi 1 nen cu the (vd diem Wyckoff): nen ra ngoai khung thi thoi, khong don nhan vao mep
    if (h.anNgoai && (x < 0 || x > W)) return;
    if (h.anKhiHep && W < 520) return; // man hinh hep: bo nhan phu cho do chen
    let viTri = h.viTri ?? "tren";
    const lech = h.lech ?? 6, cao = 18;
    if (viTri === "duoi" && h.p2 && y + lech + cao > H - 2) {
      const x2 = this._x(h.p2.i), y2 = this._y(h.p2.p);
      if (x2 != null && y2 != null) [x, y, viTri] = [x2, y2, "tren"];
    }
    const mau = h.mau || this.mauChu;
    ctx.save();
    if (h.cham) {
      ctx.fillStyle = mau;
      ctx.beginPath();
      ctx.arc(x, y, 3.5, 0, Math.PI * 2);
      ctx.fill();
    }
    if (!h.chu) return ctx.restore();
    ctx.font = `${h.dam === false ? 400 : 600} 11px 'Open Sans', sans-serif`;
    // man hinh hep: cat bot cuoi chu (them "…") cho vua be rong vung ve
    let noiDung = h.chu;
    while (noiDung.length > 4 && ctx.measureText(noiDung).width + 12 > W - 4) noiDung = noiDung.slice(0, -2).trimEnd() + "…";
    const w = ctx.measureText(noiDung).width + 12;
    const canh = h.canh ?? "giua";
    let bx = canh === "trai" ? x : canh === "phai" ? x - w : x - w / 2;
    bx = Math.max(2, Math.min(bx, W - w - 2));
    const by = viTri === "tren" ? y - lech - cao : viTri === "duoi" ? y + lech : y - cao / 2;
    if (by > H || by + cao < 0) return ctx.restore();
    const kieu = h.kieu ?? "vien";
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(bx, by, w, cao, 9);
    else ctx.rect(bx, by, w, cao);
    if (kieu === "dac") {
      ctx.fillStyle = mau;
      ctx.fill();
    } else {
      ctx.globalAlpha = kieu === "chu" ? 0.72 : 0.92;
      ctx.fillStyle = this.mauNen;
      ctx.fill();
      ctx.globalAlpha = 1;
      if (kieu === "vien") {
        ctx.strokeStyle = mau;
        ctx.lineWidth = 1;
        ctx.stroke();
      }
    }
    ctx.fillStyle = kieu === "dac" ? "#fff" : mau;
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillText(noiDung, bx + 6, by + cao / 2 + 0.5);
    ctx.restore();
  }
  // THUOC DO kieu TradingView: so nen, khoang thoi gian va tong khoi luong giua 2 diem (nen ngoai du lieu = ngoai suy theo khoang cach 2 nen cuoi)
  _thongKeThuoc(h) {
    const nen = this.nen, n = nen.length, i1 = h.p1.i, i2 = h.p2.i;
    const soNen = Math.abs(Math.round(i2 - i1));
    let kl = 0;
    for (let q = Math.max(0, Math.round(Math.min(i1, i2))); q <= Math.min(n - 1, Math.round(Math.max(i1, i2))); q++) kl += nen[q]?.v > 0 ? nen[q].v : 0;
    const ms = (t) => (typeof t === "number" ? t * 1000 : new Date(`${t}T00:00:00Z`).getTime());
    const thoiDiem = (i) => {
      if (!n) return null;
      const k = Math.round(i);
      if (k >= 0 && k < n) return ms(nen[k].t);
      const buoc = n > 1 ? ms(nen[n - 1].t) - ms(nen[n - 2].t) : 86400000;
      return k < 0 ? ms(nen[0].t) + k * buoc : ms(nen[n - 1].t) + (k - (n - 1)) * buoc;
    };
    const t1 = thoiDiem(i1), t2 = thoiDiem(i2);
    let thoiGian = "";
    if (t1 != null && t2 != null) {
      const phut = Math.round(Math.abs(t2 - t1) / 60000);
      if (typeof nen[0]?.t === "number") {
        // khung trong ngay: phut / gio; nhay qua dem thi hien theo ngay
        if (phut < 60) thoiGian = `${phut} phút`;
        else if (phut < 1440) thoiGian = `${Math.floor(phut / 60)} giờ${phut % 60 ? ` ${phut % 60} phút` : ""}`;
        else thoiGian = `${soVN(phut / 1440, 1)} ngày`;
      } else {
        const ngay = Math.round(phut / 1440);
        thoiGian = ngay >= 365 ? `${soVN(ngay / 365, 1)} năm` : ngay >= 60 ? `${soVN(ngay / 30.4, 1)} tháng` : `${ngay} ngày`;
      }
    }
    const kyHieu = (v) => (v >= 1e9 ? `${soVN(v / 1e9, 2)}B` : v >= 1e6 ? `${soVN(v / 1e6, 2)}M` : v >= 1e3 ? `${soVN(v / 1e3, 2)}K` : soVN(v, 0));
    return { soNen, thoiGian, kl: kyHieu(kl) };
  }
  _veThuoc(ctx, h, a, b, W, H, chon) {
    const dp = h.p2.p - h.p1.p, pc = h.p1.p ? (dp / h.p1.p) * 100 : 0, tang = dp >= 0;
    const mau = tang ? "41,98,255" : "247,82,95";
    const x1 = Math.min(a.x, b.x), x2 = Math.max(a.x, b.x), y1 = Math.min(a.y, b.y), y2 = Math.max(a.y, b.y), xm = (a.x + b.x) / 2, ym = (a.y + b.y) / 2;
    ctx.save();
    ctx.fillStyle = `rgba(${mau},0.17)`;
    ctx.fillRect(x1, y1, x2 - x1, y2 - y1);
    ctx.strokeStyle = `rgba(${mau},0.95)`;
    ctx.fillStyle = `rgba(${mau},0.95)`;
    ctx.lineWidth = chon ? 1.6 : 1.1;
    ctx.setLineDash([]);
    const muiTen = (px, py, g) => {
      const L = 9;
      ctx.beginPath();
      ctx.moveTo(px, py);
      ctx.lineTo(px - L * Math.cos(g - 0.45), py - L * Math.sin(g - 0.45));
      ctx.moveTo(px, py);
      ctx.lineTo(px - L * Math.cos(g + 0.45), py - L * Math.sin(g + 0.45));
      ctx.stroke();
    };
    // doc: tu diem dau den diem cuoi theo chieu gia; ngang: theo chieu thoi gian
    ctx.beginPath();
    ctx.moveTo(xm, a.y);
    ctx.lineTo(xm, b.y);
    ctx.stroke();
    if (b.y !== a.y) muiTen(xm, b.y, b.y > a.y ? Math.PI / 2 : -Math.PI / 2);
    ctx.beginPath();
    ctx.moveTo(a.x, ym);
    ctx.lineTo(b.x, ym);
    ctx.stroke();
    if (b.x !== a.x) muiTen(b.x, ym, b.x > a.x ? 0 : Math.PI);
    // nhan 3 dong: chenh gia (% va so buoc gia) · so nen, thoi gian · khoi luong
    const tk = this._thongKeThuoc(h);
    const buoc = Math.round(dp / 0.01);
    const dongNen = `${tk.soNen} nến${tk.thoiGian ? `, ${tk.thoiGian}` : ""}`;
    // cua so chi bao: gia tri khong phai gia -> chi ghi chenh lech diem, khong ghi %, buoc gia, khoi luong
    const dong = this.o ? [`${dp > 0 ? "+" : ""}${soVN(dp, 2, true)} điểm`, dongNen] : [`${dp > 0 ? "+" : ""}${soVN(dp, 2, true)} (${pctVN(pc, 2)}) ${buoc > 0 ? "+" : ""}${soVN(buoc, 0)}`, dongNen, `KL ${tk.kl}`];
    ctx.font = "600 12px 'Open Sans', sans-serif";
    const rong = Math.max(...dong.map((s) => ctx.measureText(s).width)) + 20, cao = dong.length * 17 + 10;
    let bx = xm - rong / 2, by = tang ? y1 - cao - 8 : y2 + 8;
    if (by < 2) by = Math.min(y2 + 8, H - cao - 2);
    if (by + cao > H - 2) by = Math.max(2, y1 - cao - 8);
    bx = Math.min(Math.max(bx, 2), W - rong - 2);
    ctx.fillStyle = `rgba(${mau},0.95)`;
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(bx, by, rong, cao, 4);
    else ctx.rect(bx, by, rong, cao);
    ctx.fill();
    ctx.fillStyle = "#fff";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    dong.forEach((s, k) => ctx.fillText(s, bx + rong / 2, by + 5 + 8.5 + k * 17));
    ctx.restore();
  }
  // SO DO WYCKOFF: nen mo cho phan "tuong lai" ben phai nen cuoi (p1.i), de phan biet kich ban voi du lieu that
  _veWkNen(ctx, h, W, H) {
    const x = this._x(h.p1.i);
    if (x == null || x >= W) return;
    ctx.save();
    ctx.globalAlpha = 0.07;
    ctx.fillStyle = "#94A3B8";
    ctx.fillRect(Math.max(0, x), 0, W - Math.max(0, x), H);
    ctx.restore();
  }
  // SO DO WYCKOFF: chu thich 1-3 dong (dong dau dam) phia tren / duoi diem, co mui ten chi vao diem. Nhan sau tu day ra xa neu de len nhan truoc.
  _veWkNhan(ctx, h, W, H) {
    const x = this._x(h.p1.i), y = this._y(h.p1.p);
    if (x == null || y == null || x < -10 || x > W + 10) return;
    const hep = W < 520;
    const dong = (hep ? h.dong.slice(0, 1) : h.dong).filter(Boolean);
    if (!dong.length) return;
    const phong = (k) => `${k ? 600 : 700} ${hep ? 10 : k ? 11 : 12}px 'Open Sans', sans-serif`;
    ctx.save();
    const rong = Math.min(W - 4, Math.max(...dong.map((s, k) => ((ctx.font = phong(k)), ctx.measureText(s).width))) + 4);
    const caoDong = hep ? 12 : 15, cao = dong.length * caoDong;
    const ten = h.muiTen !== false;
    const bx = Math.max(2, Math.min(h.canh === "phai" ? x - rong : x - rong / 2, W - rong - 2));
    let by = h.tren ? y - (ten ? 22 : 8) - cao : y + (ten ? 22 : 8);
    const de = () => (this._wkO ?? []).some((o) => bx < o.x + o.w && bx + rong > o.x && by < o.y + o.h && by + cao > o.y);
    for (let n = 0; n < 40 && de(); n++) by += h.tren ? -5 : 5;
    if (by < 2 || by + cao > H - 2) {
      by = Math.max(2, Math.min(by, H - cao - 2));
      for (let n = 0; n < 40 && de(); n++) by += by > H / 2 ? -5 : 5;
    }
    this._wkO?.push({ x: bx, y: by, w: rong, h: cao });
    ctx.strokeStyle = ctx.fillStyle = h.mau;
    if (ten) {
      const tu = h.tren ? by + cao + 1 : by - 1, den = h.tren ? y - 4 : y + 4;
      const s = Math.sign(den - tu) || 1;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(x, tu);
      ctx.lineTo(x, den);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(x, den);
      ctx.lineTo(x - 3.5, den - 6 * s);
      ctx.lineTo(x + 3.5, den - 6 * s);
      ctx.closePath();
      ctx.fill();
    }
    if (h.hop) {
      // nhan kich ban nam giua cac duong: lot nen de duong khong cat ngang chu
      ctx.save();
      ctx.globalAlpha = 0.88;
      ctx.fillStyle = this.mauNen;
      ctx.fillRect(bx - 2, by - 2, rong + 4, cao + 3);
      ctx.restore();
    }
    ctx.textAlign = "center";
    ctx.textBaseline = "top";
    ctx.lineJoin = "round";
    dong.forEach((s, k) => {
      ctx.font = phong(k);
      ctx.lineWidth = 3.5;
      ctx.strokeStyle = this.mauNen;
      ctx.strokeText(s, bx + rong / 2, by + k * caoDong);
      ctx.fillStyle = h.mau;
      ctx.fillText(s, bx + rong / 2, by + k * caoDong);
    });
    ctx.restore();
  }
  _veHinh(ctx, h, W, H) {
    if (h.loai === "wkNhan") return this._veWkNhan(ctx, h, W, H);
    if (h.loai === "wkNen") return this._veWkNen(ctx, h, W, H);
    if (h.loai === "vungCC") return this._veVungCC(ctx, h, W);
    if (h.loai === "tuDoan") return this._veTuDoan(ctx, h, W);
    if (h.loai === "tuHop") return this._veTuHop(ctx, h, W);
    if (h.loai === "tuNhan") return this._veTuNhan(ctx, h, W, H);
    if (h.loai === "mhGap") return this._veMhGap(ctx, h);
    if (h.loai === "mhChu") return this._veMhChu(ctx, h, W, H);
    if (h.loai === "duPhong") return this._veDuPhong(ctx, h, W);
    const a = this._diemPx(h.p1);
    if (!a) return;
    const chon = h.id === this.chon;
    const dam = h.dam || 1.5;
    ctx.lineWidth = chon ? dam + 0.6 : dam;
    ctx.strokeStyle = h.mau;
    ctx.fillStyle = h.mau;
    ctx.setLineDash([]);
    ctx.textBaseline = "middle";
    ctx.font = "11px 'Open Sans', sans-serif";
    const diem = (p) => {
      ctx.beginPath();
      ctx.arc(p.x, p.y, 4.5, 0, Math.PI * 2);
      ctx.fillStyle = this.mauNen;
      ctx.fill();
      ctx.strokeStyle = h.mau;
      ctx.lineWidth = 2;
      ctx.stroke();
    };
    const dauCham = (...ps) => {
      if (chon || h.tam) for (const p of ps) if (p) diem(p);
    };
    const dmNew = CONG_CU_MOI[h.loai];
    if (dmNew && h.ds) {
      const dsHien = h.tam && h.nhieu && h.cur ? [...h.ds, h.cur] : h.ds;
      const px = dsHien.map((q) => this._diemPx(q));
      if (px.some((q) => !q)) return;
      this._veNguyenThuy(ctx, this._hinhHocAnToan(dmNew, { ...h, ds: dsHien }, px, W, H), h);
      if (!dmNew.tuDo) dauCham(...px);
      return;
    }
    if (h.loai === "ngang") {
      ctx.beginPath();
      ctx.moveTo(0, a.y);
      ctx.lineTo(W, a.y);
      ctx.stroke();
      if (chon) diem({ x: Math.min(Math.max(a.x, 10), W - 10), y: a.y });
      return;
    }
    if (h.loai === "doc") {
      ctx.beginPath();
      ctx.moveTo(a.x, 0);
      ctx.lineTo(a.x, H);
      ctx.stroke();
      if (chon) diem({ x: a.x, y: Math.min(Math.max(a.y, 10), H - 10) });
      return;
    }
    if (h.loai === "chu") {
      ctx.font = "600 13px 'Open Sans', sans-serif";
      ctx.fillStyle = h.mau;
      ctx.fillText(h.chu || "", a.x, a.y);
      if (chon) {
        const w = ctx.measureText(h.chu || "").width;
        ctx.lineWidth = 1;
        ctx.setLineDash([3, 3]);
        ctx.strokeRect(a.x - 4, a.y - 11, w + 8, 22);
        ctx.setLineDash([]);
        diem(a);
      }
      return;
    }
    if (h.loai === "frvp") {
      const k = this._khungFrvp(h);
      if (!k) return;
      const rong = k.x2 - k.x1;
      ctx.globalAlpha = 0.05;
      ctx.fillStyle = h.mau;
      ctx.fillRect(k.x1, k.yTren, rong, k.yDuoi - k.yTren);
      ctx.globalAlpha = 1;
      ctx.strokeStyle = h.mau;
      ctx.lineWidth = chon ? 1.5 : 1;
      ctx.setLineDash([4, 3]);
      ctx.beginPath();
      ctx.moveTo(k.x1, k.yTren);
      ctx.lineTo(k.x1, k.yDuoi);
      ctx.moveTo(k.x2, k.yTren);
      ctx.lineTo(k.x2, k.yDuoi);
      ctx.stroke();
      ctx.setLineDash([]);
      if (k.hs) this._veHoSo(ctx, k.hs, { xGoc: k.x1, rongToiDa: Math.max(30, rong * 0.85), neoPhai: false, xDuong1: k.x1, xDuong2: Math.max(k.x2, k.x1 + 30), nhanTrai: k.x1 + 4 });
      else if (!h.tam) {
        ctx.fillStyle = this.mauChu;
        ctx.font = "11px 'Open Sans', sans-serif";
        ctx.fillText("Không đủ dữ liệu khối lượng", k.x1 + 6, k.yGiua);
      }
      if (chon || h.tam) {
        diem({ x: k.a.x, y: k.yGiua });
        diem({ x: k.b.x, y: k.yGiua });
      }
      return;
    }
    if (h.loai === "gapKhuc") {
      const px = (h.ds || []).map((q) => this._diemPx(q)).filter(Boolean);
      if (h.tam && h.cur) {
        const c = this._diemPx(h.cur);
        if (c) px.push(c);
      }
      if (px.length < 2) {
        dauCham(...px);
        return;
      }
      ctx.lineJoin = "round";
      ctx.beginPath();
      ctx.moveTo(px[0].x, px[0].y);
      for (let k = 1; k < px.length; k++) ctx.lineTo(px[k].x, px[k].y);
      ctx.stroke();
      ctx.lineJoin = "miter";
      dauCham(...(h.tam ? px.slice(0, -1) : px));
      return;
    }
    const b = h.p2 ? this._diemPx(h.p2) : null;
    if (!b) return;
    if (h.loai === "thuoc") {
      this._veThuoc(ctx, h, a, b, W, H, chon);
      dauCham(a, b);
      return;
    }
    if (h.loai === "xuHuong" || h.loai === "tia" || h.loai === "mui") {
      let x2 = b.x, y2 = b.y;
      if (h.loai === "tia" && b.x !== a.x) {
        const t = (W + 50 - a.x) / (b.x - a.x);
        if (t > 1 && b.x > a.x) { x2 = a.x + (b.x - a.x) * t; y2 = a.y + (b.y - a.y) * t; }
        else if (b.x < a.x) { const t2 = (-50 - a.x) / (b.x - a.x); x2 = a.x + (b.x - a.x) * t2; y2 = a.y + (b.y - a.y) * t2; }
      }
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(x2, y2);
      ctx.stroke();
      ctx.setLineDash([]);
      if (h.loai === "mui" && (b.x !== a.x || b.y !== a.y)) {
        const g = Math.atan2(b.y - a.y, b.x - a.x);
        const L = 12 + dam * 1.5;
        ctx.beginPath();
        ctx.moveTo(b.x, b.y);
        ctx.lineTo(b.x - L * Math.cos(g - 0.45), b.y - L * Math.sin(g - 0.45));
        ctx.lineTo(b.x - L * Math.cos(g + 0.45), b.y - L * Math.sin(g + 0.45));
        ctx.closePath();
        ctx.fillStyle = h.mau;
        ctx.fill();
      }
      dauCham(a, b);
      return;
    }
    if (h.loai === "kenh") {
      const k = h.p3 ? this._kenh2(h, a, b) : null;
      if (k) {
        ctx.globalAlpha = 0.1;
        ctx.fillStyle = h.mau;
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.lineTo(k.b2.x, k.b2.y);
        ctx.lineTo(k.a2.x, k.a2.y);
        ctx.closePath();
        ctx.fill();
        ctx.globalAlpha = 1;
        ctx.beginPath();
        ctx.moveTo(k.a2.x, k.a2.y);
        ctx.lineTo(k.b2.x, k.b2.y);
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();
      dauCham(a, b, k?.c);
      return;
    }
    if (h.loai === "fibMoRong") {
      const c = h.p3 ? this._diemPx(h.p3) : null;
      this._veFibTV(ctx, h, W, h.mucChon ?? MUC_FIB_MO_RONG, c ? h.p3.p : null, h.p2.p - h.p1.p, [a, b, c]);
      dauCham(a, b, c);
      return;
    }
    if (h.loai === "chuNhat") {
      const x1 = Math.min(a.x, b.x), y1 = Math.min(a.y, b.y), w = Math.abs(b.x - a.x), hh = Math.abs(b.y - a.y);
      ctx.globalAlpha = 0.14;
      ctx.fillStyle = h.mau;
      ctx.fillRect(x1, y1, w, hh);
      ctx.globalAlpha = 1;
      ctx.strokeRect(x1, y1, w, hh);
      dauCham(a, b);
      return;
    }
    if (h.loai === "fib") {
      this._veFibTV(ctx, h, W, h.mucChon ?? MUC_FIB, h.p1.p, h.p2.p - h.p1.p, [a, b]);
      dauCham(a, b);
    }
  }
  // Hinh luu bi hong (thieu diem...) khong duoc lam sap ca bieu do: bo qua hinh do
  _hinhHocAnToan(dm, h, px, W, H) {
    try {
      const r = dm.hinh(h, px, h.ds, this._tienIch(W, H));
      return Array.isArray(r) ? r : [];
    } catch (e) {
      if (!this._daBaoLoi) this._daBaoLoi = new Set();
      if (!this._daBaoLoi.has(h.loai)) {
        this._daBaoLoi.add(h.loai);
        console.warn("[ve] cong cu loi:", h.loai, h.ds?.length, e?.message);
      }
      return [];
    }
  }
  _tienIch(W, H) {
    const k = this._chuKhungVe();
    return { W: W ?? k.W, H: H ?? k.H, nen: this.nen, xI: (i) => this._x(i), yP: (pr) => this._y(pr), soVN, pctVN };
  }
  _doanKeo(p) {
    const { a, b, keo } = p;
    if (!keo) return [a, b];
    const dx = b.x - a.x, dy = b.y - a.y, len = Math.hypot(dx, dy) || 1, k = 6000 / len;
    if (keo === "phai") return [a, { x: a.x + dx * k, y: a.y + dy * k }];
    return [{ x: a.x - dx * k, y: a.y - dy * k }, { x: a.x + dx * k, y: a.y + dy * k }];
  }
  // Ve cac nguyen thuy (xem veCongCuTV.js)
  _veNguyenThuy(ctx, prims, h) {
    const dam = h.dam || 1.5, chon = h.id === this.chon;
    for (const p of prims) {
      const mau = p.mau || h.mau;
      ctx.save();
      ctx.globalAlpha = p.alpha ?? 1;
      ctx.strokeStyle = mau;
      ctx.fillStyle = mau;
      ctx.lineWidth = (p.dam ?? dam) + (chon ? 0.6 : 0);
      ctx.lineJoin = "round";
      ctx.lineCap = "round";
      ctx.setLineDash(p.net === "dut" ? [5, 4] : p.net === "cham" ? [2, 3] : []);
      if (p.t === "doan") {
        const [a, b] = this._doanKeo(p);
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();
      } else if (p.t === "da") {
        if (p.pts.length) {
          ctx.beginPath();
          ctx.moveTo(p.pts[0].x, p.pts[0].y);
          for (let k = 1; k < p.pts.length; k++) ctx.lineTo(p.pts[k].x, p.pts[k].y);
          if (p.dong) ctx.closePath();
          if (p.to) {
            ctx.globalAlpha = (p.alpha ?? 1) * p.to;
            ctx.fill();
            ctx.globalAlpha = p.alpha ?? 1;
          }
          if (p.vien !== false) ctx.stroke();
        }
      } else if (p.t === "elip") {
        ctx.beginPath();
        ctx.ellipse(p.cx, p.cy, Math.max(0.5, p.rx), Math.max(0.5, p.ry), p.rot || 0, 0, Math.PI * 2);
        if (p.to) {
          ctx.globalAlpha = (p.alpha ?? 1) * p.to;
          ctx.fill();
          ctx.globalAlpha = p.alpha ?? 1;
        }
        ctx.stroke();
      } else if (p.t === "cham") {
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r || 3.5, 0, Math.PI * 2);
        ctx.fill();
      } else if (p.t === "chu") {
        const co = p.co || 12;
        ctx.font = `${p.dam ? "700" : "500"} ${co}px 'Open Sans', sans-serif`;
        ctx.textBaseline = "middle";
        const w = ctx.measureText(p.chu).width, x0 = p.canh === "giua" ? p.x - w / 2 : p.canh === "phai" ? p.x - w : p.x;
        if (p.nen) {
          ctx.globalAlpha = 0.88;
          ctx.fillStyle = typeof p.nen === "string" ? p.nen : this.mauNen;
          ctx.fillRect(x0 - 4, p.y - co / 2 - 3, w + 8, co + 6);
          ctx.globalAlpha = 1;
          ctx.fillStyle = p.mauChu || (typeof p.nen === "string" ? "#111827" : mau);
        } else ctx.fillStyle = p.mauChu || mau;
        ctx.fillText(p.chu, x0, p.y);
      }
      ctx.restore();
    }
  }
  _hitNguyenThuy(prims, x, y, T) {
    const trongDaGiac = (pts) => {
      let trong = false;
      for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
        if (pts[i].y > y !== pts[j].y > y && x < ((pts[j].x - pts[i].x) * (y - pts[i].y)) / (pts[j].y - pts[i].y) + pts[i].x) trong = !trong;
      }
      return trong;
    };
    for (const p of prims) {
      if (p.t === "doan") {
        const [a, b] = this._doanKeo(p);
        if (khoangCachDoan(x, y, a.x, a.y, b.x, b.y) <= T) return true;
      } else if (p.t === "da") {
        const n = p.pts.length;
        for (let k = 1; k < n; k++) if (khoangCachDoan(x, y, p.pts[k - 1].x, p.pts[k - 1].y, p.pts[k].x, p.pts[k].y) <= T) return true;
        if (p.dong && n > 2 && khoangCachDoan(x, y, p.pts[n - 1].x, p.pts[n - 1].y, p.pts[0].x, p.pts[0].y) <= T) return true;
        if (p.dong && p.to > 0.02 && n > 2 && trongDaGiac(p.pts)) return true;
      } else if (p.t === "elip") {
        const dx = x - p.cx, dy = y - p.cy, c = Math.cos(-(p.rot || 0)), sn = Math.sin(-(p.rot || 0)), lx = dx * c - dy * sn, ly = dx * sn + dy * c;
        const r = Math.hypot(lx / Math.max(1, p.rx), ly / Math.max(1, p.ry));
        if (Math.abs(r - 1) * Math.min(p.rx, p.ry) <= T || (p.to > 0.02 && r <= 1)) return true;
      } else if (p.t === "cham") {
        if (Math.hypot(x - p.x, y - p.y) <= Math.max(T, p.r || 3.5)) return true;
      } else if (p.t === "chu") {
        const co = p.co || 12, w = (p.chu || "").length * co * 0.62, x0 = p.canh === "giua" ? p.x - w / 2 : p.canh === "phai" ? p.x - w : p.x;
        if (x >= x0 - 5 && x <= x0 + w + 5 && Math.abs(y - p.y) <= co / 2 + 4) return true;
      }
    }
    return false;
  }
  // Ve Fibonacci gon, de nhin (28/11/2026, Hieu gui mau): moi muc NET DUT trong doan giua cac diem neo, NET CHAM keo tiep qua nen cuoi; chi to 1 VUNG VANG 0,5 - 0,618; nhan "muc(gia)" cung mau.
  // Doan neo du rong: nhan nam TREN duong, sat mep phai doan neo. Doan neo hep: nhan nam ben PHAI cuoi net cham, tu day ra cho khoi de nhau. h.keoDai: net cham keo den het truc gia.
  // goc = gia muc 0, dp = chenh lech gia nhan voi tung muc; goc = null (chua du diem) chi ve doan noi. Doan noi cac diem: Fibonacci thoai lui chi hien khi dang chon / dang ve cho do roi; mo rong A-B-C luon hien.
  _veFibTV(ctx, h, W, mucs, goc, dp, diemPx) {
    const ps = diemPx.filter(Boolean);
    const chon = h.id === this.chon;
    ctx.save();
    if (goc == null || h.loai !== "fib" || chon || !this.hinh.includes(h)) {
      ctx.setLineDash([4, 4]);
      ctx.strokeStyle = "rgba(148,163,184,0.7)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ps.forEach((p, k) => (k ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
      ctx.stroke();
      ctx.setLineDash([]);
    }
    if (goc != null) {
      const x1 = Math.min(...ps.map((p) => p.x)), x2 = Math.max(...ps.map((p) => p.x));
      const xNenCuoi = this.nen.length ? this._x(this.nen.length - 1) : null;
      const xHet = h.keoDai ? W : Math.max(x2, Math.min(W, Math.max(x2 + 48, (xNenCuoi ?? x2) + 14)));
      ctx.font = "12px 'Open Sans', sans-serif";
      const ds = [];
      for (const m of mucs) {
        const gia = goc + dp * m, y = this._y(gia);
        if (y == null) continue;
        const chu = `${m}(${soVN(gia, 2, true)})`;
        ds.push({ m, y, chu, rong: ctx.measureText(chu).width, mau: MAU_MUC_FIB[m] || "#94A3B8" });
      }
      const y50 = ds.find((d) => d.m === 0.5)?.y, y618 = ds.find((d) => d.m === 0.618)?.y;
      if (y50 != null && y618 != null) {
        ctx.fillStyle = "rgba(214,170,28,0.2)";
        ctx.fillRect(x1, Math.min(y50, y618), (h.keoDai ? W : x2) - x1, Math.abs(y50 - y618));
      }
      const net = (y, tu, den, kieu) => {
        if (den - tu < 1) return;
        ctx.setLineDash(kieu);
        ctx.beginPath();
        ctx.moveTo(tu, y);
        ctx.lineTo(den, y);
        ctx.stroke();
      };
      for (const d of ds) {
        ctx.strokeStyle = d.mau;
        ctx.lineWidth = chon ? 1.7 : 1;
        net(d.y, x1, x2, [6, 5]);
        net(d.y, x2, xHet, [1.5, 3]);
      }
      ctx.setLineDash([]);
      const rongNhat = ds.reduce((a, d) => Math.max(a, d.rong), 0);
      // du rong -> nhan tren duong (trong doan neo, hoac sat mep phai khi keo dai); hep -> nhan ben phai cuoi duong
      const trenDuong = h.keoDai || x2 - x1 >= rongNhat * 2 + 20 || xHet + 8 + rongNhat > W;
      ctx.textBaseline = "middle";
      if (h.nhanTrai) {
        // nhan BEN TRAI (Auto Fib Retracement, giong TradingView) de khong chong len nhan Auto Fib Extension o mep phai; het cho ben trai (man hinh hep) thi ghi ngay trong dau doan
        const ngoai = x1 - rongNhat - 8 > 0;
        const cot = [];
        ctx.textAlign = "left";
        for (const d of [...ds].sort((a, b) => a.y - b.y)) {
          let k = 0;
          while (cot[k] != null && d.y - cot[k] < 12) k++;
          cot[k] = d.y;
          const x = ngoai ? Math.max(4, x1 - 6 - d.rong - k * (rongNhat + 10)) : Math.max(4, x1 + 4) + k * (rongNhat + 10);
          ctx.globalAlpha = 0.75;
          ctx.fillStyle = this.mauNen;
          ctx.fillRect(x - 2, d.y - 7, d.rong + 4, 13);
          ctx.globalAlpha = 1;
          ctx.fillStyle = d.mau;
          ctx.fillText(d.chu, x, d.y);
        }
      } else if (trenDuong) {
        const xPhai = h.keoDai ? W - 6 : Math.min(W - 6, x2 - 10);
        ctx.textAlign = "right";
        // nhieu muc sat nhau: nhan nao cham nhan truoc thi lui sang cot ben trai (van nam dung tren duong cua no)
        const cot = [];
        for (const d of [...ds].sort((a, b) => a.y - b.y)) {
          let k = 0;
          while (cot[k] != null && d.y - cot[k] < 12) k++;
          cot[k] = d.y;
          ctx.fillStyle = d.mau;
          // doan neo hep sat mep phai: lui chu ve phia trong khung
          ctx.fillText(d.chu, Math.max(xPhai - k * (rongNhat + 10), d.rong + 4), d.y - 9);
        }
      } else {
        ctx.textAlign = "left";
        let yTruoc = -Infinity;
        for (const d of [...ds].sort((a, b) => a.y - b.y)) {
          const yChu = Math.max(d.y, yTruoc + 14);
          yTruoc = yChu;
          ctx.fillStyle = d.mau;
          ctx.fillText(d.chu, xHet + 8, yChu);
        }
      }
      ctx.textAlign = "left";
    }
    ctx.restore();
  }
}

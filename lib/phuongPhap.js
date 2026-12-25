// PHUONG PHAP MO PHONG TREN TUNG MA (bang "Phương pháp" o trang Bieu do, Hieu 25/12/2026) - ham THUAN, test o engine/test/phuongPhap.test.mjs.
// Quy uoc chung cho moi phuong phap (than trong, khong nhin truoc):
//   - tin hieu mua / ban chot o DONG CUA -> khop GIA MO CUA phien sau;
//   - chi ban duoc tu phien mua + 2 (T+2,5); cat lo / cat duoi cham trong phien -> ban o min(gia mo cua, muc ban);
//   - mo cua tran cung (khong khop duoc) thi bo lenh mua; phi + thue 0,4% moi vong;
//   - moi lan vao dung toan bo von cua rieng ma do, cho tin hieu thi cam tien.
// Chi de THAM KHAO, khong phai khuyen nghi.
import { superTrend } from "./chiBaoCoBan.js";
import { muaOVungCao } from "./catDuoi.js";

export const PHI_PCT = 0.4;
export const NEN_KHOI_DONG = 260; // du cho MA200, bien do 120 phien va bo may tin hieu

const tbTruot = (a, n) => {
  const kq = new Array(a.length).fill(null);
  let tong = 0;
  for (let i = 0; i < a.length; i++) {
    tong += a[i];
    if (i >= n) tong -= a[i - n];
    if (i >= n - 1) kq[i] = tong / n;
  }
  return kq;
};

// ---- tin hieu tung phuong phap: { mua: bool[], ban: bool[] | null, duoi, catLo: number[] | null, moc2: number[] | null } ----

// "Mua nhip chinh": gia giam 4% so dinh dong cua 5 phien va 2 phien lien dong cua sat day nen, khi dang tren MA200 va o vung cao bien do 120 phien.
export function tinHieuNhipChinh(nen) {
  const c = nen.map((b) => b.c);
  const ibs = nen.map((b) => (b.h > b.l ? (b.c - b.l) / (b.h - b.l) : 0.5));
  const ibs2 = tbTruot(ibs, 2), ma50 = tbTruot(c, 50), ma200 = tbTruot(c, 200);
  const mua = c.map((v, i) => {
    if (i < NEN_KHOI_DONG - 1 || ma200[i] == null) return false;
    let dinh5 = 0;
    for (let j = i - 4; j <= i; j++) if (c[j] > dinh5) dinh5 = c[j];
    return ibs2[i] < 0.25 && v <= dinh5 * 0.96 && v > ma200[i] && muaOVungCao(nen, i) === true;
  });
  const ban = c.map((v, i) => i > 0 && ma50[i] != null && ma50[i - 1] != null && v < ma50[i] && c[i - 1] >= ma50[i - 1]);
  return { mua, ban, duoi: 0.15, catLo: null, moc2: null };
}

// "Bam xu huong": SuperTrend doi sang tang thi mua, doi sang giam thi ban.
export function tinHieuBamXuHuong(nen, chuKy = 10, heSo = 3) {
  const { tang } = superTrend(nen, chuKy, heSo); // true = dang tang, false = dang giam, null = chua du nen
  return {
    mua: nen.map((_, i) => i > 0 && tang[i] === true && tang[i - 1] === false),
    ban: nen.map((_, i) => i > 0 && tang[i] === false && tang[i - 1] === true),
    duoi: 0,
    catLo: null,
    moc2: null,
  };
}

// "Xu huong dai": MA50 cat len MA200 thi mua, cat xuong thi ban.
export function tinHieuXuHuongDai(nen) {
  const c = nen.map((b) => b.c);
  const a = tbTruot(c, 50), b = tbTruot(c, 200);
  return {
    mua: c.map((_, i) => i > 0 && b[i - 1] != null && a[i] > b[i] && a[i - 1] <= b[i - 1]),
    ban: c.map((_, i) => i > 0 && b[i - 1] != null && a[i] < b[i] && a[i - 1] >= b[i - 1]),
    duoi: 0,
    catLo: null,
    moc2: null,
  };
}

// "Diem A chon loc": diem A cua he (chuoi tu engine/tinhTinHieuChoMa.js voi thamSo.traChuoi), chi lay luc gia o vung cao; ban theo cat lo / tin hieu BAN cua he / cat duoi 15%.
export function tinHieuDiemA(nen, chuoi) {
  const { kq, sellTinHieu } = chuoi;
  return {
    mua: nen.map((_, i) => !!kq.buy[i] && kq.loaiVaoLenh[i] === 1 && muaOVungCao(nen, i) === true),
    ban: nen.map((_, i) => !!sellTinHieu[i]),
    duoi: 0.15,
    catLo: kq.stopVaoLuc,
    moc2: kq.tp2VaoVong,
  };
}

// ---- mo phong ----
const tranCung = (b, truoc) => b.h === b.l && truoc && b.o >= truoc.c * 1.06;

// Tra ve { lenh: [...], von: number[] (tu nen batDau, von ban dau = 1), batDau }.
export function moPhong(nen, th, batDau = NEN_KHOI_DONG) {
  const n = nen.length;
  const phi = PHI_PCT / 100;
  const von = new Array(Math.max(0, n - batDau)).fill(1);
  const lenh = [];
  let tien = 1;
  let i = batDau; // nen dang xet tin hieu mua
  const ghi = (tu, den, v) => {
    for (let k = tu; k < den; k++) von[k - batDau] = v;
  };
  let daGhi = batDau;
  while (i < n - 1) {
    const v = i + 1;
    if (!th.mua[i] || tranCung(nen[v], nen[i]) || !(nen[v].o > 0)) {
      i++;
      continue;
    }
    const E = nen[v].o;
    const S = th.catLo && th.catLo[i] > 0 && th.catLo[i] < E ? th.catLo[i] : 0;
    const moc2 = th.moc2 && th.moc2[i] > 0 ? th.moc2[i] : 0;
    ghi(daGhi, v, tien);
    let dinh = 0, choBan = false, ra = null;
    for (let j = v; j < n; j++) {
      if (j < v + 2) {
        if (S && nen[j].l <= S) choBan = "catLo";
        else if (th.ban && th.ban[j]) choBan = choBan || "tinHieu";
      } else if (j === v + 2 && choBan) {
        ra = { j, gia: nen[j].o, lyDo: choBan };
      } else if (j > v + 2 && th.ban && th.ban[j - 1]) {
        ra = { j, gia: nen[j].o, lyDo: "tinHieu" };
      } else {
        const duoi = th.duoi && dinh > 0 ? dinh * (1 - th.duoi) : 0;
        const hoaVon = moc2 && dinh >= moc2 ? E : 0;
        const muc = Math.max(S, duoi, hoaVon);
        if (muc > 0 && nen[j].l <= muc) ra = { j, gia: Math.min(nen[j].o, muc), lyDo: muc === duoi ? "catDuoi" : muc === hoaVon ? "hoaVon" : "catLo" };
      }
      if (ra) break;
      von[j - batDau] = tien * (nen[j].c / E);
      if (nen[j].h > dinh) dinh = nen[j].h;
    }
    if (!ra) {
      lenh.push({ iMua: v, iBan: null, giaMua: E, giaBan: null, lai: (nen[n - 1].c / E - 1) * 100 });
      return { lenh, von, batDau };
    }
    const lai = ra.gia / E - 1 - phi;
    tien *= 1 + lai;
    von[ra.j - batDau] = tien;
    lenh.push({ iMua: v, iBan: ra.j, giaMua: E, giaBan: ra.gia, lai: lai * 100, lyDo: ra.lyDo });
    daGhi = ra.j + 1;
    i = ra.j; // dong cua phien ban van co the bao mua lai
  }
  ghi(daGhi, n, tien);
  return { lenh, von, batDau };
}

const sutSauNhat = (ds) => {
  let dinh = 0, sut = 0;
  for (const v of ds) {
    if (v > dinh) dinh = v;
    if (dinh > 0 && 1 - v / dinh > sut) sut = 1 - v / dinh;
  }
  return sut * 100;
};

const SO_DIEM_VE = 160;

// Gop ket qua mo phong thanh so lieu hien thi. Tra ve null neu chua du du lieu.
export function tomTat(nen, th, batDau = NEN_KHOI_DONG) {
  const n = nen.length;
  if (n <= batDau + 20) return null;
  const { lenh, von } = moPhong(nen, th, batDau);
  const dong = lenh.filter((l) => l.iBan != null);
  const mo = lenh.length && lenh[lenh.length - 1].iBan == null ? lenh[lenh.length - 1] : null;
  const lai = dong.filter((l) => l.lai > 0), lo = dong.filter((l) => l.lai <= 0);
  const tong = (ds) => ds.reduce((s, l) => s + l.lai, 0);
  const phien = dong.map((l) => l.iBan - l.iMua);
  const buoc = Math.max(1, Math.ceil(von.length / SO_DIEM_VE));
  const duong = [];
  for (let k = 0; k < von.length; k += buoc) duong.push({ t: nen[batDau + k].t, v: von[k] });
  if (duong.at(-1).t !== nen[n - 1].t) duong.push({ t: nen[n - 1].t, v: von.at(-1) });
  const cuoi = dong.at(-1) ?? null;
  return {
    tu: nen[batDau].t,
    den: nen[n - 1].t,
    luyKe: (von.at(-1) - 1) * 100,
    soLenh: dong.length,
    thang: dong.length ? (lai.length / dong.length) * 100 : null,
    sut: sutSauNhat(von),
    pf: lo.length && tong(lo) < 0 ? tong(lai) / -tong(lo) : null,
    giuTB: phien.length ? Math.round(phien.reduce((s, x) => s + x, 0) / phien.length) : null,
    giuMax: phien.length ? Math.max(...phien) : null,
    viThe: mo
      ? { loai: "giu", tu: nen[mo.iMua].t, gia: mo.giaMua, lai: mo.lai }
      : th.mua[n - 1]
        ? { loai: "baoMua" }
        : { loai: "cho", banLuc: cuoi ? nen[cuoi.iBan].t : null, lai: cuoi ? cuoi.lai : null },
    lenh: lenh.map((l) => ({ mua: nen[l.iMua].t, giaMua: l.giaMua, ban: l.iBan == null ? null : nen[l.iBan].t, giaBan: l.giaBan, lai: l.lai })),
    duong,
  };
}

// Thu tu va chu hien tren bang. Ten rieng cua web, mo ta khong neu nguong noi bo.
export const DS_PHUONG_PHAP = [
  { khoa: "diemA", ten: "Điểm A chọn lọc", moTa: "Điểm A của hệ, chỉ lấy khi giá đang ở vùng cao. Bán theo cắt lỗ, tín hiệu BÁN hoặc khi rơi 15% từ đỉnh. Rất ít lệnh." },
  { khoa: "nhipChinh", ten: "Mua nhịp chỉnh", moTa: "Cổ phiếu đang tăng, giá gần đỉnh bỗng chỉnh nhanh vài phiên thì mua. Bán khi thủng MA50 hoặc rơi 15% từ đỉnh. Ít lệnh." },
  { khoa: "bamXuHuong", ten: "Bám xu hướng", moTa: "Mua khi SuperTrend đổi sang tăng, bán khi đổi sang giảm. Nhiều lệnh, chịu nhiều lần cắt nhỏ." },
  { khoa: "xuHuongDai", ten: "Xu hướng dài", moTa: "Mua khi MA50 cắt lên MA200, bán khi cắt xuống. Vào ra chậm, giữ lâu." },
];

// Ca 4 phuong phap cho 1 ma. chuoi = _chuoi cua engine/tinhTinHieuChoMa.js (cho "Diem A chon loc"). Tra ve [] neu chua du du lieu.
export function bonPhuongPhap(nen, chuoi) {
  const th = {
    diemA: chuoi ? tinHieuDiemA(nen, chuoi) : null,
    nhipChinh: tinHieuNhipChinh(nen),
    bamXuHuong: tinHieuBamXuHuong(nen),
    xuHuongDai: tinHieuXuHuongDai(nen),
  };
  return DS_PHUONG_PHAP.flatMap((p) => {
    const kq = th[p.khoa] ? tomTat(nen, th[p.khoa]) : null;
    return kq ? [{ ...p, ...kq }] : [];
  });
}

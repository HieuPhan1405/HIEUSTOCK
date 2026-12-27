// HAM THUAN: chuoi so lieu theo QUY cho bieu do tai chinh o trang ma (27/12/2026). Dung boi engine/dich-vu/taoDuLieuPhanTichWeb.mjs; test tay: engine/test/chuoiBctc.test.mjs.
// bctcMa = 1 muc cua engine/output/bctc.json: { loai: "pi" | "nh" | "ck" | "bh", q: { "2026-06-30": { "<ma chi tieu>": dong } } }
// Tra ve [[quy, doanhThu, lnstCtyMe, tongTaiSan, noPhaiTra, dongTienKD]] tang dan theo quy, don vi TY DONG (1 chu so thap phan), khong co so -> null.
// Ngan hang: doanh thu = tong thu nhap hoat dong; khong lay dong tien kinh doanh (bien dong theo tien gui / cho vay, khong so sanh duoc).
const MA_DOANH_THU = { nh: "421701", ck: "21000" };

export function chuoiTheoQuy(bctcMa, soQuy = 9) {
  if (!bctcMa?.q) return [];
  const maDT = MA_DOANH_THU[bctcMa.loai] ?? "21001";
  const ty = (o, k) => (Number.isFinite(o?.[k]) ? Math.round(o[k] / 1e8) / 10 : null);
  return Object.keys(bctcMa.q)
    .sort()
    .slice(-soQuy)
    .map((quy) => {
      const x = bctcMa.q[quy];
      return [quy, ty(x, maDT), ty(x, "23000") ?? ty(x, "23003"), ty(x, "12700"), ty(x, "13000"), bctcMa.loai === "nh" ? null : ty(x, "32000")];
    })
    .filter((d) => d.slice(1).some((v) => v != null));
}

// Phep tinh cho khung Toan canh (ham thuan, chay o trinh duyet).

// Uoc tinh diem moi ma keo / de VN-Index = diem tham chieu x ty trong von hoa x % doi.
// von: [[ma, von hoa ty dong, % doi tu nguon]]; bang: dong bang gia co { ma, pct } - co so tren bang (moi hon) thi dung so do.
export function dongGopChiSo(von, thamChieu, bang, soMa = 7) {
  if (!von?.length || !(thamChieu > 0)) return null;
  const pctBang = new Map((bang || []).filter((r) => r.pct != null).map((r) => [r.ma, r.pct]));
  const tong = von.reduce((s, x) => s + x[1], 0);
  if (!(tong > 0)) return null;
  const ds = von.map(([ma, v, pct]) => ({ ma, diem: ((thamChieu * v) / tong) * ((pctBang.get(ma) ?? pct) / 100) })).sort((a, b) => b.diem - a.diem);
  return { keo: ds.filter((x) => x.diem >= 0.005).slice(0, soMa), de: ds.filter((x) => x.diem <= -0.005).reverse().slice(0, soMa) };
}

// Ma noi bat trong danh sach dang xem; chi tinh ma co thanh khoan (TB 20 phien tu toiThieu co phieu) de tranh ma vai tram co phieu nhay tran / san.
export function noiBat(ds, { soMa = 5, toiThieu = 100_000, dotBien = 1.5 } = {}) {
  const co = (ds || []).filter((r) => r.pct != null && r.tb20 >= toiThieu);
  return {
    tang: co.filter((r) => r.pct > 0).sort((a, b) => b.pct - a.pct).slice(0, soMa),
    giam: co.filter((r) => r.pct < 0).sort((a, b) => a.pct - b.pct).slice(0, soMa),
    dotBien: co.filter((r) => r.klDk >= dotBien).sort((a, b) => b.klDk - a.klDk).slice(0, soMa),
  };
}

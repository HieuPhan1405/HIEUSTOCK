// THONG KE KET QUA LOC (tab "Thong ke" o /bo-loc, hoc tab cung ten cua FireAnt). Ham thuan, test: engine/test/thongKeLoc.test.mjs.
// So lieu chi tinh tren cac ma DANG LOC; ma thieu so lieu nao thi bo khoi phep tinh do (khong coi la 0).

const so = (v) => (v != null && v !== "" && Number.isFinite(Number(v)) ? Number(v) : null);
const tong = (ds) => ds.reduce((a, b) => a + b, 0);
const trungBinh = (ds) => (ds.length ? tong(ds) / ds.length : null);
export function trungVi(ds) {
  if (!ds.length) return null;
  const s = [...ds].sort((a, b) => a - b);
  const g = Math.floor(s.length / 2);
  return s.length % 2 ? s[g] : (s[g - 1] + s[g]) / 2;
}
const lay = (ds, k) => ds.map((r) => so(r[k])).filter((v) => v != null);

function dem(ds) {
  const doi = lay(ds, "doi");
  const tang = doi.filter((v) => v > 0).length;
  const giam = doi.filter((v) => v < 0).length;
  return { so: ds.length, tang, giam, dung: ds.length - tang - giam, doiTB: trungBinh(doi) };
}

export function thongKeKetQua(ds) {
  const theoNganh = new Map();
  for (const r of ds ?? []) {
    const k = r.nganh || "";
    if (!theoNganh.has(k)) theoNganh.set(k, []);
    theoNganh.get(k).push(r);
  }
  const nganh = [...theoNganh.entries()]
    .map(([ma, nhom]) => ({ ma, ...dem(nhom), vonHoa: tong(lay(nhom, "von_hoa_ty")), gtgd: tong(lay(nhom, "gtgd_tb20")) }))
    .sort((a, b) => b.so - a.so || b.vonHoa - a.vonHoa);
  const peDuong = lay(ds ?? [], "cb_pe").filter((v) => v > 0);
  return {
    ...dem(ds ?? []),
    gtgd: tong(lay(ds ?? [], "gtgd_tb20")),
    vonHoa: tong(lay(ds ?? [], "von_hoa_ty")),
    peTrungVi: trungVi(peDuong),
    pbTrungVi: trungVi(lay(ds ?? [], "cb_pb").filter((v) => v > 0)),
    roeTrungVi: trungVi(lay(ds ?? [], "cb_roe")),
    nganh,
  };
}

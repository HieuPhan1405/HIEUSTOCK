// Ghep gia co so vao danh sach chung quyen (ham thuan, chay o trinh duyet). dsCoSo: cac dong bang gia co phieu { ma, gia, tc }; don vi nghin dong.
export function themSoCoSo(du, dsCoSo) {
  const coSo = new Map((dsCoSo || []).map((r) => [r.ma, r.gia ?? r.tc]));
  const tu = Date.parse(`${du.ngay}T00:00:00Z`);
  return du.ds.map((x) => {
    const giaCoSo = coSo.get(x.coSo) ?? null;
    const hoaVon = x.giaTH != null && x.tyLe != null && x.gia != null ? x.giaTH + x.gia * x.tyLe : null;
    const den = Date.parse(`${x.daoHan}T00:00:00Z`);
    return {
      ...x,
      giaCoSo,
      hoaVon,
      canTang: hoaVon != null && giaCoSo > 0 ? (hoaVon / giaCoSo - 1) * 100 : null,
      conLai: Number.isFinite(den - tu) ? Math.round((den - tu) / 86400_000) : null,
    };
  });
}

"use client";

// Tai nen gon (/api/nen-gon) cho bo loc ky thuat, theo khung, tung nhom 30 ma, toi da 4 yeu cau cung luc. Ket qua hien dan khi tung nhom ve.
// Kho dung chung toan trang (doi dieu kien / thong so khong tai lai), het han sau 15 phut.
import { useEffect, useMemo, useSyncExternalStore } from "react";

const CO_NHOM = 30;
const SONG_SONG = 4;
const HAN_MS = 15 * 60 * 1000;

const KHO = {}; // kt -> { nen: Map(ma -> { bars, cuoi }), cho: Set(ma), loi: Set(ma), luc }
const hangDoi = [];
let dangChay = 0;
let phienBan = 0;
const nguoiNghe = new Set();
const baoDoi = () => {
  phienBan++;
  nguoiNghe.forEach((f) => f());
};
const dangKy = (f) => {
  nguoiNghe.add(f);
  return () => nguoiNghe.delete(f);
};

function khoKhung(kt) {
  const k = KHO[kt];
  if (k && (k.cho.size > 0 || Date.now() - k.luc < HAN_MS)) return k;
  return (KHO[kt] = { nen: new Map(), cho: new Set(), loi: new Set(), luc: Date.now() });
}

const moNen = (x) => ({ cuoi: x.cuoi, bars: x.t.map((t, i) => ({ t, o: x.o?.[i], h: x.h[i], l: x.l[i], c: x.c[i], v: x.v[i] })) });

async function taiNhom(k, kt, nhom) {
  try {
    const res = await fetch(`/api/nen-gon?v=2&kt=${kt}&ma=${nhom.join(",")}`);
    const d = await res.json();
    if (!res.ok || d.trangThai !== "ok") throw new Error(d.thongBao || "lỗi");
    for (const ma of nhom) {
      if (d.nen[ma]) k.nen.set(ma, moNen(d.nen[ma]));
      else k.loi.add(ma);
    }
  } catch {
    nhom.forEach((ma) => k.loi.add(ma));
  } finally {
    nhom.forEach((ma) => k.cho.delete(ma));
    k.luc = Date.now();
    baoDoi();
  }
}

function chayTiep() {
  while (dangChay < SONG_SONG && hangDoi.length) {
    const viec = hangDoi.shift();
    dangChay++;
    viec().finally(() => {
      dangChay--;
      chayTiep();
    });
  }
}

function yeuCau(kt, dsMa, { thuLaiLoi = false } = {}) {
  const k = khoKhung(kt);
  if (thuLaiLoi) k.loi.clear();
  const can = dsMa.filter((m) => !k.nen.has(m) && !k.cho.has(m) && !k.loi.has(m));
  if (!can.length) return;
  for (let i = 0; i < can.length; i += CO_NHOM) {
    const nhom = can.slice(i, i + CO_NHOM);
    nhom.forEach((m) => k.cho.add(m));
    hangDoi.push(() => taiNhom(k, kt, nhom));
  }
  chayTiep();
  baoDoi();
}

// dsKhung: cac khung dang can ("D" | "W" | "MO"); dsMa: toan bo ma trong bang.
export function useNenGon(dsKhung, dsMa) {
  const khoaKhung = [...new Set(dsKhung)].sort().join(",");
  const khoaMa = useMemo(() => [...dsMa].sort().join(","), [dsMa]);
  const ver = useSyncExternalStore(dangKy, () => phienBan, () => 0);

  useEffect(() => {
    if (!khoaKhung || !khoaMa) return;
    const ma = khoaMa.split(",");
    khoaKhung.split(",").forEach((kt) => yeuCau(kt, ma));
  }, [khoaKhung, khoaMa]);

  return useMemo(() => {
    const tienDo = (khoaKhung ? khoaKhung.split(",") : []).map((kt) => {
      const k = KHO[kt];
      const ma = khoaMa ? khoaMa.split(",") : [];
      const xong = k ? ma.filter((m) => k.nen.has(m)).length : 0;
      const loi = k ? ma.filter((m) => k.loi.has(m)).length : 0;
      return { kt, xong, loi, tong: ma.length, dangTai: !k || xong + loi < ma.length };
    });
    return {
      ver,
      tienDo,
      lay: (kt, ma) => KHO[kt]?.nen.get(ma) ?? null,
      // khung kt da tai xong cho moi ma trong dsMa chua (ke ca ma tai loi)
      daTai: (kt, dsMa) => {
        const k = KHO[kt];
        return !!k && dsMa.every((m) => k.nen.has(m) || k.loi.has(m));
      },
      thuLai: () => khoaKhung && khoaKhung.split(",").forEach((kt) => yeuCau(kt, khoaMa.split(","), { thuLaiLoi: true })),
    };
  }, [ver, khoaKhung, khoaMa]);
}

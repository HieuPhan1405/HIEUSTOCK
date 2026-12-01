"use client";

// Tai so lieu khoi ngoai ca thi truong (/api/khoi-ngoai-tat-ca) 1 lan, giu trong 15 phut cho moi noi trong trang dung chung.
import { useCallback, useEffect, useState } from "react";

const HAN_MS = 15 * 60_000;
let nho = { luc: 0, hua: null };

function tai() {
  if (!nho.hua || Date.now() - nho.luc > HAN_MS) {
    const hua = fetch("/api/khoi-ngoai-tat-ca")
      .then((r) => r.json())
      .then((j) => {
        if (j.trangThai !== "ok") throw new Error(j.thongBao || "Không tải được khối ngoại.");
        return { ma: j.ma, ngay: j.ngay };
      });
    nho = { luc: Date.now(), hua };
    // loi thi quen di de lan sau goi lai
    hua.catch(() => {
      if (nho.hua === hua) nho = { luc: 0, hua: null };
    });
  }
  return nho.hua;
}

// -> { ma: { MA: [rong ty, moi nhat truoc] } | null, ngay: [..], loi: bool, thuLai() }
export function useKhoiNgoai() {
  const [kq, setKq] = useState({ ma: null, ngay: [], loi: false });
  const [lan, setLan] = useState(0);
  useEffect(() => {
    let huy = false;
    tai().then(
      (d) => !huy && setKq({ ma: d.ma, ngay: d.ngay, loi: false }),
      () => !huy && setKq({ ma: null, ngay: [], loi: true })
    );
    return () => {
      huy = true;
    };
  }, [lan]);
  const thuLai = useCallback(() => setLan((n) => n + 1), []);
  return { ...kq, thuLai };
}

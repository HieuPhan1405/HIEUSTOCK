// DAY BANG GIA TOAN THI TRUONG len web moi ~15 giay (POST /api/upload-bang-gia, JSON nen gzip). Chi gui trong gio giao dich va khi so doi.
// Loi o day khong duoc anh huong tin hieu chinh. May chu chua co duong nhan (404) hoac sai khoa (401) 3 lan thi NGHI 10 phut roi thu lai
// (day web len giua phien thi bang gia tu chay, khong phai khoi dong lai engine).
import { gzipSync } from "node:zlib";
import { trongGioDongTien } from "./dongTienRealTime.mjs";

const NGHI_MS = 10 * 60_000;

export function khoiDongBangGia({ upload, layGoi, chuKyMs = 15_000, trongGio = trongGioDongTien, log = (s) => console.log(`[bang-gia] ${s}`), fetchFn = fetch, gioMs = Date.now }) {
  let dang = false;
  let nghiDen = 0;
  let truoc = "";
  let loiCung = 0;
  let soLoiLienTiep = 0;
  async function gui() {
    if (!upload || dang || gioMs() < nghiDen || !trongGio()) return;
    dang = true;
    try {
      const goi = layGoi();
      if (!goi?.ma?.length) return;
      const noiDung = JSON.stringify([goi.ngay, goi.ma, goi.chiSo]);
      if (noiDung === truoc) return;
      const res = await fetchFn(`${upload.goc}/api/upload-bang-gia`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "Content-Encoding": "gzip", "x-api-key": upload.key },
        body: gzipSync(JSON.stringify(goi)),
        signal: AbortSignal.timeout(20000),
      });
      if (res.ok) {
        truoc = noiDung;
        loiCung = 0;
        soLoiLienTiep = 0;
        return;
      }
      if ((res.status === 404 || res.status === 401) && ++loiCung >= 3) {
        nghiDen = gioMs() + NGHI_MS;
        loiCung = 0;
        log(`nghi 10 phut: may chu tra HTTP ${res.status} (web chua co duong nhan hoac sai khoa)`);
      } else if (soLoiLienTiep++ % 20 === 0) log(`upload HTTP ${res.status}`);
    } catch (e) {
      if (soLoiLienTiep++ % 20 === 0) log(`upload LOI: ${e.message}`);
    } finally {
      dang = false;
    }
  }
  const hen = setInterval(gui, chuKyMs);
  return { gui, dong: () => clearInterval(hen), dangNghi: () => gioMs() < nghiDen };
}

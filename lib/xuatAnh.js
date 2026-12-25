// XUAT ANH (chia se cho khach): chup 1 khoi giao dien thanh anh roi tai ve / sao chep / chia se. CHI chay o trinh duyet (dung html-to-image, nap khi bam nut hoac khi re chuot vao nut de khong lam nang trang).
// Phan tu co data-khong-chup khong vao anh (nut bam...). Anh co chan trang ghi nguon + gio chup + canh bao khong phai khuyen nghi.
// Toi uu (26/10/2026): (1) dong bang MOI chuyen dong luc chup (class cs-dang-chup o globals.css) de anh khong dinh khung giua chung; (2) nhung phong 1 lan roi dung lai (nhanh hon, chu khong bi doi phong);
// (3) cho anh tai xong truoc khi chup (logo khong bi trong); (4) gioi han dien tich canvas theo thiet bi (iPhone ~16 trieu diem anh, vuot la anh trang); (5) Safari ve 2 luot (luot dau hay ra anh trang); (6) xuat PNG sac net hoac JPG nhe de gui Zalo.
const CHU_THICH = "Không phải khuyến nghị đầu tư";

export function gioChupVN(d = new Date()) {
  return new Intl.DateTimeFormat("vi-VN", { timeZone: "Asia/Ho_Chi_Minh", day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" }).format(d);
}

// Nap thu vien 1 lan (goi san khi re chuot / cham vao nut).
let thuVien = null;
export function napSanXuatAnh() {
  if (typeof window !== "undefined" && !thuVien) thuVien = import("html-to-image");
  return thuVien;
}

const laIOS = () => /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
const laSafari = () => /^((?!chrome|android|crios|fxios|edg).)*safari/i.test(navigator.userAgent);

// Phong chu nhung vao anh: lay 1 lan cho ca phien lam viec.
let cssPhong = null;
function layCssPhong(node, lib) {
  if (!cssPhong) cssPhong = lib.getFontEmbedCSS(node).catch(() => "");
  return cssPhong;
}

// Cho 1 khung hinh ve xong, nhung khong cho qua ~120ms (tab bi an thi trinh duyet dung requestAnimationFrame - khong duoc treo cho toi luc nguoi dung quay lai).
export const khungHinh = () =>
  new Promise((r) => {
    const hen = setTimeout(r, 120);
    requestAnimationFrame(() => {
      clearTimeout(hen);
      r();
    });
  });

// Cho phong chu + moi <img> trong khoi tai xong.
async function doiTaiNguyen(node) {
  if (document.fonts?.ready) await document.fonts.ready;
  // doi su kien load (co han 4 giay), khong dung img.decode(): tab bi an / cua so khong hien thi thi decode() khong tra ve cho toi khi quay lai
  const anh = [...node.querySelectorAll("img")].filter((i) => !(i.complete && i.naturalWidth > 0));
  await Promise.all(
    anh.map(
      (i) =>
        new Promise((r) => {
          i.addEventListener("load", r, { once: true });
          i.addEventListener("error", r, { once: true });
          setTimeout(r, 4000);
        })
    )
  );
}

// Ti le diem anh / diem CSS: toi da `toiDa`, nhung tong dien tich canvas khong vuot muc thiet bi chiu duoc.
function tinhTiLe(rong, cao, toiDa) {
  const dienTichToiDa = laIOS() ? 16_000_000 : 64_000_000;
  const t = Math.min(toiDa, 14000 / cao, 14000 / rong, Math.sqrt(dienTichToiDa / (rong * cao)));
  return Math.max(0.4, Math.round(t * 100) / 100);
}

// Them chan trang tam thoi vao cuoi `node` (go ra bang ham tra ve) - dung khi chup trang dang xem.
function themChanTrang(node, tieuDe) {
  const el = document.createElement("div");
  el.setAttribute("data-chan-anh", "1");
  const cs = getComputedStyle(document.body);
  el.style.cssText = `display:flex;justify-content:space-between;align-items:center;gap:16px;flex-wrap:wrap;padding:16px 24px;font-size:12px;color:${cs.color};border-top:1px solid rgba(128,128,160,.35);font-family:${cs.fontFamily}`;
  el.innerHTML = `<span style="display:inline-flex;align-items:center;gap:8px"><span style="width:9px;height:9px;border-radius:50%;background:linear-gradient(135deg,#8B7CF6,#6C5CE7)"></span><b>CloudStock</b><span style="opacity:.7">cloudstock.id.vn${tieuDe ? ` · ${tieuDe}` : ""}</span></span><span style="opacity:.7">Chụp lúc ${gioChupVN()} · ${CHU_THICH}</span>`;
  node.appendChild(el);
  return () => el.remove();
}

// node: phan tu DOM can chup. nen: mau nen (mac dinh = nen cua trang). chanTrang: them chan trang tam thoi (chup trang dang xem); the "the chia se" tu co chan trang rieng thi dat false.
// dinhDang: "png" (sac net, mac dinh) | "jpeg" (nhe hon 3-5 lan, hop de gui Zalo / Messenger). tiLeToiDa: 2 cho trang dang xem, the chia se dung 3 (chu nho van ro khi phong to tren dien thoai).
// Tra ve Blob (them thuoc tinh rong/cao theo diem anh de hien thi thong tin).
export async function chupNode(node, { nen, chanTrang = true, tieuDe = "", dinhDang = "png", tiLeToiDa = 2 } = {}) {
  const lib = await napSanXuatAnh();
  const goc = document.documentElement;
  goc.classList.add("cs-dang-chup");
  const go = chanTrang ? themChanTrang(node, tieuDe) : () => {};
  try {
    await doiTaiNguyen(node);
    // 1-2 khung hinh cho trinh duyet ap dung viec dung chuyen dong va ve lai chan trang
    await khungHinh();
    await khungHinh();
    const rong = node.scrollWidth || node.clientWidth || 1;
    const cao = node.scrollHeight || node.clientHeight || 1;
    const tiLe = tinhTiLe(rong, cao, tiLeToiDa);
    const mauNen = nen || getComputedStyle(document.body).backgroundColor || "#0b0b12";
    const tuyChon = {
      pixelRatio: tiLe,
      cacheBust: false,
      fontEmbedCSS: await layCssPhong(node, lib),
      backgroundColor: mauNen,
      type: dinhDang === "jpeg" ? "image/jpeg" : "image/png",
      quality: 0.92,
      filter: (n) => !(n.dataset && n.dataset.khongChup !== undefined),
    };
    // Safari: luot ve dau tien thuong ra anh trang (anh / phong chua kip nap vao ban ve) -> ve nhap ti le thap truoc
    if (laSafari()) await lib.toBlob(node, { ...tuyChon, pixelRatio: 0.3 }).catch(() => null);
    let blob = await lib.toBlob(node, tuyChon);
    // anh rong / bi vo (thuong do canvas qua lon): thu lai 1 lan o ti le thap hon
    if (!blob || blob.size < 3000) blob = await lib.toBlob(node, { ...tuyChon, pixelRatio: Math.max(0.5, tiLe / 2) });
    if (!blob || blob.size < 3000) throw new Error("Không tạo được ảnh");
    blob.rong = Math.round(rong * tiLe);
    blob.cao = Math.round(cao * tiLe);
    return blob;
  } finally {
    go();
    goc.classList.remove("cs-dang-chup");
  }
}

export function taiXuong(blob, tenFile) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = tenFile;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

export const coTheSaoChep = () => typeof ClipboardItem !== "undefined" && !!navigator.clipboard?.write;
// Trinh duyet chi cho chep PNG vao bo nho tam: neu dang la JPG thi doi sang PNG truoc.
export async function saoChep(blob) {
  let png = blob;
  if (blob.type !== "image/png") {
    const bm = await createImageBitmap(blob);
    const c = document.createElement("canvas");
    c.width = bm.width;
    c.height = bm.height;
    c.getContext("2d").drawImage(bm, 0, 0);
    png = await new Promise((r) => c.toBlob(r, "image/png"));
  }
  await navigator.clipboard.write([new ClipboardItem({ "image/png": png })]);
}

export function coTheChiaSe(blob, tenFile) {
  try {
    return !!navigator.canShare && navigator.canShare({ files: [new File([blob], tenFile, { type: blob.type || "image/png" })] });
  } catch {
    return false;
  }
}
export async function chiaSe(blob, tenFile, tieuDe) {
  await navigator.share({ files: [new File([blob], tenFile, { type: blob.type || "image/png" })], title: tieuDe });
}

export const dungLuong = (b) => (b >= 1048576 ? `${(b / 1048576).toFixed(1).replace(".", ",")} MB` : `${Math.max(1, Math.round(b / 1024))} KB`);

// Doi anh PNG da chup sang JPG (khong ve lai trang, chi nen lai) - dung khi nguoi dung muon file nhe de gui Zalo.
export async function doiSangJpeg(blob, nen = "#0b0b12", chatLuong = 0.9) {
  const bm = await createImageBitmap(blob);
  const c = document.createElement("canvas");
  c.width = bm.width;
  c.height = bm.height;
  const g = c.getContext("2d");
  g.fillStyle = nen;
  g.fillRect(0, 0, c.width, c.height);
  g.drawImage(bm, 0, 0);
  const out = await new Promise((r) => c.toBlob(r, "image/jpeg", chatLuong));
  if (!out) throw new Error("Không đổi được sang JPG");
  out.rong = blob.rong;
  out.cao = blob.cao;
  return out;
}

// ANH BIEU DO: ghep thang cac <canvas> trong vung bieu do (chart + lop hinh ve) roi ve lai chu giai, them dai tieu de va chan trang.
// Khong dung chupNode: nhan ban ca cay DOM cua bieu do mat ~10 giay, cach nay duoi 1 giay nen sao chep vao bo nho tam khong bi trinh duyet tu choi.
// dongChu = [{ y, doan: [{ chu, mau, dam, cach }] }] - toa do CSS tinh tu dinh vung bieu do.
export async function anhBieuDo(node, { dongChu = [], tieuDe = "", phai = "", chanTrai = "", chanPhai = "", nen = "#0b0b12", chu = "#fff", mo = "#999", phong = "sans-serif" }) {
  const goc = node.getBoundingClientRect();
  const W = Math.round(goc.width);
  const H = Math.round(goc.height);
  const t = Math.min(3, Math.max(1, window.devicePixelRatio || 1));
  const hep = W < 620; // man hinh hep: chan trang 2 dong
  const dau = 36;
  const chan = hep ? 40 : 26;
  const c = document.createElement("canvas");
  c.width = Math.round(W * t);
  c.height = Math.round((H + dau + chan) * t);
  const g = c.getContext("2d");
  g.scale(t, t);
  g.fillStyle = nen;
  g.fillRect(0, 0, W, H + dau + chan);
  for (const cv of node.querySelectorAll("canvas")) {
    const r = cv.getBoundingClientRect();
    if (cv.width && cv.height && r.width && r.height) g.drawImage(cv, r.left - goc.left, r.top - goc.top + dau, r.width, r.height);
  }
  g.textBaseline = "middle";
  g.textAlign = "left";
  let yTruoc = 0;
  for (const d of dongChu) {
    let x = 12;
    let y = Math.max(d.y + dau, yTruoc + 17); // dong tren da xuong hang thi day dong nay xuong theo
    for (const s of d.doan) {
      g.font = `${s.dam ? 700 : 400} 11.5px ${phong}`;
      const w = g.measureText(s.chu).width;
      if (x > 12 && x + w > W - 70) {
        x = 12;
        y += 16; // het cho (chua truc gia ben phai): xuong dong
      }
      // nen mo sau chu cho de doc khi chu giai nam tren may / hinh ve
      g.globalAlpha = 0.78;
      g.fillStyle = nen;
      g.fillRect(x - 3, y - 8, w + (s.cach ?? 5) + 3, 16);
      g.globalAlpha = 1;
      g.fillStyle = s.mau;
      g.fillText(s.chu, x, y);
      x += w + (s.cach ?? 5);
    }
    yTruoc = y;
  }
  g.fillStyle = chu;
  g.font = `700 15px ${phong}`;
  g.fillText(tieuDe, 12, dau / 2, W - 24);
  const rongTieuDe = g.measureText(tieuDe).width;
  g.font = `400 12px ${phong}`;
  g.fillStyle = mo;
  g.textAlign = "right";
  if (phai && rongTieuDe + g.measureText(phai).width + 36 < W) g.fillText(phai, W - 12, dau / 2);
  g.font = `400 11px ${phong}`;
  g.textAlign = "left";
  const yChan = dau + H;
  g.fillText(chanTrai, 12, yChan + (hep ? 12 : chan / 2), W - 24);
  if (!hep) g.textAlign = "right";
  g.fillText(chanPhai, hep ? 12 : W - 12, yChan + (hep ? 28 : chan / 2), W - 24);
  const ra = await new Promise((r) => c.toBlob(r, "image/png"));
  if (!ra) throw new Error("Không tạo được ảnh");
  return ra;
}

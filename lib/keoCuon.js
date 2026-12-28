// Keo chuot de di chuyen mot vung cuon (bang gia rong). Chi ap dung cho chuot: cham tay da cuon san.
// Tra ve cac handler gan vao khung ngoai; hop cuon ngang / doc la hop gan cho bam nhat con cuon duoc.
// Keo qua NGUONG moi tinh la keo, va nuot cu bam ngay sau do (khong lo chon ma hay doi cot sap xep).
const NGUONG = 5;
const CUON = /(auto|scroll)/;

export function taoKeoCuon(kieu = (el) => getComputedStyle(el)) {
  let dang = null;
  let daKeo = false;

  const tim = (tu, goc, truc) => {
    for (let el = tu; el; el = el.parentElement) {
      const [du, khung, style] = truc === "x" ? [el.scrollWidth, el.clientWidth, "overflowX"] : [el.scrollHeight, el.clientHeight, "overflowY"];
      if (du > khung + 1 && CUON.test(kieu(el)[style])) return el;
      if (el === goc) break;
    }
    return null;
  };
  const thoi = (goc) => {
    dang = null;
    goc.removeAttribute("data-keo");
  };

  return {
    onPointerDown(e) {
      daKeo = false;
      if (e.pointerType !== "mouse" || e.button !== 0 || e.target.closest?.("input,select,textarea")) return;
      const ngang = tim(e.target, e.currentTarget, "x");
      const doc = tim(e.target, e.currentTarget, "y");
      if (!ngang && !doc) return;
      // bam ngay tren thanh cuon thi de trinh duyet lo
      const t = e.target;
      if ((t === ngang || t === doc) && (e.nativeEvent.offsetX >= t.clientWidth || e.nativeEvent.offsetY >= t.clientHeight)) return;
      dang = { x: e.clientX, y: e.clientY, ngang, doc, trai: ngang?.scrollLeft ?? 0, tren: doc?.scrollTop ?? 0 };
    },
    onPointerMove(e) {
      if (!dang) return;
      if (!(e.buttons & 1)) return thoi(e.currentTarget);
      const dx = e.clientX - dang.x, dy = e.clientY - dang.y;
      if (!daKeo) {
        if (Math.hypot(dx, dy) < NGUONG) return;
        daKeo = true;
        e.currentTarget.setPointerCapture?.(e.pointerId);
        e.currentTarget.setAttribute("data-keo", "1");
      }
      if (dang.ngang) dang.ngang.scrollLeft = dang.trai - dx;
      if (dang.doc) dang.doc.scrollTop = dang.tren - dy;
    },
    onPointerUp(e) {
      if (dang) thoi(e.currentTarget);
    },
    onPointerCancel(e) {
      if (dang) thoi(e.currentTarget);
    },
    onClickCapture(e) {
      if (!daKeo) return;
      daKeo = false;
      e.preventDefault();
      e.stopPropagation();
    },
  };
}

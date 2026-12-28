// Kiem phep keo chuot de cuon bang gia: node --test engine/test/keoCuon.test.mjs
import assert from "node:assert/strict";

const { taoKeoCuon } = await import("../../lib/keoCuon.js");

const hop = (them = {}) => {
  const el = { scrollWidth: 1000, clientWidth: 400, scrollHeight: 900, clientHeight: 300, scrollLeft: 100, scrollTop: 50, parentElement: null, thuocTinh: new Set(), ...them };
  el.closest = () => null;
  el.setAttribute = (k) => el.thuocTinh.add(k);
  el.removeAttribute = (k) => el.thuocTinh.delete(k);
  return el;
};
const goc = hop();
const o = hop({ scrollWidth: 50, clientWidth: 50, scrollHeight: 20, clientHeight: 20, parentElement: goc });
const h = taoKeoCuon(() => ({ overflowX: "auto", overflowY: "auto" }));
const su = (them) => ({ pointerType: "mouse", button: 0, buttons: 1, target: o, currentTarget: goc, nativeEvent: { offsetX: 1, offsetY: 1 }, ...them });
const bam = () => {
  let nuot = false;
  h.onClickCapture({ preventDefault() {}, stopPropagation: () => (nuot = true) });
  return nuot;
};

// keo trai 60, len 30 -> cuon them dung bang do, va cu bam sau do bi nuot
h.onPointerDown(su({ clientX: 200, clientY: 200 }));
h.onPointerMove(su({ clientX: 140, clientY: 170 }));
assert.deepEqual([goc.scrollLeft, goc.scrollTop], [160, 80]);
assert.ok(goc.thuocTinh.has("data-keo"));
h.onPointerUp(su({}));
assert.ok(!goc.thuocTinh.has("data-keo"));
assert.equal(bam(), true);
assert.equal(bam(), false);

// rung tay duoi 5px van la bam binh thuong
h.onPointerDown(su({ clientX: 200, clientY: 200 }));
h.onPointerMove(su({ clientX: 198, clientY: 201 }));
h.onPointerUp(su({}));
assert.equal(goc.scrollLeft, 160);
assert.equal(bam(), false);

// cham tay: de trinh duyet tu cuon
h.onPointerDown(su({ pointerType: "touch", clientX: 200, clientY: 200 }));
h.onPointerMove(su({ clientX: 0, clientY: 0 }));
assert.equal(goc.scrollLeft, 160);

// nha chuot ngoai cua so (khong co pointerup): lan di chuyen sau khong con keo
h.onPointerDown(su({ clientX: 200, clientY: 200 }));
h.onPointerMove(su({ buttons: 0, clientX: 0, clientY: 0 }));
h.onPointerMove(su({ clientX: 0, clientY: 0 }));
assert.equal(goc.scrollLeft, 160);
console.log("keoCuon OK");

// Test tay cho lib/menu.js (menu 7 muc + thanh tab nhom). Chay: node engine/test/menu.test.mjs
import { MENU, THANH_DUOI, mucDangMo, tabCuaTrang } from "../../lib/menu.js";

let loi = 0;
const ok = (ten, dk, them = "") => {
  if (!dk) {
    loi++;
    console.log("SAI:", ten, them);
  } else console.log("ok:", ten);
};

ok("menu 11 muc", MENU.length === 11);
ok("Bang gia la muc rieng, dung sau Thi truong", mucDangMo("/bang-gia")?.href === "/bang-gia" && MENU[1].href === "/bang-gia" && tabCuaTrang("/bang-gia") === null);
ok("/bao-cao la muc rieng nhom Nghien cuu, nam truoc Danh muc", mucDangMo("/bao-cao")?.nhom === "Nghiên cứu" && mucDangMo("/bao-cao/fpt")?.href === "/bao-cao" && tabCuaTrang("/bao-cao") === null && MENU.findIndex((m) => m.href === "/bao-cao") === MENU.findIndex((m) => m.href === "/danh-muc") - 1);
ok("trang dau -> Thi truong", mucDangMo("/")?.nhan === "Thị trường");
ok("/dashboard, /nganh, /thi-truong thuoc Thi truong", mucDangMo("/dashboard")?.href === "/" && mucDangMo("/nganh")?.href === "/" && mucDangMo("/thi-truong")?.href === "/");
ok("/lenh-da-dong thuoc So lenh", mucDangMo("/lenh-da-dong")?.href === "/lenh-mo");
ok("/lenh-mo khong nham voi /lenh-da-dong", tabCuaTrang("/lenh-mo")?.dangChon === "/lenh-mo" && tabCuaTrang("/lenh-da-dong")?.dangChon === "/lenh-da-dong");
ok("Bo loc la 1 trang duy nhat (khong tab; /co-ban da gop vao goc nhin Co ban)", mucDangMo("/bo-loc")?.nhan === "Bộ lọc cổ phiếu" && tabCuaTrang("/bo-loc") === null && mucDangMo("/co-ban") === null);
ok("/kich-ban-mua la tab Sap co lenh cua So lenh", mucDangMo("/kich-ban-mua")?.href === "/lenh-mo" && tabCuaTrang("/kich-ban-mua")?.dangChon === "/kich-ban-mua" && tabCuaTrang("/lenh-mo")?.tab.length === 3);
ok("So lenh doi ten Dau tu theo xu huong, nhan ngan Tin hieu, tab: dang mo -> sap co -> da dong", mucDangMo("/lenh-mo")?.nhan === "Đầu tư theo xu hướng" && mucDangMo("/lenh-mo")?.nhanNgan === "Tín hiệu" && tabCuaTrang("/lenh-mo")?.tab.map((t) => t.href).join() === "/lenh-mo,/kich-ban-mua,/lenh-da-dong");
ok("cac cach dau tu dung lien nhau: xu huong, dai han, phai sinh, bat day", MENU.slice(4, 8).map((m) => m.href).join() === "/lenh-mo,/dai-han,/phai-sinh,/bat-day");
ok("/phai-sinh la muc rieng (khong tab)", mucDangMo("/phai-sinh")?.href === "/phai-sinh" && tabCuaTrang("/phai-sinh") === null);
ok("/ma/VPB, /lien-he khong thuoc menu", mucDangMo("/ma/VPB") === null && mucDangMo("/lien-he") === null);
ok("tab trang dau: 5 tab (Tong quan, Dashboard, Nganh, Tuong quan & Beta, Tin tuc), dang chon Tong quan", tabCuaTrang("/")?.tab.length === 5 && tabCuaTrang("/")?.dangChon === "/");
ok("/bat-day va /hoi-giam-dai chung muc Bat day (co tab)", mucDangMo("/hoi-giam-dai")?.href === "/bat-day" && tabCuaTrang("/hoi-giam-dai")?.dangChon === "/hoi-giam-dai" && tabCuaTrang("/bat-day")?.tab.length === 3 && mucDangMo("/mua-phuc-hoi")?.href === "/bat-day");
ok("/danh-muc va /danh-gia-danh-muc chung muc Danh muc, khong con tab Danh muc goi y", mucDangMo("/danh-gia-danh-muc")?.href === "/danh-muc" && tabCuaTrang("/danh-gia-danh-muc")?.dangChon === "/danh-gia-danh-muc" && tabCuaTrang("/danh-muc")?.dangChon === "/danh-muc" && tabCuaTrang("/danh-muc")?.tab.length === 3 && mucDangMo("/so-kich-ban")?.href === "/danh-muc");
ok("/dai-han la muc rieng (khong tab)", mucDangMo("/dai-han")?.href === "/dai-han" && tabCuaTrang("/dai-han") === null);
ok("thanh duoi dien thoai giu 4 muc cu", MENU.filter((m) => THANH_DUOI.includes(m.href)).map((m) => m.href).join() === "/,/bo-loc,/bieu-do,/lenh-mo");
ok("moi muc co nhan ngan", MENU.every((m) => m.nhanNgan && m.nhanNgan.length <= 10));

console.log(loi === 0 ? "\nTAT CA DAT" : `\n${loi} LOI`);
process.exit(loi === 0 ? 0 : 1);

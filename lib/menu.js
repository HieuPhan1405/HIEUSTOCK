// MENU CHINH (11 muc) - ham THUAN, import tuong doi de test tay: engine/test/menu.test.mjs. Dung cho components/Sidebar.js va components/ThanhTabNhom.js.
// Muc co "tab" gop nhieu trang cung chu de: bam vao muc -> trang dau tien, trong trang co thanh tab de chuyen qua lai. Duong dan cac trang giu nguyen (lien ket cu van chay).
// 04/11/2026 sap lai theo MUC DICH nguoi dung (kieu Simplize / TradingView): tim co phieu (Bo loc) - lenh cua he thong (So lenh: Dang mo, Da dong, Sap co lenh)
// - dau tu dai han thanh muc rieng (truoc nam lan trong Bo loc) - "Kich ban mua" (ma sap ra tin hieu MUA) chuyen sang So lenh. Thanh duoi dien thoai lay theo THANH_DUOI (cuoi file).
// 04/11/2026 (2): "So lenh" doi ten thanh "Dau tu theo xu huong" (nhan ngan "Tin hieu" o thanh duoi dien thoai), dung canh "Dau tu dai han" va "Bat day" = 3 cach dau tu lien nhau;
// 02/12/2026: Bo loc la MOT trang duy nhat (ky thuat + co ban + dong tien); tab "Co ban" cu (/co-ban) da gop vao goc nhin "Co ban" cua bang, /co-ban chuyen huong ve /bo-loc?goc=coBan.
// Bo loc / Bieu do la cong cu dung chung. Khop 2 phong cach Xu huong / Dai han cua Danh gia danh muc (lib/phongCachDauTu.js).
// nhom: tieu de nhom nho o thanh ben may tinh (10/11/2026, kieu TradingView / Simplize): Cong cu (xem + loc + bieu do) · Cach dau tu · Cua ban.
export const MENU = [
  {
    href: "/",
    nhom: "Công cụ",
    nhan: "Thị trường",
    nhanNgan: "Thị trường",
    tab: [
      { href: "/", nhan: "Tổng quan" },
      { href: "/dashboard", nhan: "Dashboard" },
      { href: "/nganh", nhan: "Ngành" },
      { href: "/tuong-quan", nhan: "Tương quan & Beta" },
      { href: "/thi-truong", nhan: "Tin tức" },
    ],
  },
  { href: "/bang-gia", nhom: "Công cụ", nhan: "Bảng giá", nhanNgan: "Bảng giá" },
  {
    href: "/bo-loc",
    nhom: "Công cụ",
    nhan: "Bộ lọc cổ phiếu",
    nhanNgan: "Bộ lọc",
  },
  { href: "/bieu-do", nhom: "Công cụ", nhan: "Biểu đồ kỹ thuật", nhanNgan: "Biểu đồ" },
  {
    href: "/lenh-mo",
    nhom: "Cách đầu tư",
    nhan: "Đầu tư theo xu hướng",
    nhanNgan: "Tín hiệu",
    tab: [
      { href: "/lenh-mo", nhan: "Lệnh đang mở" },
      { href: "/kich-ban-mua", nhan: "Sắp có lệnh" },
      { href: "/lenh-da-dong", nhan: "Lệnh đã đóng" },
    ],
  },
  { href: "/dai-han", nhom: "Cách đầu tư", nhan: "Đầu tư dài hạn", nhanNgan: "Dài hạn" },
  // 05/11/2026: tin hieu pha vo trong ngay VN30F1M (cach bien dong 0,3), mo cho thanh vien da duyet
  { href: "/phai-sinh", nhom: "Cách đầu tư", nhan: "Phái sinh VN30F1M", nhanNgan: "Phái sinh" },
  {
    href: "/bat-day",
    nhom: "Cách đầu tư",
    nhan: "Bắt đáy",
    nhanNgan: "Bắt đáy",
    tab: [
      { href: "/bat-day", nhan: "Checklist bắt đáy" },
      { href: "/mua-phuc-hoi", nhan: "Điểm mua phục hồi" },
      { href: "/hoi-giam-dai", nhan: "Hồi sau giảm dài" },
    ],
  },
  // 22/11/2026: muc Bao cao phan tich (/bao-cao) - bao cao doanh nghiep theo khung CTCK, nhom rieng "Nghien cuu" dung giua Cach dau tu va Cua ban
  { href: "/bao-cao", nhom: "Nghiên cứu", nhan: "Báo cáo phân tích", nhanNgan: "Báo cáo" },
  {
    href: "/danh-muc",
    nhom: "Của bạn",
    nhan: "Danh mục của tôi",
    nhanNgan: "Danh mục",
    tab: [
      { href: "/danh-muc", nhan: "Danh sách theo dõi" },
      { href: "/danh-gia-danh-muc", nhan: "Đánh giá danh mục" },
      { href: "/so-kich-ban", nhan: "Sổ kịch bản" },
    ],
  },
  { href: "/huong-dan", nhom: "Của bạn", nhan: "Hướng dẫn", nhanNgan: "Hướng dẫn" },
];

// 4 muc o thanh duoi dien thoai (cac muc con lai nam trong "Them").
export const THANH_DUOI = ["/", "/bo-loc", "/bieu-do", "/lenh-mo"];

const khop = (duongDan, href) => (href === "/" ? duongDan === "/" : duongDan === href || duongDan.startsWith(`${href}/`));

// Muc menu dang mo cho duong dan hien tai (tinh ca cac trang trong tab cua muc) - null neu trang khong thuoc menu (vd /ma/VPB, /lien-he).
export function mucDangMo(duongDan) {
  const p = duongDan || "/";
  return MENU.find((m) => khop(p, m.href) || m.tab?.some((t) => khop(p, t.href))) ?? null;
}

// Thanh tab cua trang hien tai (neu trang thuoc 1 muc co tab): { tab: [...], dangChon: href } hoac null.
export function tabCuaTrang(duongDan) {
  const m = mucDangMo(duongDan);
  if (!m?.tab) return null;
  const dangChon = m.tab.find((t) => khop(duongDan || "/", t.href));
  return dangChon ? { tab: m.tab, dangChon: dangChon.href } : null;
}

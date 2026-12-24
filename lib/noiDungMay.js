// NOI DUNG CHI DAN CUA "MAY" (nhan vat huong dan - components/MayHuongDan.js). Ham THUAN, import tuong doi de test tay: engine/test/noiDungMay.test.mjs.
// Moi loi giai thich dat o DAY (1 cho duy nhat) - doi quy tac thi sua o day cho khop trang Huong dan (app/huong-dan/page.js).
//  - GIOI_THIEU_TRANG: loi gioi thieu + meo cho tung trang (khop theo duong dan, tien to dai nhat thang).
//  - GIAI_THICH: giai thich cho tung cho duoc danh dau data-may="<khoa>" tren giao dien.

import { cauThongKeLichSu } from "./diemChatLuong.js";
import { THONG_KE_TANG } from "./tangLenh.js";

export const GIOI_THIEU_TRANG = [
  {
    duongDan: "/",
    chinhXac: true,
    ten: "Tổng quan thị trường",
    gioiThieu:
      "Đây là trang đầu. Phần quan trọng nhất là “Top cơ hội đáng chú ý”: 4 ô lệnh của phiên gần nhất — Mua, Bán, Mua mới, Bán bớt. Chỉ có việc của phiên đó; lệnh đang giữ từ trước xem ở Lệnh đang mở.",
    meo: [
      "Ô Mua ghi rõ giá đang trong vùng mua hay đã vượt vùng — đã vượt thì chờ hồi, đừng đuổi giá.",
      "Ô Bán ghi kết quả CẢ LỆNH (gộp các lần đã chốt TP1/TP2 trước đó).",
      "Dữ liệu cập nhật sau mỗi lần hệ thống quét, không phải thời gian thực.",
    ],
  },
  {
    duongDan: "/dashboard",
    ten: "Dashboard thị trường",
    gioiThieu: "Bức tranh chung của thị trường: độ rộng, dòng tiền chủ động, vùng giá trị, thanh khoản, mã ảnh hưởng tới VN-Index, định giá PE/PB. Phần ngành (RRG, RS, bản đồ nhiệt) nằm ở trang Ngành. Trang này để hiểu thị trường, không phải danh sách lệnh.",
    meo: ["Thị trường nghiêng xấu (nhiều ngành đỏ, thanh khoản thấp) thì nên chọn lọc tín hiệu Mua kỹ hơn.", "Di chuột (hoặc chạm) vào đồng hồ tâm lý, dòng tiền, vùng giá trị để Mây giải thích.", "Muốn biết ngành nào đang dẫn dắt: sang tab Ngành (RRG, RS ngành, bản đồ nhiệt).", "Nút Chụp ảnh dashboard tạo thẻ tổng quan thị trường để gửi Zalo."],
  },
  {
    duongDan: "/nganh",
    ten: "Phân tích ngành",
    gioiThieu: "Ngành nào đang dẫn dắt và có dòng tiền: RRG xoay vòng ngành, xếp hạng sức mạnh tương đối (RS) và bản đồ nhiệt theo ngành.",
    meo: ["Chọn ngành đang ở góc Dẫn dắt mà cột Nóng trên 1,1 (tiền vào nhiều hơn thường lệ), rồi vào Bộ lọc xem mã mạnh trong ngành đó.", "Ngành ở góc Yếu dần (còn mạnh nhưng chậm lại) thì đừng đuổi; Cải thiện là ngành mới quay lên, đáng theo dõi.", "Thêm mã cổ phiếu vào RRG để xem mã nằm ở góc nào so với ngành của nó."],
  },
  {
    duongDan: "/bo-loc",
    ten: "Bộ lọc cổ phiếu",
    gioiThieu: "Toàn bộ các mã hệ thống đang quét. Cột bên trái có mẫu nổi bật và lọc nhanh, bấm một dòng là ra danh sách; muốn tự ghép điều kiện thì mở tab Tuỳ chỉnh (điện thoại: nút Mẫu và điều kiện).",
    meo: [
      "Mỗi điều kiện hiện thành một nhãn phía trên bảng; bấm nhãn để sửa mức, khung thời gian và thông số.",
      "Xem kết quả theo 3 cách: Kết quả (bảng), Thống kê theo ngành, Bản đồ nhiệt.",
      "Các góc nhìn Tổng quan / Kỹ thuật / Cơ bản / Thanh khoản / Vị thế / Mốc giá đổi bộ cột của bảng; Tuỳ chọn là các cột bạn tự tick. Bấm tên cột để sắp xếp.",
      "Lọc theo báo cáo tài chính (P/E, P/B, ROE, điểm F, điểm Z″, tăng trưởng, cổ tức) nằm trong cùng bộ lọc: mở tab Tuỳ chỉnh, chọn nhóm Cơ bản. Ngân hàng, chứng khoán, bảo hiểm không có điểm F, Z″ và cổ tức.",
      "ROE cao chưa chắc tốt: vào trang mã xem DuPont để biết ROE nhờ biên lợi nhuận hay chỉ nhờ vay nhiều. Điểm 360 là thứ hạng trong nhóm, không phải điểm tuyệt đối.",
      "Nút hình người cạnh mã = tham gia theo dõi, mã sẽ vào Danh mục theo dõi của bạn.",
      "Có thể lọc thêm theo thanh khoản (GTGD TB20) và sức mạnh so với VN-Index (RS) để chọn lọc tín hiệu.",
    ],
  },
  {
    duongDan: "/bieu-do",
    ten: "Biểu đồ kỹ thuật",
    gioiThieu: "Biểu đồ nến kèm Ichimoku, đường cân bằng dài hạn, MA và khối lượng — cùng cách tính với hệ thống tín hiệu. Mã đang có lệnh thì có thể bật vùng lệnh (vùng mua, cắt lỗ, chốt lời).",
    meo: ["Nút Toàn màn hình phóng biểu đồ kiểu TradingView (Esc để thoát).", "Gõ mã vào ô tìm kiếm ở đầu trang để mở biểu đồ mã khác, kể cả VN-Index."],
  },
  {
    duongDan: "/lenh-mo",
    ten: "Lệnh đang mở",
    gioiThieu:
      "Phần “Cần chú ý hôm nay” ở đầu trang gom các lệnh cần xử lý: Mắt Thần, giá trong vùng cắt lỗ, cảnh báo bán bớt, lệnh mua trong phiên. Bên dưới, mỗi dòng là MỘT LỆNH có giá mua, cắt lỗ, chốt lời và lãi/lỗ riêng; mã có nhiều lệnh được đánh số (1), (2)….",
    meo: [
      "Cách chốt: 30% ở TP1, 30% ở TP2, 40% còn lại giữ đến khi hệ thống báo BÁN. Sau TP2, cắt lỗ phần còn lại dời về giá mua.",
      "Dòng nền đỏ = cảnh báo Mắt Thần, dòng nền cam = cảnh báo bán bớt.",
      "Bấm vào mã để xem chi tiết từng lệnh.",
    ],
  },
  {
    duongDan: "/danh-muc",
    ten: "Danh sách theo dõi",
    gioiThieu: "Bạn tạo được nhiều danh sách (vd Ngân hàng, Chờ mua). Mỗi danh sách là một bảng giá gọn: giá, % hôm nay, tín hiệu, điểm và cảnh báo của từng mã.",
    meo: [
      "Gõ nhiều mã cách nhau dấu phẩy vào ô “Thêm mã” để thêm một lần.",
      "Ở Bộ lọc, nút “Lưu vào danh sách” lưu cả kết quả đang lọc; nút dấu trang cạnh mã để chọn danh sách.",
      "Danh sách chính (chuông) có thêm góc nhìn Vị thế & lệnh đã đóng.",
    ],
  },
  {
    duongDan: "/lenh-da-dong",
    ten: "Lệnh đã đóng",
    gioiThieu:
      "Kết quả các lệnh đã kết thúc, tính THEO TỪNG LỆNH: các lần chốt TP1, TP2 và phần còn lại của cùng một lệnh được gộp lại. Lãi/lỗ chưa trừ phí và thuế (khoảng 0,4%/lệnh).",
    meo: [
      "Tỷ lệ thắng tính cả lệnh đang giữ đã chạm TP2 (đã khoá lãi, không thể lỗ); lệnh mới chạm TP1 chưa tính.",
      "Cuối trang là “Giá thực tế lúc tín hiệu hiện”: giá lúc tín hiệu hiện lần đầu so với mốc, và các tín hiệu vượt giả.",
    ],
  },
  {
    duongDan: "/bat-day",
    ten: "Checklist bắt đáy",
    gioiThieu: "Danh sách kiểm tra các điều kiện bắt đáy cho từng cổ phiếu — dùng để theo dõi khi thị trường giảm sâu, không phải tín hiệu Mua của hệ thống.",
    meo: ["Checklist chỉ để tham khảo, hãy kết hợp với tín hiệu và cắt lỗ."],
  },
  {
    duongDan: "/thi-truong",
    ten: "Thông tin thị trường",
    gioiThieu: "Tin tức vĩ mô, quốc tế và doanh nghiệp để bạn nắm bối cảnh. Tín hiệu và lệnh nằm ở trang đầu và mục Đầu tư theo xu hướng.",
    meo: [],
  },
  {
    duongDan: "/huong-dan",
    ten: "Hướng dẫn & nguyên tắc",
    gioiThieu: "Giải thích đầy đủ cách hệ thống chấm điểm, vào lệnh, chốt lời, cắt lỗ và ý nghĩa các ký hiệu. Mây chỉ tóm tắt — chi tiết nằm ở đây.",
    meo: [],
  },
  {
    duongDan: "/mua-phuc-hoi",
    ten: "Điểm mua phục hồi",
    gioiThieu: "Lịch sử các điểm mua phục hồi (điểm B) từ đầu 2026: cổ phiếu đã giảm 20–30% rồi lấy lại Tenkan và Kijun. Có bộ lọc nhanh và bảng kết quả từng lần B.",
    meo: ["Ưu tiên B có KL đáy từ 2 lần trở lên và thị trường đang yếu.", "Chia khoảng 1/2 vốn dự định ở B, 1/2 còn lại khi hệ thống báo MUA, và luôn đặt cắt lỗ.", "Di chuột vào tiêu đề từng cột để Mây giải thích."],
  },
  {
    duongDan: "/ma/",
    ten: "Chi tiết mã",
    gioiThieu:
      "Mọi thứ về một mã. Ô đầu tiên “Nên làm gì” trả lời ngay theo tín hiệu hiện tại (có tín hiệu MUA, đang nắm giữ, BÁN hay đứng ngoài); đang có lệnh thì kèm giá mua, lãi/lỗ, cắt lỗ và mốc chốt lời tiếp theo. Bên dưới là điểm hợp lưu và lý do, vùng giá, biểu đồ và nhật ký giao dịch. Chữ có gạch chấm: rê chuột hoặc chạm vào để xem giải nghĩa.",
    meo: [
      "Nhật ký giao dịch: chọn ngày mua để xem riêng từng lệnh, lãi/lỗ quy ra 100 đơn vị vốn.",
      "“Đã chạm” ở chốt lời nghĩa là giá đã TỪNG lên tới mốc đó, kể cả khi sau đó giảm lại.",
    ],
  },
  {
    duongDan: "/lien-he",
    ten: "Liên hệ",
    gioiThieu: "Gửi câu hỏi hoặc góp ý cho CloudStock.",
    meo: [],
  },
];

const MAC_DINH = {
  ten: "CloudStock",
  gioiThieu: "Mình là Mây. Bấm vào các chữ có viền chấm tím để mình giải thích nhé.",
  meo: [],
};

// Duong dan hien tai -> muc gioi thieu (khop chinh xac cho "/", con lai tien to dai nhat).
export function layGioiThieu(duongDan) {
  const p = duongDan || "/";
  let tot = null;
  for (const m of GIOI_THIEU_TRANG) {
    const d = m.duongDan;
    const khop = m.chinhXac ? p === d : d.endsWith("/") ? p.startsWith(d) : p === d || p.startsWith(`${d}/`);
    if (khop && (!tot || m.duongDan.length > tot.duongDan.length)) tot = m;
  }
  return tot ?? MAC_DINH;
}

export const GIAI_THICH = {
  // --- Trang thai tin hieu (nhan mau)
  "tin-MUA": { ten: "MUA", noiDung: "Mã vừa có tín hiệu MUA trong phiên: điểm hợp lưu vượt ngưỡng mua cùng các điều kiện khối lượng, xu hướng, thanh khoản. Chỉ nên mua trong vùng mua." },
  "tin-NAM GIU": { ten: "NẮM GIỮ", noiDung: "Đang giữ lệnh đã mua từ các phiên trước, chưa có tín hiệu bán. Theo dõi cắt lỗ và các mốc chốt lời." },
  "tin-BAN": { ten: "BÁN", noiDung: "Lệnh đóng trong phiên: bán theo tín hiệu (điểm tụt), chạm cắt lỗ, hoặc về hoà vốn sau TP2." },
  "tin-THEO DOI MUA": {
    ten: "THEO DÕI (xanh)",
    noiDung: "Có tín hiệu MUA nhưng đang ngoài khung giờ vào lệnh (10:30–11:30, 14:00–14:45). Chỉ theo dõi, vào khung giờ mà tín hiệu vẫn còn và giá trong vùng mua thì mới mua.",
  },
  "tin-THEO DOI BAN": {
    ten: "THEO DÕI (đỏ)",
    noiDung:
      "Tín hiệu bán hoặc cắt lỗ xuất hiện ngoài khung giờ vào lệnh nên chưa chốt. Đến giờ mở khung kế tiếp mà tín hiệu vẫn còn thì chốt bán ở giá lúc đó; nếu tín hiệu quay lại nắm giữ thì lệnh được giữ tiếp.",
  },
  "tin-TRUNG LAP": { ten: "TRUNG LẬP", noiDung: "Không có lệnh: chưa đủ điều kiện mua hoặc lệnh trước đã kết thúc." },

  // --- 4 o lenh trang dau
  mua: { ten: "Mua", noiDung: "Tín hiệu MUA mới trong phiên. Giá mua của hệ thống là mốc chuyển mua (mức giá vừa vượt mây / đường cân bằng dài hạn). Mua trong vùng mua; đã vượt vùng thì chờ hồi." },
  ban: { ten: "Bán", noiDung: "Các lệnh đóng trong phiên: bán theo tín hiệu, cắt lỗ, hoà vốn sau TP2, thoát lệnh. Con số bên phải là kết quả của cả lệnh." },
  "mua-moi": {
    ten: "Mua mới",
    noiDung:
      "Lệnh vào đợt sau cho người đã lỡ lệnh đầu: giá hồi về hỗ trợ (Kijun) rồi bật lên. Là một lệnh riêng — giá mua, cắt lỗ, chốt lời riêng — và chốt giống lệnh Mua. Không phải mua thêm.",
  },
  "ban-bot": {
    ten: "Bán bớt",
    noiDung: "Chạm TP1 → chốt 30%. Chạm TP2 → chốt thêm 30% và dời cắt lỗ phần còn lại về giá mua. 40% còn lại giữ đến tín hiệu BÁN. Cảnh báo giảm bớt: điểm tụt dưới ngưỡng nhưng chưa đủ điều kiện bán hẳn.",
  },
  "canh-bao-giam-bot": { ten: "Cảnh báo giảm bớt", noiDung: "Điểm hôm nay đã tụt dưới ngưỡng bán nhưng chưa đủ điều kiện BÁN hẳn — gợi ý giảm bớt vị thế sớm để bớt rủi ro." },
  "ket-qua-ca-lenh": { ten: "Kết quả cả lệnh", noiDung: "Gộp mọi lần chốt của lệnh theo tỷ trọng (ví dụ 30% chốt +10%, 70% bán +5% → cả lệnh +6,5%). Chưa trừ phí." },

  // --- Vung lenh
  "vung-mua": {
    ten: "Vùng mua",
    noiDung: "Từ mốc chuyển mua đến cao hơn tối đa 1%. Backtest 11 năm: mua cao hơn mốc quá 1% thì trung bình lỗ — giá đã vượt vùng thì chờ hồi về, không đuổi giá.",
  },
  "cat-lo": {
    ten: "Cắt lỗ",
    noiDung: "Đáy vùng là mức cắt dứt khoát; đỉnh vùng là hỗ trợ gần nhất phía trên — giá vào vùng này cần theo dõi sát. Sau khi chạm TP2, cắt lỗ phần còn lại dời về giá mua (hoà vốn).",
  },
  tp: { ten: "Chốt lời TP1 / TP2", noiDung: "2 mốc chốt lời, mỗi mốc chốt 30%. TP3 chỉ là mốc tham khảo. 40% còn lại giữ đến khi hệ thống báo BÁN." },
  "gia-mua": { ten: "Giá mua", noiDung: "Giá vào lệnh của hệ thống — với lệnh Mua là mốc chuyển mua. Lãi/lỗ tính từ giá này." },
  "lai-lo": { ten: "Lãi/lỗ", noiDung: "Tính theo giá mua của lệnh so với giá hiện tại, chưa trừ phí và thuế (khoảng 0,4% cho cả mua lẫn bán)." },
  "so-phien": { ten: "Số phiên", noiDung: "Số phiên giao dịch đã giữ lệnh, tính từ ngày mua (ngày mua = 0)." },
  "chot-loi": { ten: "Chốt lời", noiDung: "Mốc TP cao nhất giá đã từng chạm trong lúc giữ lệnh (TP1 = đã chốt 30%, TP2 = đã chốt 60%)." },
  diem: {
    ten: "Điểm hợp lưu",
    noiDung: "Tổng hợp 3 nhóm: Xu hướng, Động lượng và Dòng tiền. Vượt ngưỡng mua cùng các điều kiện khác thì có tín hiệu MUA; tụt sâu dưới ngưỡng bán thì BÁN.",
  },
  "trang-thai": { ten: "Trạng thái", noiDung: "MUA = vừa có tín hiệu trong phiên · NẮM GIỮ = đang giữ · BÁN = lệnh đóng trong phiên · TRUNG LẬP = không có lệnh." },
  "thanh-khoan": { ten: "Thanh khoản (GTGD TB20)", noiDung: "Giá trị giao dịch trung bình 20 phiên (tỷ đồng/phiên). Thanh khoản quá thấp thì khó mua bán đúng giá." },
  rs: { ten: "RS so với VN-Index", noiDung: "Mã mạnh hơn hay yếu hơn VN-Index trong 20 phiên (%). Dương là mạnh hơn thị trường." },
  "mat-than": { ten: "Mắt Thần", noiDung: "Cảnh báo rủi ro đảo chiều: giá tạo đỉnh trên mây rồi hồi vào mây mà không bật lại qua Tenkan. Chỉ là cảnh báo, không tự bán." },

  // --- Lenh / vi the
  "danh-so": { ten: "Đánh số (1), (2)", noiDung: "Mã có nhiều lệnh đang mở được đánh số theo ngày mua. Mỗi lệnh có giá mua, cắt lỗ, chốt lời và lãi/lỗ riêng." },
  "lenh-dau": { ten: "Lệnh đầu", noiDung: "Lệnh Mua đầu tiên của đợt tăng. Nếu bạn lỡ lệnh này, có thể đợi lệnh Mua mới ở đợt sau." },
  "chon-lenh": { ten: "Thanh chọn lệnh", noiDung: "Mã có từ 2 lệnh: chọn lệnh nào thì giá mua, cắt lỗ, chốt lời, lãi/lỗ và biểu đồ hiện theo đúng lệnh đó." },
  "xo-vi-the": { ten: "Xổ vị thế", noiDung: "Bấm mũi tên để xem từng vị thế (lệnh) của mã: lệnh đầu hay Mua mới, ngày mua, giá mua, cắt lỗ, chốt lời, số phiên." },
  "loc-vi-the": {
    ten: "Lọc vị thế",
    noiDung: "Tất cả vị thế · Vị thế tốt nhất (đang lãi nhiều nhất) · Vị thế sau (mở gần nhất). Hai lựa chọn sau cho mỗi mã chỉ hiện 1 vị thế, các thẻ thống kê đổi theo.",
  },
  "vi-the-tot": { ten: "Tốt nhất", noiDung: "Vị thế đang lãi nhiều nhất (lỗ ít nhất) trong các vị thế của mã." },
  "vi-the-sau": { ten: "Vị thế sau", noiDung: "Vị thế mở gần nhất (ngày mua muộn nhất) của mã." },
  "lenh-web": {
    ten: "Web giữ lệnh",
    noiDung:
      "Lệnh đã mua trong khung giờ nhưng tín hiệu mất trong phiên (hệ thống không xác nhận khi giá tụt lại). Bạn đã cầm cổ phiếu nên web tự giữ lệnh: chốt 30% ở TP1, 30% ở TP2, cắt lỗ khi chạm mức cắt lỗ (sau TP2 là giá mua), bán khi điểm ≤ −1,5 đủ 3 phiên.",
  },
  "thong-bao": {
    ten: "Chuông thông báo",
    noiDung:
      "Tín hiệu Mua, Bán, Mua mới, Bán bớt của các phiên gần đây, số đỏ là số chưa xem. Đăng nhập rồi bấm “Bật thông báo” để nhận ngay trên điện thoại / máy tính, kể cả khi đã đóng web. Có thể chọn chỉ nhận mã bạn theo dõi.",
  },
  "tham-gia": { ten: "Tham gia theo dõi", noiDung: "Bấm để thêm mã vào Danh mục theo dõi của bạn (bấm lại để bỏ). Số bên cạnh là số người đang theo dõi mã." },
  "nhat-ky": { ten: "Nhật ký giao dịch", noiDung: "Chọn ngày mua để xem riêng từng lệnh: mua, chạm/chốt TP, đóng, số phiên giữ. Mỗi lệnh giả định 100 đơn vị vốn để dễ so sánh." },

  // --- Lenh da dong
  "lenh-da-dong": { ten: "Lệnh đã đóng", noiDung: "Số lệnh đã kết thúc hẳn. Các lần chốt TP1/TP2 của cùng một lệnh được gộp, chỉ tính 1 lần khi lệnh đóng." },
  "ty-le-thang": {
    ten: "Tỷ lệ thắng",
    noiDung: "Lệnh đã đóng có lãi + lệnh đang giữ đã chạm TP2 (đã chốt 60%, phần còn lại cắt lỗ ở giá mua nên không thể lỗ). Lệnh mới chạm TP1 chưa tính vì vẫn có thể thành lỗ.",
  },
  "lai-tb": { ten: "Lãi/lỗ trung bình", noiDung: "Trung bình kết quả cả lệnh của các lệnh đã đóng, chưa trừ phí; dòng nhỏ bên dưới là ước tính sau phí + thuế." },
  "chua-co-diem-mua": { ten: "Đủ điểm nhưng chưa có điểm mua", noiDung: "Điểm hợp lưu đã đạt ngưỡng mua (1,25) nhưng hệ thống chưa báo MUA. Khung này nêu lý do cụ thể của mã: chờ phiên sau để xác nhận khối lượng, giá dưới 10 nghìn, thanh khoản thấp, ADX dưới 18, lệnh trước đã chạm TP3, hoặc đợt điểm này đã báo MUA rồi (mỗi đợt chỉ báo một lần). Không phải khuyến nghị mua." },
  "xuat-anh": { ten: "Xuất / chụp ảnh để gửi", noiDung: "Tạo ảnh đẹp đã gồm đủ thông tin để gửi Zalo hay Messenger: ở trang mã là giá, tín hiệu, lệnh đang mở, lãi/lỗ, điểm mua – bán gần đây; ở Dashboard là thẻ tổng quan thị trường. Có thể chọn PNG sắc nét hoặc JPG nhẹ, rồi Tải, Sao chép hoặc Chia sẻ. Ảnh có ghi giờ chụp và lưu ý không phải khuyến nghị." },
  "tam-ly": { ten: "Tâm lý thị trường (0–100)", noiDung: "Trung bình 4 tỷ lệ: mã tăng giá, mã trên Kijun, mã trên đường cân bằng dài hạn, mã đạt điểm MUA. Vạch trên thanh màu càng sang phải thì thị trường càng hưng phấn; dưới 40 là lo ngại, trên 60 là lạc quan. Tự tính từ các mã hệ thống theo dõi, không phải chỉ báo chuẩn." },
  "muc-giu-lenh": { ten: "Mức giữ lệnh của hệ thống", noiDung: "Số mã đang MUA hoặc NẮM GIỮ trên tổng số mã hệ thống theo dõi. Thấp nghĩa là hệ thống đang đứng ngoài nhiều, cao nghĩa là đang giữ nhiều. Chỉ là thống kê, không phải khuyến nghị tỷ trọng." },
  "xu-huong-tt": { ten: "Xu hướng thị trường", noiDung: "Xu hướng của chính VN-Index theo điểm Trend (Ichimoku + đường cân bằng dài hạn): Tăng, Giảm hoặc Đi ngang." },
  "ban-do-nhiet": { ten: "Bản đồ nhiệt theo ngành", noiDung: "Mỗi ô là một mã, nhóm theo ngành. Diện tích ô theo thanh khoản trung bình 20 phiên (ô to = tiền chảy nhiều), màu theo % thay đổi giá hôm nay: xanh tăng, đỏ giảm, càng đậm càng mạnh." },
  "thong-ke-phien": { ten: "Thống kê phiên", noiDung: "Gom các con số chính của phiên vào một ô: độ rộng (số mã tăng / đứng / giảm trong các mã hệ thống theo dõi), thanh khoản HOSE so với trung bình 20 phiên (cột cuối là hôm nay), khối ngoại mua/bán ròng trên HOSE, tỷ lệ mã có giá trên Kijun / trên đường cân bằng dài hạn / đạt điểm MUA, tâm lý thị trường và mức giữ lệnh của hệ thống." },
  "rs-nganh": { ten: "Xếp hạng sức mạnh ngành (RS)", noiDung: "So lợi suất 20 và 60 phiên của ngành với VN-Index (điểm %). Dương là ngành mạnh hơn thị trường. Bấm tiêu đề cột để sắp xếp, bấm tên ngành để xem xếp hạng các mã bên trong." },
  "dong-tien-tt": { ten: "Dòng tiền thời gian thực", noiDung: "Giá trị lệnh khớp do bên mua chủ động (đặt giá chào bán, kéo giá lên) trừ bên bán chủ động, tính từ dữ liệu tick trong phiên. Dương là tiền đang vào. Chỉ tính khớp liên tục, không tính ATO/ATC. Cần đăng nhập tài khoản đã được duyệt." },
  "toan-man-hinh": { ten: "Biểu đồ toàn màn hình", noiDung: "Phóng biểu đồ ra kín màn hình kiểu TradingView, có cột thông tin bên phải và thanh công cụ vẽ một hàng. Bấm Esc hoặc nút Thu nhỏ để thoát." },
  // --- Diem mua phuc hoi (diem B)
  "mua-phuc-hoi": {
    ten: "Mua phục hồi (điểm B)",
    noiDung:
      "Cổ phiếu đã giảm sâu 20–30% (so với đỉnh 20 nến) rồi đóng cửa lấy lại cả Tenkan và Kijun, đáy đã qua ít nhất 3 nến, thanh khoản trung bình 20 phiên từ 3 tỷ. Đây là điểm giải ngân đợt đầu theo nghiên cứu của hệ thống. Nên chia khoảng 1/2 vốn dự định, phần còn lại khi hệ thống báo MUA. Cắt lỗ = giá vào trừ 2,5 lần ATR (kẹp 3–10%). Chỉ là điểm vào tham khảo, không tính vào tín hiệu MUA/BÁN. Lịch sử cho thấy giá vẫn có thể sụt từ 5% trở lên trong 10 phiên (khoảng một nửa số lần), nên luôn đặt cắt lỗ.",
  },
  "co-diem-b-truoc": {
    ten: "Huy hiệu B vàng",
    noiDung: "Mã này đang có tín hiệu MUA cơ sở và trước đó (trong khoảng 45 ngày) đã có điểm mua phục hồi (điểm B). Rê vào huy hiệu để xem ngày B, giá B và mức đã giảm. Nghĩa là nhịp mua hiện tại nằm sau một nhịp hồi từ đáy; lệnh B cũ có thể đã cắt lỗ hoặc đang lãi.",
  },
  "diemb-ngay": { ten: "Ngày B", noiDung: "Ngày xuất hiện điểm mua phục hồi (nến đóng cửa lấy lại Tenkan và Kijun)." },
  "diemb-gia_vao": { ten: "Giá vào (điểm B)", noiDung: "Giá đóng cửa của nến B, dùng làm giá vào tham khảo để tính cắt lỗ, chốt lời và lãi hiện tại." },
  "diemb-giam": { ten: "Mức giảm trước B", noiDung: "Phần trăm giá đã giảm từ đỉnh 20 nến xuống nến B. Nhóm giảm 20–30% cho kết quả tốt nhất trong nghiên cứu; giảm nhẹ hơn thường không hơn mua bừa." },
  "diemb-kl_day": { ten: "KL đáy", noiDung: "Khối lượng quanh đáy so với bình thường (lần). Từ 2 lần trở lên là bán tháo có khối lượng: dấu hiệu lực bán đã cạn, nên được ưu tiên." },
  "diemb-sl": { ten: "Cắt lỗ (điểm B)", noiDung: "Giá vào trừ 2,5 lần ATR14, kẹp trong khoảng 3–10% dưới giá vào. Chạm mức này là thoát lệnh, không chờ." },
  "diemb-tp": { ten: "TP1 / TP2 (điểm B)", noiDung: "Hai mốc chốt lời theo công thức bình thường của hệ thống (cách giá vào ít nhất 5% và 10%). Mỗi mốc chốt khoảng 30%." },
  "diemb-gia_hien_tai": { ten: "Lãi hiện tại", noiDung: "Lãi/lỗ của giá hiện tại so với giá vào của điểm B, chưa trừ phí và thuế." },
  "diemb-pct_sau_5": { ten: "+5 phiên", noiDung: "Giá thay đổi bao nhiêu % sau 5 phiên kể từ điểm B (để biết các lần B trước diễn ra thế nào). Trống nếu chưa đủ 5 phiên." },
  "diemb-vni": { ten: "Thị trường lúc B", noiDung: "Đánh dấu lúc xuất hiện B thị trường chung đang yếu. Lịch sử cho thấy B kèm thị trường yếu và bán tháo có khối lượng thường tốt hơn." },
  "diemb-dong_tien": { ten: "Dòng tiền lúc B", noiDung: "Thông tin tham khảo, không phải tín hiệu: Banker Fund Flow (trend so với đường bull/bear) tại nến B. Đã quay lên = điểm B có dòng tiền đã hồi; còn yếu = dòng tiền chưa quay lên. Lịch sử 2014–2026: điểm B (giảm 20–30%) khi dòng tiền đã quay lên có lãi sau 20 phiên +2,5% so với +1,1% khi còn yếu (từ 2022.5: +1,7% so với −1,5%), tốt hơn ở 12/14 năm. Chênh lệch nhỏ, chỉ tham khảo." },
  "diemb-ket_qua": { ten: "Kết quả", noiDung: "Đang lãi / Đang lỗ theo giá hiện tại, hoặc Đã cắt lỗ nếu giá đã chạm mức cắt lỗ của điểm B." },
  "nhan-thi-truong-5-phien": { ten: "Thị trường 5 phiên gần đây", noiDung: "Nhãn chung cho cả danh sách: VN-Index 5 phiên gần nhất có đang tăng rõ hay không. Thống kê lịch sử cho thấy tín hiệu MUA lúc thị trường đang tăng cho kết quả tốt hơn, nhưng nhiều đợt tăng mạnh theo từng nhóm ngành vẫn xảy ra khi chỉ số đi ngang. Chỉ để tham khảo, bạn tự chọn lệnh; không phải khuyến nghị." },
  "nhan-vi-tri-120": { ten: "Vị trí giá trong biên độ 6 tháng", noiDung: "Nhãn riêng từng mã trên tín hiệu MUA mới: giá đóng cửa đang ở vùng cao hay nửa dưới của biên độ khoảng 6 tháng gần đây. Thống kê lịch sử cho thấy lệnh mua ở vùng cao có kết quả tốt hơn trung bình, nửa dưới kém hơn, nhưng số lệnh ở vùng cao ít và nhiều lệnh lãi lớn lại xuất hiện ở vị trí thấp hơn. Chỉ để tham khảo, bạn tự chọn lệnh; không phải khuyến nghị." },
  "diem-chat-luong": { ten: "Điểm chất lượng /100", noiDung: `Điểm riêng từng mã cho tín hiệu MUA mới: đo giá đang ở vị trí cao hay thấp trong biên độ khoảng 6 tháng so với các tín hiệu MUA trước đây của hệ thống (100 = ở đỉnh biên độ). Điểm này KHÔNG thay điểm hợp lưu và không đổi tín hiệu MUA/BÁN; chỉ giúp bạn xếp ưu tiên giữa các lệnh. Thống kê lịch sử (kiểm tra ngoài mẫu 2018–2026): ${cauThongKeLichSu()}. Nhiều lệnh lãi lớn vẫn có điểm thấp, và lệnh điểm cao vẫn có thể lỗ. Kết quả quá khứ không đảm bảo tương lai; chỉ để tham khảo, bạn tự chọn lệnh, không phải khuyến nghị.` },
  "tang-lenh": { ten: "Tầng lệnh A / A+ / A++", noiDung: `Xếp thêm cho tín hiệu MUA thường theo độ "đẹp" của điểm vào, KHÔNG thay điểm hợp lưu và không đổi tín hiệu MUA/BÁN. Tầng A: giá đang ở vùng cao của biên độ khoảng 6 tháng (hoặc vùng khá cao khi VN-Index đang tăng) và phiên sau xác nhận bằng nến đóng cửa cao hơn phiên tín hiệu. Tầng A+: tầng A kèm sức mạnh vừa phải so với VN-Index hoặc khối ngoại mua ròng 20 phiên. Tầng A++: tầng A kèm cả hai. Ngày tín hiệu mới hiện, phiên sau chưa đóng cửa nên chỉ là tầng DỰ KIẾN (ghi "chờ"); nếu phiên sau không đóng cao hơn thì mã không còn được xếp tầng. Thống kê lịch sử ngoài mẫu từ tháng 5/2022: ${THONG_KE_TANG.map((t) => `tầng ${t.tang}: ${t.tyLeLai}% lệnh có lãi, lãi trung bình +${String(t.laiTB).replace(".", ",")}%/lệnh (${t.soLenh} lệnh)`).join("; ")}; tầng A++ ít lệnh nên độ tin cậy thấp. Riêng năm 2026 các tầng chưa cho lợi thế rõ. Kết quả quá khứ không đảm bảo tương lai; chỉ để tham khảo, bạn tự chọn lệnh, không phải khuyến nghị.` },
  "canh-bao-vao-lenh": { ten: "Cảnh báo khi vào lệnh", noiDung: "Hai loại: Vào sát cắt lỗ (mức cắt lỗ rất gần giá vào nên dễ bị quét sớm) và Biến động mạnh (biên độ dao động lớn so với giá). Theo thống kê lịch sử các lệnh như vậy dễ bị cắt lỗ sớm; chỉ để tham khảo, cân nhắc giảm tỷ trọng." },

  // --- Bieu do: cac chi bao / cong cu
  "chip-ichimoku": { ten: "Ichimoku", noiDung: "Tenkan (9) và Kijun (17) là hai đường nhanh/chậm, đám mây Kumo là vùng hỗ trợ – kháng cự. Giá trên mây và Tenkan cắt lên Kijun là xu hướng tốt. Hệ thống tính cùng cách này." },
  "chip-canBang": { ten: "Đường cân bằng dài hạn", noiDung: "Hai đường cân bằng dài hạn (65/129) làm nền xu hướng lớn. Giá trên đường trên là thế mạnh; dưới đường dưới là thế yếu." },
  "chip-ma": { ten: "MA 20/50/200", noiDung: "Trung bình động giản đơn 20, 50 và 200 phiên: ngắn, trung và dài hạn." },
  "chip-ema": { ten: "EMA 9/21", noiDung: "Trung bình động luỹ thừa 9 và 21 phiên, phản ứng nhanh hơn MA. EMA9 cắt lên EMA21 thường báo đà tăng ngắn hạn." },
  "chip-boll": { ten: "Bollinger", noiDung: "Dải 20 phiên ± 2 độ lệch chuẩn. Giá chạm dải dưới thường là bán quá đà ngắn hạn, chạm dải trên là mua quá đà." },
  "chip-vp": { ten: "Volume Profile", noiDung: "Phân bố khối lượng theo mức giá. Đây là ước lượng: khối lượng mỗi nến chia đều trong khoảng giá của nến đó, không phải khớp từng mức giá. Vùng nhiều khối lượng (POC) hay đóng vai trò hỗ trợ / kháng cự. Nghiên cứu cho thấy ở cấp cổ phiếu chưa có lợi thế riêng, chỉ để tham khảo bối cảnh." },
  "chip-htkc": { ten: "Hỗ trợ / Kháng cự (KL)", noiDung: "Các vùng giá có khối lượng giao dịch lớn gần giá hiện tại, vẽ thành vùng hỗ trợ (dưới giá) và kháng cự (trên giá). Chỉ để tham khảo." },
  "chip-dongTien": { ten: "Dòng tiền (Banker Fund Flow)", noiDung: "Đường dòng tiền (xanh khi nằm trên đường bull/bear xám = dòng tiền đã quay lên, cam = còn yếu). Trên 80 là nóng, dưới 20 là rất yếu. Chỉ là chỉ báo hiển thị để tham khảo, không phải tín hiệu mua bán: kiểm tra lịch sử cho thấy tín hiệu vào / ra của chỉ báo này không có lợi thế, nên web chỉ dùng nó làm nhãn cho điểm B." },
  "chip-rsi": { ten: "RSI 14", noiDung: "Chỉ báo sức mạnh giá 0–100. Trên 70 là mua nóng, dưới 30 là bán quá đà. Cùng khung có đường cam = EMA 9 và đường xanh ngọc = WMA 45, tính trên chính đường RSI (đổi chu kỳ hoặc ẩn trong Cài đặt chỉ báo). Đã kiểm trên khoảng 390 mã: RSI cắt lên EMA 9, EMA 9 cắt lên WMA 45 hay xếp RSI > EMA 9 > WMA 45 đều không tốt hơn mua ngẫu nhiên, nên chỉ xem để tham khảo." },
  "chip-macd": { ten: "MACD", noiDung: "Chênh lệch hai đường trung bình và đường tín hiệu. Cột histogram đổi từ âm sang dương là động lượng chuyển tốt." },
  "chip-stoch": { ten: "Stochastic", noiDung: "Vị trí giá đóng cửa trong biên độ gần đây (0–100). Trên 80 là vùng nóng, dưới 20 là vùng quá bán." },
  "chip-phanKy": { ten: "RSI phân kỳ", noiDung: "Giá tạo đáy mới thấp hơn nhưng RSI tạo đáy cao hơn (phân kỳ dương), hoặc ngược lại ở đỉnh. Đáy / đỉnh của RSI được lấy ở chỗ RSI thấp nhất / cao nhất trong 2 nến quanh đáy / đỉnh giá (nến búa đóng cửa cao thì đáy RSI thật thường nằm ở nến trước), nên đường trên khung RSI luôn nối đáy với đáy, đỉnh với đỉnh. Có ba loại: xanh / đỏ là chặt (hai đáy liền kề, xác nhận sau 2 nến), vàng là sớm (ít điều kiện hơn), xanh da trời là phân kỳ XA (so với đáy cách 15–60 nến, bắt được ca có một đáy nhỏ nằm giữa). Kiểm tra trên 389 mã, 13 năm: phân kỳ chặt và sớm không có lợi thế. Phân kỳ xa ở đáy nghiêng đúng chiều: 20 phiên sau hơn nhóm cùng biến động khoảng 2,6% (sai số ±1,2%, đúng chiều 8/13 năm) nhưng phần lớn nhờ các mã biến động mạnh; ở đỉnh thấp hơn khoảng 0,6% (±0,7%). Chưa đủ chắc để thành tín hiệu, chỉ coi là gợi ý." },
  "chip-catDuoi": { ten: "Cắt đuổi 15%", noiDung: "Một cách bán khác để tham khảo: bán khi giá rớt 15% so với giá cao nhất kể từ lúc mua (không thấp hơn cắt lỗ của hệ). Đường chỉ đi lên. Không đổi tín hiệu Mua / Bán của hệ thống." },
  "chip-vung": { ten: "Vùng lệnh", noiDung: "Vẽ lên biểu đồ vùng mua, vùng cắt lỗ và các mốc TP1/TP2/TP3 của lệnh đang mở của mã này." },
  "mau-hinh": { ten: "Mẫu hình giá", noiDung: "Hệ thống tự nhận diện các mẫu hình giá trên nến ngày và tuần (tam giác, cờ, hai đỉnh – hai đáy...) và vẽ lên biểu đồ. Mẫu hình chỉ cho biết cấu trúc giá, không phải tín hiệu mua bán; kiểm tra lịch sử cho thấy từng mẫu hình riêng lẻ chưa có lợi thế ổn định." },
  "mau-hinh-nen": { ten: "Mẫu hình nến Nhật", noiDung: "Tự đánh dấu các mẫu nến đảo chiều / tiếp diễn (búa, nhấn chìm, sao...) ngay trên nến. Tham khảo thêm cùng vùng giá và khối lượng, không dùng một mình." },
  "cong-cu-ve": { ten: "Công cụ vẽ", noiDung: "Chọn công cụ rồi bấm lên biểu đồ (đường cần hai điểm thì bấm hai lần). Bấm vào hình để chọn, kéo điểm đầu mút để sửa, Delete để xoá, Ctrl+Z để hoàn tác, Esc để huỷ. Có Fibonacci, thước đo, kênh song song và Volume Profile cho vùng bạn chọn." },

  // --- Trang xem ma
  "ket-luan": { ten: "Kết luận của mã", noiDung: "Tóm tắt tự động bằng lời từ điểm hợp lưu, xu hướng, dòng tiền và vùng giá hiện tại. Đây là cách đọc nhanh, không phải khuyến nghị." },
  "vi-sao-diem": { ten: "Vì sao có điểm này", noiDung: "Điểm hợp lưu là tổng các thành phần: Xu hướng (Trend), Động lượng (Momentum), Dòng tiền, cộng RS so với VN-Index và Breadth ngành. Thanh đỏ là bị trừ, thanh xanh là được cộng; thanh càng dài càng gần mức tối đa của thành phần đó." },
  "bd-trend": { ten: "Xu hướng (Trend)", noiDung: "Thành phần xu hướng của điểm hợp lưu (tính từ Ichimoku và đường cân bằng dài hạn). Dương là xu hướng tăng, âm là xu hướng giảm; thanh càng dài càng rõ." },
  "bd-mom": { ten: "Động lượng (Momentum)", noiDung: "Thành phần động lượng của điểm hợp lưu: đà tăng/giảm gần đây của giá. Dương là đà đang tốt lên." },
  "bd-dt": { ten: "Dòng tiền", noiDung: "Thành phần dòng tiền của điểm hợp lưu: tiền đang vào hay rút ra khỏi mã theo khối lượng và giá. Dương là dòng tiền vào." },
  "bd-adx": { ten: "ADX (sức mạnh xu hướng)", noiDung: "Đo xu hướng mạnh hay yếu (không cho biết lên hay xuống). Từ 20 là xu hướng trung bình, từ 40 là mạnh." },
  "bd-breadth": { ten: "Breadth ngành", noiDung: "Tỷ lệ mã trong cùng ngành đang ở trạng thái tốt. Cao nghĩa là cả ngành đang khoẻ chứ không chỉ riêng mã này." },
  // --- Phan tich co ban (RRG nganh, Danh gia 360, Z / F / DuPont)
  "rrg-nganh": { ten: "RRG ngành", noiDung: "Biểu đồ xoay vòng ngành: ngang là sức mạnh so với thị trường chung (trên 100 = hơn), dọc là đà đang tăng hay giảm tốc. Ngành thường đi vòng Cải thiện → Dẫn dắt → Yếu dần → Tụt hậu. Tìm ngành vừa lên Dẫn dắt mà tiền vào nhiều; ngành đang Yếu dần thì đừng đuổi. Đuôi là 8 tuần gần nhất." },
  "rrg-bo-loc": { ten: "Bộ lọc RRG", noiDung: "Khung Tuần cho bức tranh dài hạn, Ngày cho nhịp ngắn. Chu kỳ RS là số nến dùng để tính sức mạnh tương đối: ngắn thì nhạy nhưng nhiễu. Đuôi là số nến vẽ lại đường đi. Có thể thêm tối đa 8 mã cổ phiếu để xem mã đang nằm góc nào so với ngành, hoặc đổi mốc so sánh sang VN-Index." },
  "rrg-nong": { ten: "Nóng (dòng tiền)", noiDung: "Giá trị giao dịch 5 phiên gần nhất chia cho mức thường lệ của 10 tuần trước. Trên 1,1 là tiền đổ vào nhiều hơn bình thường, dưới 0,8 là tiền đang nguội." },
  "rrg-tien-rong": { ten: "Tiền ròng ước tính", noiDung: "Ước tính từ nến: nếu giá đóng cửa nghiêng về đầu cao của nến thì coi là tiền mua nhiều hơn bán. Đây không phải số mua/bán chủ động thật — số thật nằm ở khối Dòng tiền thời gian thực phía trên." },
  "ptcb-tong": { ten: "Phân tích cơ bản", noiDung: "Số liệu từ báo cáo tài chính hợp nhất theo quý. Điểm tính trên 4 quý gần nhất so với cùng kỳ năm trước nên đã loại tính thời vụ. Dùng để kiểm tra chất lượng doanh nghiệp trước khi vào lệnh theo tín hiệu kỹ thuật." },
  "ptcb-360": { ten: "Đánh giá 360", noiDung: "Năm cạnh: Định giá, Tăng trưởng, Hiệu quả, Sức khoẻ tài chính, Cổ tức. Mỗi cạnh là thứ hạng so với các mã cùng loại (10 = tốt nhất nhóm). Hình càng phình đều càng cân đối. Không phải ngưỡng tuyệt đối nên đọc cùng số liệu bên dưới." },
  "ptcb-dinh-gia": { ten: "Định giá so với ngành", noiDung: "P/E và P/B của mã so với trung vị các mã cùng ngành. Xanh là rẻ hơn ngành, đỏ là đắt hơn. Rẻ chưa chắc tốt (có thể do lợi nhuận sắp giảm), đắt chưa chắc xấu (nếu tăng trưởng cao)." },
  "ptcb-z": { ten: "Điểm Z″ (Altman)", noiDung: "Đo nguy cơ kiệt quệ tài chính từ vốn lưu động, lợi nhuận giữ lại, EBIT và vốn chủ trên nợ. Trên 5,85 an toàn, 4,15–5,85 vùng xám, dưới 4,15 nguy cơ. Chỉ dùng cho doanh nghiệp phi tài chính; bất động sản, xây dựng hay bị điểm thấp do hàng tồn kho lớn." },
  "ptcb-f": { ten: "Điểm F (Piotroski)", noiDung: "9 câu hỏi có/không về lợi nhuận, dòng tiền, đòn bẩy và hiệu quả, so với cùng kỳ năm trước. 8–9 điểm là rất tốt, 3 điểm trở xuống là yếu. Phát hiện doanh nghiệp đang cải thiện hay xấu đi — mới là gợi ý, chưa phải lợi thế đã được chứng minh trong dữ liệu của hệ thống." },
  "ptcb-dupont": { ten: "DuPont", noiDung: "Tách ROE thành biên lợi nhuận × vòng quay tài sản × đòn bẩy. ROE cao nhờ biên và vòng quay là chất lượng tốt; ROE cao chỉ nhờ đòn bẩy (vay nhiều) thì rủi ro hơn. Dòng ghi “thay đổi chủ yếu do…” chỉ ra nhân tố làm ROE đổi nhiều nhất so với cùng kỳ." },
  "vung-gia-qt": { ten: "Vùng giá quan trọng", noiDung: "Hỗ trợ và kháng cự gần nhất quanh giá hiện tại, cùng mức cắt lỗ nếu đang giữ. Khoảng cách tới hỗ trợ và kháng cự cho biết còn bao nhiêu dư địa lên và rủi ro xuống." },
  "tag-Vùng": { ten: "Vùng giá", noiDung: "Vị trí giá so với hai đường cân bằng dài hạn: Xanh là giá nằm trên đường cân bằng trên (thế mạnh), Đỏ là giá nằm dưới đường cân bằng dưới (thế yếu), Trung tính là giá ở giữa hai đường." },
  "tag-Xu hướng": { ten: "Xu hướng", noiDung: "Tăng, Giảm hoặc Sideway (đi ngang) theo điểm Trend: trên +0,5 là Tăng, dưới −0,5 là Giảm." },
  "tag-Dòng tiền": { ten: "Dòng tiền", noiDung: "Ủng hộ (tiền vào), Rút ra hoặc Trung tính theo điểm dòng tiền." },
  "tag-Sức mạnh ADX": { ten: "Sức mạnh ADX", noiDung: "Xu hướng mạnh hay yếu theo ADX: từ 40 là Mạnh, từ 20 là Trung bình, dưới 20 là Yếu." },
  "tag-Vốn hoá": { ten: "Nhóm vốn hoá", noiDung: "VN30, Midcap hay Smallcap. Nhóm nhỏ biến động mạnh hơn và thanh khoản thấp hơn." },
  "tag-Mây tương lai": { ten: "Mây tương lai", noiDung: "Đám mây Ichimoku phía trước sắp đổi chiều (twist): báo xu hướng trung hạn có thể đổi." },
  "tag-Time Theory": { ten: "Ngày biến đổi (Time Theory)", noiDung: "Ngày theo lý thuyết thời gian của Ichimoku (9, 17, 26, 33...) mà xu hướng hay đổi pha. Chỉ để chú ý, không phải tín hiệu." },
  "xem-diem-phu": { ten: "Điểm phụ", noiDung: "Chuẩn ưu tiên, độ tin cậy, Rank, Confidence. Backtest 11 năm cho thấy chúng không phân biệt rõ lệnh tốt và xấu nên không dùng ra lệnh, chỉ để tham khảo." },
  "giai-ngan": { ten: "Giải ngân từng phần", noiDung: "Giải ngân 1 phần: sức mạnh so với thị trường còn yếu nên chỉ mua khoảng 1/3–1/2 tỷ trọng; Bổ sung: đủ điều kiện mua nốt phần còn lại; Giữ 1 phần: hết thời hạn chờ, giữ nguyên tỷ trọng nhỏ." },
  "khuyen-nghi-ck": { ten: "Khuyến nghị công ty chứng khoán", noiDung: "Giá mục tiêu và khuyến nghị do các công ty chứng khoán công bố (nguồn công khai), kèm ngày. Là ý kiến bên thứ ba, không phải của CloudStock." },
  "cau-chuyen": { ten: "Câu chuyện kỳ vọng", noiDung: "Tóm tắt từ báo cáo phân tích: động lực tăng giá, điều cần theo dõi và rủi ro. Dùng để hiểu bối cảnh doanh nghiệp, không phải tín hiệu." },
  "gia-thuc-te": { ten: "Giá thực tế lúc tín hiệu hiện", noiDung: "Ghi giá lúc tín hiệu hiện lần đầu trên web so với mốc, và các tín hiệu hiện trong phiên rồi mất trước khi đóng cửa (vượt giả)." },
  // --- Thuat ngu hien ngay khi re chuot / cham (components/GiaiNghia.js), khong can mo Mây
  "nen-lam-gi": { ten: "Nên làm gì", noiDung: "Câu trả lời ngắn theo tín hiệu hiện tại của hệ thống: có tín hiệu MUA, đang nắm giữ, BÁN hay đứng ngoài chờ. Đây là cách đọc tín hiệu, không phải khuyến nghị đầu tư." },
  "dieu-kien-mua": { ten: "Khi nào có tín hiệu MUA", noiDung: "Điểm hợp lưu phải từ 1,25 trở lên, cộng các điều kiện: giá từ 10 nghìn, khối lượng trung bình từ 100.000 cp/phiên, xu hướng đủ mạnh (ADX) và phiên vượt ngưỡng có khối lượng xác nhận." },
  "ho-tro": { ten: "Hỗ trợ", noiDung: "Mức giá gần nhất phía dưới (Kijun, đường cân bằng dài hạn, đỉnh 52 tuần) mà giá hay dừng giảm. Thủng hỗ trợ thường là dấu hiệu yếu đi." },
  "khang-cu": { ten: "Kháng cự", noiDung: "Mức giá gần nhất phía trên mà giá hay gặp khó khi vượt qua. Vượt được kháng cự thường là dấu hiệu mạnh lên." },
  "kl-tb20": { ten: "Khối lượng TB20", noiDung: "Số cổ phiếu khớp lệnh trung bình mỗi phiên trong 20 phiên gần nhất. Càng lớn càng dễ mua bán." },
  "von-hoa": { ten: "Vốn hoá", noiDung: "Giá trị công ty trên sàn: giá cổ phiếu nhân số cổ phiếu đang lưu hành (tỷ đồng)." },
  "free-float": { ten: "Free float", noiDung: "Tỷ lệ cổ phiếu được mua bán tự do, không nằm trong tay cổ đông lớn hay nhà nước. Nguồn DNSE, làm tròn 5%." },
  "da-cham-tp": { ten: "Đã chạm", noiDung: "Giá đã từng lên tới mốc này trong lúc đang giữ lệnh, kể cả khi sau đó giá giảm lại — không chỉ so với giá hiện tại." },
  "diem-tong-hop-vni": { ten: "Điểm tổng hợp VN-Index", noiDung: "Cùng cách chấm điểm hợp lưu như từng cổ phiếu (xu hướng, động lượng, dòng tiền) nhưng tính trên chính chỉ số VN-Index. Dương là thị trường đang khoẻ." },
  "kijun-vni": { ten: "Đường cân bằng (Kijun)", noiDung: "Trung bình giữa giá cao nhất và thấp nhất 17 phiên gần nhất. VN-Index nằm trên đường này là nhịp ngắn hạn còn tốt." },
  "gg-vni": { ten: "Vùng cân bằng", noiDung: "Khoảng giữa hai đường cân bằng dài hạn của VN-Index. Trên vùng này là thế mạnh, dưới vùng là thế yếu." },
};

// Cot bang (data-may="cot-<khoa cot>") dung chung loi giai thich.
const BI_DANH = {
  "cot-vung_mua": "vung-mua",
  "cot-vung_sl": "cat-lo",
  "cot-stop_loss": "cat-lo",
  "cot-vung_tp": "tp",
  "cot-tp1": "tp",
  "cot-tp2": "tp",
  "cot-tp3": "tp",
  "cot-gia_mua": "gia-mua",
  "cot-lai_lo_pct": "lai-lo",
  "cot-so_phien_giu": "so-phien",
  "cot-chot_loi": "chot-loi",
  "cot-diem": "diem",
  "cot-tin": "trang-thai",
  "cot-gtgd_tb20": "thanh-khoan",
  "cot-rs_vni": "rs",
  "cot-rs_vni_60": "rs",
};

// Khoa data-may -> { ten, noiDung } hoac null (khoa khong co loi giai thich thi Mây bo qua).
export function layGiaiThich(khoa) {
  if (!khoa) return null;
  return GIAI_THICH[khoa] ?? GIAI_THICH[BI_DANH[khoa]] ?? null;
}

// ---------- LOI CHAO: thinh thoang Mây tho ra chao + hoi "can giup gi khong" (bong bong nho canh Mây, bam vao thi mo khung chi dan) ----------
// Khong lam phien: chi chao sau khi o trang choLanDauMs, tu an sau hienMs, moi lan chao cach nhau it nhat cachNhauMs, nguoi dung tat bong bong tatSauSoLanDong lan
// trong ngay thi im den het ngay (nho trong localStorage cua trinh duyet).
export const CHAO = { choLanDauMs: 8000, hienMs: 7000, cachNhauMs: 10 * 60 * 1000, tatSauSoLanDong: 2 };

// luu: { lan (ms lan chao gan nhat), tatNgay ("yyyy-mm-dd" da tat chao ca ngay) } | null; bayGio: ms; homNay: "yyyy-mm-dd".
export function duocChao(luu, bayGio, homNay) {
  if (luu?.tatNgay === homNay) return false;
  if (Number.isFinite(luu?.lan) && bayGio - luu.lan < CHAO.cachNhauMs) return false;
  return true;
}

const CHAO_THEO_TRANG = [
  ["/lenh-mo", "Có cột nào khó hiểu không? Bấm vào Mây để xem giải thích nhé!"],
  ["/lenh-da-dong", "Muốn biết tỷ lệ thắng được tính thế nào không? Hỏi Mây nhé!"],
  ["/danh-muc", "Muốn tạo thêm danh sách theo dõi? Bấm “Danh sách mới” nhé!"],
  ["/bo-loc", "Cần Mây giải thích cột nào trong Bộ lọc không?"],
  ["/ma/", "Mây giải thích vùng mua, cắt lỗ, chốt lời của mã này cho bạn nhé?"],
];

// Loi chao theo trang dang xem (neu co) hoac theo buoi trong ngay (gio / thu theo gio Viet Nam; thu 0 = Chu nhat). ngauNhien trong [0, 1) de chon - truyen vao de test duoc.
export function chonLoiChao({ duongDan = "/", gio, thu, ngauNhien = 0 }) {
  const theoTrang = CHAO_THEO_TRANG.find(([d]) => (d.endsWith("/") ? duongDan.startsWith(d) : duongDan === d || duongDan.startsWith(`${d}/`)));
  let theoGio;
  if (thu === 0 || thu === 6) theoGio = "Cuối tuần thị trường nghỉ — xem lại Nhật ký giao dịch cùng Mây nhé?";
  else if (gio < 9) theoGio = "Chào buổi sáng! Trước giờ mở cửa, cần Mây giải thích gì không?";
  else if (gio < 11.5) theoGio = "Phiên sáng đang chạy — cần Mây giúp gì không?";
  else if (gio < 13) theoGio = "Nghỉ trưa rồi, xem lại Top cơ hội cùng Mây nhé?";
  else if (gio < 15) theoGio = "Phiên chiều đang chạy — cần Mây giải thích gì không?";
  else theoGio = "Chào bạn! Xem lại lệnh hôm nay cùng Mây nhé?";
  if (duongDan === "/" && !(thu === 0 || thu === 6)) return ngauNhien < 0.5 ? "Chào bạn! Xem Top cơ hội hôm nay cùng Mây nhé?" : theoGio;
  if (theoTrang && ngauNhien < 0.6) return theoTrang[1];
  return theoGio;
}

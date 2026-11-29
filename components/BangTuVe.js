"use client";

// Bang duoi bieu do cho cac chip "Tu ve" (lib/tuVe3TrongMot.js, lib/hopKhoiLuongLon.js): Fibonacci hai chieu + xac suat cham, vach doi vai, duong xu huong, hop khoi luong lon.
// Cau chu ve do tin cay lay tu kiem dinh 28-29/11/2026 - khong duoc bo khi chinh giao dien.
import { soVN } from "@/lib/soVN";
import { giaDuong } from "@/lib/tuVe3TrongMot";

const VIEN = "var(--vien)";
const MO = "var(--mo)";
const CHU = "var(--chu)";
const PHONG = "'Open Sans', sans-serif";

const gia = (v) => (v == null ? "—" : soVN(v, 2, true));
const phanTram = (v) => `${v >= 0 ? "+" : ""}${soVN(v, 1)}%`;
export const chuXacSuat = (p) => (p == null ? "—" : p < 1 ? "<1%" : `${Math.round(p)}%`);

function BangChieu({ ten, mau, ds, coXacSuat }) {
  return (
    <div className="min-w-0">
      <table className="w-full tabular-nums" style={{ fontSize: 12, borderCollapse: "collapse" }}>
        <caption className="text-left font-bold pb-1" style={{ color: mau, fontSize: 13 }}>
          {ten}
        </caption>
        <thead>
          <tr style={{ color: MO, fontSize: 11 }}>
            <th className="text-left font-normal py-1">Mức</th>
            <th className="text-right font-normal">Giá</th>
            <th className="text-right font-normal">Cách</th>
            {coXacSuat && <th className="text-right font-normal">20 phiên</th>}
            {coXacSuat && <th className="text-right font-normal">60 phiên</th>}
          </tr>
        </thead>
        <tbody>
          {ds.length === 0 && (
            <tr>
              <td colSpan={coXacSuat ? 5 : 3} className="py-1.5" style={{ color: MO }}>
                Không còn mức nào của con sóng này ở phía này.
              </td>
            </tr>
          )}
          {ds.map((m) => (
            <tr key={`${m.ten}-${m.gia}`} className="border-t" style={{ borderColor: VIEN }}>
              <td className="py-1 pr-1 whitespace-nowrap">{m.ten}</td>
              <td className="text-right font-semibold">{gia(m.gia)}</td>
              <td className="text-right" style={{ color: mau }}>
                {phanTram(m.cachPct)}
              </td>
              {coXacSuat && <td className="text-right font-semibold">{chuXacSuat(m.p20)}</td>}
              {coXacSuat && <td className="text-right">{chuXacSuat(m.p60)}</td>}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default function BangTuVe({ ma, duLieu, coXacSuat, lyDoKhongXacSuat, thanhKhoanThap, khungNgay, soNen }) {
  const { fib, dv, tl, kl, thieuNen } = duLieu;
  const hopDangDung = (nhan, ben, z) => (
    <>
      <b style={{ color: CHU }}>{nhan}:</b>{" "}
      {z ? `${gia(Math.min(z.gia, z.giaKia))} – ${gia(Math.max(z.gia, z.giaKia))} (khối lượng tại ${ben} gấp ${soVN(z.tiLeKL, 1)} lần trung bình 20 nến trước${z.doiVai ? "; giá đã xuyên qua" : ""})` : "chưa có hộp nào"}
    </>
  );
  const dong = (nhan, d) => {
    if (!d) return null;
    const c = d.dangCo;
    return (
      <span className="mr-3">
        <b style={{ color: CHU }}>{nhan}:</b> {c ? `đang ở khoảng ${gia(giaDuong(c, soNen - 1))} (${c.cham} điểm chạm)` : "hiện không có đường hợp lệ"}
      </span>
    );
  };
  const vDinh = dv ? dv.dinh[dv.dinh.length - 1] : null;
  const vDay = dv ? dv.day[dv.day.length - 1] : null;
  return (
    <div className="px-3 py-2 border-t space-y-2" style={{ borderColor: VIEN, fontFamily: PHONG, color: CHU }} data-may="bang-tu-ve" aria-label="Tự vẽ: đường xu hướng, hỗ trợ kháng cự, Fibonacci">
      {thieuNen && (
        <p className="text-xs" style={{ color: MO }}>
          Chưa đủ dữ liệu để tự vẽ (cần ít nhất vài chục nến và đã có một đỉnh, một đáy được xác nhận).
        </p>
      )}
      {fib !== undefined && fib && (
        <div>
          <p className="text-[13px]">
            <b>
              {ma} · Fibonacci hai chiều: {fib.moTa}
            </b>{" "}
            <span style={{ color: MO }}>
              · sóng đang vẽ {gia(fib.P0)} → {gia(fib.P1)} · giá {gia(fib.gia)}
              {fib.songGay ? " · đầu mút sóng còn dời nếu giá đi tiếp" : ""}
            </span>
          </p>
          <div className="grid gap-x-6 gap-y-2 md:grid-cols-2 mt-1">
            <BangChieu ten="Tăng tới" mau="var(--xanh)" ds={fib.tang} coXacSuat={coXacSuat} />
            <BangChieu ten="Giảm tới" mau="var(--do)" ds={fib.giam} coXacSuat={coXacSuat} />
          </div>
          <p className="text-[11px] leading-relaxed mt-1.5" style={{ color: MO }}>
            {coXacSuat ? (
              <>
                Phần trăm là <b>tần suất trong quá khứ</b> một mức cách giá chừng đó (ở cùng trạng thái sóng) <b>bị chạm</b> trong 20 / 60 phiên, đo trên cổ phiếu Việt Nam. Giá có thể chạm cả hai phía nên không cộng thành 100%. Không phải dự báo. Các tỷ lệ 0,5 hay 0,618 không có gì đặc biệt: xác suất chủ yếu do khoảng cách.
              </>
            ) : (
              lyDoKhongXacSuat
            )}
            {coXacSuat && thanhKhoanThap && <b style={{ color: "var(--vang)" }}> Mã này giao dịch dưới 5 tỷ đồng mỗi phiên, thấp hơn nhóm được đo: số phần trăm kém tin cậy hơn.</b>}
          </p>
        </div>
      )}
      {dv && (
        <p className="text-[12px] leading-relaxed" style={{ color: MO }}>
          <b style={{ color: CHU }}>Hỗ trợ / Kháng cự (đổi vai):</b> đỉnh cũ đã vượt {vDinh == null ? "(không có)" : gia(vDinh)} · đáy cũ đã thủng {vDay == null ? "(không có)" : gia(vDay)}. Đây là vùng để chờ xem phản ứng: trong kiểm định, giá chỉ bật ở đây nhỉnh hơn một vạch bất kỳ, vẫn gần 50 / 50.
        </p>
      )}
      {tl && (
        <p className="text-[12px] leading-relaxed" style={{ color: MO }}>
          {dong("Đường tăng", tl.tang)}
          {dong("Đường giảm", tl.giam)}
          <br />
          Đường xu hướng chỉ để <b>nhìn</b> xu hướng: chạm đường không bật tốt hơn vạch bất kỳ, và mua khi <b>phá đường giảm</b> thì 10 phiên sau kém trung bình thị trường cùng tháng khoảng 0,67%.
        </p>
      )}
      {kl === null && (
        <p className="text-xs" style={{ color: MO }}>
          Hộp khối lượng lớn cần ít nhất 200 nến (độ rộng hộp tính theo ATR 200).
        </p>
      )}
      {kl && (
        <p className="text-[12px] leading-relaxed" style={{ color: MO }}>
          <b style={{ color: CHU }}>Hộp khối lượng lớn</b> (đỉnh / đáy theo giá đóng cửa, 20 nến mỗi bên, khối lượng tại đó từ 1,5 lần trung bình):
          <br />
          {hopDangDung("Hộp hỗ trợ", "đáy", kl.ht)}
          <br />
          {hopDangDung("Hộp kháng cự", "đỉnh", kl.kc)}
          <br />
          Hộp <b>càng đậm</b> thì khối lượng tại đỉnh / đáy càng lớn so với trung bình (nhạt nhất ở 1,5 lần, đậm nhất từ 3,5 lần); hộp đã bị xuyên thì nhạt, viền nét đứt. Đậm hơn <b>không có nghĩa giữ giá tốt hơn</b>: trong kiểm định, hộp từ 2,5 lần cũng không hơn vạch bất kỳ.
          <br />
          Hộp chỉ hiện từ lúc xác nhận được (20 nến sau đỉnh / đáy); đường chấm xám chỉ cho biết đỉnh / đáy nằm đâu. Trong kiểm định trên cổ phiếu Việt Nam, giá <b>không bật ở hộp này tốt hơn một vạch bất kỳ</b> và <b>không hơn đỉnh / đáy khối lượng thấp</b>; chấm tròn (giữ) và mũi tên (phá) cũng không cho lợi thế bền. Dùng để đánh dấu vùng cần quan sát, không phải tín hiệu mua bán. Viết lại, có sửa đổi, từ chỉ báo của ChartPrime (giấy phép MPL 2.0).
        </p>
      )}
      {!khungNgay && (
        <p className="text-[11px]" style={{ color: "var(--vang)" }}>
          Các công cụ tự vẽ này mới được kiểm định ở khung ngày.
        </p>
      )}
    </div>
  );
}

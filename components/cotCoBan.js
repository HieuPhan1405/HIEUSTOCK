import { soVN, pctVN } from "@/lib/soVN";

// Cot CHI SO CO BAN (bao cao tai chinh quy moi nhat) cho bang Bo loc co phieu - goc nhin "Co ban".
// Khoa cot = ten truong cb_* do gopCoBan (lib/locKyThuat.js) gan vao tung dong; cung truong voi dieu kien loc tren bang (LOAI[...].truong).
// Ma khong co bao cao (hoac nganh khong tinh duoc: ngan hang / chung khoan / bao hiem khong co F, Z'', co tuc) hien "—" va xuong cuoi khi sap xep.
const MUTED = "var(--mo)";
const XANH = "var(--xanh)";
const DO = "var(--do)";
const VANG = "var(--vang)";
const NHOM = "Tài chính doanh nghiệp";

const Trong = <span style={{ color: MUTED }}>—</span>;
const coSo = (v) => typeof v === "number" && Number.isFinite(v);
const mauDau = (v) => (v > 0 ? XANH : v < 0 ? DO : undefined);

// P/E, P/B: am hoac 0 = dang lo / von am -> khong co nghia, hien "—"
function cotSo(khoa, nhan, dinhDang, { mau = null, duong = false, tieuDe } = {}) {
  const lay = (r) => (coSo(r[khoa]) && (!duong || r[khoa] > 0) ? r[khoa] : null);
  return {
    nhan,
    nhom: NHOM,
    canPhai: true,
    lay,
    hien: (r) => {
      const v = lay(r);
      return v == null ? Trong : (
        <span style={{ color: mau ? mau(v) : undefined }} title={tieuDe}>
          {dinhDang(v)}
        </span>
      );
    },
  };
}

const so1 = (v) => soVN(v, 1, true);
const phanTram1 = (v) => `${soVN(v, 1, true)}%`;
const tangGiam = (v) => pctVN(v, 0);

export const COT_CO_BAN = {
  cb_pe: cotSo("cb_pe", "P/E", so1, { duong: true, tieuDe: "Giá trên lợi nhuận. Càng thấp càng rẻ. Mã đang lỗ hiện —" }),
  cb_pb: cotSo("cb_pb", "P/B", (v) => soVN(v, 2, true), { duong: true, tieuDe: "Giá trên giá trị sổ sách" }),
  cb_roe: cotSo("cb_roe", "ROE", phanTram1, { tieuDe: "Lãi trên vốn chủ" }),
  cb_bien_ln: cotSo("cb_bien_ln", "Biên LN", phanTram1, { tieuDe: "Lợi nhuận sau thuế chia doanh thu" }),
  cb_ln_4q: cotSo("cb_ln_4q", "LN 4 quý", tangGiam, { mau: mauDau, tieuDe: "Tổng lợi nhuận 4 quý gần nhất so với 4 quý trước đó" }),
  cb_ln_quy: cotSo("cb_ln_quy", "LN quý", tangGiam, { mau: mauDau, tieuDe: "Lợi nhuận quý gần nhất so với cùng quý năm trước" }),
  cb_dt_4q: cotSo("cb_dt_4q", "DT 4 quý", tangGiam, { mau: mauDau, tieuDe: "Tổng doanh thu 4 quý gần nhất so với 4 quý trước đó" }),
  cb_cotuc: cotSo("cb_cotuc", "Cổ tức", phanTram1, { tieuDe: "Cổ tức tiền mặt 4 quý chia vốn hoá" }),
  cb_f: cotSo("cb_f", "Điểm F", (v) => soVN(v, 0), { mau: (v) => (v >= 7 ? XANH : v <= 3 ? DO : undefined), tieuDe: "Sức khoẻ tài chính 0 đến 9. Từ 7 là khoẻ, từ 3 trở xuống là yếu" }),
  cb_z2: cotSo("cb_z2", "Điểm Z″", (v) => soVN(v, 2, true), { mau: (v) => (v > 5.85 ? XANH : v >= 4.15 ? VANG : DO), tieuDe: "Rủi ro phá sản. Trên 5,85 an toàn, 4,15 đến 5,85 vùng xám, dưới 4,15 nguy cơ" }),
  cb_360: cotSo("cb_360", "Điểm 360", (v) => soVN(v, 1, true), { tieuDe: "Điểm tổng hợp định giá, tăng trưởng, hiệu quả, sức khoẻ, cổ tức (0 đến 10)" }),
};

// Thu tu cot tren bang.
export const THU_TU_COT_CO_BAN = Object.keys(COT_CO_BAN);

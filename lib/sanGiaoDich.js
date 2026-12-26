// SAN GIAO DICH HIEN TAI cua 1 ma. Toan bo co phieu niem yet HNX (299 ma) chuyen sang HOSE: phien cuoi tren HNX 23/12/2026, nghi 24-25/12, giao dich tai HOSE tu 28/12/2026
// (bien do ±7%, buoc gia HOSE); HNX-Index va HNX30 ngung tinh. HNX khong con co phieu niem yet nen nguon nao con ghi "HNX" deu la so cu -> HOSE. UPCoM khong doi.
// Ham THUAN, khong import gi - dung chung cho web va engine. Test tay: engine/test/sanGiaoDich.test.mjs.
export const sanHienTai = (san) => (san === "HNX" ? "HOSE" : san);

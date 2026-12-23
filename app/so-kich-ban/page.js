import { layNguoiDungHienTai } from "@/lib/nguoiDung";
import KhoaTrangNoiDung from "@/components/KhoaTrangNoiDung";
import SoKichBan from "@/components/SoKichBan";
import { taoMeta } from "@/lib/seo";

export const dynamic = "force-dynamic";
export const metadata = {
  ...taoMeta({
    tieuDe: "Sổ kịch bản",
    moTa: "Ghi vùng chờ, đích và mức sai cho từng cổ phiếu; web báo khi giá tới và chấm đúng sai về sau.",
    duongDan: "/so-kich-ban",
  }),
  robots: { index: false },
};

export default async function TrangSoKichBan({ searchParams }) {
  const sp = (await searchParams) ?? {};
  const nguoiDung = await layNguoiDungHienTai();
  if (!nguoiDung || !(nguoiDung.da_duyet || nguoiDung.la_admin)) {
    return <KhoaTrangNoiDung tieuDe="Sổ kịch bản" moTa="Đăng ký hoặc đăng nhập miễn phí để ghi vùng chờ, đích và mức sai cho từng mã; web báo khi giá tới và chấm đúng sai về sau." choDuyet={!!nguoiDung} />;
  }
  const chu = (v) => (typeof v === "string" ? v.slice(0, 16) : "");
  return (
    <div className="cs-rong px-4 sm:px-6 py-8" style={{ color: "var(--chu)" }}>
      <h1 className="text-2xl mb-1" style={{ fontFamily: "var(--font-chu)", fontWeight: 700 }}>
        Sổ kịch bản
      </h1>
      <p className="text-sm mb-4" style={{ color: "var(--mo)" }}>
        Ghi trước khi giá chạy: chờ ở vùng nào, đích ở đâu, mức nào thì mình sai. Web chấm lại sau, không sửa được mức đã ghi.
      </p>
      <SoKichBan goiY={{ ma: chu(sp.ma).toUpperCase(), lo: chu(sp.lo), hi: chu(sp.hi) }} />
    </div>
  );
}

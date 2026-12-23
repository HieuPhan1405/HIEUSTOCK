import { withDb } from "@/lib/db";
import { LoiNguoiDung } from "@/lib/loiAnToan";
import { DUOC_XEM } from "@/lib/nguoiDung";
import { layLichSuGia } from "@/lib/lichSuGia";
import { GIOI_HAN_KICH_BAN, TRANG_THAI, chuanHoaKichBan, chamKichBan } from "@/lib/kichBanThuan";
import { soVN } from "@/lib/soVN";

// SO KICH BAN theo tai khoan (trang /so-kich-ban): chi chu tai khoan doc / sua. KHONG cho sua muc sau khi ghi (sua duoc thi cham diem vo nghia):
// chi ghi moi, bat / tat thong bao va xoa. Thong bao day ve may khi trang thai doi (lib/thongBaoDb.js thongBaoPhien goi canhBaoKichBan).
let daTao = null;
function taoBang(client) {
  daTao ??= client
    .query(
      `CREATE TABLE IF NOT EXISTS so_kich_ban (
        id SERIAL PRIMARY KEY,
        nguoi_dung_id INTEGER NOT NULL REFERENCES nguoi_dung(id) ON DELETE CASCADE,
        ma TEXT NOT NULL,
        lo DOUBLE PRECISION NOT NULL,
        hi DOUBLE PRECISION NOT NULL,
        dich DOUBLE PRECISION NOT NULL,
        sai DOUBLE PRECISION NOT NULL,
        ghi_chu TEXT NOT NULL DEFAULT '',
        ngay_tao TEXT NOT NULL,
        ngay_goc TEXT NOT NULL,
        gia_goc DOUBLE PRECISION NOT NULL,
        bao_ve_may BOOLEAN NOT NULL DEFAULT true,
        bao_trang_thai TEXT,
        tao_luc TIMESTAMPTZ NOT NULL DEFAULT now()
      );
      CREATE INDEX IF NOT EXISTS so_kich_ban_nguoi_dung ON so_kich_ban (nguoi_dung_id);`
    )
    .catch((e) => {
      daTao = null;
      throw e;
    });
  return daTao;
}

const hang = (r) => ({ id: r.id, ma: r.ma, lo: r.lo, hi: r.hi, dich: r.dich, sai: r.sai, ghiChu: r.ghi_chu, ngayTao: r.ngay_tao, ngayGoc: r.ngay_goc, giaGoc: r.gia_goc, baoVeMay: r.bao_ve_may === true });
const homNayVN = () => new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 10);

async function docTatCa(client, nguoiDungId) {
  const { rows } = await client.query(`SELECT * FROM so_kich_ban WHERE nguoi_dung_id = $1 ORDER BY tao_luc DESC, id DESC`, [nguoiDungId]);
  return rows.map(hang);
}

export async function layKichBanCuaToi(nguoiDungId) {
  return withDb(async (client) => {
    await taoBang(client);
    return docTatCa(client, nguoiDungId);
  });
}

// hanhDong: { loai: "tao" | "xoa" | "baoVeMay", id, ma, lo, hi, dich, sai, ghiChu, bat }. Tra ve { danhSach }.
export async function xuLyKichBan(nguoiDungId, hanhDong) {
  const loai = hanhDong?.loai;
  // lay gia TRUOC khi muon ket noi CSDL (nguon gia co the cham)
  let moi = null;
  if (loai === "tao") {
    const so = chuanHoaKichBan(hanhDong);
    if (so.loi) throw new LoiNguoiDung(so.loi);
    const bars = await layLichSuGia(so.kb.ma, 60).catch(() => []);
    const ngayTao = homNayVN();
    const goc = [...bars].reverse().find((b) => b.t < ngayTao); // phien da dong cua gan nhat
    if (!goc) throw new LoiNguoiDung(`Không lấy được giá của ${so.kb.ma}. Kiểm tra lại mã rồi thử lại.`);
    const soGia = chuanHoaKichBan(hanhDong, bars[bars.length - 1].c);
    if (soGia.loi) throw new LoiNguoiDung(soGia.loi);
    moi = { ...soGia.kb, ngayTao, ngayGoc: goc.t, giaGoc: goc.c };
  }
  return withDb(async (client) => {
    await taoBang(client);
    if (moi) {
      const { rows: dem } = await client.query(`SELECT COUNT(*)::int AS dem FROM so_kich_ban WHERE nguoi_dung_id = $1`, [nguoiDungId]);
      if (dem[0].dem >= GIOI_HAN_KICH_BAN.so) throw new LoiNguoiDung(`Tối đa ${GIOI_HAN_KICH_BAN.so} kịch bản. Hãy xoá bớt kịch bản cũ.`);
      await client.query(`INSERT INTO so_kich_ban (nguoi_dung_id, ma, lo, hi, dich, sai, ghi_chu, ngay_tao, ngay_goc, gia_goc) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)`, [
        nguoiDungId, moi.ma, moi.lo, moi.hi, moi.dich, moi.sai, moi.ghiChu, moi.ngayTao, moi.ngayGoc, moi.giaGoc,
      ]);
    } else {
      const id = Number(hanhDong?.id);
      if (!Number.isInteger(id) || id <= 0) throw new LoiNguoiDung("Kịch bản không hợp lệ.");
      const q =
        loai === "xoa"
          ? [`DELETE FROM so_kich_ban WHERE id = $1 AND nguoi_dung_id = $2`, [id, nguoiDungId]]
          : loai === "baoVeMay"
            ? [`UPDATE so_kich_ban SET bao_ve_may = $3 WHERE id = $1 AND nguoi_dung_id = $2`, [id, nguoiDungId, hanhDong.bat === true]]
            : null;
      if (!q) throw new LoiNguoiDung("Thao tác không hợp lệ.");
      const { rowCount } = await client.query(q[0], q[1]);
      if (!rowCount) throw new LoiNguoiDung("Không tìm thấy kịch bản này.");
    }
    return { danhSach: await docTatCa(client, nguoiDungId) };
  });
}

const SO_MA_MOI_LAN = 60;
const CAU_BAO = { vao: "giá đã về vùng chờ", dung: "tới đích", sai: "đóng cửa dưới mức sai", lo: "chạy tới đích mà không về vùng" };

// Goi sau moi lan upload tin hieu. Cham cac kich ban BAT thong bao va chua ket thuc; trang thai DOI -> day ve may chu tai khoan do. KHONG throw.
export async function canhBaoKichBan({ trongPhien = false, gui = true } = {}) {
  try {
    const ds = await withDb(async (client) => {
      await taoBang(client);
      const { rows } = await client.query(
        `SELECT k.* FROM so_kich_ban k JOIN nguoi_dung nd ON nd.id = k.nguoi_dung_id
         WHERE k.bao_ve_may = true AND (k.bao_trang_thai IS NULL OR k.bao_trang_thai = 'vao') AND (nd.la_admin OR ${DUOC_XEM})`
      );
      return rows;
    });
    if (!ds.length) return { soKichBan: 0 };
    const cacMa = [...new Set(ds.map((r) => r.ma))].slice(0, SO_MA_MOI_LAN);
    const nen = new Map();
    let i = 0;
    await Promise.all(
      Array.from({ length: 8 }, async () => {
        while (i < cacMa.length) {
          const ma = cacMa[i++];
          const bars = await layLichSuGia(ma, 400).catch(() => null);
          if (bars?.length) nen.set(ma, bars);
        }
      })
    );
    const doi = [];
    for (const r of ds) {
      const kq = chamKichBan(hang(r), nen.get(r.ma));
      if (kq && kq.tt !== "cho" && kq.tt !== r.bao_trang_thai) doi.push({ r, kq });
    }
    if (!doi.length) return { soKichBan: ds.length, doi: 0 };
    await withDb(async (client) => {
      for (const { r, kq } of doi) await client.query(`UPDATE so_kich_ban SET bao_trang_thai = $1 WHERE id = $2`, [kq.tt, r.id]);
    });
    let daGui = 0;
    if (gui) {
      const { guiDay } = await import("@/lib/thongBaoDb");
      for (const { r, kq } of doi) {
        const k = await guiDay(
          [
            {
              khoa: `kich_ban:${r.id}:${kq.tt}`,
              loai: "kich_ban",
              ma: r.ma,
              tieu_de: `Kịch bản ${r.ma}: ${CAU_BAO[kq.tt] ?? TRANG_THAI[kq.tt].nhan}`,
              noi_dung: `Giá ${soVN(kq.gia, 2, true)} · vùng ${soVN(kq.muc.lo, 2, true)}–${soVN(kq.muc.hi, 2, true)} · đích ${soVN(kq.muc.dich, 2, true)} · mức sai ${soVN(kq.muc.sai, 2, true)}`,
              duong_dan: "/so-kich-ban",
            },
          ],
          { trongPhien: false, chiNguoiDungId: r.nguoi_dung_id }
        );
        daGui += k?.daGui ?? 0;
      }
    }
    return { soKichBan: ds.length, doi: doi.length, daGui, trongPhien };
  } catch (e) {
    return { loi: String(e?.message || e) };
  }
}

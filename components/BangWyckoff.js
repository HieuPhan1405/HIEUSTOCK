"use client";

// Bang duoi bieu do cho lop "Wyckoff" (lib/wyckoff.js): ban chat 3 quy luat ap vao ma dang xem, pha, diem quan trong, dien bien co the.
// Cac con so kiem dinh o day phai di kem giao dien: ti le 3 kich ban = lib/wyckoffTiLe.js (engine/dich-vu/kiemWyckoffTiLe.mjs); "dau hieu co doi huong thoat khong" =
// engine/dich-vu/kiemWyckoffDauHieu.mjs (so voi duong gia ngau nhien, 23/12/2026); cac so con lai = nghienCuuWyckoff*.mjs (385-389 ma, 2014-2026).
import { soVN, pctVN } from "@/lib/soVN";
import { TI_LE_SAU_TANG } from "@/lib/wyckoff";
import { SAU_THOAT, SO_MA, nhomRong, moTaNhom } from "@/lib/wyckoffTiLe";

const VIEN = "var(--vien)";
const MO = "var(--mo)";
const CHU = "var(--chu)";
const PHONG = "'Open Sans', sans-serif";
const BEN = { cau: ["Cầu lấn", "var(--xanh)"], cung: ["Cung lấn", "var(--do)"], can: ["Giằng co", "var(--vang)"] };
const MAU_DIEM = { PS: "var(--xanh)", SC: "var(--xanh)", SOS: "var(--xanh)", Spring: "var(--xanh)", LPS: "var(--xanh)", PSY: "var(--do)", BC: "var(--do)", SOW: "var(--do)", UT: "var(--do)", UTAD: "var(--do)", LPSY: "var(--do)" };

const gia = (v) => soVN(v, 2, true);

function Huy({ ben }) {
  const [ten, mau] = BEN[ben];
  return (
    <span className="inline-block rounded-full px-2 py-px text-[11px] font-bold border" style={{ color: mau, borderColor: mau }}>
      {ten}
    </span>
  );
}

function Luat({ so, ten, hoi, huy, children }) {
  return (
    <section className="rounded-lg border p-3 min-w-0" style={{ borderColor: VIEN }}>
      <div className="flex items-start justify-between gap-2">
        <h4 className="text-[13px] font-bold" style={{ color: CHU }}>
          {so}. {ten}
        </h4>
        {huy}
      </div>
      <p className="mt-0.5 mb-2 text-[11.5px] leading-snug" style={{ color: MO }}>
        {hoi}
      </p>
      <ul className="space-y-1.5 text-[12px] leading-snug">{children}</ul>
    </section>
  );
}

function Khoi({ ten, hoi, children }) {
  return (
    <section className="rounded-lg border p-3 min-w-0" style={{ borderColor: VIEN }}>
      <h4 className="text-[13px] font-bold" style={{ color: CHU }}>
        {ten}
      </h4>
      <p className="mt-0.5 mb-2 text-[11.5px] leading-snug" style={{ color: MO }}>
        {hoi}
      </p>
      <ul className="space-y-1.5 text-[12px] leading-snug">{children}</ul>
    </section>
  );
}

const LOAI_CHU = { tich: "tích lũy", phan: "phân phối" };
const HUONG_TUAN = { len: "đi lên", xuong: "đi xuống", ngang: "đi ngang" };

// Chin bai kiem cua Wyckoff (lib/wyckoffChinBai.js). Ket qua kiem 389 ma: nghienCuuWyckoffChinBai.mjs, 22/12/2026.
const DAU_BAI = { dat: ["✓", "đạt"], chua: ["○", "chưa đạt"], khong: ["–", "chưa đo được"] };
function ChinBai({ cb, coTiLe }) {
  const mauDat = cb.huong === "mua" ? "var(--xanh)" : "var(--do)"; // bai dat = bang chung nghieng ve phia mua (xanh) hoac ban (do)
  const mauBai = (ket) => (ket === "dat" ? mauDat : MO);
  return (
    <section className="rounded-lg border p-3 min-w-0" style={{ borderColor: VIEN }}>
      <div className="flex items-start justify-between gap-2">
        <h4 className="text-[13px] font-bold" style={{ color: CHU }}>
          {cb.ten}
        </h4>
        <span className="shrink-0 rounded-full px-2 py-px text-[11px] font-bold border" style={{ color: cb.dat >= 5 ? mauDat : MO, borderColor: cb.dat >= 5 ? mauDat : VIEN }}>
          Đạt {cb.dat}/{cb.doDuoc} bài đo được
        </span>
      </div>
      <p className="mt-0.5 mb-2 text-[11.5px] leading-snug" style={{ color: MO }}>
        {cb.huong === "mua"
          ? "Danh sách của Wyckoff để biết nền đã chín chưa trước khi mua (Pruden). Bài 1 và bài 9 sách đo bằng đếm Point & Figure."
          : "Danh sách của Wyckoff để biết mái đã chín chưa, nếu đây là phân phối (Pruden). Vùng sau đợt tăng cũng có thể là tái tích lũy, khi đó các bài này sẽ không đạt dần."}
      </p>
      <ul className="grid gap-x-4 gap-y-1.5 text-[12px] leading-snug md:grid-cols-2">
        {cb.bai.map((b) => (
          <li key={b.so} className="flex gap-1.5 min-w-0">
            <span aria-label={DAU_BAI[b.ket][1]} className="shrink-0 font-bold w-3 text-center" style={{ color: mauBai(b.ket) }}>
              {DAU_BAI[b.ket][0]}
            </span>
            <span>
              <b>
                {b.so}. {b.ten}.
              </b>{" "}
              {b.chu}
            </span>
          </li>
        ))}
      </ul>
      {coTiLe && (
        <p className="mt-2 text-[11.5px] leading-snug" style={{ color: MO }}>
          Kiểm 385 mã, 2014–2026, so với đường giá đi ngẫu nhiên cùng vị trí trong vùng, cùng độ rộng, cùng độ biến động (hướng thoát đầu tiên trong 250 phiên): đạt nhiều bài (từ 5) hay ít bài (0–2) đều không làm lệch hướng thoát quá 3 điểm phần trăm ở cả hai giai đoạn. Cũng hiếm khi đạt từ 5 bài (5,3% vùng sau đợt giảm, 1,9% vùng sau đợt tăng). Bài 9 thực chất đo vị trí giá, đừng tin riêng nó. Là danh sách để đọc, không phải tín hiệu.
        </p>
      )}
    </section>
  );
}

// Chu ky lon cua khung tuan, doc het lich su (lib/wyckoffChuKy.js). Nguyen tac: giai doan sau chi tinh khi giai doan truoc da xong. Kiem dinh: nghienCuuWyckoffChuKy.mjs, 22/12/2026.
const thangNam = (d) => `${d.slice(5, 7)}/${d.slice(0, 4)}`;
function ChuKy({ ck, dc, coTiLe, xemTongThe, tongThe, vungCu }) {
  const ds = ck.giaiDoan.filter((g) => !g.ngan);
  const gan = ds.slice(-6);
  const h = ck.hienTai;
  if (!h) return null;
  const laVung = h.loai === "tich" || h.loai === "phan";
  const truocChu = h.truoc === "tang" ? "Giai đoạn trước (tăng giá) đã xong." : h.truoc === "giam" ? "Giai đoạn trước (giảm giá) đã xong." : "Chưa rõ giai đoạn trước (dữ liệu bắt đầu giữa chừng).";
  return (
    <section className="rounded-lg border p-3 min-w-0" style={{ borderColor: VIEN }}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h4 className="text-[13px] font-bold" style={{ color: CHU }}>
          Tổng thể: chu kỳ lớn (khung tuần, tối đa khoảng 12 năm)
        </h4>
        <div className="flex flex-wrap gap-1.5">
          {vungCu && (
            <button type="button" onClick={vungCu.doi} aria-pressed={vungCu.dangXem} className="rounded-md border px-2.5 py-1 text-[11.5px] font-semibold cursor-pointer" style={{ borderColor: "var(--tim)", color: "var(--tim-chu)" }}>
              {vungCu.dangXem ? "Quay lại vùng đang chạy" : `Xem ${vungCu.so} vùng cũ trên biểu đồ ngày`}
            </button>
          )}
          {xemTongThe && (
            <button type="button" onClick={xemTongThe} className="rounded-md border px-2.5 py-1 text-[11.5px] font-semibold cursor-pointer" style={{ borderColor: "var(--tim)", color: "var(--tim-chu)" }}>
              {tongThe ? "Xem chi tiết vùng đang chạy" : "Xem cả lịch sử trên biểu đồ tuần"}
            </button>
          )}
        </div>
      </div>
      <p className="mt-0.5 mb-2 text-[11.5px] leading-snug" style={{ color: MO }}>
        Tích lũy, tăng giá, phân phối, giảm giá. Giai đoạn sau chỉ được gọi khi giai đoạn trước đã xong: giá đã rời vùng và được xác nhận.
      </p>
      <ul className="space-y-1.5 text-[12px] leading-snug">
        <Dong d={0}>
          <b>Đang ở: {h.ten}</b> từ {thangNam(h.ngayTu)}.{" "}
          {laVung ? (
            <>
              Vùng {gia(h.lo)} – {gia(h.hi)}, {h.soNen} tuần. {truocChu} Vùng này chưa xong{" "}
              {ck.giaCuoi < h.lo ? "(giá đang ở dưới vùng nhưng khung tuần chưa xác nhận đã rời)" : ck.giaCuoi > h.hi ? "(giá đang ở trên vùng nhưng khung tuần chưa xác nhận đã rời)" : "(giá còn trong vùng)"}, nên chưa thể sang giai đoạn sau.
            </>
          ) : (
            <>
              Giá {gia(h.giaTu)} → {gia(h.giaDen)} ({pctVN(h.doi * 100, 1)}). Vùng trước đã xong.
              {h.loai === "tang" && h.doi < 0 && " Giá hiện thấp hơn lúc thoát vùng: cú thoát lên đang bị lấy lại."}
              {h.loai === "giam" && h.doi > 0 && " Giá hiện cao hơn lúc thoát vùng: cú thoát xuống đang bị lấy lại."}
            </>
          )}
        </Dong>
        {dc && <Dong d={0}>{dc.chu}</Dong>}
      </ul>
      <ol className="mt-2 space-y-1 text-[12px] leading-snug">
        {ds.length > gan.length && (
          <li className="text-[11.5px]" style={{ color: MO }}>
            … còn {ds.length - gan.length} giai đoạn trước đó, từ {thangNam(ds[0].ngayTu)}.
          </li>
        )}
        {gan.map((g) => (
          <li key={`${g.tuI}-${g.loai}`} className="flex gap-1.5 min-w-0">
            <span aria-label={g.dangChay ? "đang chạy" : "đã xong"} className="shrink-0 font-bold w-3 text-center" style={{ color: g.dangChay ? "var(--tim)" : MO }}>
              {g.dangChay ? "○" : "✓"}
            </span>
            <span>
              <b>{g.ten}</b> · {thangNam(g.ngayTu)}–{g.dangChay ? "nay" : thangNam(g.ngayDen)} ·{" "}
              {g.lo != null ? `${gia(g.lo)} – ${gia(g.hi)}` : `${gia(g.giaTu)} → ${gia(g.giaDen)} (${pctVN(g.doi * 100, 0)})`}
              {g.daDi != null && ` · rời vùng rồi ${g.huong > 0 ? "lên" : "xuống"} xa nhất ${soVN(g.daDi, 1)} lần bề rộng`}
            </span>
          </li>
        ))}
      </ol>
      {coTiLe && (
        <p className="mt-2 text-[11.5px] leading-snug" style={{ color: MO }}>
          Kiểm 385 mã, 2014–2026, cùng loại và cùng vị trí trong vùng: pha đã xong đến đâu và giai đoạn lớn đang ở đâu gần như không đổi hướng thoát. Ví dụ vùng sau đợt giảm, giá ở 1/3 trên, thoát lên 83%, 82%, 81%, 77% khi đang ở pha A, B, C, D (2014–2021) và 77%, 77%, 91%, 79% (2022–2026). Vùng ngày kiểu tích lũy nằm giữa một đợt tăng lớn (chỉ là nhịp điều chỉnh) thoát lên không nhất quán giữa hai giai đoạn: 76% rồi 45% ở giữa vùng, 92% rồi 74% ở 1/3 trên, so với 52% rồi 62% và 79% rồi 83% khi nằm giữa một đợt giảm lớn của khung tuần. Là thứ tự để đọc đúng bức tranh, không phải tín hiệu.
        </p>
      )}
    </section>
  );
}

// THUOC NHAN QUA 1-2-3 lan be rong (lib/wyckoffSoDo.js thuocNhanQua). Con so kiem dinh: nghienCuuDucTrong.mjs, 23/12/2026.
function ThuocNhanQua({ thuoc, hien, doiHien, coTiLe }) {
  const day = (ds) => ds.map((m) => `${m.k} lần ${gia(m.p)}${m.daCham ? " ✓" : ""}`).join(" · ");
  return (
    <>
      <Dong d={0}>
        {thuoc.huong ? (
          <>
            <b>Đã đi xa nhất {soVN(thuoc.xaNhat, 1)} lần bề rộng</b> kể từ lúc {thuoc.huong > 0 ? "vượt trần" : "thủng sàn"}
            {thuoc.hienTai >= 0 ? `, hiện ở ${soVN(thuoc.hienTai, 1)} lần` : ", hiện đã quay vào vùng"}. Thước: {day(thuoc.muc)}.
          </>
        ) : (
          <>
            Thước nếu rời vùng. Lên: {day(thuoc.len)}. Xuống: {thuoc.xuong.length ? day(thuoc.xuong) : "vùng quá rộng so với giá, không đo được"}.
          </>
        )}
      </Dong>
      <li className="text-[11.5px] leading-snug" style={{ color: MO }}>
        {coTiLe
          ? "Kiểm 385 mã: giá quay đầu ở đúng 1, 2, 3 lần không nhiều hơn ở các mức lẻ (chiều giảm 50% và 49% so với 48% và 49%, chiều tăng 41% và 49% so với 41% và 49%, hai giai đoạn 2013–2021 và 2022–2026). Đây là thước để đo, không phải mức đỡ hay chặn."
          : "Thước để đo, không phải mức đỡ hay chặn (khung hoặc mã này chưa kiểm riêng)."}{" "}
        <button type="button" onClick={doiHien} aria-pressed={hien} className="font-semibold underline cursor-pointer" style={{ color: "var(--tim-chu)" }}>
          {hien ? "Ẩn thước trên biểu đồ" : "Vẽ thước lên biểu đồ"}
        </button>
      </li>
    </>
  );
}

// MOC CAN CANH (lib/wyckoffSoDo.js mocXacNhan): cach doc dang theo dung khi nao, hong khi nao.
function OMoc({ dung, tieuDe, chu, p, gc, children }) {
  const mau = dung ? "var(--tim-chu)" : "var(--vang)"; // khong dung xanh / do: day la moc kiem cach doc, khong phai mua / ban
  return (
    <div className="rounded-md border p-2.5 min-w-0" style={{ borderColor: mau }}>
      <p className="text-[11px] font-bold uppercase tracking-wide" style={{ color: mau }}>
        {tieuDe}
      </p>
      <p className="text-[13px] font-bold tabular-nums">
        {chu} {gia(p)}{" "}
        <span className="text-[11px] font-normal" style={{ color: MO }}>
          {pctVN((p / gc - 1) * 100, 1)} so với giá hiện tại
        </span>
      </p>
      <p className="text-[11.5px] leading-snug" style={{ color: MO }}>
        {children}
      </p>
    </div>
  );
}

function MocCanh({ moc, gc, donVi }) {
  if (!moc) return null;
  const len = moc.huong > 0;
  const ra = len ? "trên" : "dưới", vao = len ? "dưới" : "trên";
  const R = `Đóng cửa ${ra}`, V = `Đóng cửa ${vao}`;
  if (moc.trangThai === "hong")
    return (
      <p className="rounded-md border p-2.5 text-[12px] leading-snug" style={{ borderColor: "var(--do)" }}>
        <b>{moc.ten}: cách đọc này đã hỏng.</b> Giá đã sang hẳn đầu bên kia của vùng. Chờ máy dựng vùng mới.
      </p>
    );
  return (
    <section aria-label="Mốc cần canh">
      <h4 className="text-[13px] font-bold mb-1">
        Mốc cần canh · {moc.trangThai === "trongVung" ? "giả thiết đang theo: " : ""}
        {moc.ten}
        {moc.trangThai === "quayLai" && " (giá đã quay lại trong vùng)"}
      </h4>
      <div className="grid gap-2 sm:grid-cols-2">
        {moc.trangThai === "trongVung" ? (
          <>
            <OMoc dung tieuDe="Xác nhận" chu={R} p={moc.xacNhan.p} gc={gc}>
              Máy tính là đã rời vùng khi 5 {donVi} liền đóng {ra} mốc này, hoặc một {donVi} đóng {ra} {gia(moc.xacNhan.xa)}.
              {moc.xacNhan.dem > 0 && ` Đã được ${moc.xacNhan.dem}/5 ${donVi}.`}
            </OMoc>
            <OMoc tieuDe="Sai" chu={V} p={moc.sai.p} gc={gc}>
              {moc.sai.trong ? "Mốc của phép thử đã giữ được: thủng nó thì phép thử hỏng." : "Biên bên kia của vùng: đóng cửa qua đó thì đọc theo chiều ngược lại."}
              {moc.sai.dem > 0 && ` Đang đóng ${vao} mốc ${moc.sai.dem} ${donVi} liền.`}
            </OMoc>
          </>
        ) : moc.trangThai === "ngoaiVung" ? (
          <>
            <OMoc dung tieuDe="Xác nhận tiếp" chu={R} p={moc.xacNhan.p} gc={gc}>Vượt điểm xa nhất từ lúc rời vùng: cú thoát còn người theo.</OMoc>
            <OMoc tieuDe="Sai" chu={V} p={moc.sai.p} gc={gc}>Trở vào vùng: cú thoát bị lấy lại.</OMoc>
          </>
        ) : (
          <>
            <OMoc dung tieuDe="Lấy lại cú thoát" chu={R} p={moc.xacNhan.p} gc={gc}>Ra lại ngoài vùng.</OMoc>
            <OMoc tieuDe="Hỏng hẳn" chu={V} p={moc.sai.p} gc={gc}>Sang đầu bên kia của vùng.</OMoc>
          </>
        )}
      </div>
      <p className="mt-1 text-[11.5px] leading-snug" style={{ color: MO }}>
        Là ngưỡng để biết cách đọc còn đúng hay không, không phải dự báo hay khuyến nghị mua bán.
      </p>
    </section>
  );
}

// Boi canh: khung tuan va suc manh so voi VNINDEX (2 buoc trong "5 buoc" cua Wyckoff). Con so kiem dinh: nghienCuuWyckoffBoiCanh.mjs, 22/12/2026.
function BoiCanh({ bc, wk, ma, giaHT, coTiLe }) {
  if (bc.dangTai)
    return (
      <p className="text-[12px]" style={{ color: MO }}>
        Đang tải khung tuần và VNINDEX…
      </p>
    );
  const { tuan, rs, laChiSo } = bc;
  const tw = tuan?.wk;
  const d = (x) => (x > 5 ? 1 : x < -5 ? -1 : 0);
  return (
    <div className="grid gap-2 md:grid-cols-2">
      <Khoi ten="Bối cảnh khung tuần" hoi="Vùng ngày nằm trong bức tranh lớn nào? Wyckoff đọc xu hướng lớn trước, nhịp nhỏ sau.">
        {!tuan ? (
          <Dong d={0}>Chưa tải được dữ liệu khung tuần.</Dong>
        ) : (
          <>
            <Dong d={tuan.xuHuong === "len" ? 1 : tuan.xuHuong === "xuong" ? -1 : 0}>
              Giá {giaHT > tuan.sma30 ? "trên" : "dưới"} đường trung bình 30 tuần ({gia(tuan.sma30)}), đường này đang {HUONG_TUAN[tuan.xuHuong]}.
            </Dong>
            {tw ? (
              <Dong d={0}>Khung tuần: {tw.ketLuan.replace(/(\d+) phiên/g, "$1 tuần")}</Dong>
            ) : (
              <Dong d={0}>
                {tuan.soTuan < 120
                  ? "Mã này chưa đủ 120 tuần để đọc vùng ở khung tuần."
                  : "Khung tuần không thấy vùng đi ngang rõ ràng: giá đang trong xu hướng lớn, hoặc chưa có cao trào và nhịp hồi đủ lớn."}
              </Dong>
            )}
            {tw && !tw.thoat && !wk.thoat && (
              <Dong d={0}>
                Giá hiện {giaHT < tw.vung.lo ? "ở dưới đáy" : giaHT > tw.vung.hi ? "ở trên đỉnh" : `ở ${soVN(((giaHT - tw.vung.lo) / (tw.vung.hi - tw.vung.lo)) * 100, 0)}% chiều cao`} vùng tuần ({gia(tw.vung.lo)} – {gia(tw.vung.hi)}).
              </Dong>
            )}
            {tw && !tw.thoat && !wk.thoat && tw.loai !== wk.loai && (
              <Dong d={0}>
                Hai khung đọc ngược nhau: ngày {LOAI_CHU[wk.loai]}, tuần {LOAI_CHU[tw.loai]}. Coi khung tuần là bối cảnh lớn, khung ngày là nhịp bên trong.
              </Dong>
            )}
          </>
        )}
        {coTiLe && (
          <li className="text-[11.5px] leading-snug" style={{ color: MO }}>
            Kiểm 385 mã, 2014–2026, so với đường giá đi ngẫu nhiên cùng vị trí trong vùng, cùng độ rộng, cùng độ biến động (hướng thoát đầu tiên trong 250 phiên): khung tuần đi lên không đổi hướng thoát một cách ổn định. Khung tuần đi xuống thì vùng sau đợt tăng thoát lên kém mức chung 3–10 điểm phần trăm; vùng sau đợt giảm gần như không khác. Là bối cảnh, không phải tín hiệu.
          </li>
        )}
      </Khoi>
      <Khoi ten="Sức mạnh so với VNINDEX" hoi="Wyckoff chọn mã mạnh hơn chỉ số: giảm ít hơn khi chỉ số giảm, tăng nhiều hơn khi chỉ số tăng.">
        {laChiSo ? (
          <Dong d={0}>Đang xem chính VNINDEX nên không có phép so sánh này.</Dong>
        ) : !rs ? (
          <Dong d={0}>Chưa ghép được dữ liệu VNINDEX theo ngày.</Dong>
        ) : (
          <>
            {rs.cuaSo.map((x) => (
              <Dong key={x.n} d={d(x.chenh)}>
                {x.n} phiên: {ma} {pctVN(x.cp, 1)}, VNINDEX {pctVN(x.cs, 1)} ({x.chenh >= 0 ? "hơn" : "kém"} {soVN(Math.abs(x.chenh), 1)} điểm %).
              </Dong>
            ))}
            {rs.tuVung && (
              <Dong d={d(rs.tuVung.chenh)}>
                Từ đầu vùng ({rs.tuVung.n} phiên trước): {ma} {pctVN(rs.tuVung.cp, 1)}, VNINDEX {pctVN(rs.tuVung.cs, 1)}.
              </Dong>
            )}
            {rs.rsMoi != null && (
              <Dong d={rs.rsMoi ? 1 : 0}>Đường RS (giá chia VNINDEX) {rs.rsMoi ? "đang ở đỉnh 60 phiên." : "chưa ở đỉnh 60 phiên."}</Dong>
            )}
          </>
        )}
        {coTiLe && !laChiSo && (
          <li className="text-[11.5px] leading-snug" style={{ color: MO }}>
            Kiểm 385 mã, 2014–2026, so với đường giá đi ngẫu nhiên cùng vị trí trong vùng, cùng độ rộng, cùng độ biến động (hướng thoát đầu tiên trong 250 phiên): mạnh hơn VNINDEX trên 5 điểm % trong 60 phiên, hay đường RS ở đỉnh 60 phiên, không làm lệch hướng thoát quá 3 điểm phần trăm ở cả hai giai đoạn. Yếu hơn VNINDEX ở vùng sau đợt tăng thì thoát lên kém mức chung 3–5 điểm. Là bối cảnh, không phải tín hiệu.
          </li>
        )}
      </Khoi>
    </div>
  );
}

const Dong = ({ d, children }) => (
  <li className="flex gap-1.5">
    <span aria-label={d > 0 ? "nghiêng về cầu" : d < 0 ? "nghiêng về cung" : "trung tính"} className="shrink-0 font-bold w-3 text-center" style={{ color: d > 0 ? "var(--xanh)" : d < 0 ? "var(--do)" : MO }}>
      {d > 0 ? "▲" : d < 0 ? "▼" : "•"}
    </span>
    <span>{children}</span>
  </li>
);

export default function BangWyckoff({ ma, wk, thieuNen, coTiLe, nhanKhung, ngayCua, veDuong, doiVeDuong, boiCanh, ckTuan, tongThe, xemTongThe, sach, doiSach, kbSoDo, tiLe, uoc, thuoc, hienThuoc, doiThuoc, moc: mocXN, vungCu }) {
  const khung = (children) => (
    <div className="px-3 py-3 border-t space-y-3" style={{ borderColor: VIEN, fontFamily: PHONG, color: CHU }} data-may="bang-wyckoff" aria-label="Đọc theo Wyckoff">
      {children}
    </div>
  );
  const chuKy = boiCanh?.chuKy ?? ckTuan;
  const khoiChuKy = chuKy && <ChuKy ck={chuKy} dc={boiCanh?.doiChieu} coTiLe={coTiLe} xemTongThe={xemTongThe} tongThe={tongThe} vungCu={vungCu} />;
  if (!wk)
    return khung(
      <>
      <p className="text-xs" style={{ color: MO }}>
        {thieuNen
          ? "Wyckoff: mã này chưa đủ 120 nến ở khung đang xem."
          : `Wyckoff: không thấy vùng đi ngang rõ ràng ở ${ma} khung ${nhanKhung}. Giá đang trong xu hướng, hoặc chưa có cao trào và nhịp hồi đủ lớn để dựng vùng. Phương pháp này chỉ đọc được khi có vùng.`}
      </p>
      {khoiChuKy}
      </>,
    );

  const { vung, moc, luat, pha, loai } = wk;
  // loi doc cua engine viet theo nen ngay ("phien"); khung khac thi doi don vi cho dung
  const donVi = nhanKhung === "tuần" || nhanKhung === "tháng" ? nhanKhung : nhanKhung === "ngày" ? "phiên" : "nến";
  const doi = (s) => (donVi === "phiên" ? s : s.replace(/phiên/g, donVi).replace(/Phiên/g, donVi[0].toUpperCase() + donVi.slice(1)));
  const sau = loai === "tich" ? "giảm" : "tăng";
  const gc = vung.lo + vung.viTri * (vung.hi - vung.lo);
  const cach = (p) => pctVN((p / gc - 1) * 100, 1);
  const nhom = nhomRong(vung.bienDo); // ti le da kiem tach theo do rong vung
  const coSo = !!kbSoDo?.some((k) => k.dong[1]?.startsWith("Đã kiểm"));
  const phaDs = ["A", "B", "C", "D", "E"];
  const tenDich = (ma2) => (ma2 === "len" ? "len" : ma2 === "xuong" ? "xuong" : ma2 === "giu" ? (wk.thoat.huong > 0 ? "len" : "xuong") : null);

  return khung(
    <>
      <header className="space-y-1.5">
        <h3 className="text-[15px] font-bold leading-snug">
          Wyckoff · {ma} khung {nhanKhung}: {doi(wk.ketLuan)}
        </h3>
        <div className="flex flex-wrap items-center gap-1" aria-label={`Đang ở ${pha === "vo" ? wk.tenPha : `pha ${pha}`}`}>
          {phaDs.map((p) => {
            const xong = p !== pha && wk.thuTu?.tienDo.find((t) => t.pha === p)?.xong;
            return (
              <span
                key={p}
                className="rounded px-2 py-0.5 text-[11px] font-bold border"
                style={p === pha ? { background: "var(--tim)", borderColor: "var(--tim)", color: "#fff" } : { borderColor: VIEN, color: xong ? CHU : MO }}
              >
                Pha {p}
                {xong ? " ✓" : ""}
              </span>
            );
          })}
          <span className="text-[11px]" style={{ color: MO }}>
            ✓ = đã xong; pha sau chỉ tính khi pha trước đã xong
          </span>
          {pha === "vo" && (
            <span className="rounded px-2 py-0.5 text-[11px] font-bold text-white" style={{ background: "var(--tim)" }}>
              {wk.tenPha}
            </span>
          )}
        </div>
        <p className="text-[12.5px] leading-relaxed">
          <b>{pha === "vo" ? "Ý nghĩa" : wk.tenPha}:</b> {doi(wk.nghiaPha)}
          {wk.dangThu && " Vừa có một phép thử xuống dưới hỗ trợ nhưng giá chưa giữ được, nên chưa tính là sang pha C."}
          {vung.arTam && " Nhịp hồi đầu tiên chưa kết thúc nên biên trên còn tạm."}
          {wk.thuTu?.sosSom && !wk.thoat && " Đã có phiên mạnh theo chiều chờ đợi nhưng chưa qua phép thử cuối (pha C), nên chưa tính sang pha D."}
          {wk.thoat && wk.thuTu?.thieu.length > 0 && ` Giá đã rời vùng nhưng chưa thấy: ${doi(wk.thuTu.thieu.join(", "))}.`}
        </p>
      </header>

      <MocCanh moc={mocXN} gc={gc} donVi={donVi} />

      {khoiChuKy}

      <div className="grid gap-2 md:grid-cols-3">
        <Luat so={1} ten="Cung và cầu" hoi="Bên nào đang ép được bên nào? Đọc qua khối lượng và đáy, đỉnh." huy={<Huy ben={luat.cungCau.ket} />}>
          {luat.cungCau.dong.map((x) => (
            <Dong key={x.chu} d={x.d}>
              {doi(x.chu)}
            </Dong>
          ))}
        </Luat>
        <Luat so={2} ten="Nguyên nhân và kết quả" hoi="Vùng đi ngang là lúc hàng đổi tay, chuẩn bị cho nhịp sau.">
          <Dong d={0}>
            Đã đi ngang {vung.soNen} nến, bề rộng {soVN(vung.bienDo * 100, 0)}%.
          </Dong>
          <Dong d={0}>
            Đích đo bằng một chiều cao vùng (cách đơn giản, không phải đếm Point & Figure của sách): lên {gia(moc.dichLen)}
            {moc.dichXuong != null && <>, xuống {gia(moc.dichXuong)}</>}.
          </Dong>
          {thuoc && <ThuocNhanQua thuoc={thuoc} hien={hienThuoc} doiHien={doiThuoc} coTiLe={coTiLe} />}
          {coTiLe && (
            <>
              <Dong d={0}>
                Đo lúc giá vừa rời vùng cùng loại, cùng nhóm {moTaNhom[nhom]} như vùng này (hai giai đoạn 2014–2021 và 2022–2026), tới đích trong 120 phiên trước khi đi ngược hết vùng: thoát lên {SAU_THOAT.len[loai][nhom].toi.join("–")}%, thủng xuống {SAU_THOAT.xuong[loai][nhom].toi.join("–")}%.
              </Dong>
              <Dong d={0}>Đạt đích là giá có chạm tới, không phải giữ được: 2022–2026, mua sau khi thoát lên rồi giữ 60 phiên thì quá nửa số lần lỗ.</Dong>
              <Dong d={0}>
                Sách đo nguyên nhân bằng đếm ngang trên biểu đồ Point & Figure (số cột × ô × 3), không phải bằng chiều cao vùng. Đã thử cả đếm đó, cả số phiên, cả chiều cao: đếm P&F không đoán được mức đi xa tốt hơn chiều cao vùng, và vùng dài không đi xa hơn vùng ngắn.
              </Dong>
            </>
          )}
        </Luat>
        <Luat so={3} ten="Nỗ lực và kết quả" hoi="Khối lượng là công bỏ ra, giá đi được là kết quả. Hai cái lệch nhau là có bên đang chặn." huy={<Huy ben={luat.noLuc.ket} />}>
          {luat.noLuc.dong.map((x) => (
            <Dong key={x.chu} d={x.d}>
              {doi(x.chu)}
            </Dong>
          ))}
        </Luat>
      </div>

      {boiCanh && <BoiCanh bc={boiCanh} wk={wk} ma={ma} giaHT={gc} coTiLe={coTiLe} />}

      {boiCanh?.chinBai && <ChinBai cb={boiCanh.chinBai} coTiLe={coTiLe} />}

      <section>
        <h4 className="text-[13px] font-bold mb-1.5">Các điểm quan trọng</h4>
        <ol className="space-y-1.5">
          {wk.diem.map((d) => (
            <li key={`${d.ma}-${d.i}`} className="grid grid-cols-[52px_1fr] gap-2 text-[12px] leading-snug">
              <span className="self-start rounded border text-center text-[11px] font-bold py-px" style={{ color: MAU_DIEM[d.ma] ?? "var(--tim-chu)", borderColor: MAU_DIEM[d.ma] ?? "var(--tim-chu)" }}>
                {d.ma}
              </span>
              <span>
                <b>{d.ten}</b>{" "}
                <span className="tabular-nums" style={{ color: MO }}>
                  · {ngayCua(d.i)} · giá {gia(d.p)}
                </span>
                <br />
                {doi(d.doc)}
              </span>
            </li>
          ))}
        </ol>
      </section>

      <section>
        <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
          <h4 className="text-[13px] font-bold">Diễn biến có thể</h4>
          <div className="flex flex-wrap gap-1.5">
          {doiSach && (
            <button type="button" onClick={doiSach} aria-pressed={sach} className="rounded-md border px-2.5 py-1 text-[11.5px] font-semibold cursor-pointer" style={{ borderColor: VIEN, color: MO }}>
              {sach ? "Hiện lại Ichimoku, đường trung bình" : "Ẩn Ichimoku, đường trung bình cho dễ đọc"}
            </button>
          )}
          {(wk.duong || wk.thoat) && (
            <button type="button" onClick={doiVeDuong} aria-pressed={veDuong} className="rounded-md border px-2.5 py-1 text-[11.5px] font-semibold cursor-pointer" style={{ borderColor: veDuong ? "var(--tim)" : VIEN, color: veDuong ? "var(--tim-chu)" : MO }}>
              {veDuong ? "Ẩn đường trên biểu đồ" : "Vẽ đường lên biểu đồ"}
            </button>
          )}
          </div>
        </div>
        {(wk.duong || wk.thoat) && veDuong && (
          <p className="mb-1.5 text-[11.5px]" style={{ color: MO }}>
            {wk.thoat ? "Ba đường: đi tiếp tới đích, lưng chừng, hoặc thoát giả đi sang đầu kia." : "Ba đường: thoát lên, còn đi ngang, hoặc thủng xuống."}
            {coSo
              ? ` Mỗi lần chỉ xảy ra một trong ba nên tỉ lệ cộng lại khoảng 100%. Mỗi khoảng số là hai giai đoạn 2014–2021 và 2022–2026 (${SO_MA} mã, khung ngày, vùng cùng loại và cùng độ rộng: vùng này rộng ${soVN(vung.bienDo * 100, 0)}%, nhóm ${moTaNhom[nhom]}${tiLe ? `, đếm được ${tiLe.n[0]} và ${tiLe.n[1]} lần` : ""}; ${wk.thoat ? "đo từ lúc giá vừa rời vùng, xét 120 phiên" : "giá cùng vị trí trong vùng, xét 60 phiên"}).${tiLe?.truoc > 10 ? ` Cú thoát đã qua ${tiLe.truoc} phiên, nên các số đo từ lúc vừa thoát chỉ còn để tham chiếu.` : ""} Đường nét đứt đậm chỉ có khi một đường từ 40% trở lên và hơn hẳn hai đường kia, và đậm cũng không phải chắc chắn.`
              : uoc
                ? " Đây là chỉ số, trong lịch sử có quá ít vùng giống để đếm thành tỉ lệ. Số phần trăm là ước tính: cho 2.000 đường giá đi ngẫu nhiên từ giá hiện tại, cùng độ biến động 250 phiên của chính nó, rồi đếm sau 60 phiên có bao nhiêu đường thoát lên, còn trong vùng, thủng xuống. Số phản ánh giá đang đứng gần đáy hay gần đỉnh vùng, không phải dự báo. Đường nét đứt đậm khi một số từ 40% trở lên và lớn hơn hai số kia."
                : " Trường hợp này không có tỉ lệ đã kiểm nên không đường nào được tô đậm."}
            {" Đường vẽ chỉ minh họa hình dạng, không dự báo thời gian."}
          </p>
        )}
        {kbSoDo?.some((k) => k.dong[1]) && (
          <ul className="mb-2 space-y-1 text-[12px] leading-snug">
            {kbSoDo.map((k) => (
              <li key={k.ma}>
                <b style={{ color: k.mau }}>{k.dong[0]}</b>
                {k.dong[1] && <span style={{ color: MO }}> · {k.dong[1]}</span>}
              </li>
            ))}
          </ul>
        )}
        <div className="grid gap-2 md:grid-cols-3">
          {wk.kichBan.map((k) => (
            <article key={k.ma} className="rounded-lg border p-3 text-[12px] leading-snug space-y-1" style={{ borderColor: VIEN }}>
              <h5 className="text-[12.5px] font-bold" style={{ color: tenDich(k.ma) === "len" ? "var(--xanh)" : tenDich(k.ma) === "xuong" ? "var(--do)" : CHU }}>
                {k.ten}
              </h5>
              <p>
                <b>Cần thấy:</b> {doi(k.can)}
              </p>
              {k.sai && (
                <p>
                  <b style={{ color: "var(--do)" }}>Sai khi:</b> {doi(k.sai)}
                </p>
              )}
              <p style={{ color: MO }}>{doi(k.nghia)}</p>
              {k.dich != null && (
                <p className="tabular-nums">
                  Đích theo chiều cao vùng: <b>{gia(k.dich)}</b> ({cach(k.dich)})
                </p>
              )}
            </article>
          ))}
        </div>
        {coSo && (
          <p className="mt-2 text-[12px] leading-relaxed">
            Đã đối chiếu: đường giá đi ngẫu nhiên có cùng vị trí, độ rộng và độ biến động cho gần đúng các tỉ lệ này (một nửa số ô lệch không quá 5 điểm phần trăm, chín phần mười không quá 12). Nghĩa là tỉ lệ đến từ hình dạng của vùng và khoảng cách tới mốc, Wyckoff không đoán trước được hướng đi.
          </p>
        )}
        {coTiLe && !wk.thoat && loai === "tich" && (
          <p className="mt-2 text-[12px] leading-relaxed">
            Vùng sau đợt giảm có thể là tích lũy (gom xong rồi tăng) hoặc tái phân phối (nghỉ rồi giảm tiếp); sách nói không phân biệt được bằng xu hướng trước đó.
          </p>
        )}
        {coTiLe && !wk.thoat && loai === "phan" && (
          <p className="mt-2 text-[12px] leading-relaxed">
            Vùng sau đợt tăng có thể là phân phối hoặc tái tích lũy (nghỉ rồi tăng tiếp); sách nói không phân biệt được bằng xu hướng trước đó. Tính chung mọi vị trí và độ rộng, ngay lần đầu thấy vùng loại này, 2014–2021: {TI_LE_SAU_TANG.truoc2022[0]}% thoát lên, {TI_LE_SAU_TANG.truoc2022[1]}% thủng xuống; từ 2022: {TI_LE_SAU_TANG.tu2022[0]}% thoát lên, {TI_LE_SAU_TANG.tu2022[1]}% thủng xuống (tùy thị trường chung của từng giai đoạn).
          </p>
        )}
      </section>

      <p className="text-[11.5px] leading-relaxed" style={{ color: MO }}>
        Máy đọc tự động theo quy tắc, người đọc Wyckoff khác có thể đánh dấu khác. Sách nói không phải vùng nào cũng có Spring hay UTAD (pha C có thể chỉ là một đáy cao hơn); máy chỉ ghi pha C khi thấy giá chọc qua đáy (hoặc đỉnh) trước rồi kéo lại, nên có vùng đã bật đi mà vẫn ghi pha B. Kiểm 385 mã, 2014–2026, so với đường giá đi ngẫu nhiên cùng vị trí trong vùng, cùng độ rộng, cùng độ biến động (hướng thoát đầu tiên trong 250 phiên): không dấu hiệu nào (Spring, SOS, SOW, LPS, UT, khối lượng cạn dần, pha A–D, số bài đạt, khung tuần, sức mạnh so VNINDEX) làm lệch hướng thoát quá 6 điểm phần trăm ở cả hai giai đoạn. Nghiêng rõ hơn cả, vẫn nhỏ, là các dấu hiệu yếu ở vùng sau đợt tăng (cung lấn, khung tuần đi xuống, yếu hơn VNINDEX): thoát lên kém mức chung 3–10 điểm. Dùng để biết đang ở đâu và canh mốc nào, không phải tín hiệu mua bán.{!coTiLe && " Khung hoặc mã đang xem chưa được kiểm riêng; khung phút, giờ còn nhiễu vì khối lượng đầu và cuối phiên."}
      </p>
    </>,
  );
}

"use client";

import Link from "next/link";
import { useEffect, useMemo, useState, type ReactNode } from "react";
import {
  Activity,
  ArrowDownLeft,
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  ShieldCheck,
  SlidersHorizontal,
} from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { dashboardService } from "@/services/dashboard-service";
import type {
  DashboardCharts,
  DashboardFilters,
  DashboardOverview,
  DashboardSecurity,
} from "@/types/dashboard";
import { DashboardChart } from "./DashboardChart";
import {
  chartOptions,
  count,
  eventLabels,
  money,
  rate,
  statusLabels,
} from "./chart-options";
import styles from "./dashboard.module.css";

const initialFilters: DashboardFilters = {
  from: "2026-01-01",
  to: "2026-12-31",
};
const errorText = (error: unknown) =>
  error instanceof Error
    ? error.message
    : "Không tải được dữ liệu. Vui lòng thử lại.";
type Primary = { overview: DashboardOverview; charts: DashboardCharts };
type Result<T> = { key: string; data?: T; error?: string };

function Card({
  title,
  note,
  children,
  large = false,
}: {
  title: string;
  note?: string;
  children: ReactNode;
  large?: boolean;
}) {
  return (
    <section className={`${styles.card} ${large ? styles.wide : ""}`}>
      <div className={styles.cardHeading}>
        <h3>{title}</h3>
        {note && <p>{note}</p>}
      </div>
      {children}
    </section>
  );
}
function Metric({
  title,
  value,
  note,
}: {
  title: string;
  value: string;
  note: string;
}) {
  return (
    <article className={styles.metric}>
      <span>{title}</span>
      <strong>{value}</strong>
      <small>{note}</small>
    </article>
  );
}

export function DashboardClient({ refreshKey }: { refreshKey: number }) {
  const { user, isLoading } = useAuth();
  const [draft, setDraft] = useState<DashboardFilters>(initialFilters);
  const [filters, setFilters] = useState<DashboardFilters>(initialFilters);
  const [page, setPage] = useState(1);
  const [refresh, setRefresh] = useState(0);
  const [severity, setSeverity] = useState("");
  const [formError, setFormError] = useState("");
  const [primary, setPrimary] = useState<Result<Primary>>({ key: "" });
  const [security, setSecurity] = useState<Result<DashboardSecurity>>({
    key: "",
  });
  const userId = user?.maNguoiDung;
  const role = user?.vaiTro;
  const primaryKey = JSON.stringify({
    filters,
    page,
    refresh,
    refreshKey,
    userId,
  });
  const securityKey = JSON.stringify({
    from: filters.from,
    to: filters.to,
    severity,
    refresh,
    refreshKey,
    userId,
  });
  useEffect(() => {
    if (isLoading || role !== "ADMIN") return;
    let alive = true;
    void Promise.all([
      dashboardService.overview(filters),
      dashboardService.charts(filters, page),
    ])
      .then(([overview, charts]) => {
        if (alive) setPrimary({ key: primaryKey, data: { overview, charts } });
      })
      .catch((error: unknown) => {
        if (alive) setPrimary({ key: primaryKey, error: errorText(error) });
      });
    return () => {
      alive = false;
    };
  }, [filters, page, refresh, userId, role, isLoading, primaryKey]);
  useEffect(() => {
    if (isLoading || role !== "ADMIN") return;
    let alive = true;
    void dashboardService
      .security({ from: filters.from, to: filters.to }, severity)
      .then((data) => {
        if (alive) setSecurity({ key: securityKey, data });
      })
      .catch((error: unknown) => {
        if (alive) setSecurity({ key: securityKey, error: errorText(error) });
      });
    return () => {
      alive = false;
    };
  }, [
    filters.from,
    filters.to,
    severity,
    refresh,
    userId,
    role,
    isLoading,
    securityKey,
  ]);

  const data = primary.key === primaryKey ? primary.data : undefined;
  const error = primary.key === primaryKey ? primary.error : undefined;
  const safety = security.key === securityKey ? security.data : undefined;
  const safetyError = security.key === securityKey ? security.error : undefined;
  const options = useMemo(
    () =>
      data
        ? chartOptions(data.charts, `QTV-${filters.from}-${filters.to}`)
        : null,
    [data, filters.from, filters.to],
  );
  const apply = (next: DashboardFilters) => {
    setFilters(next);
    setDraft(next);
    setPage(1);
    setFormError("");
  };
  const selectMonth = (month: string) => {
    if (!/^\d{4}-\d{2}$/.test(month)) return;
    const [year, number] = month.split("-").map(Number);
    apply({
      ...filters,
      from: `${month}-01`,
      to: `${month}-${String(new Date(year, number, 0).getDate()).padStart(2, "0")}`,
    });
  };

  if (isLoading)
    return (
      <section className={styles.gate} aria-busy="true">
        Đang kiểm tra phiên đăng nhập…
      </section>
    );
  if (role !== "ADMIN")
    return (
      <section className={styles.gate}>
        <ShieldCheck size={40} />
        <h2>Phân tích BI</h2>
        <p>
          {user
            ? "Tài khoản hiện tại không có quyền truy cập dữ liệu quản trị."
            : "Đăng nhập bằng tài khoản quản trị để xem Dashboard."}
        </p>
        <Link href={user ? "/" : "/login"}>
          {user ? "Về cửa hàng" : "Đăng nhập"} <ArrowRight size={16} />
        </Link>
      </section>
    );

  const overview = data?.overview;
  const charts = data?.charts;
  return (
    <section className={styles.shell} aria-label="Phân tích BI">
      <div className={styles.main}>
        <div className={styles.intro}>
          <div>
            <div className={styles.eyebrow}>DỮ LIỆU THÀNH GÓC NHÌN</div>
            <h2>Phân tích kinh doanh</h2>
            <p>Theo dõi đơn hàng, nguồn khách và những tín hiệu cần chú ý.</p>
          </div>
        </div>
        <div className={styles.notice}>
          <span>PHẠM VI DỮ LIỆU</span> Khoảng mặc định là năm 2026, tương ứng bộ
          seed mô phỏng của đồ án. Số liệu được truy vấn từ MySQL; đổi khoảng
          ngày để xem dữ liệu phát sinh khác.
        </div>
        <form
          className={styles.filters}
          onSubmit={(e) => {
            e.preventDefault();
            if (!draft.from || !draft.to || draft.to < draft.from) {
              setFormError("Ngày kết thúc phải từ ngày bắt đầu trở đi.");
              return;
            }
            apply(draft);
          }}
        >
          <div className={styles.filterTitle}>
            <SlidersHorizontal size={17} /> Bộ lọc
          </div>
          <label>
            Từ ngày
            <input
              required
              type="date"
              value={draft.from}
              onChange={(e) => setDraft({ ...draft, from: e.target.value })}
            />
          </label>
          <label>
            Đến ngày
            <input
              required
              type="date"
              value={draft.to}
              onChange={(e) => setDraft({ ...draft, to: e.target.value })}
            />
          </label>
          <label>
            Nguồn truy cập
            <select
              value={draft.utmSource ?? ""}
              onChange={(e) =>
                setDraft({ ...draft, utmSource: e.target.value || undefined })
              }
            >
              <option value="">Tất cả nguồn</option>
              {charts?.options.sources.map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
          </label>
          <label>
            Danh mục quà
            <select
              value={draft.nhomCombo ?? ""}
              onChange={(e) =>
                setDraft({
                  ...draft,
                  nhomCombo: e.target.value
                    ? Number(e.target.value)
                    : undefined,
                })
              }
            >
              <option value="">Tất cả danh mục</option>
              {charts?.options.categories.map((c) => (
                <option value={c.id} key={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </label>
          <label>
            Tỉnh / thành
            <select
              value={draft.tinhThanh ?? ""}
              onChange={(e) =>
                setDraft({ ...draft, tinhThanh: e.target.value || undefined })
              }
            >
              <option value="">Tất cả điểm đến</option>
              {charts?.options.provinces.map((p) => (
                <option key={p}>{p}</option>
              ))}
            </select>
          </label>
          <button className={styles.apply} type="submit">
            Áp dụng
          </button>
          <button
            type="button"
            className={styles.clear}
            onClick={() => apply(initialFilters)}
          >
            Xóa lọc
          </button>
          {formError && (
            <p className={styles.formError} role="alert">
              {formError}
            </p>
          )}
        </form>
        <div className={styles.selection}>
          <Activity size={14} /> Đang xem: {filters.from} → {filters.to}
          {filters.utmSource && <span>Nguồn: {filters.utmSource}</span>}
          {filters.nhomCombo && <span>Danh mục #{filters.nhomCombo}</span>}
          {filters.tinhThanh && <span>{filters.tinhThanh}</span>}
        </div>
        {error && (
          <div className={styles.error} role="alert">
            <strong>Không tải được số liệu</strong>
            <p>{error}</p>
            <button onClick={() => setRefresh((v) => v + 1)}>Thử lại</button>
          </div>
        )}
        {!data && !error && (
          <div className={styles.loading} aria-live="polite" aria-busy="true">
            Đang tổng hợp dữ liệu…
          </div>
        )}
        {overview && charts && options && (
          <>
            <section className={styles.metrics} aria-label="Chỉ số chính">
              <Metric
                title="Giá trị đơn đã thu"
                value={money(overview.doanhThu)}
                note={`${count(overview.soDon)} đơn đủ điều kiện · gồm ship và thiết kế`}
              />
              <Metric
                title="Giá trị trung bình / đơn"
                value={money(overview.aov)}
                note="AOV = giá trị đã thu / số đơn trả tiền"
              />
              <Metric
                title="CR hoàn tất phễu"
                value={rate(overview.conversionRate)}
                note={`${count(overview.convertingSessions)} phiên hoàn tất phễu / ${count(overview.sessions)} phiên`}
              />
              <Metric
                title="Tỷ lệ bỏ giỏ"
                value={rate(overview.cartAbandonRate)}
                note={`Theo ${count(overview.addToCartSessions)} phiên đã thêm giỏ`}
              />
            </section>
            {charts.orderDetails.total === 0 && (
              <div className={styles.notice}>
                Chưa có đơn phù hợp bộ lọc. Chỉ số không có mẫu số hiển thị “—”.
                Phễu bên dưới vẫn theo khoảng ngày và nguồn truy cập.
              </div>
            )}
            <div className={styles.grid}>
              <Card
                title="Nhịp kinh doanh theo tháng"
                note="Bấm vào tháng để lọc toàn Dashboard. Giá trị tính theo ngày tạo đơn."
                large
              >
                <DashboardChart
                  label="Giá trị đơn và số đơn trả tiền theo tháng"
                  option={options.seasonal}
                  onSelect={(s) => selectMonth(s.name)}
                />
              </Card>
              <Card
                title="Trạng thái đơn hàng"
                note="Tất cả đơn tạo trong kỳ, bao gồm chờ thanh toán và đã hủy."
              >
                <DashboardChart
                  label="Phân bố trạng thái đơn"
                  option={options.states}
                />
              </Card>
              <Card
                title="Nhóm quà được lựa chọn"
                note="Số hộp thuộc dòng hàng phù hợp, chỉ tính đơn trả tiền. Bấm cột để lọc danh mục."
              >
                <DashboardChart
                  label="Số hộp theo danh mục quà"
                  option={options.combo}
                  onSelect={(s) => {
                    const c = charts.comboBreakdown[s.dataIndex];
                    if (c) apply({ ...filters, nhomCombo: c.maDanhMuc });
                  }}
                />
              </Card>
              <Card
                title="Điểm đến của quà tặng"
                note="Bấm điểm để lọc tỉnh/thành; có thể kéo và phóng to bản đồ."
              >
                <DashboardChart
                  label="Bản đồ số đơn theo tỉnh thành giao hàng"
                  option={options.geo}
                  height={330}
                  onSelect={(s) => {
                    if (charts.geoOrders.some((g) => g.name === s.name))
                      apply({ ...filters, tinhThanh: s.name });
                  }}
                />
                <p className={styles.footnote}>
                  Một đơn có thể đến nhiều tỉnh, không cộng các điểm thành tổng
                  đơn. Nền Natural Earth; vị trí là trung bình điểm giao, không
                  hiển thị địa chỉ.
                </p>
              </Card>
              <Card
                title="Quà đã chạm đến người nhận?"
                note="Tỷ lệ đơn có lượt quét hợp lệ / đơn đã kích hoạt QR."
              >
                <DashboardChart
                  label="Đơn có và chưa có lượt quét QR hợp lệ"
                  option={options.qr}
                />
                <div className={styles.inlineStats}>
                  <span>
                    <b>{rate(overview.qrScanRate)}</b> đơn có quét
                  </span>
                  <span>
                    <b>{count(charts.qrReach.validScans)}</b> lượt hợp lệ
                  </span>
                  <span>
                    <b>{count(charts.qrReach.suspiciousScans)}</b> nghi spam
                  </span>
                </div>
              </Card>
            </div>
            <Card
              title="Sản phẩm & Premium Add-on"
              note="Bấm danh mục ở trên để xem sản phẩm trong nhóm. Biểu đồ là 10 sản phẩm có số hộp cao nhất; bảng gồm tất cả sản phẩm đã bán phù hợp bộ lọc."
            >
              <div className={styles.productPanel}>
                <DashboardChart
                  label="Số hộp tiêu chuẩn và Premium theo sản phẩm"
                  option={options.products}
                  height={430}
                />
                <div className={styles.tableScroll}>
                  <table>
                    <thead>
                      <tr>
                        <th>Sản phẩm</th>
                        <th>Đơn</th>
                        <th>Giá trị dòng</th>
                        <th>Phí Premium</th>
                        <th>Hộp Premium / tổng</th>
                        <th>Tỷ lệ chọn</th>
                      </tr>
                    </thead>
                    <tbody>
                      {charts.productBreakdown.map((p) => (
                        <tr key={p.maHopQua}>
                          <td>
                            {p.name}
                            <small>#{p.maHopQua}</small>
                          </td>
                          <td>{count(p.orders)}</td>
                          <td>{money(p.lineValue)}</td>
                          <td>{money(p.designFees)}</td>
                          <td>
                            {count(p.premiumBoxes)} / {count(p.boxes)}
                          </td>
                          <td>{rate(p.premiumSelectionRate)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  {charts.productBreakdown.length === 0 && (
                    <p className={styles.empty}>
                      Chưa có sản phẩm đã bán phù hợp bộ lọc.
                    </p>
                  )}
                </div>
              </div>
              <p className={styles.footnote}>
                Tỷ lệ chọn = số hộp dùng thiết kế Premium / tổng số hộp đã bán
                của sản phẩm, gồm hộp được miễn phụ phí. Giá trị dòng gồm phụ
                phí, sau chiết khấu số lượng, trước voucher và ship; không cộng
                thêm phí Premium lần nữa. Tên sản phẩm là tên hiện tại; giá trị
                lấy từ dòng đơn lúc đặt.
              </p>
            </Card>
            <div className={styles.sectionTitle} id="behavior">
              <span>02</span>
              <div>
                <h2>Hành vi & nguồn khách</h2>
                <p>{charts.behaviorScope}</p>
              </div>
            </div>
            <div className={styles.grid}>
              <Card
                title="Từ lượt ghé thăm đến đơn mua"
                note="Mỗi bước đếm phiên duy nhất đi đúng thứ tự; purchase phải có thanh toán hợp lệ."
              >
                <DashboardChart
                  label="Phễu chuyển đổi theo phiên"
                  option={options.funnel}
                />
                <div className={styles.screenReader}>
                  {charts.utmFunnel
                    .map((s) => `${eventLabels[s.eventType]}: ${s.sessions}`)
                    .join("; ")}
                </div>
              </Card>
              <Card
                title="Nguồn nào tạo đơn mua?"
                note="Quy gán theo UTM đầu phiên. Bấm nguồn để lọc; không suy diễn mọi lượt nhấp thành mua hàng."
              >
                <DashboardChart
                  label="Đơn purchase hợp lệ theo nguồn truy cập"
                  option={options.sources}
                  onSelect={(s) => apply({ ...filters, utmSource: s.name })}
                />
              </Card>
              <Card
                title="Chi tiết chiến dịch"
                note="UTM đầu phiên. CR có purchase = phiên có purchase hợp lệ / tổng phiên; có thể gồm phiên thiếu các bước tracking giữa. CR hoàn tất phễu ở đầu trang yêu cầu đủ năm bước theo thứ tự."
                large
              >
                <div className={styles.tableScroll}>
                  <table>
                    <thead>
                      <tr>
                        <th>Nguồn / chiến dịch</th>
                        <th>Phiên</th>
                        <th>Đơn mua</th>
                        <th>CR có purchase</th>
                        <th>Giá trị đơn</th>
                      </tr>
                    </thead>
                    <tbody>
                      {charts.attribution.map((a, i) => (
                        <tr key={`${a.source}-${a.campaign}-${i}`}>
                          <td>
                            <button
                              className={styles.tableLink}
                              onClick={() =>
                                apply({ ...filters, utmSource: a.source })
                              }
                            >
                              {a.source}
                            </button>
                            <small>
                              {a.medium ?? "—"} ·{" "}
                              {a.campaign ?? "Không gắn chiến dịch"}
                            </small>
                          </td>
                          <td>{count(a.sessions)}</td>
                          <td>{count(a.orders)}</td>
                          <td>{rate(a.conversionRate)}</td>
                          <td>{money(a.paymentValue)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  {charts.attribution.length === 0 && (
                    <p className={styles.empty}>
                      Chưa có sự kiện trong khoảng đã chọn.
                    </p>
                  )}
                </div>
              </Card>
              <Card
                title="Thành viên Premium"
                note="Theo ngày thanh toán và hạn thành viên; độc lập với bộ lọc danh mục, nguồn và tỉnh."
              >
                <div className={styles.membership}>
                  <span>Thu từ gói thành viên</span>
                  <strong>{money(overview.premium.paidValue)}</strong>
                  <p>
                    {count(overview.premium.paidTransactions)} giao dịch ·{" "}
                    {count(overview.premium.renewals)} lượt gia hạn
                  </p>
                  <div>
                    <b>{count(overview.premium.activeMembers)}</b> thành viên
                    còn hạn đến cuối kỳ
                  </div>
                  <small>
                    Khoản này được tách khỏi giá trị và AOV đơn quà.
                  </small>
                </div>
              </Card>
            </div>
            <Card
              title="Xem từ tổng quan xuống từng đơn"
              note="Bộ lọc danh mục/tỉnh chọn toàn bộ đơn phù hợp; các dòng hàng hiển thị theo danh mục đang lọc. Không trả thông tin người nhận."
            >
              <div className={styles.tableScroll}>
                <table>
                  <thead>
                    <tr>
                      <th>Đơn hàng</th>
                      <th>Trạng thái</th>
                      <th>Nguồn</th>
                      <th>Giá trị toàn đơn</th>
                      <th>Dòng quà / điểm đến</th>
                    </tr>
                  </thead>
                  <tbody>
                    {charts.orderDetails.items.map((o) => (
                      <tr key={o.id}>
                        <td>
                          <strong>{o.code}</strong>
                          <small>
                            {o.createdAt.replace("T", " ").slice(0, 16)}
                          </small>
                        </td>
                        <td>
                          <span
                            className={
                              o.paid ? styles.paidBadge : styles.statusBadge
                            }
                          >
                            {statusLabels[o.status] ?? o.status}
                          </span>
                        </td>
                        <td>{o.source}</td>
                        <td>
                          {money(o.total)}
                          <small>
                            {o.paid
                              ? "Đủ điều kiện đã thu"
                              : "Không tính vào giá trị đã thu"}
                          </small>
                        </td>
                        <td>
                          <details>
                            <summary>Xem {o.lines.length} dòng quà</summary>
                            {o.lines.map((l, i) => (
                              <p key={i}>
                                {l.product} × {l.quantity} · {money(l.amount)}
                              </p>
                            ))}
                            <small>
                              {o.provinces.join(", ") || "Chưa có điểm giao"}
                            </small>
                          </details>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className={styles.pagination}>
                <span>
                  {count(charts.orderDetails.total)} đơn phù hợp · Trang {page}
                </span>
                <div>
                  <button
                    disabled={page === 1}
                    onClick={() => setPage((p) => p - 1)}
                    aria-label="Trang trước"
                  >
                    <ChevronLeft size={17} />
                  </button>
                  <button
                    disabled={
                      page * charts.orderDetails.limit >=
                      charts.orderDetails.total
                    }
                    onClick={() => setPage((p) => p + 1)}
                    aria-label="Trang sau"
                  >
                    <ChevronRight size={17} />
                  </button>
                </div>
              </div>
            </Card>
            <p className={styles.footnote}>
              {overview.revenueBasis} Tiền hàng thuần:{" "}
              {money(overview.tienHangThuan)}; ship:{" "}
              {money(overview.phiVanChuyen)}; phí thiết kế:{" "}
              {money(overview.phiThietKe)}.
            </p>
            <div className={styles.notice}>
              <span>HỦY & CHỜ HOÀN</span>{" "}
              {count(overview.cancellations.automatic)} đơn hủy tự động ·{" "}
              {count(overview.cancellations.customer)} đơn khách tự hủy (theo
              ngày hủy và bộ lọc). Có{" "}
              {count(overview.cancellations.refundPendingOrders)} đơn tạo trong
              kỳ có giao dịch chờ hoàn; các đơn này được loại khỏi giá trị đã
              thu và AOV.
            </div>
          </>
        )}
        <div className={styles.sectionTitle} id="operations">
          <span>03</span>
          <div>
            <h2>An toàn vận hành</h2>
            <p>
              Áp dụng khoảng ngày; số cảnh báo theo mức độ đã chọn. Giao
              dịch/hủy đơn được đếm độc lập với mức độ cảnh báo.
            </p>
          </div>
          <select
            aria-label="Mức độ cảnh báo"
            value={severity}
            onChange={(e) => setSeverity(e.target.value)}
          >
            <option value="">Mọi mức độ</option>
            {["LOW", "MEDIUM", "HIGH", "CRITICAL"].map((v) => (
              <option key={v}>{v}</option>
            ))}
          </select>
        </div>
        {safetyError && (
          <div className={styles.error} role="alert">
            {safetyError}
          </div>
        )}
        {!safety && !safetyError && (
          <div className={styles.loading}>Đang tải nhật ký an toàn…</div>
        )}
        {safety && (
          <>
            <div className={styles.safetyMetrics}>
              <Metric
                title="Cảnh báo chưa xử lý"
                value={count(safety.unresolved)}
                note="Theo mức độ đang chọn"
              />
              <Metric
                title="Lỗi chữ ký HMAC"
                value={count(safety.hmacFailures)}
                note="Số cảnh báo ghi nhận, không phải tỷ lệ"
              />
              <Metric
                title="Giao dịch thất bại"
                value={rate(safety.paymentFailureRate)}
                note={`${safety.failedPayments} / ${safety.finalizedPayments} lần đã có kết quả`}
              />
              <Metric
                title="Hủy đơn"
                value={count(
                  safety.cancellationTypes.automatic +
                    safety.cancellationTypes.customer,
                )}
                note={`${safety.cancellationTypes.automatic} tự động · ${safety.cancellationTypes.customer} khách tự hủy`}
              />
            </div>
            <p className={styles.footnote}>{safety.hmacRateNote}</p>
            <div className={styles.alertTypes}>
              {safety.thongKeCanhBao.map((a) => (
                <span key={a.name}>
                  {a.name}
                  <b>{a.value}</b>
                </span>
              ))}
            </div>
            <Card
              title="Nhật ký mới nhất"
              note="Tối đa 30 cảnh báo; đã loại nội dung chi tiết, IP và tham số nhạy cảm."
            >
              <div className={styles.tableScroll}>
                <table>
                  <thead>
                    <tr>
                      <th>Thời điểm</th>
                      <th>Loại cảnh báo</th>
                      <th>Mức độ</th>
                      <th>Đường dẫn</th>
                      <th>Xử lý</th>
                    </tr>
                  </thead>
                  <tbody>
                    {safety.danhSachLogMoiNhat.map((a) => (
                      <tr key={a.id}>
                        <td>{a.occurredAt.replace("T", " ")}</td>
                        <td>{a.type}</td>
                        <td>
                          <span className={styles.statusBadge}>
                            {a.severity}
                          </span>
                        </td>
                        <td>{a.endpoint ?? "—"}</td>
                        <td>{a.resolved ? "Đã xử lý" : "Chưa xử lý"}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {safety.danhSachLogMoiNhat.length === 0 && (
                  <p className={styles.empty}>Không có cảnh báo phù hợp.</p>
                )}
              </div>
            </Card>
          </>
        )}
        <footer className={styles.footer}>
          <span>QUÀ TẶNG VIỆT · BI DASHBOARD</span>
          <span>
            <ArrowDownLeft size={13} /> Chọn biểu đồ để khám phá · Dùng biểu
            tượng lưu để xuất PNG
          </span>
        </footer>
      </div>
    </section>
  );
}

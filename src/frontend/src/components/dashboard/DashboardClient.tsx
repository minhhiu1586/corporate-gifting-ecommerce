"use client";

import Link from "next/link";
import { useEffect, useMemo, useState, type ReactNode } from "react";
import {
  Activity,
  ArrowDownLeft,
  ArrowRight,
  BarChart3,
  ChevronLeft,
  ChevronRight,
  Package,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  SlidersHorizontal,
  TrendingUp,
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

function isoToday(): string {
  return new Intl.DateTimeFormat("sv-SE", {
    timeZone: "Asia/Ho_Chi_Minh",
  }).format(new Date());
}

function isoDaysAgo(days: number): string {
  const target = new Date();
  target.setDate(target.getDate() - days);
  return new Intl.DateTimeFormat("sv-SE", {
    timeZone: "Asia/Ho_Chi_Minh",
  }).format(target);
}

function buildInitialFilters(): DashboardFilters {
  const today = isoToday();
  return {
    from: "2026-01-01",
    to: today > "2026-12-31" ? today : "2026-12-31",
  };
}

const SEVERITY_LABELS: Record<string, string> = {
  LOW: "Thấp",
  MEDIUM: "Trung bình",
  HIGH: "Cao",
  CRITICAL: "Nghiêm trọng",
};

const errorText = (error: unknown) =>
  error instanceof Error
    ? error.message
    : "Không tải được dữ liệu. Vui lòng thử lại.";

type Primary = { overview: DashboardOverview; charts: DashboardCharts };
type Result<T> = { key: string; data?: T; error?: string };
type DashboardTab = "overview" | "products" | "marketing" | "security";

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
  const defaultRange = useMemo(() => buildInitialFilters(), []);
  const [draft, setDraft] = useState<DashboardFilters>(defaultRange);
  const [filters, setFilters] = useState<DashboardFilters>(defaultRange);
  const [activeTab, setActiveTab] = useState<DashboardTab>("overview");
  const [page, setPage] = useState(1);
  const [refresh, setRefresh] = useState(0);
  const [severity, setSeverity] = useState("");
  const [formError, setFormError] = useState("");
  const [lastUpdated, setLastUpdated] = useState("");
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
    if (isLoading || (role !== "ADMIN" && role !== "QUAN_TRI_VIEN")) return;
    let alive = true;
    void Promise.all([
      dashboardService.overview(filters),
      dashboardService.charts(filters, page),
    ])
      .then(([overview, charts]) => {
        if (alive) {
          setPrimary({ key: primaryKey, data: { overview, charts } });
          setLastUpdated(
            new Date().toLocaleTimeString("vi-VN", {
              hour: "2-digit",
              minute: "2-digit",
              second: "2-digit",
            })
          );
        }
      })
      .catch((error: unknown) => {
        if (alive) setPrimary({ key: primaryKey, error: errorText(error) });
      });
    return () => {
      alive = false;
    };
  }, [filters, page, refresh, userId, role, isLoading, primaryKey]);

  useEffect(() => {
    if (isLoading || (role !== "ADMIN" && role !== "QUAN_TRI_VIEN")) return;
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
    [data, filters.from, filters.to]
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

  const today = isoToday();
  const presets = [
    { label: "Toàn bộ (2026 – nay)", from: "2026-01-01", to: defaultRange.to },
    { label: "Hôm nay", from: today, to: today },
    { label: "7 ngày qua", from: isoDaysAgo(6), to: today },
    { label: "30 ngày qua", from: isoDaysAgo(29), to: today },
    { label: "Năm 2026", from: "2026-01-01", to: "2026-12-31" },
  ];

  if (isLoading)
    return (
      <section className={styles.gate} aria-busy="true">
        Đang kiểm tra phiên đăng nhập…
      </section>
    );
  if (role !== "ADMIN" && role !== "QUAN_TRI_VIEN")
    return (
      <section className={styles.gate}>
        <ShieldCheck size={40} />
        <h2>Báo cáo cửa hàng</h2>
        <p>
          {user
            ? "Tài khoản hiện tại không có quyền truy cập dữ liệu quản trị."
            : "Đăng nhập bằng tài khoản quản trị để xem báo cáo."}
        </p>
        <Link href={user ? "/" : "/login"}>
          {user ? "Về cửa hàng" : "Đăng nhập"} <ArrowRight size={16} />
        </Link>
      </section>
    );

  const overview = data?.overview;
  const charts = data?.charts;

  return (
    <section className={styles.shell} aria-label="Báo cáo kinh doanh">
      <div className={styles.main}>
        <div className={styles.intro}>
          <div>
            <h2>Báo cáo kinh doanh</h2>
            <p>
              Số liệu đồng bộ trực tiếp từ cơ sở dữ liệu theo bộ lọc đang chọn.
            </p>
          </div>
          <div className={styles.headerActions}>
            <span className={styles.liveBadge}>
              <span className={styles.liveDot} aria-hidden="true" />
              {lastUpdated
                ? `Cập nhật trực tiếp lúc ${lastUpdated}`
                : "Đang kết nối dữ liệu..."}
            </span>
            <button
              type="button"
              className={styles.refreshBtn}
              onClick={() => setRefresh((v) => v + 1)}
            >
              <RefreshCw size={14} />
              <span>Làm mới</span>
            </button>
          </div>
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
            <SlidersHorizontal size={16} /> Bộ lọc nhanh & chi tiết
          </div>
          <div className={styles.presetBar}>
            {presets.map((preset) => {
              const active =
                filters.from === preset.from && filters.to === preset.to;
              return (
                <button
                  key={preset.label}
                  type="button"
                  className={`${styles.presetBtn} ${active ? styles.presetBtnActive : ""}`}
                  onClick={() =>
                    apply({ ...filters, from: preset.from, to: preset.to })
                  }
                >
                  {preset.label}
                </button>
              );
            })}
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
            onClick={() => apply(defaultRange)}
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
          <Activity size={14} /> Từ {filters.from.split("-").reverse().join("/")}{" "}
          đến {filters.to.split("-").reverse().join("/")}
          {filters.utmSource && <span>Nguồn: {filters.utmSource}</span>}
          {filters.nhomCombo && (
            <span>
              {charts?.options.categories.find((c) => c.id === filters.nhomCombo)
                ?.name ?? "Danh mục đã chọn"}
            </span>
          )}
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
                title="Doanh thu đã thu"
                value={money(overview.doanhThu)}
                note={`${count(overview.soDon)} đơn đã thanh toán · gồm phí giao và thiết kế`}
              />
              <Metric
                title="Giá trị trung bình mỗi đơn"
                value={money(overview.aov)}
                note="Tính trên tổng số đơn đã thanh toán"
              />
              <Metric
                title="Tỷ lệ hoàn tất đơn"
                value={rate(overview.conversionRate)}
                note={`${count(overview.convertingSessions)} phiên mua thành công / ${count(overview.sessions)} phiên`}
              />
              <Metric
                title="Tỷ lệ bỏ giỏ hàng"
                value={rate(overview.cartAbandonRate)}
                note={`Tính trên ${count(overview.addToCartSessions)} phiên đã thêm giỏ`}
              />
            </section>

            <div className={styles.tabBar} role="tablist" aria-label="Nhóm báo cáo">
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === "overview"}
                className={`${styles.tabBtn} ${activeTab === "overview" ? styles.tabBtnActive : ""}`}
                onClick={() => setActiveTab("overview")}
              >
                <BarChart3 size={16} />
                <span>Tổng quan & Doanh thu</span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === "products"}
                className={`${styles.tabBtn} ${activeTab === "products" ? styles.tabBtnActive : ""}`}
                onClick={() => setActiveTab("products")}
              >
                <Package size={16} />
                <span>Sản phẩm & Gói Premium</span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === "marketing"}
                className={`${styles.tabBtn} ${activeTab === "marketing" ? styles.tabBtnActive : ""}`}
                onClick={() => setActiveTab("marketing")}
              >
                <TrendingUp size={16} />
                <span>Tiếp thị & Chuyển đổi</span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === "security"}
                className={`${styles.tabBtn} ${activeTab === "security" ? styles.tabBtnActive : ""}`}
                onClick={() => setActiveTab("security")}
              >
                <ShieldAlert size={16} />
                <span>
                  An toàn vận hành
                  {safety && safety.unresolved > 0 ? ` (${safety.unresolved})` : ""}
                </span>
              </button>
            </div>

            {charts.orderDetails.total === 0 && activeTab !== "security" && (
              <div className={styles.notice}>
                Chưa có đơn hàng phù hợp bộ lọc hiện tại. Các chỉ số không có dữ
                liệu sẽ hiển thị “—”.
              </div>
            )}

            {activeTab === "overview" && (
              <>
                <div className={styles.grid}>
                  <Card
                    title="Nhịp kinh doanh theo tháng"
                    note="Bấm vào cột tháng để lọc nhanh toàn bộ báo cáo."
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
                    note="Số hộp của các đơn đã thanh toán. Bấm vào cột để lọc danh mục."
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
                    title="Bản đồ điểm đến giao hàng"
                    note="Bấm vào điểm để lọc theo tỉnh/thành; có thể kéo và phóng to."
                  >
                    <DashboardChart
                      label="Bản đồ số đơn theo tỉnh thành giao hàng"
                      option={options.geo}
                      height={310}
                      onSelect={(s) => {
                        if (charts.geoOrders.some((g) => g.name === s.name))
                          apply({ ...filters, tinhThanh: s.name });
                      }}
                    />
                  </Card>
                  <Card
                    title="Độ lan tỏa mã QR lời chúc"
                    note="Tỷ lệ đơn có người nhận quét mã QR hợp lệ trên tổng đơn kích hoạt QR."
                  >
                    <DashboardChart
                      label="Đơn có và chưa có lượt quét QR hợp lệ"
                      option={options.qr}
                    />
                    <div className={styles.inlineStats}>
                      <span>
                        <b>{rate(overview.qrScanRate)}</b> đơn đã quét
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
                <div className={styles.notice}>
                  <span>CƠ CẤU THU & HỦY ĐƠN</span> Tiền hàng thuần:{" "}
                  {money(overview.tienHangThuan)} · Phí giao hàng:{" "}
                  {money(overview.phiVanChuyen)} · Phí thiết kế:{" "}
                  {money(overview.phiThietKe)} · Hủy đơn:{" "}
                  {count(overview.cancellations.automatic)} tự động,{" "}
                  {count(overview.cancellations.customer)} khách tự hủy (
                  {count(overview.cancellations.refundPendingOrders)} đơn chờ hoàn
                  tiền).
                </div>
              </>
            )}

            {activeTab === "products" && (
              <div className={styles.grid}>
                <Card
                  title="Hộp quà bán chạy & Thiết kế Premium"
                  note="Top 10 hộp quà có số lượng cao nhất và chi tiết doanh thu từng mã sản phẩm."
                  large
                >
                  <div className={styles.productPanel}>
                    <DashboardChart
                      label="Số hộp tiêu chuẩn và Premium theo sản phẩm"
                      option={options.products}
                      height={390}
                    />
                    <div className={styles.tableScroll}>
                      <table>
                        <thead>
                          <tr>
                            <th>Sản phẩm</th>
                            <th>Đơn</th>
                            <th>Giá trị</th>
                            <th>Phí Premium</th>
                            <th>Hộp Premium</th>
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
                          Chưa có sản phẩm bán ra phù hợp bộ lọc.
                        </p>
                      )}
                    </div>
                  </div>
                </Card>

                <Card
                  title="Gói thành viên Premium"
                  note="Tính theo ngày thanh toán gói 30 ngày, tách riêng khỏi doanh thu đơn hộp quà."
                >
                  <div className={styles.membership}>
                    <span>Tổng thu gói thành viên</span>
                    <strong>{money(overview.premium.paidValue)}</strong>
                    <p>
                      {count(overview.premium.paidTransactions)} giao dịch ·{" "}
                      {count(overview.premium.renewals)} lượt gia hạn
                    </p>
                    <div>
                      <b>{count(overview.premium.activeMembers)}</b> thành viên
                      đang còn hạn
                    </div>
                    <small>
                      Khoản thu này không cộng vào giá trị trung bình của đơn quà.
                    </small>
                  </div>
                </Card>
              </div>
            )}

            {activeTab === "marketing" && (
              <>
                <div className={styles.grid}>
                  <Card
                    title="Phễu chuyển đổi khách hàng"
                    note="Đếm số phiên duy nhất đi đúng trình tự từ lúc vào trang đến thanh toán thành công."
                  >
                    <DashboardChart
                      label="Phễu chuyển đổi theo phiên"
                      option={options.funnel}
                    />
                  </Card>
                  <Card
                    title="Nguồn tạo đơn hàng (UTM)"
                    note="Quy gán theo nguồn truy cập đầu phiên. Bấm vào cột để lọc theo nguồn."
                  >
                    <DashboardChart
                      label="Đơn thanh toán hợp lệ theo nguồn truy cập"
                      option={options.sources}
                      onSelect={(s) => apply({ ...filters, utmSource: s.name })}
                    />
                  </Card>
                  <Card
                    title="Hiệu quả từng chiến dịch"
                    note="Bấm vào tên nguồn để lọc toàn bộ bảng báo cáo theo kênh tương ứng."
                  >
                    <div className={styles.tableScroll}>
                      <table>
                        <thead>
                          <tr>
                            <th>Nguồn / Chiến dịch</th>
                            <th>Phiên</th>
                            <th>Đơn mua</th>
                            <th>Tỷ lệ chốt</th>
                            <th>Giá trị đơn</th>
                          </tr>
                        </thead>
                        <tbody>
                          {charts.attribution.map((a, i) => (
                            <tr key={`${a.source}-${a.campaign}-${i}`}>
                              <td>
                                <button
                                  type="button"
                                  className={styles.tableLink}
                                  onClick={() =>
                                    apply({ ...filters, utmSource: a.source })
                                  }
                                >
                                  {a.source}
                                </button>
                                <small>
                                  {a.medium ?? "—"} ·{" "}
                                  {a.campaign ?? "Chưa gắn chiến dịch"}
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
                          Chưa có sự kiện tiếp thị trong khoảng thời gian đã chọn.
                        </p>
                      )}
                    </div>
                  </Card>
                </div>

                <Card
                  title="Tra cứu chi tiết từng đơn hàng"
                  note="Xem danh sách hộp quà và điểm giao hàng của từng đơn khớp bộ lọc."
                >
                  <div className={styles.tableScroll}>
                    <table>
                      <thead>
                        <tr>
                          <th>Mã đơn</th>
                          <th>Trạng thái</th>
                          <th>Nguồn</th>
                          <th>Tổng giá trị</th>
                          <th>Chi tiết quà & Điểm đến</th>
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
                                {o.paid ? "Đã tính doanh thu" : "Chưa tính doanh thu"}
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
                        type="button"
                        disabled={page === 1}
                        onClick={() => setPage((p) => p - 1)}
                        aria-label="Trang trước"
                      >
                        <ChevronLeft size={17} />
                      </button>
                      <button
                        type="button"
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
              </>
            )}

            {activeTab === "security" && (
              <>
                <div className={styles.sectionTitle} style={{ marginTop: 4 }}>
                  <div>
                    <h2>Giám sát an toàn vận hành</h2>
                    <p>
                      Theo dõi cảnh báo bảo mật, lỗi thanh toán và các hành vi bất
                      thường theo khoảng thời gian đang chọn.
                    </p>
                  </div>
                  <select
                    aria-label="Mức độ cảnh báo"
                    value={severity}
                    onChange={(e) => setSeverity(e.target.value)}
                  >
                    <option value="">Mọi mức độ</option>
                    {Object.entries(SEVERITY_LABELS).map(([key, label]) => (
                      <option key={key} value={key}>
                        {label}
                      </option>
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
                        note="Theo mức độ đang lọc"
                      />
                      <Metric
                        title="Lỗi chữ ký thanh toán"
                        value={count(safety.hmacFailures)}
                        note="Số lần sai chữ ký HMAC-SHA256"
                      />
                      <Metric
                        title="Tỷ lệ thanh toán thất bại"
                        value={rate(safety.paymentFailureRate)}
                        note={`${safety.failedPayments} / ${safety.finalizedPayments} giao dịch đã có kết quả`}
                      />
                      <Metric
                        title="Tổng đơn hủy"
                        value={count(
                          safety.cancellationTypes.automatic +
                            safety.cancellationTypes.customer
                        )}
                        note={`${safety.cancellationTypes.automatic} tự động · ${safety.cancellationTypes.customer} khách tự hủy`}
                      />
                    </div>

                    {safety.thongKeCanhBao.length > 0 && (
                      <div className={styles.alertTypes}>
                        {safety.thongKeCanhBao.map((a) => (
                          <span key={a.name}>
                            {a.name}
                            <b>{a.value}</b>
                          </span>
                        ))}
                      </div>
                    )}

                    <Card
                      title="Nhật ký an toàn mới nhất"
                      note="Hiển thị tối đa 30 cảnh báo gần nhất; đã ẩn IP và dữ liệu nhạy cảm."
                    >
                      <div className={styles.tableScroll}>
                        <table>
                          <thead>
                            <tr>
                              <th>Thời điểm</th>
                              <th>Loại cảnh báo</th>
                              <th>Mức độ</th>
                              <th>Đường dẫn</th>
                              <th>Trạng thái</th>
                            </tr>
                          </thead>
                          <tbody>
                            {safety.danhSachLogMoiNhat.map((a) => (
                              <tr key={a.id}>
                                <td>{a.occurredAt.replace("T", " ")}</td>
                                <td>{a.type}</td>
                                <td>
                                  <span className={styles.statusBadge}>
                                    {SEVERITY_LABELS[a.severity] ?? a.severity}
                                  </span>
                                </td>
                                <td>{a.endpoint ?? "—"}</td>
                                <td>{a.resolved ? "Đã xử lý" : "Chưa xử lý"}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                        {safety.danhSachLogMoiNhat.length === 0 && (
                          <p className={styles.empty}>
                            Không có cảnh báo nào trong khoảng thời gian này.
                          </p>
                        )}
                      </div>
                    </Card>
                  </>
                )}
              </>
            )}
          </>
        )}

        <footer className={styles.footer}>
          <span>QUÀ TẶNG VIỆT · BÁO CÁO QUẢN TRỊ</span>
          <span>
            <ArrowDownLeft size={13} /> Bấm vào biểu đồ để lọc chéo · Dùng biểu
            tượng lưu góc phải để tải ảnh PNG
          </span>
        </footer>
      </div>
    </section>
  );
}

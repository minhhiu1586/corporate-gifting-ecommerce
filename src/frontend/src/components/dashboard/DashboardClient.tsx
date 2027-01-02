"use client";

import Link from "next/link";
import { useEffect, useMemo, useState, type ReactNode } from "react";
import {
  ArrowRight,
  BarChart3,
  Calendar,
  ChevronLeft,
  ChevronRight,
  CreditCard,
  Filter,
  Package,
  QrCode,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  ShoppingBag,
  TrendingUp,
  Wallet,
  X,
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
  alertTypeLabels,
  chartOptions,
  count,
  money,
  rate,
  securityChartOption,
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

function formatViDate(iso: string): string {
  const parts = iso.split("-");
  return parts.length === 3 ? `${parts[2]}/${parts[1]}/${parts[0]}` : iso;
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

const PRODUCTS_PER_PAGE = 8;

const errorText = (error: unknown) =>
  error instanceof Error
    ? error.message
    : "Không tải được dữ liệu. Vui lòng thử lại.";

type Primary = { overview: DashboardOverview; charts: DashboardCharts };
type Result<T> = { key: string; data?: T; error?: string };
type DashboardTab = "overview" | "products" | "marketing" | "security";
type KpiTone = "rose" | "blue" | "green" | "amber" | "slate";

function Card({
  title,
  note,
  right,
  span = "span12",
  children,
}: {
  title: string;
  note?: string;
  right?: ReactNode;
  span?: "span12" | "span8" | "span7" | "span6" | "span5" | "span4";
  children: ReactNode;
}) {
  return (
    <section className={`${styles.card} ${styles[span]}`}>
      <div className={styles.cardHeader}>
        <div>
          <h3>{title}</h3>
          {note && <p>{note}</p>}
        </div>
        {right}
      </div>
      {children}
    </section>
  );
}

function KpiCard({
  title,
  value,
  sub,
  tone,
  icon,
}: {
  title: string;
  value: string;
  sub: string;
  tone: KpiTone;
  icon: ReactNode;
}) {
  const cardToneClass = {
    rose: styles.kpiRose,
    blue: styles.kpiBlue,
    green: styles.kpiGreen,
    amber: styles.kpiAmber,
    slate: styles.kpiSlate,
  }[tone];

  const iconToneClass = {
    rose: styles.iconRose,
    blue: styles.iconBlue,
    green: styles.iconGreen,
    amber: styles.iconAmber,
    slate: styles.iconSlate,
  }[tone];

  return (
    <article className={`${styles.kpiCard} ${cardToneClass}`}>
      <div className={styles.kpiText}>
        <span className={styles.kpiLabel}>{title}</span>
        <strong className={styles.kpiValue}>{value}</strong>
        <span className={styles.kpiSub}>{sub}</span>
      </div>
      <div className={`${styles.kpiIcon} ${iconToneClass}`} aria-hidden="true">
        {icon}
      </div>
    </article>
  );
}

function severityBadgeClass(sev: string): string {
  if (sev === "CRITICAL" || sev === "HIGH") return styles.badgeRed;
  if (sev === "MEDIUM") return styles.badgeAmber;
  return styles.badgeSlate;
}

export function DashboardClient({ refreshKey }: { refreshKey: number }) {
  const { user, isLoading } = useAuth();
  const defaultRange = useMemo(() => buildInitialFilters(), []);
  const [draft, setDraft] = useState<DashboardFilters>(defaultRange);
  const [filters, setFilters] = useState<DashboardFilters>(defaultRange);
  const [showFilters, setShowFilters] = useState(false);
  const [activeTab, setActiveTab] = useState<DashboardTab>("overview");
  const [page, setPage] = useState(1);
  const [productPage, setProductPage] = useState(1);
  const [productSearch, setProductSearch] = useState("");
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

  const safetyChart = useMemo(
    () =>
      safety
        ? securityChartOption(safety, `QTV-${filters.from}-${filters.to}`)
        : null,
    [safety, filters.from, filters.to]
  );

  const filteredProducts = useMemo(() => {
    const list = data?.charts.productBreakdown ?? [];
    const q = productSearch.trim().toLowerCase();
    if (!q) return list;
    return list.filter(
      (p) =>
        p.name.toLowerCase().includes(q) || String(p.maHopQua).includes(q)
    );
  }, [data, productSearch]);

  const productTotalPages = Math.max(
    1,
    Math.ceil(filteredProducts.length / PRODUCTS_PER_PAGE)
  );
  const safeProductPage = Math.min(productPage, productTotalPages);
  const visibleProducts = filteredProducts.slice(
    (safeProductPage - 1) * PRODUCTS_PER_PAGE,
    safeProductPage * PRODUCTS_PER_PAGE
  );

  const topProvinces = useMemo(() => {
    const list = data?.charts.geoOrders ?? [];
    return [...list].sort((a, b) => b.orders - a.orders).slice(0, 6);
  }, [data]);
  const maxProvinceOrders = Math.max(1, topProvinces[0]?.orders ?? 1);

  const apply = (next: DashboardFilters) => {
    setFilters(next);
    setDraft(next);
    setPage(1);
    setProductPage(1);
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
    { label: "Toàn kỳ", from: "2026-01-01", to: defaultRange.to },
    { label: "Hôm nay", from: today, to: today },
    { label: "7 ngày", from: isoDaysAgo(6), to: today },
    { label: "30 ngày", from: isoDaysAgo(29), to: today },
    { label: "Năm 2026", from: "2026-01-01", to: "2026-12-31" },
  ];

  const activeExtraFilterCount = [
    filters.utmSource,
    filters.nhomCombo,
    filters.tinhThanh,
  ].filter(Boolean).length;

  if (isLoading) {
    return (
      <section className={styles.gate} aria-busy="true">
        Đang tải phiên làm việc…
      </section>
    );
  }

  if (role !== "ADMIN" && role !== "QUAN_TRI_VIEN") {
    return (
      <section className={styles.gate}>
        <ShieldCheck size={38} />
        <h2>Thống kê kinh doanh</h2>
        <p>
          {user
            ? "Tài khoản này không có quyền xem dữ liệu quản trị."
            : "Vui lòng đăng nhập bằng tài khoản quản trị."}
        </p>
        <Link href={user ? "/" : "/login"}>
          {user ? "Về cửa hàng" : "Đăng nhập"} <ArrowRight size={15} />
        </Link>
      </section>
    );
  }

  const overview = data?.overview;
  const charts = data?.charts;

  return (
    <section className={styles.shell} aria-label="Thống kê kinh doanh">
      <div className={styles.main}>
        <header className={styles.topBar}>
          <div className={styles.topTitle}>
            <h2>Thống kê kinh doanh</h2>
            <p>
              Doanh thu, đơn hàng, kênh tiếp thị và an toàn vận hành
              {lastUpdated ? ` · Cập nhật lúc ${lastUpdated}` : ""}
            </p>
          </div>

          <div className={styles.topControls}>
            <span className={styles.rangeBadge}>
              <Calendar size={14} />
              {formatViDate(filters.from)} – {formatViDate(filters.to)}
            </span>
            <button
              type="button"
              className={`${styles.toolbarBtn} ${
                showFilters || activeExtraFilterCount > 0
                  ? styles.toolbarBtnActive
                  : ""
              }`}
              onClick={() => setShowFilters((v) => !v)}
            >
              <Filter size={14} />
              <span>
                Bộ lọc
                {activeExtraFilterCount > 0
                  ? ` (${activeExtraFilterCount})`
                  : ""}
              </span>
            </button>
            <button
              type="button"
              className={styles.primaryBtn}
              onClick={() => setRefresh((v) => v + 1)}
            >
              <RefreshCw size={14} />
              <span>Làm mới</span>
            </button>
          </div>
        </header>

        <div className={styles.quickRow}>
          <div className={styles.presetGroup}>
            {presets.map((preset) => {
              const active =
                filters.from === preset.from && filters.to === preset.to;
              return (
                <button
                  key={preset.label}
                  type="button"
                  className={`${styles.presetBtn} ${
                    active ? styles.presetBtnActive : ""
                  }`}
                  onClick={() =>
                    apply({ ...filters, from: preset.from, to: preset.to })
                  }
                >
                  {preset.label}
                </button>
              );
            })}
          </div>

          {activeExtraFilterCount > 0 && (
            <div className={styles.activeChips}>
              {filters.utmSource && (
                <span className={styles.chip}>
                  Nguồn: {filters.utmSource}
                  <button
                    type="button"
                    aria-label="Bỏ lọc nguồn"
                    onClick={() => apply({ ...filters, utmSource: undefined })}
                  >
                    <X size={12} />
                  </button>
                </span>
              )}
              {filters.nhomCombo && (
                <span className={styles.chip}>
                  {charts?.options.categories.find(
                    (c) => c.id === filters.nhomCombo
                  )?.name ?? "Danh mục"}
                  <button
                    type="button"
                    aria-label="Bỏ lọc danh mục"
                    onClick={() => apply({ ...filters, nhomCombo: undefined })}
                  >
                    <X size={12} />
                  </button>
                </span>
              )}
              {filters.tinhThanh && (
                <span className={styles.chip}>
                  {filters.tinhThanh}
                  <button
                    type="button"
                    aria-label="Bỏ lọc tỉnh thành"
                    onClick={() => apply({ ...filters, tinhThanh: undefined })}
                  >
                    <X size={12} />
                  </button>
                </span>
              )}
            </div>
          )}
        </div>

        {showFilters && (
          <form
            className={styles.filterDrawer}
            onSubmit={(e) => {
              e.preventDefault();
              if (!draft.from || !draft.to || draft.to < draft.from) {
                setFormError("Ngày kết thúc phải lớn hơn hoặc bằng ngày bắt đầu.");
                return;
              }
              apply(draft);
            }}
          >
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
                <option value="">Tất cả tỉnh thành</option>
                {charts?.options.provinces.map((p) => (
                  <option key={p}>{p}</option>
                ))}
              </select>
            </label>
            <div className={styles.filterActions}>
              <button className={styles.primaryBtn} type="submit">
                Áp dụng
              </button>
              <button
                type="button"
                className={styles.toolbarBtn}
                onClick={() => apply(defaultRange)}
              >
                Đặt lại
              </button>
            </div>
            {formError && (
              <p className={styles.formError} role="alert">
                {formError}
              </p>
            )}
          </form>
        )}

        {error && (
          <div className={styles.error} role="alert">
            <strong>Không tải được số liệu</strong>
            <p>{error}</p>
            <button type="button" onClick={() => setRefresh((v) => v + 1)}>
              Thử lại
            </button>
          </div>
        )}

        {!data && !error && (
          <div className={styles.loading} aria-live="polite" aria-busy="true">
            Đang tổng hợp dữ liệu…
          </div>
        )}

        {overview && charts && options && (
          <>
            <section className={styles.kpiStrip} aria-label="Chỉ số chính">
              <KpiCard
                title="Doanh thu"
                value={money(overview.doanhThu)}
                sub={`Tiền hàng ${money(overview.tienHangThuan)}`}
                tone="rose"
                icon={<Wallet size={18} />}
              />
              <KpiCard
                title="Đơn đã thanh toán"
                value={`${count(overview.soDon)} đơn`}
                sub={`Tổng tạo ${count(charts.orderDetails.total)} đơn`}
                tone="blue"
                icon={<ShoppingBag size={18} />}
              />
              <KpiCard
                title="Giá trị TB / đơn"
                value={money(overview.aov)}
                sub={`Phí ship ${money(overview.phiVanChuyen)}`}
                tone="green"
                icon={<CreditCard size={18} />}
              />
              <KpiCard
                title="Tỷ lệ quét mã QR"
                value={rate(overview.qrScanRate)}
                sub={`${count(charts.qrReach.validScans)} lượt quét hợp lệ`}
                tone="amber"
                icon={<QrCode size={18} />}
              />
              <KpiCard
                title="Phiên truy cập"
                value={count(overview.sessions)}
                sub={`Chốt đơn ${rate(overview.conversionRate)}`}
                tone="slate"
                icon={<TrendingUp size={18} />}
              />
            </section>

            <div className={styles.tabBar} role="tablist" aria-label="Chế độ xem">
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === "overview"}
                className={`${styles.tabBtn} ${
                  activeTab === "overview" ? styles.tabBtnActive : ""
                }`}
                onClick={() => setActiveTab("overview")}
              >
                <BarChart3 size={15} />
                <span>Tổng quan</span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === "products"}
                className={`${styles.tabBtn} ${
                  activeTab === "products" ? styles.tabBtnActive : ""
                }`}
                onClick={() => setActiveTab("products")}
              >
                <Package size={15} />
                <span>Hộp quà & Premium</span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === "marketing"}
                className={`${styles.tabBtn} ${
                  activeTab === "marketing" ? styles.tabBtnActive : ""
                }`}
                onClick={() => setActiveTab("marketing")}
              >
                <TrendingUp size={15} />
                <span>Tiếp thị & Đơn hàng</span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === "security"}
                className={`${styles.tabBtn} ${
                  activeTab === "security" ? styles.tabBtnActive : ""
                }`}
                onClick={() => setActiveTab("security")}
              >
                <ShieldAlert size={15} />
                <span>An toàn vận hành</span>
                {safety && safety.unresolved > 0 && (
                  <span className={styles.tabCount}>{safety.unresolved}</span>
                )}
              </button>
            </div>

            {activeTab === "overview" && (
              <>
                <div className={styles.grid12}>
                  <Card
                    title="Doanh thu và đơn hàng theo tháng"
                    note="Bấm vào cột tháng để lọc nhanh dữ liệu tháng đó."
                    span="span8"
                  >
                    <DashboardChart
                      label="Doanh thu và số đơn theo tháng"
                      option={options.seasonal}
                      height={310}
                      onSelect={(s) => selectMonth(s.name)}
                    />
                  </Card>

                  <Card
                    title="Trạng thái đơn hàng"
                    note="Tỷ lệ tất cả đơn tạo trong kỳ."
                    span="span4"
                  >
                    <DashboardChart
                      label="Trạng thái đơn hàng"
                      option={options.states}
                      height={310}
                    />
                  </Card>

                  <Card
                    title="Phân bố giao hàng theo tỉnh thành"
                    note="Kéo hoặc cuộn để phóng to; bấm vào điểm hoặc tên tỉnh để lọc."
                    span="span8"
                  >
                    <div className={styles.geoSplit}>
                      <DashboardChart
                        label="Bản đồ phân bố đơn hàng Việt Nam"
                        option={options.geo}
                        height={340}
                        onSelect={(s) => {
                          if (charts.geoOrders.some((g) => g.name === s.name)) {
                            apply({ ...filters, tinhThanh: s.name });
                          }
                        }}
                      />
                      <div className={styles.geoRank}>
                        <div className={styles.geoRankTitle}>
                          Top điểm giao hàng
                        </div>
                        {topProvinces.map((prov) => {
                          const widthPct = Math.round(
                            (prov.orders / maxProvinceOrders) * 100
                          );
                          return (
                            <button
                              key={prov.name}
                              type="button"
                              className={styles.geoRow}
                              onClick={() =>
                                apply({ ...filters, tinhThanh: prov.name })
                              }
                            >
                              <div className={styles.geoRowTop}>
                                <strong>{prov.name}</strong>
                                <span>
                                  {count(prov.orders)} đơn · {count(prov.boxes)}{" "}
                                  hộp
                                </span>
                              </div>
                              <div className={styles.geoBarTrack}>
                                <div
                                  className={styles.geoBarFill}
                                  style={{ width: `${widthPct}%` }}
                                />
                              </div>
                            </button>
                          );
                        })}
                        {topProvinces.length === 0 && (
                          <p className={styles.empty}>Chưa có dữ liệu giao hàng.</p>
                        )}
                      </div>
                    </div>
                  </Card>

                  <Card
                    title="Lượt quét mã QR thiệp chúc"
                    note="Đơn có người nhận mở thiệp QR hợp lệ."
                    span="span4"
                  >
                    <DashboardChart
                      label="Tỷ lệ quét mã QR"
                      option={options.qr}
                      height={240}
                    />
                    <div className={styles.inlineStats}>
                      <div>
                        <b>{count(charts.qrReach.activeOrders)}</b>
                        <span>Đơn có QR</span>
                      </div>
                      <div>
                        <b>{count(charts.qrReach.validScans)}</b>
                        <span>Lượt hợp lệ</span>
                      </div>
                      <div>
                        <b>{count(charts.qrReach.suspiciousScans)}</b>
                        <span>Nghi spam</span>
                      </div>
                    </div>
                  </Card>

                  <Card
                    title="Số hộp bán ra theo danh mục"
                    note="Bấm vào cột danh mục để lọc toàn bộ bảng."
                    span="span12"
                  >
                    <DashboardChart
                      label="Số hộp theo danh mục quà"
                      option={options.combo}
                      height={260}
                      onSelect={(s) => {
                        const c = charts.comboBreakdown[s.dataIndex];
                        if (c) apply({ ...filters, nhomCombo: c.maDanhMuc });
                      }}
                    />
                  </Card>
                </div>

                <div className={styles.summaryStrip}>
                  <div className={styles.summaryItem}>
                    <span>Tiền hàng thuần</span>
                    <strong>{money(overview.tienHangThuan)}</strong>
                  </div>
                  <div className={styles.summaryItem}>
                    <span>Phí vận chuyển</span>
                    <strong>{money(overview.phiVanChuyen)}</strong>
                  </div>
                  <div className={styles.summaryItem}>
                    <span>Phí thiết kế thiệp</span>
                    <strong>{money(overview.phiThietKe)}</strong>
                  </div>
                  <div className={styles.summaryItem}>
                    <span>Đơn hủy (tự động / khách)</span>
                    <strong>
                      {count(overview.cancellations.automatic)} /{" "}
                      {count(overview.cancellations.customer)}
                    </strong>
                  </div>
                </div>
              </>
            )}

            {activeTab === "products" && (
              <div className={styles.grid12}>
                <Card
                  title="Top 8 hộp quà bán chạy"
                  note="So sánh số hộp tiêu chuẩn và hộp có thiết kế thiệp Premium."
                  span="span8"
                >
                  <DashboardChart
                    label="Top hộp quà bán chạy"
                    option={options.products}
                    height={330}
                  />
                </Card>

                <Card
                  title="Gói thành viên Premium"
                  note="Doanh thu gói 30 ngày, tách riêng khỏi đơn hộp quà."
                  span="span4"
                >
                  <div className={styles.membershipBox}>
                    <div className={styles.membershipHero}>
                      <span>Tổng thu gói Premium</span>
                      <strong>{money(overview.premium.paidValue)}</strong>
                      <p>
                        {count(overview.premium.paidTransactions)} giao dịch đã
                        thanh toán
                      </p>
                    </div>
                    <div className={styles.membershipGrid}>
                      <div className={styles.membershipStat}>
                        <b>{count(overview.premium.activeMembers)}</b>
                        <span>Đang còn hạn</span>
                      </div>
                      <div className={styles.membershipStat}>
                        <b>{count(overview.premium.renewals)}</b>
                        <span>Lượt gia hạn</span>
                      </div>
                    </div>
                  </div>
                </Card>

                <Card
                  title="Chi tiết doanh thu từng hộp quà"
                  note={`Hiển thị ${visibleProducts.length} / ${count(filteredProducts.length)} hộp quà.`}
                  span="span12"
                  right={
                    <div className={styles.tableTools}>
                      <input
                        type="search"
                        className={styles.searchInput}
                        placeholder="Tìm theo tên hoặc mã hộp…"
                        value={productSearch}
                        onChange={(e) => {
                          setProductSearch(e.target.value);
                          setProductPage(1);
                        }}
                      />
                    </div>
                  }
                >
                  <div className={styles.tableWrap}>
                    <table className={styles.table}>
                      <thead>
                        <tr>
                          <th>Hộp quà</th>
                          <th className={styles.numCell}>Số đơn</th>
                          <th className={styles.numCell}>Số hộp</th>
                          <th className={styles.numCell}>Doanh thu hàng</th>
                          <th className={styles.numCell}>Phí Premium</th>
                          <th className={styles.numCell}>Hộp Premium</th>
                          <th className={styles.numCell}>Tỷ lệ chọn</th>
                        </tr>
                      </thead>
                      <tbody>
                        {visibleProducts.map((p) => (
                          <tr key={p.maHopQua}>
                            <td>
                              <strong>{p.name}</strong>
                              <small>Mã #{p.maHopQua}</small>
                            </td>
                            <td className={styles.numCell}>{count(p.orders)}</td>
                            <td className={styles.numCell}>{count(p.boxes)}</td>
                            <td className={styles.numCell}>
                              {money(p.lineValue)}
                            </td>
                            <td className={styles.numCell}>
                              {money(p.designFees)}
                            </td>
                            <td className={styles.numCell}>
                              {count(p.premiumBoxes)} / {count(p.boxes)}
                            </td>
                            <td className={styles.numCell}>
                              <span className={`${styles.badge} ${styles.badgeBlue}`}>
                                {rate(p.premiumSelectionRate)}
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                    {visibleProducts.length === 0 && (
                      <p className={styles.empty}>
                        Không tìm thấy hộp quà phù hợp.
                      </p>
                    )}
                  </div>

                  <div className={styles.pagination}>
                    <span>
                      Trang {safeProductPage} / {productTotalPages} ·{" "}
                      {count(filteredProducts.length)} sản phẩm
                    </span>
                    <div className={styles.pageBtns}>
                      <button
                        type="button"
                        disabled={safeProductPage <= 1}
                        onClick={() => setProductPage((p) => Math.max(1, p - 1))}
                        aria-label="Trang trước"
                      >
                        <ChevronLeft size={16} />
                      </button>
                      <button
                        type="button"
                        disabled={safeProductPage >= productTotalPages}
                        onClick={() =>
                          setProductPage((p) =>
                            Math.min(productTotalPages, p + 1)
                          )
                        }
                        aria-label="Trang sau"
                      >
                        <ChevronRight size={16} />
                      </button>
                    </div>
                  </div>
                </Card>
              </div>
            )}

            {activeTab === "marketing" && (
              <div className={styles.grid12}>
                <Card
                  title="Phễu chuyển đổi mua hàng"
                  note="Số phiên đi qua từng bước từ xem trang đến thanh toán."
                  span="span6"
                >
                  <DashboardChart
                    label="Phễu chuyển đổi theo phiên"
                    option={options.funnel}
                    height={300}
                  />
                </Card>

                <Card
                  title="Đơn hàng theo nguồn truy cập (UTM)"
                  note="Bấm vào cột nguồn để lọc toàn bộ số liệu theo kênh đó."
                  span="span6"
                >
                  <DashboardChart
                    label="Đơn hàng theo nguồn truy cập"
                    option={options.sources}
                    height={300}
                    onSelect={(s) => apply({ ...filters, utmSource: s.name })}
                  />
                </Card>

                <Card
                  title="Hiệu quả từng chiến dịch"
                  note="Bấm vào tên nguồn để lọc nhanh."
                  span="span12"
                >
                  <div className={styles.tableWrap}>
                    <table className={styles.table}>
                      <thead>
                        <tr>
                          <th>Nguồn / Chiến dịch</th>
                          <th className={styles.numCell}>Phiên</th>
                          <th className={styles.numCell}>Đơn mua</th>
                          <th className={styles.numCell}>Tỷ lệ chốt</th>
                          <th className={styles.numCell}>Giá trị đơn</th>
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
                                {a.medium ?? "Trực tiếp"} ·{" "}
                                {a.campaign ?? "Không gắn chiến dịch"}
                              </small>
                            </td>
                            <td className={styles.numCell}>
                              {count(a.sessions)}
                            </td>
                            <td className={styles.numCell}>{count(a.orders)}</td>
                            <td className={styles.numCell}>
                              {rate(a.conversionRate)}
                            </td>
                            <td className={styles.numCell}>
                              {money(a.paymentValue)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                    {charts.attribution.length === 0 && (
                      <p className={styles.empty}>
                        Chưa có dữ liệu chiến dịch trong khoảng thời gian này.
                      </p>
                    )}
                  </div>
                </Card>

                <Card
                  title="Danh sách đơn hàng trong kỳ"
                  note="Bấm xem dòng quà để mở chi tiết sản phẩm và địa điểm giao."
                  span="span12"
                >
                  <div className={styles.tableWrap}>
                    <table className={styles.table}>
                      <thead>
                        <tr>
                          <th>Mã đơn</th>
                          <th>Trạng thái</th>
                          <th>Nguồn</th>
                          <th className={styles.numCell}>Tổng tiền</th>
                          <th>Chi tiết hộp quà & Điểm giao</th>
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
                                className={`${styles.badge} ${
                                  o.paid ? styles.badgeGreen : styles.badgeSlate
                                }`}
                              >
                                {statusLabels[o.status] ?? o.status}
                              </span>
                            </td>
                            <td>{o.source}</td>
                            <td className={styles.numCell}>
                              <strong>{money(o.total)}</strong>
                            </td>
                            <td>
                              <details className={styles.detailsBox}>
                                <summary>
                                  Xem {o.lines.length} dòng quà
                                </summary>
                                {o.lines.map((l, i) => (
                                  <p key={i}>
                                    {l.product} × {l.quantity} ·{" "}
                                    {money(l.amount)}
                                  </p>
                                ))}
                                <small>
                                  Giao tại:{" "}
                                  {o.provinces.join(", ") || "Chưa cập nhật"}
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
                      {count(charts.orderDetails.total)} đơn · Trang {page}
                    </span>
                    <div className={styles.pageBtns}>
                      <button
                        type="button"
                        disabled={page === 1}
                        onClick={() => setPage((p) => p - 1)}
                        aria-label="Trang trước"
                      >
                        <ChevronLeft size={16} />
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
                        <ChevronRight size={16} />
                      </button>
                    </div>
                  </div>
                </Card>
              </div>
            )}

            {activeTab === "security" && (
              <>
                {safetyError && (
                  <div className={styles.error} role="alert">
                    {safetyError}
                  </div>
                )}
                {!safety && !safetyError && (
                  <div className={styles.loading}>Đang tải dữ liệu an toàn…</div>
                )}
                {safety && (
                  <>
                    <div className={styles.securityKpis}>
                      <KpiCard
                        title="Cảnh báo chưa xử lý"
                        value={count(safety.unresolved)}
                        sub="Theo mức độ đang chọn"
                        tone="amber"
                        icon={<ShieldAlert size={18} />}
                      />
                      <KpiCard
                        title="Sai chữ ký thanh toán"
                        value={count(safety.hmacFailures)}
                        sub="Webhook HMAC-SHA256"
                        tone="rose"
                        icon={<ShieldCheck size={18} />}
                      />
                      <KpiCard
                        title="Thanh toán thất bại"
                        value={rate(safety.paymentFailureRate)}
                        sub={`${safety.failedPayments} / ${safety.finalizedPayments} giao dịch`}
                        tone="blue"
                        icon={<CreditCard size={18} />}
                      />
                      <KpiCard
                        title="Đơn bị hủy"
                        value={count(
                          safety.cancellationTypes.automatic +
                            safety.cancellationTypes.customer
                        )}
                        sub={`${safety.cancellationTypes.automatic} tự động · ${safety.cancellationTypes.customer} khách hủy`}
                        tone="slate"
                        icon={<ShoppingBag size={18} />}
                      />
                    </div>

                    <div className={styles.grid12}>
                      {safety.thongKeCanhBao.length > 0 && safetyChart && (
                        <Card
                          title="Phân loại cảnh báo an toàn"
                          note="Thống kê số lượng cảnh báo theo từng nhóm sự kiện."
                          span="span12"
                        >
                          <DashboardChart
                            label="Biểu đồ phân loại cảnh báo an toàn"
                            option={safetyChart}
                            height={Math.max(
                              200,
                              safety.thongKeCanhBao.length * 48 + 60
                            )}
                          />
                        </Card>
                      )}

                      <Card
                        title="Nhật ký sự kiện an toàn"
                        note="30 bản ghi gần nhất, đã ẩn địa chỉ IP và dữ liệu nhạy cảm."
                        span="span12"
                        right={
                          <select
                            className={styles.inlineSelect}
                            style={{ width: 160 }}
                            aria-label="Lọc mức độ cảnh báo"
                            value={severity}
                            onChange={(e) => setSeverity(e.target.value)}
                          >
                            <option value="">Tất cả mức độ</option>
                            {Object.entries(SEVERITY_LABELS).map(
                              ([key, label]) => (
                                <option key={key} value={key}>
                                  {label}
                                </option>
                              )
                            )}
                          </select>
                        }
                      >
                        <div className={styles.tableWrap}>
                          <table className={styles.table}>
                            <thead>
                              <tr>
                                <th>Thời điểm</th>
                                <th>Loại sự kiện</th>
                                <th>Mức độ</th>
                                <th>Đường dẫn</th>
                                <th>Trạng thái</th>
                              </tr>
                            </thead>
                            <tbody>
                              {safety.danhSachLogMoiNhat.map((a) => (
                                <tr key={a.id}>
                                  <td>
                                    {a.occurredAt.replace("T", " ").slice(0, 19)}
                                  </td>
                                  <td>
                                    <strong>
                                      {alertTypeLabels[a.type] ?? a.type}
                                    </strong>
                                  </td>
                                  <td>
                                    <span
                                      className={`${styles.badge} ${severityBadgeClass(a.severity)}`}
                                    >
                                      {SEVERITY_LABELS[a.severity] ?? a.severity}
                                    </span>
                                  </td>
                                  <td>{a.endpoint ?? "—"}</td>
                                  <td>
                                    <span
                                      className={`${styles.badge} ${
                                        a.resolved
                                          ? styles.badgeGreen
                                          : styles.badgeAmber
                                      }`}
                                    >
                                      {a.resolved ? "Đã xử lý" : "Chưa xử lý"}
                                    </span>
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                          {safety.danhSachLogMoiNhat.length === 0 && (
                            <p className={styles.empty}>
                              Không ghi nhận cảnh báo nào trong khoảng thời gian
                              này.
                            </p>
                          )}
                        </div>
                      </Card>
                    </div>
                  </>
                )}
              </>
            )}
          </>
        )}

        <footer className={styles.footer}>
          <span>Quà Tặng Việt · Trang thống kê quản trị</span>
          <span>
            Bấm trực tiếp vào biểu đồ để lọc chéo · Nhấn nút tải ở góc phải biểu
            đồ để lưu ảnh PNG
          </span>
        </footer>
      </div>
    </section>
  );
}

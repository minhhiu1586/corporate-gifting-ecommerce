"use client";

import { useCallback, useEffect, useState } from "react";
import {
  AlertCircle,
  AlertTriangle,
  ArrowRight,
  Bell,
  CheckCircle2,
  CreditCard,
  Gift,
  Loader2,
  Mail,
  MessageSquare,
  Package,
  RefreshCw,
  ShoppingBag,
  Sparkles,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { getFriendlyErrorMessage } from "@/lib/api-client";
import { formatVnd } from "@/lib/catalog-utils";
import { formatIsoDateTimeVi } from "@/lib/checkout-utils";
import { getOrderStatusMeta, type OrderStatusKey } from "@/lib/order-status";
import { cn } from "@/lib/utils";
import {
  getAdminCampaigns,
  getAdminOrders,
  getAdminReviews,
  runAdminReminders,
} from "@/services/admin-service";
import { catalogService } from "@/services/catalog-service";
import type {
  AdminOrderSummaryResponse,
  ReminderRunResponse,
} from "@/types/admin";

export type OverviewTargetTab =
  | "overview"
  | "orders"
  | "reviews"
  | "campaigns"
  | "products"
  | "vouchers";

interface AdminOverviewTabProps {
  refreshKey: number;
  onOpenOrdersWithStatus: (status: "all" | OrderStatusKey) => void;
  onNavigateTab: (tab: OverviewTargetTab) => void;
}

interface KpiMetric {
  value: number | null;
  error: string | null;
}

interface OverviewSnapshot {
  totalOrders: KpiMetric;
  paidOrders: KpiMetric;
  refundPendingOrders: KpiMetric;
  totalCampaigns: KpiMetric;
  totalReviews: KpiMetric;
  totalProducts: KpiMetric;
  recentOrders: AdminOrderSummaryResponse[];
  recentOrdersError: string | null;
}

const INITIAL_METRIC: KpiMetric = { value: null, error: null };

const INITIAL_SNAPSHOT: OverviewSnapshot = {
  totalOrders: INITIAL_METRIC,
  paidOrders: INITIAL_METRIC,
  refundPendingOrders: INITIAL_METRIC,
  totalCampaigns: INITIAL_METRIC,
  totalReviews: INITIAL_METRIC,
  totalProducts: INITIAL_METRIC,
  recentOrders: [],
  recentOrdersError: null,
};

const NUMBER_FORMATTER = new Intl.NumberFormat("vi-VN");

function formatMetricValue(value: number | null): string {
  if (value === null || !Number.isFinite(value)) {
    return "—";
  }
  return NUMBER_FORMATTER.format(value);
}

export function AdminOverviewTab({
  refreshKey,
  onOpenOrdersWithStatus,
  onNavigateTab,
}: AdminOverviewTabProps) {
  const [snapshot, setSnapshot] = useState<OverviewSnapshot>(INITIAL_SNAPSHOT);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);

  const [isRunningReminders, setIsRunningReminders] = useState<boolean>(false);
  const [reminderResult, setReminderResult] =
    useState<ReminderRunResponse | null>(null);
  const [reminderError, setReminderError] = useState<string | null>(null);

  const loadOverviewData = useCallback(
    async (options?: { silent?: boolean }) => {
      const silent = options?.silent ?? false;
      if (silent) {
        setIsRefreshing(true);
      } else {
        setIsLoading(true);
      }

      const [
        allOrdersRes,
        paidOrdersRes,
        refundPendingRes,
        campaignsRes,
        reviewsRes,
        productsRes,
      ] = await Promise.allSettled([
        getAdminOrders({ page: 1, limit: 5 }),
        getAdminOrders({ status: "paid", page: 1, limit: 1 }),
        getAdminOrders({ status: "refund_pending", page: 1, limit: 1 }),
        getAdminCampaigns(),
        getAdminReviews({ page: 1, limit: 1 }),
        catalogService.getProducts({ page: 1, limit: 1 }),
      ]);

      const nextSnapshot: OverviewSnapshot = {
        totalOrders:
          allOrdersRes.status === "fulfilled"
            ? {
                value:
                  allOrdersRes.value.meta?.total ??
                  allOrdersRes.value.data.items.length,
                error: null,
              }
            : {
                value: null,
                error: getFriendlyErrorMessage(allOrdersRes.reason),
              },
        paidOrders:
          paidOrdersRes.status === "fulfilled"
            ? {
                value:
                  paidOrdersRes.value.meta?.total ??
                  paidOrdersRes.value.data.items.length,
                error: null,
              }
            : {
                value: null,
                error: getFriendlyErrorMessage(paidOrdersRes.reason),
              },
        refundPendingOrders:
          refundPendingRes.status === "fulfilled"
            ? {
                value:
                  refundPendingRes.value.meta?.total ??
                  refundPendingRes.value.data.items.length,
                error: null,
              }
            : {
                value: null,
                error: getFriendlyErrorMessage(refundPendingRes.reason),
              },
        totalCampaigns:
          campaignsRes.status === "fulfilled"
            ? {
                value: campaignsRes.value.length,
                error: null,
              }
            : {
                value: null,
                error: getFriendlyErrorMessage(campaignsRes.reason),
              },
        totalReviews:
          reviewsRes.status === "fulfilled"
            ? {
                value:
                  reviewsRes.value.meta?.total ?? reviewsRes.value.data.length,
                error: null,
              }
            : {
                value: null,
                error: getFriendlyErrorMessage(reviewsRes.reason),
              },
        totalProducts:
          productsRes.status === "fulfilled"
            ? {
                value: productsRes.value.meta.total,
                error: null,
              }
            : {
                value: null,
                error: getFriendlyErrorMessage(productsRes.reason),
              },
        recentOrders:
          allOrdersRes.status === "fulfilled"
            ? allOrdersRes.value.data.items.slice(0, 5)
            : [],
        recentOrdersError:
          allOrdersRes.status === "rejected"
            ? getFriendlyErrorMessage(allOrdersRes.reason)
            : null,
      };

      setSnapshot(nextSnapshot);

      if (silent) {
        setIsRefreshing(false);
      } else {
        setIsLoading(false);
      }
    },
    []
  );

  useEffect(() => {
    void loadOverviewData({ silent: refreshKey > 0 });
  }, [loadOverviewData, refreshKey]);

  const handleRunReminders = async () => {
    if (isRunningReminders) return;

    setIsRunningReminders(true);
    setReminderError(null);
    setReminderResult(null);

    try {
      const result = await runAdminReminders();
      setReminderResult(result);
    } catch (error: unknown) {
      setReminderError(getFriendlyErrorMessage(error));
    } finally {
      setIsRunningReminders(false);
    }
  };

  const failedKpiCount = [
    snapshot.totalOrders,
    snapshot.paidOrders,
    snapshot.refundPendingOrders,
    snapshot.totalCampaigns,
    snapshot.totalReviews,
    snapshot.totalProducts,
  ].filter((metric) => metric.error !== null).length;

  return (
    <div className="space-y-6">
      {/* Tiêu đề KPI & Nút làm mới */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-0.5">
          <h2 className="text-lg font-bold text-ink">
            Chỉ số vận hành tổng quan
          </h2>
          <p className="text-xs text-muted-foreground">
            Số liệu được tổng hợp trực tiếp từ máy chủ. Bấm vào thẻ đơn hàng để
            mở nhanh danh sách đã lọc sẵn.
          </p>
        </div>

        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={isLoading || isRefreshing}
          onClick={() => void loadOverviewData({ silent: true })}
          className="font-semibold"
        >
          <RefreshCw
            className={cn(
              "h-4 w-4",
              (isLoading || isRefreshing) && "animate-spin"
            )}
            aria-hidden="true"
          />
          <span>Làm mới số liệu</span>
        </Button>
      </div>

      {failedKpiCount > 0 ? (
        <div
          role="status"
          className="flex items-start gap-2.5 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-xs font-medium text-amber-950"
        >
          <AlertTriangle
            className="mt-0.5 h-4 w-4 shrink-0 text-amber-700"
            aria-hidden="true"
          />
          <span>
            Có {failedKpiCount} chỉ số chưa tải được tạm thời. Các số liệu khác
            vẫn hiển thị bình thường — bạn có thể bấm Làm mới số liệu để thử
            lại.
          </span>
        </div>
      ) : null}

      {/* Lưới 6 thẻ KPI */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <button
          type="button"
          onClick={() => onOpenOrdersWithStatus("all")}
          className="group text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50 rounded-2xl"
        >
          <Card className="h-full rounded-2xl border-border bg-surface shadow-xs transition group-hover:border-primary/60 group-hover:shadow-sm">
            <CardContent className="flex h-full flex-col justify-between gap-3 p-5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  Tổng đơn hàng
                </span>
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-page text-primary">
                  <ShoppingBag className="h-4 w-4" aria-hidden="true" />
                </div>
              </div>
              <div className="space-y-1">
                {isLoading ? (
                  <div className="h-8 w-20 animate-pulse rounded-lg bg-page" />
                ) : (
                  <p className="text-2xl font-bold text-ink">
                    {formatMetricValue(snapshot.totalOrders.value)}
                  </p>
                )}
                <p className="inline-flex items-center gap-1 text-xs font-medium text-primary">
                  <span>
                    {snapshot.totalOrders.error
                      ? "Không tải được dữ liệu"
                      : "Mở toàn bộ đơn hàng"}
                  </span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </p>
              </div>
            </CardContent>
          </Card>
        </button>

        <button
          type="button"
          onClick={() => onOpenOrdersWithStatus("paid")}
          className="group text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50 rounded-2xl"
        >
          <Card className="h-full rounded-2xl border-emerald-200/80 bg-surface shadow-xs transition group-hover:border-emerald-400 group-hover:shadow-sm">
            <CardContent className="flex h-full flex-col justify-between gap-3 p-5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  Đơn chờ xử lý (Đã thanh toán)
                </span>
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
                  <CreditCard className="h-4 w-4" aria-hidden="true" />
                </div>
              </div>
              <div className="space-y-1">
                {isLoading ? (
                  <div className="h-8 w-20 animate-pulse rounded-lg bg-page" />
                ) : (
                  <p className="text-2xl font-bold text-ink">
                    {formatMetricValue(snapshot.paidOrders.value)}
                  </p>
                )}
                <p className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700">
                  <span>
                    {snapshot.paidOrders.error
                      ? "Không tải được dữ liệu"
                      : "Lọc đơn trạng thái paid"}
                  </span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </p>
              </div>
            </CardContent>
          </Card>
        </button>

        <button
          type="button"
          onClick={() => onOpenOrdersWithStatus("refund_pending")}
          className="group text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50 rounded-2xl"
        >
          <Card className="h-full rounded-2xl border-orange-200/90 bg-surface shadow-xs transition group-hover:border-orange-400 group-hover:shadow-sm">
            <CardContent className="flex h-full flex-col justify-between gap-3 p-5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  Đơn chờ hoàn tiền
                </span>
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-orange-50 text-orange-700">
                  <AlertTriangle className="h-4 w-4" aria-hidden="true" />
                </div>
              </div>
              <div className="space-y-1">
                {isLoading ? (
                  <div className="h-8 w-20 animate-pulse rounded-lg bg-page" />
                ) : (
                  <p className="text-2xl font-bold text-ink">
                    {formatMetricValue(snapshot.refundPendingOrders.value)}
                  </p>
                )}
                <p className="inline-flex items-center gap-1 text-xs font-medium text-orange-700">
                  <span>
                    {snapshot.refundPendingOrders.error
                      ? "Không tải được dữ liệu"
                      : "Xem đơn cần đối soát hoàn tiền"}
                  </span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </p>
              </div>
            </CardContent>
          </Card>
        </button>

        <button
          type="button"
          onClick={() => onNavigateTab("campaigns")}
          className="group text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50 rounded-2xl"
        >
          <Card className="h-full rounded-2xl border-border bg-surface shadow-xs transition group-hover:border-primary/60 group-hover:shadow-sm">
            <CardContent className="flex h-full flex-col justify-between gap-3 p-5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  Chiến dịch mùa vụ
                </span>
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-page text-primary">
                  <Sparkles className="h-4 w-4" aria-hidden="true" />
                </div>
              </div>
              <div className="space-y-1">
                {isLoading ? (
                  <div className="h-8 w-20 animate-pulse rounded-lg bg-page" />
                ) : (
                  <p className="text-2xl font-bold text-ink">
                    {formatMetricValue(snapshot.totalCampaigns.value)}
                  </p>
                )}
                <p className="text-xs text-muted-foreground">
                  {snapshot.totalCampaigns.error
                    ? "Không tải được dữ liệu"
                    : "Tổng chiến dịch đã thiết lập"}
                </p>
              </div>
            </CardContent>
          </Card>
        </button>

        <button
          type="button"
          onClick={() => onNavigateTab("reviews")}
          className="group text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50 rounded-2xl"
        >
          <Card className="h-full rounded-2xl border-border bg-surface shadow-xs transition group-hover:border-primary/60 group-hover:shadow-sm">
            <CardContent className="flex h-full flex-col justify-between gap-3 p-5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  Đánh giá khách hàng
                </span>
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-page text-primary">
                  <MessageSquare className="h-4 w-4" aria-hidden="true" />
                </div>
              </div>
              <div className="space-y-1">
                {isLoading ? (
                  <div className="h-8 w-20 animate-pulse rounded-lg bg-page" />
                ) : (
                  <p className="text-2xl font-bold text-ink">
                    {formatMetricValue(snapshot.totalReviews.value)}
                  </p>
                )}
                <p className="text-xs text-muted-foreground">
                  {snapshot.totalReviews.error
                    ? "Không tải được dữ liệu"
                    : "Tổng lượt đánh giá hộp quà"}
                </p>
              </div>
            </CardContent>
          </Card>
        </button>

        <button
          type="button"
          onClick={() => onNavigateTab("products")}
          className="group text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50 rounded-2xl"
        >
          <Card className="h-full rounded-2xl border-border bg-surface shadow-xs transition group-hover:border-primary/60 group-hover:shadow-sm">
            <CardContent className="flex h-full flex-col justify-between gap-3 p-5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  Hộp quà đang bán
                </span>
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-page text-primary">
                  <Gift className="h-4 w-4" aria-hidden="true" />
                </div>
              </div>
              <div className="space-y-1">
                {isLoading ? (
                  <div className="h-8 w-20 animate-pulse rounded-lg bg-page" />
                ) : (
                  <p className="text-2xl font-bold text-ink">
                    {formatMetricValue(snapshot.totalProducts.value)}
                  </p>
                )}
                <p className="text-xs text-muted-foreground">
                  {snapshot.totalProducts.error
                    ? "Không tải được dữ liệu"
                    : "Tổng sản phẩm đang mở bán"}
                </p>
              </div>
            </CardContent>
          </Card>
        </button>
      </div>

      {/* Khối tác vụ gửi email nhắc lịch & giỏ bỏ quên */}
      <Card className="rounded-2xl border-border bg-surface shadow-xs">
        <CardHeader className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div className="space-y-1">
            <CardTitle className="flex items-center gap-2 text-base text-ink sm:text-lg">
              <Bell className="h-5 w-5 text-primary" aria-hidden="true" />
              <span>Tác vụ gửi email nhắc lịch &amp; giỏ bỏ quên</span>
            </CardTitle>
            <CardDescription className="text-muted-foreground">
              Kích hoạt quét thủ công để gửi email nhắc các sự kiện tặng quà đến
              hạn và các giỏ hàng không thay đổi ít nhất 24 giờ.
            </CardDescription>
          </div>

          <Button
            type="button"
            disabled={isRunningReminders}
            onClick={() => void handleRunReminders()}
            className="shrink-0 bg-primary font-semibold text-white hover:opacity-95"
          >
            {isRunningReminders ? (
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            ) : (
              <Mail className="h-4 w-4" aria-hidden="true" />
            )}
            <span>
              {isRunningReminders
                ? "Đang gửi email nhắc lịch..."
                : "Chạy gửi email nhắc lịch ngay"}
            </span>
          </Button>
        </CardHeader>

        {reminderResult || reminderError ? (
          <CardContent className="pt-0">
            {reminderResult ? (
              <div
                role="status"
                className="space-y-3 rounded-xl border border-emerald-200 bg-emerald-50/80 p-4"
              >
                <div className="flex items-start gap-2.5 text-sm font-semibold text-emerald-900">
                  <CheckCircle2
                    className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600"
                    aria-hidden="true"
                  />
                  <span>
                    Đã hoàn tất tác vụ quét và gửi email nhắc lịch thành công.
                  </span>
                </div>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div className="rounded-lg border border-emerald-200/80 bg-surface px-3.5 py-2.5">
                    <p className="text-xs text-muted-foreground">
                      Email nhắc sự kiện đã gửi
                    </p>
                    <p className="mt-0.5 text-xl font-bold text-ink">
                      {NUMBER_FORMATTER.format(reminderResult.eventEmailsSent)}
                    </p>
                  </div>
                  <div className="rounded-lg border border-emerald-200/80 bg-surface px-3.5 py-2.5">
                    <p className="text-xs text-muted-foreground">
                      Email nhắc giỏ bỏ quên đã gửi
                    </p>
                    <p className="mt-0.5 text-xl font-bold text-ink">
                      {NUMBER_FORMATTER.format(reminderResult.cartEmailsSent)}
                    </p>
                  </div>
                </div>
              </div>
            ) : null}

            {reminderError ? (
              <div
                role="alert"
                className="flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-800"
              >
                <AlertCircle
                  className="mt-0.5 h-4 w-4 shrink-0 text-red-600"
                  aria-hidden="true"
                />
                <span>{reminderError}</span>
              </div>
            ) : null}
          </CardContent>
        ) : null}
      </Card>

      {/* Bảng rút gọn 5 đơn hàng mới nhất */}
      <Card className="rounded-2xl border-border bg-surface shadow-xs">
        <CardHeader className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div className="space-y-1">
            <CardTitle className="flex items-center gap-2 text-base text-ink sm:text-lg">
              <Package className="h-5 w-5 text-primary" aria-hidden="true" />
              <span>5 đơn hàng mới nhất</span>
            </CardTitle>
            <CardDescription className="text-muted-foreground">
              Theo dõi nhanh các đơn vừa phát sinh trên hệ thống.
            </CardDescription>
          </div>

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => onOpenOrdersWithStatus("all")}
            className="shrink-0 font-semibold"
          >
            <span>Xem tất cả đơn hàng</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Button>
        </CardHeader>

        <CardContent>
          {isLoading ? (
            <div className="space-y-2.5">
              <div className="h-12 animate-pulse rounded-xl bg-page" />
              <div className="h-12 animate-pulse rounded-xl bg-page" />
              <div className="h-12 animate-pulse rounded-xl bg-page" />
            </div>
          ) : snapshot.recentOrdersError ? (
            <div className="flex flex-col items-center gap-3 rounded-xl border border-red-200 bg-red-50/70 px-4 py-8 text-center">
              <AlertCircle
                className="h-7 w-7 text-red-600"
                aria-hidden="true"
              />
              <p className="text-sm font-medium text-red-900">
                {snapshot.recentOrdersError}
              </p>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => void loadOverviewData({ silent: true })}
              >
                <RefreshCw className="h-4 w-4" aria-hidden="true" />
                <span>Thử lại</span>
              </Button>
            </div>
          ) : snapshot.recentOrders.length === 0 ? (
            <div className="rounded-xl border border-border bg-page/60 px-4 py-8 text-center text-sm text-muted-foreground">
              Chưa có đơn hàng nào trên hệ thống.
            </div>
          ) : (
            <div className="overflow-x-auto rounded-xl border border-border">
              <table className="w-full min-w-[680px] border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-border bg-page/70 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                    <th className="px-4 py-3">Mã đơn</th>
                    <th className="px-4 py-3">Khách hàng</th>
                    <th className="px-4 py-3">Ngày đặt</th>
                    <th className="px-4 py-3 text-right">Tổng thanh toán</th>
                    <th className="px-4 py-3">Trạng thái</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border bg-surface">
                  {snapshot.recentOrders.map((order) => {
                    const statusMeta = getOrderStatusMeta(order.trangThai);
                    return (
                      <tr
                        key={order.maDonHang}
                        className="transition hover:bg-page/40"
                      >
                        <td className="px-4 py-3 font-mono text-xs font-bold text-ink">
                          {order.soDonHang}
                        </td>
                        <td className="px-4 py-3">
                          <div className="font-medium text-ink">
                            {order.khachHang}
                          </div>
                          <div className="text-xs text-muted-foreground">
                            {order.emailKhachHang}
                          </div>
                        </td>
                        <td className="px-4 py-3 font-mono text-xs text-muted-foreground">
                          {formatIsoDateTimeVi(order.ngayTao) || order.ngayTao}
                        </td>
                        <td className="px-4 py-3 text-right font-mono text-xs font-semibold text-ink">
                          {formatVnd(order.tongThanhToan)}
                        </td>
                        <td className="px-4 py-3">
                          <Badge
                            variant="outline"
                            className={cn(
                              "px-2.5 py-0.5 text-xs font-semibold",
                              statusMeta.badgeClassName
                            )}
                          >
                            {statusMeta.label}
                          </Badge>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
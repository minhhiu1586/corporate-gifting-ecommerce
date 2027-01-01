"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import {
  AlertCircle,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Copy,
  Filter,
  Loader2,
  RefreshCw,
  RotateCcw,
  Search,
  Truck,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ApiClientError, getFriendlyErrorMessage } from "@/lib/api-client";
import { formatVnd } from "@/lib/catalog-utils";
import { formatIsoDateTimeVi } from "@/lib/checkout-utils";
import {
  ORDER_STATUS_FILTERS,
  getOrderStatusMeta,
  normalizeStatus,
  type OrderStatusKey,
} from "@/lib/order-status";
import { cn } from "@/lib/utils";
import {
  getAdminOrders,
  updateAdminOrderStatus,
} from "@/services/admin-service";
import type {
  AdminOrderStatusTarget,
  AdminOrderSummaryResponse,
} from "@/types/admin";
import type { PaginationMeta } from "@/types/catalog";

interface AdminOrdersTabProps {
  refreshKey: number;
  initialStatus: "all" | OrderStatusKey;
  filterRequestKey: number;
  onOrderStatusChanged?: () => void;
}

interface AppliedOrderFilters {
  q: string;
  status: "all" | OrderStatusKey;
  from: string;
  to: string;
  page: number;
  nonce: number;
}

interface NextLifecycleAction {
  target: AdminOrderStatusTarget;
  label: string;
  confirmLabel: string;
}

const ORDERS_PAGE_LIMIT = 12;

function getNextLifecycleAction(trangThai: string): NextLifecycleAction | null {
  const normalized = normalizeStatus(trangThai);
  if (normalized === "paid") {
    return {
      target: "preparing",
      label: "Bắt đầu chuẩn bị",
      confirmLabel: "Xác nhận chuẩn bị",
    };
  }
  if (normalized === "preparing") {
    return {
      target: "shipping",
      label: "Chuyển giao hàng",
      confirmLabel: "Xác nhận giao hàng",
    };
  }
  if (normalized === "shipping") {
    return {
      target: "delivered",
      label: "Xác nhận đã giao",
      confirmLabel: "Xác nhận đã giao",
    };
  }
  return null;
}

function getStaticStatusNote(trangThai: string): string {
  const normalized = normalizeStatus(trangThai);
  switch (normalized) {
    case "pending":
      return "Chờ khách thanh toán";
    case "delivered":
      return "Đã hoàn tất giao hàng";
    case "cancelled":
      return "Đơn hàng đã hủy";
    case "refund_pending":
      return "Chờ đối soát hoàn tiền";
    default:
      return "Không có bước chuyển tiếp";
  }
}

function formatActionError(error: unknown): string {
  if (error instanceof ApiClientError) {
    if (error.fields) {
      const details = Object.values(error.fields);
      if (details.length > 0) {
        return `${error.message} (${details.join(" · ")})`;
      }
    }
    return error.message;
  }
  return getFriendlyErrorMessage(error);
}

export function AdminOrdersTab({
  refreshKey,
  initialStatus,
  filterRequestKey,
  onOrderStatusChanged,
}: AdminOrdersTabProps) {
  const [draftQuery, setDraftQuery] = useState<string>("");
  const [draftStatus, setDraftStatus] = useState<"all" | OrderStatusKey>(
    initialStatus
  );
  const [draftFrom, setDraftFrom] = useState<string>("");
  const [draftTo, setDraftTo] = useState<string>("");
  const [filterValidationError, setFilterValidationError] = useState<
    string | null
  >(null);

  const [appliedFilters, setAppliedFilters] = useState<AppliedOrderFilters>({
    q: "",
    status: initialStatus,
    from: "",
    to: "",
    page: 1,
    nonce: 0,
  });

  const [orders, setOrders] = useState<AdminOrderSummaryResponse[]>([]);
  const [meta, setMeta] = useState<PaginationMeta | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [copiedOrderCode, setCopiedOrderCode] = useState<string | null>(null);
  const [confirmingOrderCode, setConfirmingOrderCode] = useState<string | null>(
    null
  );
  const [updatingOrderCode, setUpdatingOrderCode] = useState<string | null>(
    null
  );
  const [statusFeedback, setStatusFeedback] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

  useEffect(() => {
    if (filterRequestKey === 0) return;

    setDraftQuery("");
    setDraftStatus(initialStatus);
    setDraftFrom("");
    setDraftTo("");
    setFilterValidationError(null);
    setConfirmingOrderCode(null);
    setAppliedFilters((prev) => ({
      q: "",
      status: initialStatus,
      from: "",
      to: "",
      page: 1,
      nonce: prev.nonce + 1,
    }));
  }, [initialStatus, filterRequestKey]);

  const fetchOrders = useCallback(async (filters: AppliedOrderFilters) => {
    setIsLoading(true);
    setLoadError(null);

    try {
      const response = await getAdminOrders({
        q: filters.q || undefined,
        status: filters.status === "all" ? undefined : filters.status,
        from: filters.from || undefined,
        to: filters.to || undefined,
        page: filters.page,
        limit: ORDERS_PAGE_LIMIT,
      });

      setOrders(response.data.items);
      setMeta(response.meta);
    } catch (error: unknown) {
      setLoadError(getFriendlyErrorMessage(error));
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchOrders(appliedFilters);
  }, [fetchOrders, appliedFilters, refreshKey]);

  const handleApplyFilters = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFilterValidationError(null);
    setStatusFeedback(null);
    setConfirmingOrderCode(null);

    const trimmedFrom = draftFrom.trim();
    const trimmedTo = draftTo.trim();

    if (trimmedFrom && trimmedTo && trimmedFrom > trimmedTo) {
      setFilterValidationError(
        "Ngày bắt đầu (Từ ngày) không được lớn hơn ngày kết thúc (Đến ngày)."
      );
      return;
    }

    setAppliedFilters((prev) => ({
      q: draftQuery.trim(),
      status: draftStatus,
      from: trimmedFrom,
      to: trimmedTo,
      page: 1,
      nonce: prev.nonce + 1,
    }));
  };

  const handleResetFilters = () => {
    setDraftQuery("");
    setDraftStatus("all");
    setDraftFrom("");
    setDraftTo("");
    setFilterValidationError(null);
    setStatusFeedback(null);
    setConfirmingOrderCode(null);

    setAppliedFilters((prev) => ({
      q: "",
      status: "all",
      from: "",
      to: "",
      page: 1,
      nonce: prev.nonce + 1,
    }));
  };

  const handleCopyCode = async (soDonHang: string) => {
    try {
      await navigator.clipboard.writeText(soDonHang);
      setCopiedOrderCode(soDonHang);
      setTimeout(() => {
        setCopiedOrderCode((prev) => (prev === soDonHang ? null : prev));
      }, 2000);
    } catch {
      // Bỏ qua nếu trình duyệt chặn clipboard
    }
  };

  const handleConfirmTransition = async (
    order: AdminOrderSummaryResponse,
    target: AdminOrderStatusTarget
  ) => {
    if (updatingOrderCode !== null) return;

    setUpdatingOrderCode(order.soDonHang);
    setStatusFeedback(null);

    try {
      const response = await updateAdminOrderStatus(order.soDonHang, {
        trangThai: target,
      });

      setOrders((prev) =>
        prev.map((item) =>
          item.soDonHang === order.soDonHang
            ? { ...item, trangThai: response.trangThaiMoi }
            : item
        )
      );
      setConfirmingOrderCode(null);

      const nextMeta = getOrderStatusMeta(response.trangThaiMoi);
      setStatusFeedback({
        type: "success",
        message: `Đã cập nhật đơn ${response.soDonHang} sang trạng thái "${nextMeta.label}".`,
      });

      if (onOrderStatusChanged) {
        onOrderStatusChanged();
      }
    } catch (error: unknown) {
      setStatusFeedback({
        type: "error",
        message: formatActionError(error),
      });
    } finally {
      setUpdatingOrderCode(null);
    }
  };

  const currentPage = meta?.page ?? appliedFilters.page;
  const totalPages = meta?.totalPages ?? 1;
  const totalCount = meta?.total ?? orders.length;

  return (
    <div className="space-y-5">
      {/* Thanh bộ lọc đơn hàng */}
      <Card className="rounded-2xl border-border bg-surface shadow-xs">
        <CardContent className="p-4 sm:p-5">
          <form onSubmit={handleApplyFilters} className="space-y-4" noValidate>
            <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-12">
              <div className="space-y-1.5 lg:col-span-4">
                <Label htmlFor="admin-orders-q" className="text-xs text-ink">
                  Tìm kiếm (Mã đơn, tên hoặc email)
                </Label>
                <div className="relative">
                  <Search
                    className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
                    aria-hidden="true"
                  />
                  <Input
                    id="admin-orders-q"
                    type="text"
                    value={draftQuery}
                    onChange={(e) => setDraftQuery(e.target.value)}
                    placeholder="VD: QTV-2026..., Minh An, email..."
                    className="pl-9"
                  />
                </div>
              </div>

              <div className="space-y-1.5 lg:col-span-3">
                <Label
                  htmlFor="admin-orders-status"
                  className="text-xs text-ink"
                >
                  Trạng thái đơn hàng
                </Label>
                <select
                  id="admin-orders-status"
                  value={draftStatus}
                  onChange={(e) =>
                    setDraftStatus(e.target.value as "all" | OrderStatusKey)
                  }
                  className="h-9 w-full rounded-xl border border-border bg-surface px-3 text-sm text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
                >
                  {ORDER_STATUS_FILTERS.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5 lg:col-span-2">
                <Label htmlFor="admin-orders-from" className="text-xs text-ink">
                  Từ ngày
                </Label>
                <Input
                  id="admin-orders-from"
                  type="date"
                  value={draftFrom}
                  onChange={(e) => {
                    setDraftFrom(e.target.value);
                    if (filterValidationError) setFilterValidationError(null);
                  }}
                />
              </div>

              <div className="space-y-1.5 lg:col-span-3">
                <Label htmlFor="admin-orders-to" className="text-xs text-ink">
                  Đến ngày
                </Label>
                <Input
                  id="admin-orders-to"
                  type="date"
                  value={draftTo}
                  onChange={(e) => {
                    setDraftTo(e.target.value);
                    if (filterValidationError) setFilterValidationError(null);
                  }}
                />
              </div>
            </div>

            {filterValidationError ? (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-800"
              >
                <AlertCircle
                  className="mt-0.5 h-4 w-4 shrink-0 text-red-600"
                  aria-hidden="true"
                />
                <span>{filterValidationError}</span>
              </div>
            ) : null}

            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-xs text-muted-foreground">
                Vòng đời xử lý chuẩn:{" "}
                <span className="font-semibold text-ink">
                  Đã thanh toán → Đang chuẩn bị → Đang giao hàng → Đã giao hàng
                </span>
              </p>

              <div className="flex flex-wrap items-center gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={handleResetFilters}
                  disabled={isLoading}
                  className="font-semibold"
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Xóa lọc</span>
                </Button>
                <Button
                  type="submit"
                  size="sm"
                  disabled={isLoading}
                  className="bg-primary font-semibold text-white hover:opacity-95"
                >
                  <Filter className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Áp dụng bộ lọc</span>
                </Button>
              </div>
            </div>
          </form>
        </CardContent>
      </Card>

      {/* Phản hồi khi chuyển trạng thái */}
      {statusFeedback ? (
        <div
          role={statusFeedback.type === "error" ? "alert" : "status"}
          className={cn(
            "flex items-start gap-2.5 rounded-xl border px-4 py-3 text-xs font-medium",
            statusFeedback.type === "success"
              ? "border-emerald-200 bg-emerald-50 text-emerald-900"
              : "border-red-200 bg-red-50 text-red-800"
          )}
        >
          {statusFeedback.type === "success" ? (
            <CheckCircle2
              className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600"
              aria-hidden="true"
            />
          ) : (
            <AlertCircle
              className="mt-0.5 h-4 w-4 shrink-0 text-red-600"
              aria-hidden="true"
            />
          )}
          <span>{statusFeedback.message}</span>
        </div>
      ) : null}

      {/* Bảng đơn hàng */}
      <Card className="rounded-2xl border-border bg-surface shadow-xs">
        <CardContent className="space-y-4 p-4 sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-sm font-semibold text-ink">
              Danh sách đơn hàng{" "}
              <span className="font-normal text-muted-foreground">
                ({totalCount} kết quả)
              </span>
            </p>
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={isLoading}
              onClick={() => void fetchOrders(appliedFilters)}
              className="font-semibold"
            >
              <RefreshCw
                className={cn("h-3.5 w-3.5", isLoading && "animate-spin")}
                aria-hidden="true"
              />
              <span>Tải lại</span>
            </Button>
          </div>

          {isLoading ? (
            <div className="space-y-2.5">
              <div className="h-14 animate-pulse rounded-xl bg-page" />
              <div className="h-14 animate-pulse rounded-xl bg-page" />
              <div className="h-14 animate-pulse rounded-xl bg-page" />
              <div className="h-14 animate-pulse rounded-xl bg-page" />
            </div>
          ) : loadError ? (
            <div className="flex flex-col items-center gap-3 rounded-xl border border-red-200 bg-red-50/70 px-5 py-10 text-center">
              <AlertCircle
                className="h-8 w-8 text-red-600"
                aria-hidden="true"
              />
              <p className="text-sm font-medium text-red-900">{loadError}</p>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => void fetchOrders(appliedFilters)}
              >
                <RefreshCw className="h-4 w-4" aria-hidden="true" />
                <span>Thử lại</span>
              </Button>
            </div>
          ) : orders.length === 0 ? (
            <div className="rounded-xl border border-border bg-page/60 px-5 py-12 text-center">
              <p className="text-sm font-semibold text-ink">
                Không tìm thấy đơn hàng nào khớp bộ lọc
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                Thử đổi từ khóa, trạng thái hoặc khoảng thời gian tìm kiếm.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto rounded-xl border border-border">
              <table className="w-full min-w-[920px] border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-border bg-page/70 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                    <th className="px-4 py-3">Mã đơn</th>
                    <th className="px-4 py-3">Khách hàng</th>
                    <th className="px-4 py-3">Ngày đặt</th>
                    <th className="px-4 py-3 text-right">Tổng thanh toán</th>
                    <th className="px-4 py-3">Trạng thái</th>
                    <th className="px-4 py-3">Xử lý trạng thái</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border bg-surface">
                  {orders.map((order) => {
                    const statusMeta = getOrderStatusMeta(order.trangThai);
                    const nextAction = getNextLifecycleAction(order.trangThai);
                    const isConfirming =
                      confirmingOrderCode === order.soDonHang;
                    const isUpdating = updatingOrderCode === order.soDonHang;
                    const isCopied = copiedOrderCode === order.soDonHang;

                    return (
                      <tr
                        key={order.maDonHang}
                        className="align-middle transition hover:bg-page/40"
                      >
                        <td className="px-4 py-3.5">
                          <div className="flex items-center gap-1.5">
                            <span className="font-mono text-xs font-bold text-ink">
                              {order.soDonHang}
                            </span>
                            <button
                              type="button"
                              onClick={() =>
                                void handleCopyCode(order.soDonHang)
                              }
                              aria-label={`Sao chép mã đơn ${order.soDonHang}`}
                              className="inline-flex items-center gap-1 rounded-md border border-border bg-page px-1.5 py-0.5 text-[11px] font-medium text-muted-foreground transition hover:text-ink"
                            >
                              {isCopied ? (
                                <Check
                                  className="h-3 w-3 text-emerald-600"
                                  aria-hidden="true"
                                />
                              ) : (
                                <Copy className="h-3 w-3" aria-hidden="true" />
                              )}
                              <span>{isCopied ? "Đã chép" : "Chép"}</span>
                            </button>
                          </div>
                        </td>

                        <td className="px-4 py-3.5">
                          <div className="font-medium text-ink">
                            {order.khachHang}
                          </div>
                          <div className="text-xs text-muted-foreground">
                            {order.emailKhachHang}
                          </div>
                        </td>

                        <td className="px-4 py-3.5 font-mono text-xs text-muted-foreground">
                          {formatIsoDateTimeVi(order.ngayTao) || order.ngayTao}
                        </td>

                        <td className="px-4 py-3.5 text-right font-mono text-xs font-semibold text-ink">
                          {formatVnd(order.tongThanhToan)}
                        </td>

                        <td className="px-4 py-3.5">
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

                        <td className="px-4 py-3.5">
                          {nextAction ? (
                            isConfirming ? (
                              <div className="flex flex-wrap items-center gap-1.5">
                                <Button
                                  type="button"
                                  size="sm"
                                  disabled={updatingOrderCode !== null}
                                  onClick={() =>
                                    void handleConfirmTransition(
                                      order,
                                      nextAction.target
                                    )
                                  }
                                  className="h-8 bg-primary px-2.5 text-xs font-semibold text-white hover:opacity-95"
                                >
                                  {isUpdating ? (
                                    <Loader2
                                      className="h-3.5 w-3.5 animate-spin"
                                      aria-hidden="true"
                                    />
                                  ) : (
                                    <Check
                                      className="h-3.5 w-3.5"
                                      aria-hidden="true"
                                    />
                                  )}
                                  <span>
                                    {isUpdating
                                      ? "Đang cập nhật..."
                                      : nextAction.confirmLabel}
                                  </span>
                                </Button>
                                <Button
                                  type="button"
                                  variant="outline"
                                  size="sm"
                                  disabled={isUpdating}
                                  onClick={() => setConfirmingOrderCode(null)}
                                  className="h-8 px-2.5 text-xs"
                                >
                                  Hủy
                                </Button>
                              </div>
                            ) : (
                              <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                disabled={updatingOrderCode !== null}
                                onClick={() => {
                                  setStatusFeedback(null);
                                  setConfirmingOrderCode(order.soDonHang);
                                }}
                                className="h-8 border-primary/40 px-3 text-xs font-semibold text-primary hover:bg-primary/5"
                              >
                                <Truck
                                  className="h-3.5 w-3.5"
                                  aria-hidden="true"
                                />
                                <span>{nextAction.label}</span>
                              </Button>
                            )
                          ) : (
                            <span className="text-xs text-muted-foreground">
                              {getStaticStatusNote(order.trangThai)}
                            </span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          {/* Phân trang */}
          {!isLoading && !loadError && totalCount > 0 ? (
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
              <p className="text-xs text-muted-foreground">
                Tổng{" "}
                <span className="font-semibold text-ink">{totalCount}</span> đơn
                hàng · Trang{" "}
                <span className="font-semibold text-ink">{currentPage}</span> /{" "}
                <span className="font-semibold text-ink">
                  {Math.max(1, totalPages)}
                </span>
              </p>

              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={currentPage <= 1 || isLoading}
                  onClick={() =>
                    setAppliedFilters((prev) => ({
                      ...prev,
                      page: Math.max(1, prev.page - 1),
                    }))
                  }
                >
                  <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                  <span>Trang trước</span>
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={currentPage >= totalPages || isLoading}
                  onClick={() =>
                    setAppliedFilters((prev) => ({
                      ...prev,
                      page: Math.min(totalPages, prev.page + 1),
                    }))
                  }
                >
                  <span>Trang sau</span>
                  <ChevronRight className="h-4 w-4" aria-hidden="true" />
                </Button>
              </div>
            </div>
          ) : null}
        </CardContent>
      </Card>
    </div>
  );
}
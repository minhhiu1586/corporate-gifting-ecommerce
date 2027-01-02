"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { StoreLink as Link } from "@/components/layout/StoreLink";
import {
  AlertCircle,
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  CreditCard,
  Gift,
  LogIn,
  PackageOpen,
  Palette,
  RefreshCw,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { useAuth } from "@/contexts/AuthContext";
import { getFriendlyErrorMessage } from "@/lib/api-client";
import { formatVnd } from "@/lib/catalog-utils";
import { formatIsoDateTimeVi } from "@/lib/checkout-utils";
import {
  getOrderStatusMeta,
  normalizeStatus,
  ORDER_STATUS_FILTERS,
  type OrderStatusKey,
} from "@/lib/order-status";
import { cn } from "@/lib/utils";
import { getMyOrders } from "@/services/order-service";
import type {
  OrderListPaginationMeta,
  OrderSummaryResponse,
} from "@/types/order";

const PAGE_LIMIT = 12;

export function OrderListView() {
  const { user, isAuthenticated, isLoading: isAuthLoading } = useAuth();

  const [selectedStatus, setSelectedStatus] = useState<"all" | OrderStatusKey>(
    "all"
  );
  const [page, setPage] = useState<number>(1);
  const [orders, setOrders] = useState<OrderSummaryResponse[]>([]);
  const [meta, setMeta] = useState<OrderListPaginationMeta | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const lastRequest = useRef(0);
  const [loadError, setLoadError] = useState<string | null>(null);

  const fetchOrders = useCallback(
    async (statusFilter: "all" | OrderStatusKey, targetPage: number) => {
      const request = ++lastRequest.current;
      setIsLoading(true);
      setLoadError(null);
      try {
        const result = await getMyOrders({
          status: statusFilter === "all" ? undefined : statusFilter,
          page: targetPage,
          limit: PAGE_LIMIT,
        });
        if (request !== lastRequest.current) return;
        setOrders(result.data.items);
        setMeta(result.meta);
      } catch (error: unknown) {
        if (request === lastRequest.current) setLoadError(getFriendlyErrorMessage(error));
      } finally {
        if (request === lastRequest.current) setIsLoading(false);
      }
    },
    []
  );

  useEffect(() => {
    if (isAuthLoading) return;
    if (!isAuthenticated || !user) return;
    const timer = window.setTimeout(() => void fetchOrders(selectedStatus, page), 0);
    return () => window.clearTimeout(timer);
  }, [isAuthLoading, isAuthenticated, user, selectedStatus, page, fetchOrders]);

  const handleSelectStatus = (nextStatus: "all" | OrderStatusKey) => {
    setSelectedStatus(nextStatus);
    setPage(1);
  };

  if (isAuthLoading) {
    return (
      <section className="mx-auto max-w-7xl space-y-5 px-4 py-10 sm:px-6 lg:px-8">
        <div className="h-8 w-56 animate-pulse rounded-xl bg-page" />
        <div className="h-12 animate-pulse rounded-xl bg-page" />
        <div className="space-y-3">
          <div className="h-24 animate-pulse rounded-2xl bg-page" />
          <div className="h-24 animate-pulse rounded-2xl bg-page" />
          <div className="h-24 animate-pulse rounded-2xl bg-page" />
        </div>
      </section>
    );
  }

  if (!isAuthenticated || !user) {
    return (
      <section className="mx-auto max-w-3xl px-4 py-16 sm:px-6 lg:px-8">
        <Card className="rounded-2xl border-border bg-surface text-center shadow-xs">
          <CardContent className="flex flex-col items-center gap-4 px-6 py-12">
            <span className="flex h-16 w-16 items-center justify-center rounded-2xl bg-page text-primary">
              <PackageOpen className="h-8 w-8" aria-hidden="true" />
            </span>
            <div className="space-y-1.5">
              <h1 className="text-2xl font-bold text-ink">
                Đăng nhập để theo dõi đơn hàng
              </h1>
              <p className="mx-auto max-w-md text-sm text-muted-foreground">
                Xem tình trạng giao hàng và tải hóa đơn.
              </p>
            </div>
            <div className="mt-2 flex flex-wrap justify-center gap-3">
              <Link
                href="/login?next=/orders"
                className={cn(
                  buttonVariants({ size: "lg" }),
                  "bg-primary font-semibold text-white hover:opacity-95"
                )}
              >
                <LogIn className="h-4 w-4" aria-hidden="true" />
                <span>Đăng nhập ngay</span>
              </Link>
              <Link
                href="/products"
                className={cn(
                  buttonVariants({ variant: "outline", size: "lg" }),
                  "font-semibold"
                )}
              >
                <Gift className="h-4 w-4" aria-hidden="true" />
                <span>Khám phá hộp quà</span>
              </Link>
            </div>
          </CardContent>
        </Card>
      </section>
    );
  }

  const totalPages = meta?.totalPages ?? 1;
  const totalCount = meta?.total ?? orders.length;

  return (
    <section className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="shop-heading">
            Đơn hàng của tôi
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {!isLoading && totalCount > 0
              ? `${totalCount.toLocaleString("vi-VN")} đơn hàng`
              : ""}
          </p>
        </div>

        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={isLoading}
          onClick={() => void fetchOrders(selectedStatus, page)}
          className="font-semibold"
        >
          <RefreshCw
            className={cn("h-4 w-4", isLoading && "animate-spin")}
            aria-hidden="true"
          />
          <span>Làm mới</span>
        </Button>
      </div>

      {/* Thanh lọc trạng thái */}
      <div
        role="tablist"
        aria-label="Lọc đơn hàng theo trạng thái"
        className="flex flex-wrap gap-2"
      >
        {ORDER_STATUS_FILTERS.map((option) => {
          const isActive = selectedStatus === option.value;
          return (
            <button
              key={option.value}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => handleSelectStatus(option.value)}
              className={cn(
                "rounded-xl border px-3.5 py-2 text-xs font-semibold transition sm:text-sm",
                isActive
                  ? "border-primary bg-primary text-white shadow-xs"
                  : "border-border bg-surface text-ink hover:border-primary/50 hover:bg-page"
              )}
            >
              {option.label}
            </button>
          );
        })}
      </div>

      {/* Trạng thái lỗi */}
      {loadError ? (
        <Card className="rounded-2xl border-red-200 bg-surface">
          <CardContent className="flex flex-col items-center gap-3 px-6 py-10 text-center">
            <AlertCircle className="h-9 w-9 text-red-600" aria-hidden="true" />
            <p className="text-sm font-semibold text-ink">{loadError}</p>
            <Button
              type="button"
              size="sm"
              onClick={() => void fetchOrders(selectedStatus, page)}
              className="bg-primary font-semibold text-white"
            >
              <RefreshCw className="h-4 w-4" aria-hidden="true" />
              <span>Thử lại</span>
            </Button>
          </CardContent>
        </Card>
      ) : isLoading ? (
        <div className="space-y-3">
          <div className="h-24 animate-pulse rounded-2xl bg-page" />
          <div className="h-24 animate-pulse rounded-2xl bg-page" />
          <div className="h-24 animate-pulse rounded-2xl bg-page" />
        </div>
      ) : orders.length === 0 ? (
        <Card className="rounded-2xl border-border bg-surface text-center shadow-xs">
          <CardContent className="flex flex-col items-center gap-4 px-6 py-12">
            <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-page text-primary">
              <PackageOpen className="h-7 w-7" aria-hidden="true" />
            </span>
            <div className="space-y-1">
              <h2 className="text-lg font-bold text-ink">
                {selectedStatus === "all"
                  ? "Bạn chưa có đơn hàng nào"
                  : "Không có đơn hàng nào ở trạng thái này"}
              </h2>
              <p className="mx-auto max-w-md text-sm text-muted-foreground">
                Chọn hộp quà cho đơn đầu tiên.
              </p>
            </div>
            <div className="mt-1 flex flex-wrap justify-center gap-3">
              {selectedStatus !== "all" ? (
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => handleSelectStatus("all")}
                  className="font-semibold"
                >
                  Xem tất cả đơn hàng
                </Button>
              ) : null}
              <Link
                href="/products"
                className={cn(
                  buttonVariants({ size: "default" }),
                  "bg-primary font-semibold text-white hover:opacity-95"
                )}
              >
                <Gift className="h-4 w-4" aria-hidden="true" />
                <span>Khám phá hộp quà</span>
              </Link>
              <Link
                href="/studio"
                className={cn(
                  buttonVariants({ variant: "outline", size: "default" }),
                  "font-semibold"
                )}
              >
                <Palette className="h-4 w-4" aria-hidden="true" />
                <span>Thiết kế thiệp</span>
              </Link>
            </div>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {orders.map((order) => {
            const statusMeta = getOrderStatusMeta(order.trangThai);
            const isPending = normalizeStatus(order.trangThai) === "pending";
            const encodedCode = encodeURIComponent(order.soDonHang);
            const detailHref = `/orders/${encodedCode}`;
            const payHref = `/orders/${encodedCode}?pay=1`;

            return (
              <Card
                key={order.maDonHang}
                className="rounded-2xl border-border bg-surface shadow-xs transition hover:border-primary/40"
              >
                <CardContent className="flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
                  <div className="min-w-0 space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <Link
                        href={detailHref}
                        className="font-mono text-base font-bold text-ink transition hover:text-primary"
                      >
                        {order.soDonHang}
                      </Link>
                      <Badge
                        variant="outline"
                        className={cn(
                          "px-2.5 py-0.5 text-xs font-semibold",
                          statusMeta.badgeClassName
                        )}
                      >
                        {statusMeta.label}
                      </Badge>
                    </div>
                    <p className="text-xs text-muted-foreground">
                      Ngày đặt:{" "}
                      <span className="font-mono font-medium text-ink">
                        {formatIsoDateTimeVi(order.ngayTao) || order.ngayTao}
                      </span>
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-4 sm:justify-end">
                    <div className="text-left sm:text-right">
                      <p className="text-xs text-muted-foreground">
                        Tổng thanh toán
                      </p>
                      <p className="font-mono text-lg font-bold text-primary">
                        {formatVnd(order.tongThanhToan)}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {isPending ? (
                        <Link
                          href={payHref}
                          className={cn(
                            buttonVariants({ size: "sm" }),
                            "bg-primary font-semibold text-white hover:opacity-95"
                          )}
                        >
                          <CreditCard className="h-4 w-4" aria-hidden="true" />
                          <span>Thanh toán ngay</span>
                        </Link>
                      ) : null}

                      <Link
                        href={detailHref}
                        className={cn(
                          buttonVariants({ variant: "outline", size: "sm" }),
                          "font-semibold"
                        )}
                      >
                        <span>Xem chi tiết</span>
                        <ArrowRight className="h-4 w-4" aria-hidden="true" />
                      </Link>
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {/* Phân trang */}
      {totalPages > 1 ? (
        <div className="flex items-center justify-between gap-3 border-t border-border pt-4">
          <p className="text-xs text-muted-foreground">
            Trang <strong className="font-mono text-ink">{page}</strong> /{" "}
            <strong className="font-mono text-ink">{totalPages}</strong>
          </p>
          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={page <= 1 || isLoading}
              onClick={() => setPage((prev) => Math.max(1, prev - 1))}
            >
              <ChevronLeft className="h-4 w-4" aria-hidden="true" />
              <span>Trang trước</span>
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={page >= totalPages || isLoading}
              onClick={() => setPage((prev) => Math.min(totalPages, prev + 1))}
            >
              <span>Trang sau</span>
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </Button>
          </div>
        </div>
      ) : null}
    </section>
  );
}
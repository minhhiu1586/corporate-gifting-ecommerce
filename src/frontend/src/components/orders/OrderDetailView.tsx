"use client";

import { Activity } from "@/components/store/Activity";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { StoreLink as Link } from "@/components/layout/StoreLink";
import {
  AlertCircle,
  AlertTriangle,
  ArrowLeft,
  Ban,
  Check,
  Copy,
  Download,
  Loader2,
  LogIn,
  RefreshCw,
  RotateCcw,
} from "lucide-react";
import { CancelOrderModal } from "@/components/orders/CancelOrderModal";
import { MyReviews } from "@/components/store/Reviews";
import { OrderDetailItemsAndShipments } from "@/components/orders/OrderDetailItemsAndShipments";
import { OrderFinancialSidebar } from "@/components/orders/OrderFinancialSidebar";
import { PayOsPaymentPanel } from "@/components/orders/PayOsPaymentPanel";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { useAuth } from "@/contexts/AuthContext";
import { ApiClientError, getFriendlyErrorMessage } from "@/lib/api-client";
import { formatIsoDateTimeVi } from "@/lib/checkout-utils";
import {
  canDownloadInvoice,
  getOrderStatusMeta,
  normalizeStatus,
} from "@/lib/order-status";
import { cn } from "@/lib/utils";
import { addCartItem } from "@/services/cart-service";
import {
  downloadOrderInvoicePdf,
  getOrderDetail,
} from "@/services/order-service";
import type { OrderDetailResponse } from "@/types/order";

interface OrderDetailViewProps {
  orderCode: string;
  autoPay: boolean;
}

export function OrderDetailView({ orderCode, autoPay }: OrderDetailViewProps) {
  const router = useRouter();
  const { user, isAuthenticated, isLoading: isAuthLoading } = useAuth();

  const [order, setOrder] = useState<OrderDetailResponse | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);
  const [loadError, setLoadError] = useState<{
    status: number | null;
    message: string;
  } | null>(null);

  const [copiedCode, setCopiedCode] = useState<boolean>(false);
  const [isDownloadingPdf, setIsDownloadingPdf] = useState<boolean>(false);
  const [invoiceError, setInvoiceError] = useState<string | null>(null);
  const [isReordering, setIsReordering] = useState<boolean>(false);
  const [cancelModalOpen, setCancelModalOpen] = useState<boolean>(false);

  const fetchOrder = useCallback(
    async (options?: { silent?: boolean }) => {
      const silent = options?.silent ?? false;
      if (silent) {
        setIsRefreshing(true);
      } else {
        setIsLoading(true);
        setLoadError(null);
      }

      try {
        const detail = await getOrderDetail(orderCode);
        setOrder(detail);
        setLoadError(null);
      } catch (error: unknown) {
        if (!silent) {
          const status =
            error instanceof ApiClientError ? error.status : null;
          setLoadError({
            status,
            message: getFriendlyErrorMessage(error),
          });
        }
      } finally {
        if (silent) {
          setIsRefreshing(false);
        } else {
          setIsLoading(false);
        }
      }
    },
    [orderCode]
  );

  useEffect(() => {
    if (isAuthLoading) return;
    if (!isAuthenticated || !user) return;
    const timer = window.setTimeout(() => void fetchOrder({ silent: false }), 0);
    return () => window.clearTimeout(timer);
  }, [isAuthLoading, isAuthenticated, user, fetchOrder]);

  const handleCopyOrderCode = async (soDonHang: string) => {
    try {
      await navigator.clipboard.writeText(soDonHang);
      setCopiedCode(true);
      setTimeout(() => setCopiedCode(false), 2000);
    } catch {
      // Bỏ qua nếu trình duyệt chặn clipboard
    }
  };

  const handleDownloadInvoice = async () => {
    if (!order || isDownloadingPdf) return;
    setIsDownloadingPdf(true);
    setInvoiceError(null);
    try {
      const blob = await downloadOrderInvoicePdf(order.soDonHang);
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = `invoice-${order.soDonHang}.pdf`;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      URL.revokeObjectURL(url);
    } catch (error: unknown) {
      setInvoiceError(getFriendlyErrorMessage(error));
    } finally {
      setIsDownloadingPdf(false);
    }
  };

  const handleReorder = async () => {
    if (!order || isReordering || order.items.length === 0) return;
    setIsReordering(true);
    setInvoiceError(null);
    let addedCount = 0;
    let lastError: string | null = null;
    for (const item of order.items) {
      try {
        await addCartItem({
          maHopQua: item.maHopQua,
          maThietKe: item.maThietKe,
          soLuong: item.soLuong,
        });
        addedCount += 1;
      } catch (error: unknown) {
        lastError = getFriendlyErrorMessage(error);
      }
    }
    setIsReordering(false);
    if (addedCount > 0) {
      router.push("/cart");
    } else {
      setInvoiceError(lastError ?? "Không thể thêm lại sản phẩm vào giỏ.");
    }
  };

  if (isAuthLoading || (isAuthenticated && !order && (isLoading || !loadError))) {
    return (
      <section className="mx-auto max-w-7xl space-y-5 px-4 py-10 sm:px-6 lg:px-8">
        <div className="h-10 w-72 animate-pulse rounded-xl bg-page" />
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-8">
            <div className="h-56 animate-pulse rounded-2xl bg-page" />
            <div className="h-56 animate-pulse rounded-2xl bg-page" />
          </div>
          <div className="lg:col-span-4">
            <div className="h-72 animate-pulse rounded-2xl bg-page" />
          </div>
        </div>
      </section>
    );
  }

  if (!isAuthenticated || !user) {
    return (
      <section className="mx-auto max-w-3xl px-4 py-16 sm:px-6 lg:px-8">
        <Card className="rounded-2xl border-border bg-surface text-center shadow-xs">
          <CardContent className="flex flex-col items-center gap-4 px-6 py-12">
            <h1 className="text-2xl font-bold text-ink">
              Đăng nhập để xem chi tiết đơn hàng
            </h1>
            <p className="max-w-md text-sm text-muted-foreground">
              Vui lòng dùng tài khoản đã đặt đơn.
            </p>
            <div className="mt-2 flex flex-wrap justify-center gap-3">
              <Link
                href={"/login?next=" + encodeURIComponent("/orders/" + orderCode)}
                className={cn(
                  buttonVariants({ size: "lg" }),
                  "bg-primary font-semibold text-white hover:opacity-95"
                )}
              >
                <LogIn className="h-4 w-4" aria-hidden="true" />
                <span>Đăng nhập</span>
              </Link>
              <Link
                href="/orders"
                className={cn(
                  buttonVariants({ variant: "outline", size: "lg" }),
                  "font-semibold"
                )}
              >
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                <span>Danh sách đơn hàng</span>
              </Link>
            </div>
          </CardContent>
        </Card>
      </section>
    );
  }

  if (loadError && !order) {
    const isNotFoundOrForbidden =
      loadError.status === 403 || loadError.status === 404;

    return (
      <section className="mx-auto max-w-3xl px-4 py-16 sm:px-6 lg:px-8">
        <Card className="rounded-2xl border-red-200 bg-surface text-center shadow-xs">
          <CardContent className="flex flex-col items-center gap-4 px-6 py-12">
            <AlertCircle className="h-10 w-10 text-red-600" aria-hidden="true" />
            <div className="space-y-1">
              <h1 className="text-xl font-bold text-ink">
                {loadError.status === 403
                  ? "Bạn không có quyền xem đơn hàng này"
                  : loadError.status === 404
                    ? "Không tìm thấy đơn hàng"
                    : "Không thể tải chi tiết đơn hàng"}
              </h1>
              <p className="text-sm text-muted-foreground">
                {loadError.message}
              </p>
            </div>
            <div className="flex flex-wrap justify-center gap-3">
              <Link
                href="/orders"
                className={cn(
                  buttonVariants({ variant: "outline", size: "default" }),
                  "font-semibold"
                )}
              >
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                <span>Đơn hàng của tôi</span>
              </Link>
              {!isNotFoundOrForbidden ? (
                <Button
                  type="button"
                  onClick={() => void fetchOrder({ silent: false })}
                  className="bg-primary font-semibold text-white"
                >
                  <RefreshCw className="h-4 w-4" aria-hidden="true" />
                  <span>Thử lại</span>
                </Button>
              ) : null}
            </div>
          </CardContent>
        </Card>
      </section>
    );
  }

  if (!order) {
    return null;
  }

  const normalizedStatus = normalizeStatus(order.trangThai);
  const statusMeta = getOrderStatusMeta(order.trangThai);
  const showInvoiceButton = canDownloadInvoice(order.trangThai);
  const statusSteps = [
    { key: "pending", label: "Đặt hàng" },
    { key: "paid", label: "Thanh toán" },
    { key: "preparing", label: "Chuẩn bị quà" },
    { key: "shipping", label: "Đang giao" },
    { key: "delivered", label: "Hoàn tất" },
  ] as const;
  const activeStepIndex = statusSteps.findIndex(
    (step) => step.key === normalizedStatus
  );

  return (
    <section className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      <div className="space-y-4">
        <Link
          href="/orders"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground transition hover:text-primary"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>Quay lại đơn hàng</span>
        </Link>

        <div className="rounded-[12px] border border-border bg-white p-5 shadow-[0_2px_12px_rgba(50,32,43,0.03)]">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="font-mono text-xl font-bold text-ink sm:text-2xl">
                {order.soDonHang}
              </h1>
              <button
                type="button"
                onClick={() => void handleCopyOrderCode(order.soDonHang)}
                aria-label="Sao chép mã đơn hàng"
                className="inline-flex items-center gap-1 rounded-lg border border-border bg-page px-2 py-1 text-xs font-medium text-muted-foreground transition hover:text-ink"
              >
                {copiedCode ? (
                  <Check className="h-3.5 w-3.5 text-emerald-600" />
                ) : (
                  <Copy className="h-3.5 w-3.5" />
                )}
                <span>{copiedCode ? "Đã chép" : "Sao chép"}</span>
              </button>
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
              Đặt lúc:{" "}
              <span className="font-mono font-medium text-ink">
                {formatIsoDateTimeVi(order.ngayTao) || order.ngayTao}
              </span>
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={isRefreshing}
              onClick={() => void fetchOrder({ silent: true })}
              className="font-semibold"
            >
              <RefreshCw
                className={cn("h-4 w-4", isRefreshing && "animate-spin")}
                aria-hidden="true"
              />
              <span>Tải lại</span>
            </Button>

            {order.items.length > 0 ? (
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={isReordering}
                onClick={() => void handleReorder()}
                className="border-primary/40 font-semibold text-primary hover:bg-primary/5"
              >
                {isReordering ? (
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                ) : (
                  <RotateCcw className="h-4 w-4" aria-hidden="true" />
                )}
                <span>{isReordering ? "Đang thêm..." : "Đặt lại đơn này"}</span>
              </Button>
            ) : null}

            {showInvoiceButton ? (
              <Button
                type="button"
                size="sm"
                disabled={isDownloadingPdf}
                onClick={() => void handleDownloadInvoice()}
                className="bg-primary font-semibold text-white hover:opacity-95"
              >
                {isDownloadingPdf ? (
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                ) : (
                  <Download className="h-4 w-4" aria-hidden="true" />
                )}
                <span>
                  {isDownloadingPdf ? "Đang tải PDF..." : "Tải hóa đơn PDF"}
                </span>
              </Button>
            ) : null}

            {order.choPhepTuHuy ? (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setCancelModalOpen(true)}
                className="border-red-300 font-semibold text-red-700 hover:bg-red-50"
              >
                <Ban className="h-4 w-4" aria-hidden="true" />
                <span>Hủy đơn hàng</span>
              </Button>
            ) : null}
          </div>
          </div>

          {activeStepIndex >= 0 ? (
            <ol className="mt-5 grid grid-cols-5 gap-2 border-t border-border pt-4">
              {statusSteps.map((step, idx) => {
                const done = idx <= activeStepIndex;
                const current = idx === activeStepIndex;
                return (
                  <li key={step.key} className="flex flex-col items-center text-center">
                    <span
                      className={cn(
                        "flex h-7 w-7 items-center justify-center rounded-full text-xs font-bold",
                        done
                          ? "bg-primary text-white"
                          : "border border-border bg-[#faf6f3] text-muted-foreground"
                      )}
                    >
                      {idx < activeStepIndex ? (
                        <Check className="h-3.5 w-3.5" />
                      ) : (
                        idx + 1
                      )}
                    </span>
                    <span
                      className={cn(
                        "mt-1.5 text-[11px] leading-tight sm:text-xs",
                        current
                          ? "font-bold text-primary"
                          : done
                            ? "font-medium text-ink"
                            : "text-muted-foreground"
                      )}
                    >
                      {step.label}
                    </span>
                  </li>
                );
              })}
            </ol>
          ) : null}
        </div>

        {invoiceError ? (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-800"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
            <span>{invoiceError}</span>
          </div>
        ) : null}
      </div>

      {/* Banner trạng thái đặc biệt */}
      {normalizeStatus(order.thanhToan?.trangThai) === "refund_pending" ? (
        <div
          role="status"
          className="flex items-start gap-3 rounded-2xl border border-orange-300 bg-orange-50 px-4 py-3.5 text-sm font-medium text-orange-950"
        >
          <AlertTriangle
            className="mt-0.5 h-5 w-5 shrink-0 text-orange-700"
            aria-hidden="true"
          />
          <span>
            Khoản thanh toán đang chờ hoàn tiền.
          </span>
        </div>
      ) : null}

      {normalizedStatus === "cancelled" && order.lyDoHuy ? (
        <div
          role="status"
          className="flex items-start gap-3 rounded-2xl border border-red-200 bg-red-50 px-4 py-3.5 text-sm text-red-900"
        >
          <Ban
            className="mt-0.5 h-5 w-5 shrink-0 text-red-600"
            aria-hidden="true"
          />
          <div>
            <p className="font-semibold">Đơn hàng đã bị hủy</p>
            <p className="mt-0.5 text-xs text-red-800">
              Lý do hủy: {order.lyDoHuy}
            </p>
          </div>
        </div>
      ) : null}

      {/* Khối thanh toán PayOS VietQR khi đơn pending */}
      {normalizedStatus === "pending" ? (
        <PayOsPaymentPanel
          order={order}
          autoStart={autoPay}
          onOrderUpdated={() => fetchOrder({ silent: true })}
        />
      ) : null}

      {/* Bố cục chi tiết 2 cột */}
      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
        <div className="lg:col-span-8">
          <OrderDetailItemsAndShipments order={order} />
          {order.thanhToan?.trangThai.toLowerCase() === "paid" && ["paid","preparing","shipping","delivered"].includes(normalizedStatus) &&
            <Activity action="purchase" id={order.maDonHang}/>}
          {normalizedStatus === "delivered" && <MyReviews key={order.soDonHang} order={order}/>}
        </div>
        <aside className="lg:col-span-4">
          <OrderFinancialSidebar order={order} />
        </aside>
      </div>


      {/* Modal hủy đơn */}
      <CancelOrderModal
        open={cancelModalOpen}
        soDonHang={order.soDonHang}
        trangThai={order.trangThai}
        onClose={() => setCancelModalOpen(false)}
        onCancelled={() => fetchOrder({ silent: true })}
      />
    </section>
  );
}
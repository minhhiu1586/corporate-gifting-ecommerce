"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  AlertCircle,
  AlertTriangle,
  Check,
  Clock,
  Copy,
  ExternalLink,
  Loader2,
  QrCode,
  RefreshCw,
} from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ApiClientError, getFriendlyErrorMessage } from "@/lib/api-client";
import { formatVnd } from "@/lib/catalog-utils";
import {
  formatCountdownMmSs,
  normalizeStatus,
  parsePayOsDeadlineMs,
} from "@/lib/order-status";
import { cn } from "@/lib/utils";
import { createPayOsPayment } from "@/services/order-service";
import type { OrderDetailResponse, PayOsCreateResponse } from "@/types/order";

interface PayOsPaymentPanelProps {
  order: OrderDetailResponse;
  autoStart: boolean;
  onOrderUpdated: () => Promise<void>;
}

const POLL_INTERVAL_MS = 8000;

function isRenderableImageUrl(value: string): boolean {
  const trimmed = value.trim();
  return /^(https?:\/\/|data:image\/)/i.test(trimmed);
}

export function PayOsPaymentPanel({
  order,
  autoStart,
  onOrderUpdated,
}: PayOsPaymentPanelProps) {
  const isPending = normalizeStatus(order.trangThai) === "pending";

  const [payOsData, setPayOsData] = useState<PayOsCreateResponse | null>(null);
  const [isCreatingQr, setIsCreatingQr] = useState<boolean>(false);
  const [isCheckingStatus, setIsCheckingStatus] = useState<boolean>(false);
  const [qrImgFailed, setQrImgFailed] = useState<boolean>(false);
  const [errorState, setErrorState] = useState<{
    message: string;
    canRetry: boolean;
  } | null>(null);

  const [remainingMs, setRemainingMs] = useState<number | null>(null);
  const [isExpired, setIsExpired] = useState<boolean>(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const autoStartedRef = useRef<boolean>(false);
  const expiredSyncedRef = useRef<boolean>(false);
  const onOrderUpdatedRef = useRef(onOrderUpdated);
  onOrderUpdatedRef.current = onOrderUpdated;

  const handleCreatePayOs = useCallback(async () => {
    setIsCreatingQr(true);
    setErrorState(null);
    setQrImgFailed(false);
    try {
      const response = await createPayOsPayment(order.soDonHang);
      setPayOsData(response);
    } catch (error: unknown) {
      if (error instanceof ApiClientError) {
        if (error.status === 400) {
          setErrorState({
            message:
              error.message ||
              "Đơn hàng đã hết hạn thanh toán hoặc không còn ở trạng thái chờ thanh toán.",
            canRetry: false,
          });
          void onOrderUpdatedRef.current();
        } else if (error.status === 503) {
          setErrorState({
            message:
              error.message ||
              "Cổng thanh toán PayOS đang tạm gián đoạn. Vui lòng thử lại sau giây lát.",
            canRetry: true,
          });
        } else {
          setErrorState({
            message: error.message,
            canRetry: true,
          });
        }
      } else {
        setErrorState({
          message: getFriendlyErrorMessage(error),
          canRetry: true,
        });
      }
    } finally {
      setIsCreatingQr(false);
    }
  }, [order.soDonHang]);

  // Tự khởi tạo đúng 1 lần khi đi từ /checkout sang ?pay=1
  useEffect(() => {
    if (!isPending || !autoStart || autoStartedRef.current) {
      return;
    }
    autoStartedRef.current = true;
    void handleCreatePayOs();
  }, [isPending, autoStart, handleCreatePayOs]);

  // Đồng hồ đếm ngược 15 phút từ ngayTao (chạy hoàn toàn trên Client)
  useEffect(() => {
    if (!isPending) {
      return;
    }

    const deadlineMs = parsePayOsDeadlineMs(order.ngayTao);
    if (deadlineMs === null) {
      setRemainingMs(null);
      setIsExpired(false);
      return;
    }

    const tick = () => {
      const diff = deadlineMs - Date.now();
      if (diff <= 0) {
        setRemainingMs(0);
        setIsExpired(true);
        if (!expiredSyncedRef.current) {
          expiredSyncedRef.current = true;
          void onOrderUpdatedRef.current();
        }
        return true;
      }
      setRemainingMs(diff);
      setIsExpired(false);
      return false;
    };

    const alreadyExpired = tick();
    if (alreadyExpired) {
      return;
    }

    const intervalId = setInterval(() => {
      if (tick()) {
        clearInterval(intervalId);
      }
    }, 1000);

    return () => clearInterval(intervalId);
  }, [isPending, order.ngayTao]);

  // Auto-polling mỗi 8 giây khi đang mở QR và còn trong hạn 15 phút
  useEffect(() => {
    if (!isPending || !payOsData || isExpired) {
      return;
    }

    const pollId = setInterval(() => {
      void onOrderUpdatedRef.current();
    }, POLL_INTERVAL_MS);

    return () => clearInterval(pollId);
  }, [isPending, payOsData, isExpired]);

  const handleManualCheck = async () => {
    setIsCheckingStatus(true);
    try {
      await onOrderUpdated();
    } finally {
      setIsCheckingStatus(false);
    }
  };

  const handleCopy = async (key: string, value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedKey(key);
      setTimeout(() => {
        setCopiedKey((prev) => (prev === key ? null : prev));
      }, 2000);
    } catch {
      // Bỏ qua nếu trình duyệt chặn clipboard
    }
  };

  if (!isPending) {
    return null;
  }

  const qrValue = payOsData?.qrCode?.trim() ?? "";
  const showQrAsImage =
    qrValue.length > 0 && isRenderableImageUrl(qrValue) && !qrImgFailed;

  return (
    <Card className="rounded-2xl border-amber-300 bg-surface shadow-xs">
      <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-3 border-b border-border bg-amber-50/70 pb-4">
        <div className="flex items-center gap-2.5">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary text-white">
            <QrCode className="h-5 w-5" aria-hidden="true" />
          </span>
          <div>
            <CardTitle className="text-base font-bold text-ink">
              Thanh toán chuyển khoản PayOS VietQR
            </CardTitle>
            <p className="text-xs text-muted-foreground">
              Hệ thống tự động xác nhận ngay sau khi giao dịch thành công
            </p>
          </div>
        </div>

        {remainingMs !== null ? (
          <div
            className={cn(
              "inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 font-mono text-sm font-bold",
              isExpired
                ? "border-red-300 bg-red-50 text-red-800"
                : "border-amber-300 bg-white text-amber-900"
            )}
          >
            <Clock className="h-4 w-4" aria-hidden="true" />
            <span>
              {isExpired ? "00:00" : formatCountdownMmSs(remainingMs)}
            </span>
          </div>
        ) : null}
      </CardHeader>

      <CardContent className="space-y-4 pt-5">
        {isExpired ? (
          <div
            role="alert"
            className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-900"
          >
            <div className="flex items-start gap-2.5 font-medium">
              <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-red-600" />
              <span>
                Đơn hàng đã quá hạn thanh toán 15 phút. Hệ thống đang đồng bộ
                trạng thái mới nhất từ máy chủ.
              </span>
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={isCheckingStatus}
              onClick={() => void handleManualCheck()}
              className="border-red-300 bg-white text-red-900 hover:bg-red-100"
            >
              <RefreshCw
                className={cn("h-4 w-4", isCheckingStatus && "animate-spin")}
              />
              <span>Đồng bộ trạng thái</span>
            </Button>
          </div>
        ) : (
          <>
            {errorState ? (
              <div
                role="alert"
                className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50 p-3.5 text-xs font-medium text-red-800"
              >
                <div className="flex items-start gap-2">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
                  <span>{errorState.message}</span>
                </div>
                {errorState.canRetry ? (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={isCreatingQr}
                    onClick={() => void handleCreatePayOs()}
                    className="h-8 border-red-300 bg-white text-xs text-red-900 hover:bg-red-100"
                  >
                    <RefreshCw className="h-3.5 w-3.5" />
                    <span>Thử lại</span>
                  </Button>
                ) : null}
              </div>
            ) : null}

            {!payOsData ? (
              <div className="flex flex-col items-start justify-between gap-3 rounded-xl border border-border bg-page/60 p-4 sm:flex-row sm:items-center">
                <div className="space-y-1">
                  <p className="text-sm font-semibold text-ink">
                    Số tiền cần thanh toán:{" "}
                    <span className="font-mono text-primary">
                      {formatVnd(order.tongThanhToan)}
                    </span>
                  </p>
                  <p className="text-xs text-muted-foreground">
                    Mở mã VietQR PayOS còn hiệu lực để thanh toán nhanh qua ứng
                    dụng ngân hàng.
                  </p>
                </div>
                <Button
                  type="button"
                  disabled={isCreatingQr}
                  onClick={() => void handleCreatePayOs()}
                  className="shrink-0 bg-primary font-semibold text-white hover:opacity-95"
                >
                  {isCreatingQr ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <QrCode className="h-4 w-4" />
                  )}
                  <span>
                    {isCreatingQr
                      ? "Đang khởi tạo mã VietQR..."
                      : "Tạo / Mở lại mã VietQR PayOS"}
                  </span>
                </Button>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-5 md:grid-cols-12">
                {/* Cột QR / chuỗi VietQR */}
                <div className="flex flex-col items-center justify-center rounded-xl border border-border bg-page/60 p-4 md:col-span-5">
                  {showQrAsImage ? (
                    <img
                      src={qrValue}
                      alt={`Mã VietQR thanh toán đơn ${order.soDonHang}`}
                      onError={() => setQrImgFailed(true)}
                      className="h-52 w-52 rounded-xl border border-border bg-white object-contain p-2"
                    />
                  ) : qrValue.length > 0 ? (
                    <div className="w-full space-y-2.5 text-center">
                      <p className="text-xs font-semibold text-ink">
                        Dữ liệu mã VietQR (EMVCo)
                      </p>
                      <div className="max-h-28 overflow-y-auto break-all rounded-lg border border-border bg-surface p-2.5 text-left font-mono text-[11px] text-muted-foreground">
                        {qrValue}
                      </div>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => void handleCopy("qr-text", qrValue)}
                        className="h-8 text-xs font-semibold"
                      >
                        {copiedKey === "qr-text" ? (
                          <Check className="h-3.5 w-3.5 text-emerald-600" />
                        ) : (
                          <Copy className="h-3.5 w-3.5" />
                        )}
                        <span>
                          {copiedKey === "qr-text"
                            ? "Đã sao chép chuỗi VietQR"
                            : "Sao chép chuỗi VietQR"}
                        </span>
                      </Button>
                      <p className="text-[11px] text-muted-foreground">
                        Bấm nút &ldquo;Mở cổng thanh toán PayOS&rdquo; bên cạnh
                        để quét mã QR trực tiếp trên trang PayOS.
                      </p>
                    </div>
                  ) : (
                    <p className="text-center text-xs text-muted-foreground">
                      Vui lòng bấm &ldquo;Mở cổng thanh toán PayOS&rdquo; để
                      hoàn tất chuyển khoản.
                    </p>
                  )}
                </div>

                {/* Cột thông tin giao dịch & hành động */}
                <div className="flex flex-col justify-between space-y-4 md:col-span-7">
                  <div className="space-y-2.5 rounded-xl border border-border bg-page/40 p-4 text-sm">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-muted-foreground">
                        Mã giao dịch
                      </span>
                      <div className="flex items-center gap-1.5">
                        <span className="font-mono font-bold text-ink">
                          {payOsData.maGiaoDich}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            void handleCopy("tx-code", payOsData.maGiaoDich)
                          }
                          aria-label="Sao chép mã giao dịch"
                          className="rounded-lg p-1 text-muted-foreground transition hover:bg-page hover:text-ink"
                        >
                          {copiedKey === "tx-code" ? (
                            <Check className="h-3.5 w-3.5 text-emerald-600" />
                          ) : (
                            <Copy className="h-3.5 w-3.5" />
                          )}
                        </button>
                      </div>
                    </div>

                    <div className="flex items-baseline justify-between gap-2">
                      <span className="text-muted-foreground">
                        Số tiền thanh toán
                      </span>
                      <span className="font-mono text-xl font-bold text-primary">
                        {formatVnd(payOsData.soTien)}
                      </span>
                    </div>

                    <p className="text-xs text-muted-foreground">
                      Trang tự động kiểm tra trạng thái mỗi 8 giây trong thời
                      hạn 15 phút.
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5">
                    <a
                      href={payOsData.checkoutUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={cn(
                        buttonVariants({ size: "default" }),
                        "bg-primary font-semibold text-white hover:opacity-95"
                      )}
                    >
                      <ExternalLink className="h-4 w-4" aria-hidden="true" />
                      <span>Mở cổng thanh toán PayOS</span>
                    </a>

                    <Button
                      type="button"
                      variant="outline"
                      disabled={isCheckingStatus}
                      onClick={() => void handleManualCheck()}
                      className="font-semibold"
                    >
                      <RefreshCw
                        className={cn(
                          "h-4 w-4",
                          isCheckingStatus && "animate-spin"
                        )}
                        aria-hidden="true"
                      />
                      <span>Tôi đã thanh toán — Kiểm tra ngay</span>
                    </Button>
                  </div>
                </div>
              </div>
            )}
          </>
        )}
      </CardContent>
    </Card>
  );
}
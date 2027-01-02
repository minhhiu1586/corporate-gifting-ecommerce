"use client";
import { waitForPayment } from "@/lib/tracker";

import Image from "next/image";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  AlertCircle,
  AlertTriangle,
  ArrowRight,
  Check,
  CheckCircle2,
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
import { parseVietQrPayload } from "@/lib/vietqr";
import {
  formatCountdownMmSs,
  normalizeStatus,
  parsePayOsDeadlineMs,
} from "@/lib/order-status";
import { cn } from "@/lib/utils";
import { checkPayOsPayment, createPayOsPayment } from "@/services/order-service";
import type { OrderDetailResponse, PayOsCreateResponse } from "@/types/order";

interface PayOsPaymentPanelProps {
  order: OrderDetailResponse;
  autoStart: boolean;
  onOrderUpdated: () => Promise<void>;
}

const POLL_INTERVAL_MS = 4000;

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
  const [checkMessage, setCheckMessage] = useState("");
  const [paymentConfirmed, setPaymentConfirmed] = useState<boolean>(false);
  const [redirectSeconds, setRedirectSeconds] = useState<number>(3);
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
  const pollingInFlightRef = useRef<boolean>(false);
  const onOrderUpdatedRef = useRef(onOrderUpdated);
  useEffect(() => {
    onOrderUpdatedRef.current = onOrderUpdated;
  }, [onOrderUpdated]);

  const handleCreatePayOs = useCallback(async () => {
    setIsCreatingQr(true);
    setErrorState(null);
    setQrImgFailed(false);
    try {
      const response = await createPayOsPayment(order.soDonHang);
      waitForPayment(order.maDonHang);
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
  }, [order.soDonHang, order.maDonHang]);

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

    let timer: number;
    const refresh = () => {
      if (!tick()) timer = window.setTimeout(refresh, 1000);
    };
    timer = window.setTimeout(refresh, 0);
    return () => window.clearTimeout(timer);
  }, [isPending, order.ngayTao]);

  useEffect(() => {
    if (!isPending || !payOsData || isExpired || paymentConfirmed) {
      return;
    }

    let active = true;
    const pollId = setInterval(() => {
      if (pollingInFlightRef.current) return;
      pollingInFlightRef.current = true;
      void (async () => {
        try {
          const paid = await checkPayOsPayment(order.soDonHang);
          if (active && paid) {
            setPaymentConfirmed(true);
            setRedirectSeconds(3);
          }
        } catch {
          if (active) {
            setCheckMessage("Chưa thể xác minh. Đừng chuyển tiền lại.");
          }
        } finally {
          pollingInFlightRef.current = false;
        }
      })();
    }, POLL_INTERVAL_MS);

    return () => {
      active = false;
      clearInterval(pollId);
    };
  }, [isPending, payOsData, isExpired, paymentConfirmed, order.soDonHang]);

  useEffect(() => {
    if (!paymentConfirmed) return;
    if (redirectSeconds <= 0) {
      void onOrderUpdatedRef.current();
      return;
    }
    const timer = window.setTimeout(() => {
      setRedirectSeconds((s) => s - 1);
    }, 1000);
    return () => window.clearTimeout(timer);
  }, [paymentConfirmed, redirectSeconds]);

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

  if (paymentConfirmed) {
    return (
      <Card className="overflow-hidden rounded-2xl border-emerald-300 bg-white shadow-md">
        <CardContent className="flex flex-col items-center px-6 py-10 text-center">
          <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-emerald-100 text-emerald-600 ring-8 ring-emerald-50">
            <CheckCircle2 className="h-9 w-9" aria-hidden="true" />
          </div>
          <h3 className="text-xl font-bold text-ink">
            Thanh toán thành công!
          </h3>
          <p className="mt-2 max-w-md text-sm text-muted-foreground">
            Cảm ơn bạn đã đặt hàng tại Quà Tặng Việt. Đơn hàng đã được ghi nhận và chuyển sang bước chuẩn bị quà.
          </p>

          <div className="mt-5 flex flex-wrap items-center justify-center gap-6 rounded-xl border border-emerald-200 bg-emerald-50/60 px-6 py-3.5 text-sm">
            <div>
              <span className="block text-xs text-muted-foreground">Mã đơn hàng</span>
              <strong className="font-mono text-ink">{order.soDonHang}</strong>
            </div>
            <div className="h-8 w-px bg-emerald-200" aria-hidden="true" />
            <div>
              <span className="block text-xs text-muted-foreground">Số tiền đã thanh toán</span>
              <strong className="font-mono text-emerald-700">
                {formatVnd(payOsData?.soTien ?? order.tongThanhToan)}
              </strong>
            </div>
          </div>

          <p className="mt-5 text-xs text-muted-foreground">
            Tự động chuyển sang chi tiết đơn hàng sau{" "}
            <strong className="font-mono text-ink">{Math.max(0, redirectSeconds)}</strong> giây...
          </p>

          <Button
            type="button"
            onClick={() => void onOrderUpdatedRef.current()}
            className="mt-4 bg-emerald-600 font-semibold text-white hover:bg-emerald-700"
          >
            <span>Xem chi tiết đơn hàng ngay</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Button>
        </CardContent>
      </Card>
    );
  }

  const qrValue = payOsData?.qrCode?.trim() ?? "";
  const parsedQr = parseVietQrPayload(qrValue);
  const resolvedQrImageUrl =
    qrValue.length > 0 && !qrImgFailed
      ? isRenderableImageUrl(qrValue)
        ? qrValue
        : `https://api.qrserver.com/v1/create-qr-code/?size=240x240&margin=10&data=${encodeURIComponent(qrValue)}`
      : null;
  const showQrAsImage = Boolean(resolvedQrImageUrl);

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
              Chuyển khoản qua PayOS sẽ trừ tiền thật.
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
        {checkMessage && <p role="status" className="text-sm text-amber-900">{checkMessage}</p>}
        {isExpired ? (
          <div
            role="alert"
            className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-900"
          >
            <div className="flex items-start gap-2.5 font-medium">
              <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-red-600" />
              <span>
                Đã hết thời gian thanh toán.
              </span>
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => void onOrderUpdated()}
              className="border-red-300 bg-white text-red-900 hover:bg-red-100"
            >
              <RefreshCw className="h-4 w-4" />
              <span>Cập nhật trạng thái</span>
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
                    Quét mã bằng ứng dụng ngân hàng.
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
                  {showQrAsImage && resolvedQrImageUrl ? (
                    <div className="flex flex-col items-center rounded-xl border border-border bg-white p-4 shadow-xs">
                      <span className="mb-2 inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-primary">
                        <QrCode className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>VietQR · PayOS</span>
                      </span>
                      <Image unoptimized width={224} height={224}
                        src={resolvedQrImageUrl}
                        alt={`Mã VietQR thanh toán đơn ${order.soDonHang}`}
                        onError={() => setQrImgFailed(true)}
                        className="h-48 w-48 object-contain"
                      />
                      <span className="mt-2 text-[11px] font-medium text-muted-foreground">
                        Mở app ngân hàng để quét mã
                      </span>
                    </div>
                  ) : qrValue.length > 0 ? (
                    <div className="w-full space-y-2.5 text-center">
                      <p className="text-xs font-semibold text-ink">
                        Mã thanh toán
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

                <div className="flex flex-col justify-between space-y-4 md:col-span-7">
                  <div className="divide-y divide-border/80 rounded-xl border border-border bg-[#faf6f3]/70 px-4 py-1 text-sm">
                    <div className="flex items-center justify-between gap-2 py-2.5">
                      <span className="text-muted-foreground">Ngân hàng</span>
                      <span className="font-semibold text-ink">
                        {parsedQr.bankName ?? "Ngân hàng hỗ trợ VietQR"}
                      </span>
                    </div>
                    {payOsData.tenChuTaiKhoan || parsedQr.accountName ? (
                      <div className="flex items-center justify-between gap-2 py-2.5">
                        <span className="text-muted-foreground">Chủ tài khoản</span>
                        <span className="font-semibold text-ink">
                          {payOsData.tenChuTaiKhoan || parsedQr.accountName}
                        </span>
                      </div>
                    ) : null}
                    {parsedQr.accountNumber ? (
                      <div className="flex items-center justify-between gap-2 py-2.5">
                        <span className="text-muted-foreground">Số tài khoản</span>
                        <div className="flex items-center gap-1.5">
                          <span className="font-mono font-bold text-ink">
                            {parsedQr.accountNumber}
                          </span>
                          <button
                            type="button"
                            onClick={() => void handleCopy("acc", parsedQr.accountNumber!)}
                            aria-label="Sao chép số tài khoản"
                            className="inline-flex h-6 w-6 items-center justify-center rounded text-muted-foreground hover:bg-white hover:text-primary"
                          >
                            {copiedKey === "acc" ? (
                              <Check className="h-3.5 w-3.5 text-emerald-600" />
                            ) : (
                              <Copy className="h-3.5 w-3.5" />
                            )}
                          </button>
                        </div>
                      </div>
                    ) : null}
                    <div className="flex items-center justify-between gap-2 py-2.5">
                      <span className="text-muted-foreground">Nội dung CK</span>
                      <div className="flex items-center gap-1.5">
                        <span className="font-mono font-semibold text-ink">
                          {parsedQr.description ?? order.soDonHang}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            void handleCopy(
                              "desc",
                              parsedQr.description ?? order.soDonHang
                            )
                          }
                          aria-label="Sao chép nội dung chuyển khoản"
                          className="inline-flex h-6 w-6 items-center justify-center rounded text-muted-foreground hover:bg-white hover:text-primary"
                        >
                          {copiedKey === "desc" ? (
                            <Check className="h-3.5 w-3.5 text-emerald-600" />
                          ) : (
                            <Copy className="h-3.5 w-3.5" />
                          )}
                        </button>
                      </div>
                    </div>
                    <div className="flex flex-wrap items-center justify-between gap-2 py-2.5">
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

                    <div className="flex items-center justify-between gap-2 py-3">
                      <span className="text-muted-foreground">
                        Số tiền thanh toán
                      </span>
                      <div className="flex items-center gap-1.5">
                        <span className="font-mono text-xl font-bold text-primary">
                          {formatVnd(payOsData.soTien)}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            void handleCopy("amt", String(payOsData.soTien))
                          }
                          aria-label="Sao chép số tiền"
                          className="inline-flex h-6 w-6 items-center justify-center rounded text-muted-foreground hover:bg-white hover:text-primary"
                        >
                          {copiedKey === "amt" ? (
                            <Check className="h-3.5 w-3.5 text-emerald-600" />
                          ) : (
                            <Copy className="h-3.5 w-3.5" />
                          )}
                        </button>
                      </div>
                    </div>
                  </div>

                  <p className="flex items-center gap-2 rounded-[8px] border border-emerald-200/80 bg-emerald-50/70 px-3.5 py-2 text-xs text-emerald-900">
                    <Loader2 className="h-3.5 w-3.5 shrink-0 animate-spin text-emerald-700" aria-hidden="true" />
                    <span>
                      Hệ thống đang tự động kiểm tra giao dịch và sẽ xác nhận ngay khi bạn chuyển khoản thành công.
                    </span>
                  </p>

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
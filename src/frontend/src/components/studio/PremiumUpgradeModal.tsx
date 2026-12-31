"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Crown,
  ExternalLink,
  Heart,
  Loader2,
  QrCode,
  RefreshCw,
  Sparkles,
  X,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { useAuth } from "@/contexts/AuthContext";
import {
  ApiClientError,
  getFriendlyErrorMessage,
  resolveMediaUrl,
} from "@/lib/api-client";
import { formatVnd } from "@/lib/catalog-utils";
import {
  createPremiumCheckout,
  getPremiumStatus,
} from "@/services/premium-service";
import type { PremiumCheckout, PremiumStatus } from "@/types/premium";

export interface PremiumUpgradeModalProps {
  open: boolean;
  onClose: () => void;
  premiumStatus: PremiumStatus | null;
  onStatusRefreshed: (next: PremiumStatus) => void;
}

const DEFAULT_PACKAGE_PRICE = 99_000;
const DEFAULT_PACKAGE_DAYS = 30;
const DEFAULT_SURCHARGE_PER_BOX = 15_000;
const DEFAULT_FAVORITE_LIMIT = 50;
const DEFAULT_COUNTDOWN_SECONDS = 15 * 60;
const ISO_DATETIME_REGEX =
  /^(\d{4})-(\d{2})-(\d{2})(?:[T ](\d{2}):(\d{2}))?/;

function formatIsoDateTimePure(iso: string | null | undefined): string | null {
  if (!iso) {
    return null;
  }
  const match = iso.trim().match(ISO_DATETIME_REGEX);
  if (!match) {
    return null;
  }
  const [, year, month, day, hour, minute] = match;
  if (hour && minute) {
    return `${day}/${month}/${year} ${hour}:${minute}`;
  }
  return `${day}/${month}/${year}`;
}

function formatCountdown(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const minutes = Math.floor(safe / 60);
  const seconds = safe % 60;
  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}

function isRenderableImageQr(rawQr: string): boolean {
  const trimmed = rawQr.trim();
  if (/^data:image\//i.test(trimmed)) {
    return true;
  }
  if (/^https?:\/\//i.test(trimmed) || trimmed.startsWith("/")) {
    return true;
  }
  return false;
}

function isSafeHttpUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl.trim());
    return parsed.protocol === "https:" || parsed.protocol === "http:";
  } catch {
    return false;
  }
}

function mapCheckoutError(error: unknown): string {
  if (error instanceof ApiClientError) {
    if (error.status === 401) {
      return "Phiên đăng nhập chưa hợp lệ hoặc đã hết hạn (401). Vui lòng đăng nhập để nâng cấp gói Premium.";
    }
    if (error.status === 400) {
      return (
        error.message ||
        "Không thể khởi tạo giao dịch nâng cấp Premium (400). Vui lòng kiểm tra trạng thái gói hiện tại."
      );
    }
    if (error.status === 503) {
      return "Cổng thanh toán PayOS đang tạm gián đoạn (503). Vui lòng thử lại sau ít phút.";
    }
    return error.message;
  }
  return getFriendlyErrorMessage(error);
}

export function PremiumUpgradeModal({
  open,
  onClose,
  premiumStatus,
  onStatusRefreshed,
}: PremiumUpgradeModalProps) {
  const { isAuthenticated } = useAuth();

  const [checkout, setCheckout] = useState<PremiumCheckout | null>(null);
  const [isCreatingCheckout, setIsCreatingCheckout] = useState<boolean>(false);
  const [isCheckingStatus, setIsCheckingStatus] = useState<boolean>(false);
  const [remainingSeconds, setRemainingSeconds] = useState<number>(0);
  const [qrImageBroken, setQrImageBroken] = useState<boolean>(false);
  const [copiedTx, setCopiedTx] = useState<boolean>(false);
  const [copiedQrText, setCopiedQrText] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isAuthError, setIsAuthError] = useState<boolean>(false);
  const [statusNotice, setStatusNotice] = useState<{
    type: "success" | "pending";
    text: string;
  } | null>(null);

  const hasAutoTriggeredRef = useRef<boolean>(false);

  const isBusy = isCreatingCheckout || isCheckingStatus;
  const isPremiumActive = premiumStatus?.conHieuLuc === true;

  const packagePrice = premiumStatus?.giaGoi ?? DEFAULT_PACKAGE_PRICE;
  const packageDays = premiumStatus?.soNgay ?? DEFAULT_PACKAGE_DAYS;
  const feePerBox = premiumStatus?.phiMoiHop ?? DEFAULT_SURCHARGE_PER_BOX;
  const favoriteLimit =
    premiumStatus?.gioiHanYeuThich ?? DEFAULT_FAVORITE_LIMIT;

  const handleCreateCheckout = useCallback(async () => {
    setErrorMessage(null);
    setIsAuthError(false);
    setStatusNotice(null);

    if (!isAuthenticated) {
      setIsAuthError(true);
      setErrorMessage(
        "Vui lòng đăng nhập để tạo mã thanh toán nâng cấp gói Premium."
      );
      return;
    }

    setIsCreatingCheckout(true);
    try {
      const data = await createPremiumCheckout();
      setCheckout(data);
      setQrImageBroken(false);
      setCopiedTx(false);
      setCopiedQrText(false);
    } catch (error: unknown) {
      if (error instanceof ApiClientError && error.status === 401) {
        setIsAuthError(true);
      }
      setErrorMessage(mapCheckoutError(error));
    } finally {
      setIsCreatingCheckout(false);
    }
  }, [isAuthenticated]);

  // Tự động tạo phiên thanh toán khi mở modal nếu chưa có phiên đang chờ và chưa kích hoạt Premium
  useEffect(() => {
    if (!open) {
      hasAutoTriggeredRef.current = false;
      setStatusNotice(null);
      setErrorMessage(null);
      return;
    }

    if (
      !isPremiumActive &&
      isAuthenticated &&
      !checkout &&
      !isCreatingCheckout &&
      !hasAutoTriggeredRef.current
    ) {
      hasAutoTriggeredRef.current = true;
      void handleCreateCheckout();
    }
  }, [
    open,
    isPremiumActive,
    isAuthenticated,
    checkout,
    isCreatingCheckout,
    handleCreateCheckout,
  ]);

  // Đóng modal bằng phím ESC
  useEffect(() => {
    if (!open) {
      return;
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !isBusy) {
        onClose();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [open, isBusy, onClose]);

  // Đồng hồ đếm ngược 15 phút tới hanThanhToan (chỉ chạy phía Client trong useEffect)
  useEffect(() => {
    if (!open || !checkout) {
      setRemainingSeconds(0);
      return;
    }

    const parsedDeadline = checkout.hanThanhToan
      ? Date.parse(checkout.hanThanhToan)
      : Number.NaN;
    const deadlineMs = Number.isFinite(parsedDeadline)
      ? parsedDeadline
      : Date.now() + DEFAULT_COUNTDOWN_SECONDS * 1000;

    const updateRemaining = () => {
      const diffSec = Math.max(0, Math.ceil((deadlineMs - Date.now()) / 1000));
      setRemainingSeconds(diffSec);
    };

    updateRemaining();
    const timerId = window.setInterval(updateRemaining, 1000);

    return () => {
      window.clearInterval(timerId);
    };
  }, [open, checkout]);

  const handleCopyTransactionCode = useCallback(async () => {
    if (!checkout) {
      return;
    }
    try {
      await navigator.clipboard.writeText(checkout.maGiaoDich);
      setCopiedTx(true);
      window.setTimeout(() => setCopiedTx(false), 2200);
    } catch {
      setCopiedTx(false);
    }
  }, [checkout]);

  const handleCopyQrText = useCallback(async () => {
    if (!checkout?.qrCode) {
      return;
    }
    try {
      await navigator.clipboard.writeText(checkout.qrCode);
      setCopiedQrText(true);
      window.setTimeout(() => setCopiedQrText(false), 2200);
    } catch {
      setCopiedQrText(false);
    }
  }, [checkout]);

  const handleCheckStatus = useCallback(async () => {
    setErrorMessage(null);
    setIsAuthError(false);
    setStatusNotice(null);

    if (!isAuthenticated) {
      setIsAuthError(true);
      setErrorMessage("Vui lòng đăng nhập để kiểm tra trạng thái gói Premium.");
      return;
    }

    setIsCheckingStatus(true);
    try {
      const latestStatus = await getPremiumStatus();
      if (latestStatus.conHieuLuc) {
        onStatusRefreshed(latestStatus);
        const expiryFormatted = formatIsoDateTimePure(latestStatus.hetHanLuc);
        setStatusNotice({
          type: "success",
          text: expiryFormatted
            ? `Chúc mừng! Gói Premium của bạn đã được kích hoạt đến ${expiryFormatted}.`
            : "Chúc mừng! Gói Premium của bạn đã được kích hoạt thành công.",
        });
      } else {
        setStatusNotice({
          type: "pending",
          text: "Hệ thống đang chờ PayOS xác nhận, vui lòng thử lại sau vài giây.",
        });
      }
    } catch (error: unknown) {
      if (error instanceof ApiClientError && error.status === 401) {
        setIsAuthError(true);
      }
      setErrorMessage(mapCheckoutError(error));
    } finally {
      setIsCheckingStatus(false);
    }
  }, [isAuthenticated, onStatusRefreshed]);

  if (!open) {
    return null;
  }

  const rawQr = checkout?.qrCode?.trim() ?? "";
  const canRenderQrImage =
    rawQr.length > 0 && isRenderableImageQr(rawQr) && !qrImageBroken;
  const resolvedQrImg = canRenderQrImage ? resolveMediaUrl(rawQr) : null;
  const safeCheckoutUrl =
    checkout && isSafeHttpUrl(checkout.checkoutUrl)
      ? checkout.checkoutUrl
      : null;
  const deadlineFormatted = formatIsoDateTimePure(checkout?.hanThanhToan);
  const currentExpiryFormatted = formatIsoDateTimePure(
    premiumStatus?.hetHanLuc
  );

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="premium-upgrade-modal-title"
      onClick={() => {
        if (!isBusy) {
          onClose();
        }
      }}
    >
      <div
        className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-xl border border-border bg-background p-5 shadow-2xl sm:p-6"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 border-b border-border pb-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-500/15 text-amber-600 dark:text-amber-400">
              <Crown className="h-5 w-5" />
            </div>
            <div>
              <h2
                id="premium-upgrade-modal-title"
                className="text-lg font-semibold text-foreground"
              >
                Nâng cấp gói Premium {packageDays} ngày
              </h2>
              <p className="text-sm text-muted-foreground">
                Mở khóa toàn bộ mẫu thiệp cao cấp và lưu trữ thiết kế yêu thích
                không giới hạn phụ phí.
              </p>
            </div>
          </div>

          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={onClose}
            disabled={isBusy}
            aria-label="Đóng cửa sổ nâng cấp Premium"
          >
            <X className="h-4 w-4" />
          </Button>
        </div>

        {/* Khối quyền lợi gói Premium */}
        <div className="mt-4 rounded-xl border border-amber-500/30 bg-amber-500/5 p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-amber-600 dark:text-amber-400" />
              <span className="text-sm font-semibold text-foreground">
                Quyền lợi gói Premium
              </span>
            </div>
            <Badge className="bg-amber-500 text-white hover:bg-amber-600">
              {formatVnd(packagePrice)} / {packageDays} ngày
            </Badge>
          </div>

          <ul className="mt-3 grid grid-cols-1 gap-2 text-sm sm:grid-cols-3">
            <li className="rounded-lg border border-border/70 bg-background/80 p-2.5">
              <p className="text-xs text-muted-foreground">Phụ phí mẫu thiệp</p>
              <p className="mt-0.5 font-semibold text-foreground">
                Miễn {formatVnd(feePerBox)}/hộp
              </p>
            </li>
            <li className="rounded-lg border border-border/70 bg-background/80 p-2.5">
              <p className="text-xs text-muted-foreground">Thời hạn sử dụng</p>
              <p className="mt-0.5 font-semibold text-foreground">
                {packageDays} ngày liên tục
              </p>
            </li>
            <li className="rounded-lg border border-border/70 bg-background/80 p-2.5">
              <p className="flex items-center gap-1 text-xs text-muted-foreground">
                <Heart className="h-3 w-3 text-rose-500" />
                Thiết kế yêu thích
              </p>
              <p className="mt-0.5 font-semibold text-foreground">
                Lưu tới {favoriteLimit} thiết kế
              </p>
            </li>
          </ul>
        </div>

        {/* Trạng thái đã kích hoạt */}
        {isPremiumActive && (
          <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-emerald-500/40 bg-emerald-500/10 p-4 text-sm text-emerald-700 dark:text-emerald-300">
            <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0" />
            <div>
              <p className="font-semibold">
                Tài khoản của bạn đang sử dụng gói Premium.
              </p>
              {currentExpiryFormatted && (
                <p className="mt-0.5 text-xs">
                  Hiệu lực đến: {currentExpiryFormatted}
                </p>
              )}
            </div>
          </div>
        )}

        {/* Chưa đăng nhập */}
        {!isAuthenticated && (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-500/40 bg-amber-500/10 p-4 text-sm">
            <p className="text-foreground">
              Bạn cần đăng nhập tài khoản Quà Tặng Việt trước khi thanh toán gói
              Premium.
            </p>
            <Link href="/login" className={buttonVariants({ size: "sm" })}>
              Đăng nhập ngay
            </Link>
          </div>
        )}

        {/* Thông báo lỗi */}
        {errorMessage && (
          <div
            role="alert"
            className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-destructive/40 bg-destructive/10 px-3.5 py-2.5 text-sm text-destructive"
          >
            <span>{errorMessage}</span>
            {isAuthError && (
              <Link href="/login" className={buttonVariants({ size: "sm" })}>
                Đăng nhập lại
              </Link>
            )}
          </div>
        )}

        {/* Thông báo kiểm tra trạng thái */}
        {statusNotice && (
          <div
            role="status"
            className={
              statusNotice.type === "success"
                ? "mt-4 flex items-center gap-2 rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-3.5 py-2.5 text-sm font-medium text-emerald-700 dark:text-emerald-300"
                : "mt-4 flex items-center gap-2 rounded-lg border border-amber-500/40 bg-amber-500/10 px-3.5 py-2.5 text-sm text-foreground"
            }
          >
            {statusNotice.type === "success" ? (
              <CheckCircle2 className="h-4 w-4 shrink-0" />
            ) : (
              <Clock className="h-4 w-4 shrink-0 text-amber-600" />
            )}
            <span>{statusNotice.text}</span>
          </div>
        )}

        {/* Phiên thanh toán VietQR / PayOS */}
        {!isPremiumActive && isAuthenticated && (
          <div className="mt-4 space-y-4">
            {isCreatingCheckout && !checkout ? (
              <div className="flex flex-col items-center justify-center gap-2 rounded-xl border border-border bg-muted/30 py-10">
                <Loader2 className="h-7 w-7 animate-spin text-primary" />
                <p className="text-sm text-muted-foreground">
                  Đang khởi tạo mã thanh toán VietQR qua PayOS...
                </p>
              </div>
            ) : checkout ? (
              <div className="rounded-xl border border-border bg-card p-4">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3">
                  <div>
                    <p className="text-xs text-muted-foreground">
                      Mã giao dịch
                    </p>
                    <div className="mt-0.5 flex items-center gap-2">
                      <code className="rounded bg-muted px-2 py-0.5 text-sm font-semibold text-foreground">
                        {checkout.maGiaoDich}
                      </code>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        className="h-7 px-2 text-xs"
                        onClick={() => void handleCopyTransactionCode()}
                      >
                        {copiedTx ? (
                          <>
                            <Check className="mr-1 h-3.5 w-3.5 text-emerald-600" />
                            Đã chép
                          </>
                        ) : (
                          <>
                            <Copy className="mr-1 h-3.5 w-3.5" />
                            Sao chép
                          </>
                        )}
                      </Button>
                    </div>
                  </div>

                  <div className="text-right">
                    <p className="text-xs text-muted-foreground">Số tiền</p>
                    <p className="text-lg font-bold text-primary">
                      {formatVnd(checkout.soTien)}
                    </p>
                  </div>
                </div>

                {/* Thanh đếm ngược hạn thanh toán */}
                <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-lg bg-muted/40 px-3 py-2 text-xs">
                  <div className="flex items-center gap-1.5 text-muted-foreground">
                    <Clock className="h-3.5 w-3.5 text-amber-600" />
                    <span>
                      {remainingSeconds > 0
                        ? "Thời gian còn lại để hoàn tất giao dịch:"
                        : "Phiên thanh toán đã hết hạn."}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span
                      className={
                        remainingSeconds > 0
                          ? "font-mono text-sm font-semibold text-foreground"
                          : "font-semibold text-destructive"
                      }
                    >
                      {formatCountdown(remainingSeconds)}
                    </span>
                    {deadlineFormatted && (
                      <span className="text-muted-foreground">
                        (Hạn: {deadlineFormatted})
                      </span>
                    )}
                  </div>
                </div>

                {/* Khu vực QR phòng thủ */}
                <div className="mt-4 flex flex-col items-center gap-4 sm:flex-row sm:items-start">
                  {resolvedQrImg ? (
                    <div className="shrink-0 rounded-xl border border-border bg-white p-3 shadow-xs">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={resolvedQrImg}
                        alt={`Mã thanh toán VietQR ${checkout.maGiaoDich}`}
                        className="h-44 w-44 object-contain"
                        onError={() => setQrImageBroken(true)}
                      />
                    </div>
                  ) : (
                    <div className="w-full rounded-xl border border-dashed border-border bg-muted/30 p-3.5 sm:w-64">
                      <div className="flex items-center gap-2 text-xs font-semibold text-foreground">
                        <QrCode className="h-4 w-4 text-primary" />
                        <span>Chuỗi VietQR thanh toán</span>
                      </div>
                      {rawQr.length > 0 ? (
                        <>
                          <div className="mt-2 max-h-24 overflow-y-auto break-all rounded-md border border-border bg-background p-2 font-mono text-[11px] text-muted-foreground">
                            {rawQr}
                          </div>
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            className="mt-2 w-full text-xs"
                            onClick={() => void handleCopyQrText()}
                          >
                            {copiedQrText ? (
                              <>
                                <Check className="mr-1.5 h-3.5 w-3.5 text-emerald-600" />
                                Đã sao chép mã VietQR
                              </>
                            ) : (
                              <>
                                <Copy className="mr-1.5 h-3.5 w-3.5" />
                                Sao chép chuỗi VietQR
                              </>
                            )}
                          </Button>
                        </>
                      ) : (
                        <p className="mt-2 text-xs text-muted-foreground">
                          Nhấn nút mở cổng PayOS bên cạnh để quét mã VietQR trực
                          tiếp trên trang thanh toán.
                        </p>
                      )}
                      <p className="mt-2 text-[11px] text-muted-foreground">
                        Bạn có thể mở trực tiếp cổng PayOS để quét QR bằng ứng
                        dụng ngân hàng nhanh chóng và an toàn.
                      </p>
                    </div>
                  )}

                  <div className="flex-1 space-y-3 text-sm">
                    <p className="text-muted-foreground">
                      Quét mã VietQR bằng ứng dụng ngân hàng hoặc mở trang thanh
                      toán PayOS. Sau khi chuyển khoản thành công, nhấn nút kiểm
                      tra trạng thái bên dưới để kích hoạt ngay.
                    </p>

                    <div className="flex flex-wrap gap-2">
                      {safeCheckoutUrl && (
                        <a
                          href={safeCheckoutUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className={buttonVariants({
                            variant: "default",
                            size: "sm",
                          })}
                        >
                          <ExternalLink className="mr-1.5 h-4 w-4" />
                          Mở cổng thanh toán PayOS
                        </a>
                      )}

                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={isBusy}
                        onClick={() => void handleCreateCheckout()}
                      >
                        {isCreatingCheckout ? (
                          <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />
                        ) : (
                          <RefreshCw className="mr-1.5 h-4 w-4" />
                        )}
                        Tạo mã mới
                      </Button>
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center gap-3 rounded-xl border border-dashed border-border bg-muted/20 p-6 text-center">
                <p className="text-sm text-muted-foreground">
                  Nhấn nút bên dưới để tạo mã thanh toán VietQR qua cổng PayOS.
                </p>
                <Button
                  type="button"
                  onClick={() => void handleCreateCheckout()}
                  disabled={isBusy}
                >
                  {isCreatingCheckout ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Đang tạo mã...
                    </>
                  ) : (
                    <>
                      <QrCode className="mr-2 h-4 w-4" />
                      Tạo mã thanh toán VietQR
                    </>
                  )}
                </Button>
              </div>
            )}
          </div>
        )}

        <div className="mt-5 flex flex-wrap items-center justify-end gap-2.5 border-t border-border pt-4">
          <Button
            type="button"
            variant="outline"
            onClick={onClose}
            disabled={isBusy}
          >
            Đóng
          </Button>

          {!isPremiumActive && isAuthenticated && (
            <Button
              type="button"
              onClick={() => void handleCheckStatus()}
              disabled={isBusy}
            >
              {isCheckingStatus ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Đang kiểm tra...
                </>
              ) : (
                "Tôi đã thanh toán — Kiểm tra trạng thái"
              )}
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
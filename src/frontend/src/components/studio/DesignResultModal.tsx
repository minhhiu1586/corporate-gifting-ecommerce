"use client";

import Link from "next/link";
import { Button, buttonVariants } from "@/components/ui/button";
import { useCallback, useEffect, useState } from "react";
import {
  Check,
  CheckCircle2,
  Copy,
  ExternalLink,
  Loader2,
  QrCode,
  ShoppingCart,
  X,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";

import { ApiClientError, getFriendlyErrorMessage } from "@/lib/api-client";
import { formatVnd } from "@/lib/catalog-utils";
import { dispatchCartUpdated } from "@/lib/cart-events";
import { addItemToCart } from "@/services/cart-quick-service";
import type { DesignCreateResponse } from "@/types/design";

export interface DesignResultModalProps {
  open: boolean;
  onClose: () => void;
  result: DesignCreateResponse | null;
  maHopQua: number;
  tenHopQua: string;
  soLuong: number;
  initialAddedToCart?: boolean;
  initialCartError?: string | null;
}

function normalizeQrImageSrc(rawBase64: string | null): string | null {
  if (!rawBase64) {
    return null;
  }
  const trimmed = rawBase64.trim();
  if (trimmed.length === 0) {
    return null;
  }
  if (/^data:image\//i.test(trimmed)) {
    return trimmed;
  }
  return `data:image/png;base64,${trimmed}`;
}

export function DesignResultModal({
  open,
  onClose,
  result,
  maHopQua,
  tenHopQua,
  soLuong,
  initialAddedToCart = false,
  initialCartError = null,
}: DesignResultModalProps) {
  const [copied, setCopied] = useState<boolean>(false);
  const [isAddingToCart, setIsAddingToCart] = useState<boolean>(false);
  const [cartSuccess, setCartSuccess] = useState<boolean>(initialAddedToCart);
  const [cartError, setCartError] = useState<string | null>(initialCartError);

  const [lastResult, setLastResult] = useState(result);
  if (lastResult !== result) {
    setLastResult(result);
    setCartSuccess(initialAddedToCart);
    setCartError(initialCartError);
    setCopied(false);
  }

  useEffect(() => {
    if (!open) {
      return;
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !isAddingToCart) {
        onClose();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [open, isAddingToCart, onClose]);

  const greetingPath =
    result?.maQrDuyNhat !== null && result?.maQrDuyNhat !== undefined
      ? `/greeting/${encodeURIComponent(result.maQrDuyNhat)}`
      : null;

  const handleCopyLink = useCallback(async () => {
    if (!greetingPath || typeof window === "undefined") {
      return;
    }
    const fullUrl = `${window.location.origin}${greetingPath}`;
    try {
      await navigator.clipboard.writeText(fullUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2400);
    } catch {
      setCopied(false);
    }
  }, [greetingPath]);

  const handleAddToCart = useCallback(async () => {
    if (!result) {
      return;
    }

    setIsAddingToCart(true);
    setCartError(null);

    try {
      const added = await addItemToCart({
        maHopQua,
        maThietKe: result.maThietKe,
        soLuong,
      });
      dispatchCartUpdated(added.tongSoLuongGio);
      setCartSuccess(true);
    } catch (error: unknown) {
      if (error instanceof ApiClientError) {
        if (error.status === 401) {
          setCartError(
            "Phiên đăng nhập đã hết hạn (401). Vui lòng đăng nhập lại để thêm vào giỏ hàng."
          );
        } else if (error.status === 409) {
          setCartError(
            error.message ||
              "Không thể thêm vào giỏ do số lượng tồn kho không đủ hoặc trạng thái sản phẩm đã thay đổi (409)."
          );
        } else if (error.status === 400) {
          setCartError(
            error.message ||
              "Thông tin sản phẩm hoặc số lượng chưa hợp lệ (400)."
          );
        } else {
          setCartError(error.message);
        }
      } else {
        setCartError(getFriendlyErrorMessage(error));
      }
    } finally {
      setIsAddingToCart(false);
    }
  }, [maHopQua, result, soLuong]);

  if (!open || !result) {
    return null;
  }

  const qrImgSrc = normalizeQrImageSrc(result.qrImageBase64);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="design-result-modal-title"
      onClick={() => {
        if (!isAddingToCart) {
          onClose();
        }
      }}
    >
      <div
        className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-xl border border-border bg-background p-5 shadow-2xl sm:p-6"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 border-b border-border pb-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-emerald-500/15 text-emerald-600">
              <CheckCircle2 className="h-6 w-6" />
            </div>
            <div>
              <h2
                id="design-result-modal-title"
                className="text-lg font-semibold text-foreground"
              >
                Đã lưu thiết kế thiệp thành công
              </h2>
              <p className="text-sm text-muted-foreground">
                Hộp quà: <span className="font-medium text-foreground">{tenHopQua}</span>{" "}
                · SL: {soLuong}
              </p>
            </div>
          </div>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={onClose}
            disabled={isAddingToCart}
            aria-label="Đóng kết quả lưu thiết kế"
          >
            <X className="h-4 w-4" />
          </Button>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-3 rounded-lg border border-border bg-muted/30 p-3.5">
          <div>
            <p className="text-xs text-muted-foreground">Mã thiết kế</p>
            <p className="mt-0.5 text-base font-semibold text-foreground">
              #{result.maThietKe}
            </p>
          </div>
          <div>
            <p className="text-xs text-muted-foreground">Phụ phí Premium</p>
            <p className="mt-0.5 text-base font-semibold text-foreground">
              {formatVnd(result.phuPhiPremium)}
            </p>
          </div>
        </div>

        {result.maQrDuyNhat !== null && greetingPath ? (
          <div className="mt-4 rounded-xl border border-border bg-card p-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <QrCode className="h-4 w-4 text-primary" />
                <h3 className="text-sm font-semibold text-foreground">
                  Thiệp QR lời chúc điện tử
                </h3>
              </div>
              <Badge variant="secondary">{result.maQrDuyNhat}</Badge>
            </div>

            <div className="mt-3 flex flex-col items-center gap-4 sm:flex-row">
              {qrImgSrc && (
                <div className="shrink-0 rounded-lg border border-border bg-white p-2.5 shadow-xs">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={qrImgSrc}
                    alt={`Mã QR lời chúc ${result.maQrDuyNhat}`}
                    className="h-36 w-36 object-contain"
                  />
                </div>
              )}

              <div className="flex-1 space-y-2.5 text-sm">
                <p className="text-muted-foreground">
                  Mã QR dùng được sau khi thanh toán.
                </p>

                <div className="flex flex-wrap gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => void handleCopyLink()}
                  >
                    {copied ? (
                      <>
                        <Check className="mr-1.5 h-3.5 w-3.5 text-emerald-600" />
                        Đã sao chép
                      </>
                    ) : (
                      <>
                        <Copy className="mr-1.5 h-3.5 w-3.5" />
                        Sao chép đường dẫn
                      </>
                    )}
                  </Button>

                  <a
                    href={greetingPath}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={buttonVariants({ variant: "outline", size: "sm" })}
                  >
                    <ExternalLink className="mr-1.5 h-3.5 w-3.5" />
                    Mở trang thiệp QR
                  </a>

                </div>
              </div>
            </div>
          </div>
        ) : (
          <div className="mt-4 rounded-lg border border-border bg-muted/30 px-4 py-3 text-sm text-muted-foreground">
            Thêm lời chúc hoặc video để tạo mã QR.
          </div>
        )}

        {cartSuccess && (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-3.5 py-2.5 text-sm text-emerald-700 dark:text-emerald-300">
            <span className="font-medium">
              Đã thêm {soLuong} hộp kèm thiệp vào giỏ.
            </span>
            <Link
              href="/cart"
              className="font-semibold underline underline-offset-2"
            >
              Xem giỏ hàng
            </Link>
          </div>
        )}

        {cartError && (
          <div
            role="alert"
            className="mt-4 rounded-lg border border-destructive/40 bg-destructive/10 px-3.5 py-2.5 text-sm text-destructive"
          >
            {cartError}
          </div>
        )}

        <div className="mt-5 flex flex-wrap items-center justify-end gap-2.5 border-t border-border pt-4">
          <Button
            type="button"
            variant="outline"
            onClick={onClose}
            disabled={isAddingToCart}
          >
            Tiếp tục chỉnh sửa
          </Button>
          <Button
            type="button"
            onClick={() => void handleAddToCart()}
            disabled={isAddingToCart}
          >
            {isAddingToCart ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Đang thêm vào giỏ...
              </>
            ) : (
              <>
                <ShoppingCart className="mr-2 h-4 w-4" />
                {cartSuccess ? "Thêm lại vào giỏ hàng" : "Thêm vào giỏ hàng ngay"}
              </>
            )}
          </Button>
        </div>
      </div>
    </div>
  );
}
"use client";

import type { FormEvent } from "react";
import { StoreLink as Link } from "@/components/layout/StoreLink";
import {
  AlertCircle,
  CheckCircle2,
  Loader2,
  Sparkles,
  Tag,
  X,
} from "lucide-react";
import { formatVnd, FREE_PREMIUM_THRESHOLD_VND } from "@/lib/catalog-utils";
import { cn } from "@/lib/utils";
import type { CartResponse, VoucherValidateResponse } from "@/types/cart";

interface CartSummaryPanelProps {
  cart: CartResponse;
  voucherCodeInput: string;
  onVoucherCodeInputChange: (value: string) => void;
  appliedVoucherCode: string | null;
  voucherResult: VoucherValidateResponse | null;
  voucherError: string | null;
  isValidatingVoucher: boolean;
  onApplyVoucher: () => Promise<void>;
  onRemoveVoucher: () => void;
  hasStockIssue: boolean;
  isMutatingCart: boolean;
}

export function CartSummaryPanel({
  cart,
  voucherCodeInput,
  onVoucherCodeInputChange,
  appliedVoucherCode,
  voucherResult,
  voucherError,
  isValidatingVoucher,
  onApplyVoucher,
  onRemoveVoucher,
  hasStockIssue,
  isMutatingCart,
}: CartSummaryPanelProps) {
  const merchandiseTotal = Math.max(0, cart.tamTinh - cart.giamTheoSoLuong);
  const remainingForFreePremium = Math.max(
    0,
    FREE_PREMIUM_THRESHOLD_VND - merchandiseTotal
  );
  const progressPercent = Math.min(
    100,
    Math.round((merchandiseTotal / FREE_PREMIUM_THRESHOLD_VND) * 100)
  );

  const voucherDiscount =
    appliedVoucherCode && voucherResult?.hopLe
      ? Math.max(0, voucherResult.soTienGiam)
      : 0;
  const estimatedPayable = Math.max(
    0,
    cart.tongTamTinhThanhToan - voucherDiscount
  );

  const canCheckout =
    cart.items.length > 0 && !hasStockIssue && !isMutatingCart;

  const handleVoucherSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    void onApplyVoucher();
  };

  return (
    <div className="rounded-[12px] border border-border bg-white shadow-[0_2px_12px_rgba(50,32,43,0.04)] lg:sticky lg:top-32">
      <div className="border-b border-border px-5 py-4">
        <h2 className="text-base font-bold text-ink">Tóm tắt đơn hàng</h2>
      </div>

      <div className="space-y-5 p-5">
        {cart.mienPhiPremium ? (
          <div className="flex items-start gap-2 rounded-[8px] border border-emerald-200 bg-emerald-50 px-3 py-2.5 text-xs font-medium text-emerald-900">
            <CheckCircle2
              className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600"
              aria-hidden="true"
            />
            <span>Đơn hàng được miễn toàn bộ phụ phí thiết kế.</span>
          </div>
        ) : cart.tongPhuPhiPremium > 0 ? (
          <div className="space-y-2 rounded-[8px] border border-border bg-[#faf6f3] p-3.5">
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="inline-flex items-center gap-1.5 font-semibold text-ink">
                <Sparkles
                  className="h-3.5 w-3.5 text-primary"
                  aria-hidden="true"
                />
                Miễn phụ phí thiết kế
              </span>
              <span className="font-mono font-semibold text-primary">
                {progressPercent}%
              </span>
            </div>

            <div
              className="h-1.5 w-full overflow-hidden rounded-full bg-border"
              role="progressbar"
              aria-valuenow={progressPercent}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label="Tiến trình đạt mốc miễn phụ phí thiết kế"
            >
              <div
                className="h-full rounded-full bg-primary transition-all duration-300"
                style={{ width: `${progressPercent}%` }}
              />
            </div>

            <p className="text-xs leading-relaxed text-muted-foreground">
              Mua thêm{" "}
              <span className="font-mono font-semibold text-ink">
                {formatVnd(remainingForFreePremium)}
              </span>{" "}
              để được miễn{" "}
              <span className="font-mono font-semibold text-ink">
                {formatVnd(cart.tongPhuPhiPremium)}
              </span>{" "}
              phụ phí thiết kế.
            </p>
          </div>
        ) : null}

        <div className="space-y-2">
          <label
            htmlFor="cart-voucher-input"
            className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-muted-foreground"
          >
            <Tag className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
            <span>Mã giảm giá</span>
          </label>

          <form onSubmit={handleVoucherSubmit} className="flex gap-2">
            <input
              id="cart-voucher-input"
              type="text"
              maxLength={30}
              value={voucherCodeInput}
              disabled={isValidatingVoucher || isMutatingCart}
              onChange={(event) =>
                onVoucherCodeInputChange(
                  event.target.value.slice(0, 30).toUpperCase()
                )
              }
              placeholder="Nhập mã giảm giá"
              autoComplete="off"
              className="h-10 min-w-0 flex-1 rounded-[8px] border border-border bg-white px-3 text-sm text-ink placeholder:text-muted-foreground/70 focus:border-primary focus:outline-none disabled:opacity-50"
            />
            <button
              type="submit"
              disabled={
                isValidatingVoucher ||
                isMutatingCart ||
                voucherCodeInput.trim().length === 0
              }
              className="h-10 shrink-0 rounded-[8px] border border-ink/20 bg-[#faf6f3] px-4 text-sm font-semibold text-ink transition hover:border-ink hover:bg-ink hover:text-white disabled:cursor-not-allowed disabled:opacity-45"
            >
              {isValidatingVoucher ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              ) : (
                "Áp dụng"
              )}
            </button>
          </form>

          {appliedVoucherCode && voucherResult?.hopLe ? (
            <div className="flex items-start justify-between gap-2 rounded-[8px] border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-900">
              <div className="space-y-0.5">
                <div className="flex items-center gap-1.5 font-semibold">
                  <CheckCircle2
                    className="h-3.5 w-3.5 shrink-0 text-emerald-600"
                    aria-hidden="true"
                  />
                  <span className="font-mono font-bold">
                    {appliedVoucherCode}
                  </span>
                </div>
                <p className="text-emerald-800">{voucherResult.thongBao}</p>
              </div>
              <button
                type="button"
                onClick={onRemoveVoucher}
                disabled={isValidatingVoucher || isMutatingCart}
                className="inline-flex shrink-0 items-center gap-0.5 rounded-[6px] px-1.5 py-0.5 text-xs font-semibold text-emerald-900 transition hover:bg-emerald-100"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Gỡ</span>
              </button>
            </div>
          ) : null}

          {voucherError ? (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-[8px] border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-800"
            >
              <AlertCircle
                className="mt-0.5 h-3.5 w-3.5 shrink-0 text-red-600"
                aria-hidden="true"
              />
              <span>{voucherError}</span>
            </div>
          ) : null}
        </div>

        <div className="space-y-2.5 border-t border-border pt-4 text-sm">
          <div className="flex items-center justify-between gap-2">
            <span className="text-muted-foreground">
              Tạm tính ({cart.tongSoLuong.toLocaleString("vi-VN")} hộp)
            </span>
            <span className="font-mono font-semibold text-ink">
              {formatVnd(cart.tamTinh)}
            </span>
          </div>

          {cart.giamTheoSoLuong > 0 ? (
            <div className="flex items-center justify-between gap-2">
              <span className="text-muted-foreground">Chiết khấu số lượng</span>
              <span className="font-mono font-semibold text-emerald-700">
                -{formatVnd(cart.giamTheoSoLuong)}
              </span>
            </div>
          ) : null}

          {cart.tongPhuPhiPremium > 0 || cart.mienPhiPremium ? (
            <div className="flex items-center justify-between gap-2">
              <span className="text-muted-foreground">Phụ phí thiết kế</span>
              <span
                className={cn(
                  "font-mono font-semibold",
                  cart.mienPhiPremium ? "text-emerald-700" : "text-ink"
                )}
              >
                {cart.mienPhiPremium
                  ? "Miễn phí"
                  : formatVnd(cart.tongPhuPhiPremium)}
              </span>
            </div>
          ) : null}

          {voucherDiscount > 0 ? (
            <div className="flex items-center justify-between gap-2">
              <span className="text-muted-foreground">Mã giảm giá</span>
              <span className="font-mono font-semibold text-emerald-700">
                -{formatVnd(voucherDiscount)}
              </span>
            </div>
          ) : null}

          <div className="flex items-baseline justify-between gap-2 border-t border-border pt-3.5">
            <span className="text-sm font-bold text-ink">Tổng tạm tính</span>
            <span className="font-mono text-2xl font-bold text-primary">
              {formatVnd(estimatedPayable)}
            </span>
          </div>

          <p className="text-xs text-muted-foreground">
            Phí giao hàng sẽ được tính ở bước đặt hàng.
          </p>
        </div>

        <div className="space-y-2 pt-1">
          {canCheckout ? (
            <Link
              href="/checkout"
              className="flex h-11 w-full items-center justify-center rounded-[8px] bg-primary text-sm font-semibold text-white transition hover:opacity-95"
            >
              Tiến hành đặt hàng
            </Link>
          ) : (
            <button
              type="button"
              disabled
              className="flex h-11 w-full cursor-not-allowed items-center justify-center rounded-[8px] bg-primary/45 text-sm font-semibold text-white"
            >
              Tiến hành đặt hàng
            </button>
          )}

          {hasStockIssue ? (
            <p className="text-center text-xs font-medium text-amber-800">
              Vui lòng điều chỉnh sản phẩm vượt tồn kho trước khi đặt hàng.
            </p>
          ) : null}
        </div>
      </div>
    </div>
  );
}

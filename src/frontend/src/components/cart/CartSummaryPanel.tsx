"use client";

import { StoreLink as Link } from "@/components/layout/StoreLink";
import { CheckCircle2, Sparkles } from "lucide-react";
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

  const estimatedPayable = Math.max(0, cart.tongTamTinhThanhToan);

  const canCheckout =
    cart.items.length > 0 && !hasStockIssue && !isMutatingCart;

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

        <div className="space-y-2.5 text-sm">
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

          <div className="flex items-baseline justify-between gap-2 border-t border-border pt-3.5">
            <span className="text-sm font-bold text-ink">Tổng tạm tính</span>
            <span className="font-mono text-2xl font-bold text-primary">
              {formatVnd(estimatedPayable)}
            </span>
          </div>

          <p className="text-xs text-muted-foreground">
            Mã giảm giá và phí giao hàng sẽ được áp dụng ở bước đặt hàng.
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

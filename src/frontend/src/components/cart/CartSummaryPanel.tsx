"use client";

import type { FormEvent } from "react";
import { StoreLink as Link } from "@/components/layout/StoreLink";
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Loader2,
  Sparkles,
  Tag,
  X,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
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
    <Card className="sticky top-20 rounded-2xl border-border bg-surface shadow-xs">
      <CardHeader className="border-b border-border pb-4">
        <CardTitle className="text-lg font-bold text-ink">
          Tóm tắt đơn hàng
        </CardTitle>
      </CardHeader>

      <CardContent className="space-y-5 pt-5">
        {/* Khối tiến trình miễn phí phụ phí Premium (mốc 10.000.000₫) */}
        {cart.mienPhiPremium ? (
          <div className="flex items-start gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs font-semibold text-emerald-900">
            <CheckCircle2
              className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600"
              aria-hidden="true"
            />
            <span>Đã được miễn toàn bộ phụ phí thiết kế Premium</span>
          </div>
        ) : cart.tongPhuPhiPremium > 0 ? (
          <div className="space-y-2 rounded-xl border border-border bg-page p-3.5">
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="inline-flex items-center gap-1.5 font-semibold text-ink">
                <Sparkles
                  className="h-3.5 w-3.5 text-primary"
                  aria-hidden="true"
                />
                Ưu đãi miễn phí Premium
              </span>
              <span className="font-mono font-semibold text-primary">
                {progressPercent}%
              </span>
            </div>

            <div
              className="h-2 w-full overflow-hidden rounded-full bg-border/60"
              role="progressbar"
              aria-valuenow={progressPercent}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label="Tiến trình đạt mốc miễn phí phụ phí Premium 10 triệu đồng"
            >
              <div
                className="h-full rounded-full bg-primary transition-all duration-300"
                style={{ width: `${progressPercent}%` }}
              />
            </div>

            <p className="text-xs leading-relaxed text-muted-foreground">
              Thêm{" "}
              <span className="font-mono font-semibold text-ink">
                {formatVnd(remainingForFreePremium)}
              </span>{" "}
              tiền hàng (sau chiết khấu số lượng) để đạt mốc{" "}
              <span className="font-mono font-semibold text-ink">
                {formatVnd(FREE_PREMIUM_THRESHOLD_VND)}
              </span>{" "}
              và được miễn{" "}
              <span className="font-mono font-semibold text-ink">
                {formatVnd(cart.tongPhuPhiPremium)}
              </span>{" "}
              phụ phí Premium.
            </p>
          </div>
        ) : null}

        {/* Ô áp mã giảm giá */}
        <div className="space-y-2.5">
          <Label
            htmlFor="cart-voucher-input"
            className="flex items-center gap-1.5 text-sm font-semibold text-ink"
          >
            <Tag className="h-4 w-4 text-primary" aria-hidden="true" />
            <span>Mã giảm giá</span>
          </Label>

          <form onSubmit={handleVoucherSubmit} className="flex gap-2">
            <Input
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
              placeholder="Nhập mã khuyến mãi..."
              autoComplete="off"
              className="font-mono uppercase"
            />
            <Button
              type="submit"
              variant="outline"
              disabled={
                isValidatingVoucher ||
                isMutatingCart ||
                voucherCodeInput.trim().length === 0
              }
              className="shrink-0 font-semibold"
            >
              {isValidatingVoucher ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              ) : (
                "Áp dụng"
              )}
            </Button>
          </form>

          {appliedVoucherCode && voucherResult?.hopLe ? (
            <div className="flex items-start justify-between gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-900">
              <div className="space-y-0.5">
                <div className="flex items-center gap-1.5 font-semibold">
                  <CheckCircle2
                    className="h-3.5 w-3.5 shrink-0 text-emerald-600"
                    aria-hidden="true"
                  />
                  <Badge
                    variant="outline"
                    className="border-emerald-300 bg-white font-mono text-[11px] font-bold text-emerald-900"
                  >
                    {appliedVoucherCode}
                  </Badge>
                </div>
                <p className="text-emerald-800">{voucherResult.thongBao}</p>
              </div>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={onRemoveVoucher}
                disabled={isValidatingVoucher || isMutatingCart}
                className="h-7 shrink-0 px-2 text-xs font-semibold text-emerald-900 hover:bg-emerald-100"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Gỡ mã</span>
              </Button>
            </div>
          ) : null}

          {voucherError ? (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-800"
            >
              <AlertCircle
                className="mt-0.5 h-3.5 w-3.5 shrink-0 text-red-600"
                aria-hidden="true"
              />
              <span>{voucherError}</span>
            </div>
          ) : null}
        </div>

        {/* Bảng tổng kết tiền */}
        <div className="space-y-2.5 border-t border-border pt-4 text-sm">
          <div className="flex items-center justify-between gap-2">
            <span className="text-muted-foreground">
              Tạm tính ({cart.tongSoLuong.toLocaleString("vi-VN")} hộp)
            </span>
            <span className="font-mono font-semibold text-ink">
              {formatVnd(cart.tamTinh)}
            </span>
          </div>

          <div className="flex items-center justify-between gap-2">
            <span className="text-muted-foreground">Chiết khấu số lượng</span>
            <span
              className={cn(
                "font-mono font-semibold",
                cart.giamTheoSoLuong > 0
                  ? "text-emerald-700"
                  : "text-muted-foreground"
              )}
            >
              {cart.giamTheoSoLuong > 0
                ? `-${formatVnd(cart.giamTheoSoLuong)}`
                : formatVnd(0)}
            </span>
          </div>

          <div className="flex items-center justify-between gap-2">
            <span className="text-muted-foreground">Phụ phí Premium</span>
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

          {voucherDiscount > 0 ? (
            <div className="flex items-center justify-between gap-2">
              <span className="text-muted-foreground">Giảm mã khuyến mãi</span>
              <span className="font-mono font-semibold text-emerald-700">
                -{formatVnd(voucherDiscount)}
              </span>
            </div>
          ) : null}

          <div className="flex items-baseline justify-between gap-2 border-t border-border pt-3">
            <span className="text-base font-bold text-ink">Tổng tạm tính</span>
            <span className="font-mono text-2xl font-bold text-primary">
              {formatVnd(estimatedPayable)}
            </span>
          </div>

          <p className="text-xs text-muted-foreground">
            Phí vận chuyển nhiều địa chỉ sẽ được tính ở bước đặt hàng
          </p>
        </div>

        {/* Nút chính Tiến hành đặt hàng */}
        <div className="space-y-2 pt-1">
          {canCheckout ? (
            <Link
              href="/checkout"
              className={cn(
                buttonVariants({ size: "lg" }),
                "w-full bg-primary font-semibold text-white hover:opacity-95"
              )}
            >
              <span>Tiến hành đặt hàng</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          ) : (
            <Button type="button" size="lg" disabled className="w-full">
              <span>Tiến hành đặt hàng</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Button>
          )}

          {hasStockIssue ? (
            <p className="text-center text-xs font-medium text-amber-800">
              Vui lòng điều chỉnh hoặc xóa sản phẩm vượt tồn kho trước khi đặt
              hàng.
            </p>
          ) : null}
        </div>
      </CardContent>
    </Card>
  );
}
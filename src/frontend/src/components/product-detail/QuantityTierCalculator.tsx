"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { StoreLink as Link } from "@/components/layout/StoreLink";
import {
  AlertCircle,
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  CreditCard,
  Loader2,
  LogIn,
  Minus,
  Palette,
  Plus,
  ShoppingCart,
} from "lucide-react";
import { QuantityDiscountTable } from "@/components/product-detail/QuantityDiscountTable";
import { Button, buttonVariants } from "@/components/ui/button";
import { useAuth } from "@/contexts/AuthContext";
import { ApiClientError, getFriendlyErrorMessage } from "@/lib/api-client";
import { dispatchCartUpdated } from "@/lib/cart-events";
import {
  calculateTierPricing,
  formatVnd,
  FREE_PREMIUM_THRESHOLD_VND,
} from "@/lib/catalog-utils";
import { cn } from "@/lib/utils";
import { addCartItem } from "@/services/cart-service";
import type {
  ProductSummaryResponse,
  QuantityDiscountDto,
} from "@/types/catalog";

interface QuantityTierCalculatorProps {
  product: ProductSummaryResponse;
  tiers: ReadonlyArray<QuantityDiscountDto>;
  onQuickAddToCart?: (product: ProductSummaryResponse, quantity: number) => void;
}

type AddToCartFeedback =
  | { kind: "success"; message: string }
  | { kind: "auth_required"; message: string }
  | { kind: "error"; message: string };

export function QuantityTierCalculator({
  product,
  tiers,
  onQuickAddToCart,
}: QuantityTierCalculatorProps) {
  const router = useRouter();
  const { user, isAuthenticated, isLoading: isAuthLoading } = useAuth();

  const [quantity, setQuantity] = useState<number>(1);
  const [quantityText, setQuantityText] = useState<string>("1");
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [isBuyingNow, setIsBuyingNow] = useState<boolean>(false);
  const [feedback, setFeedback] = useState<AddToCartFeedback | null>(null);

  const isOutOfStock = product.tonKho <= 0;
  const exceedsStock = !isOutOfStock && quantity > product.tonKho;
  const invalidQuantity =
    !/^[1-9]\d*$/.test(quantityText) ||
    !Number.isSafeInteger(Number(quantityText) * product.giaCoBan);
  const blocked = isOutOfStock || exceedsStock || invalidQuantity;

  const sortedQuickMilestones = useMemo<number[]>(() => {
    const unique = new Set<number>();
    for (const tier of tiers) {
      if (Number.isFinite(tier.minQty) && tier.minQty > 0) {
        unique.add(Math.floor(tier.minQty));
      }
    }
    return Array.from(unique).sort((a, b) => a - b);
  }, [tiers]);

  const pricing = useMemo(
    () => calculateTierPricing(product.giaCoBan, quantity, tiers),
    [product.giaCoBan, quantity, tiers]
  );

  const applyQuantity = (nextQty: number) => {
    const normalized =
      Number.isFinite(nextQty) && nextQty >= 1 ? Math.floor(nextQty) : 1;
    setQuantity(normalized);
    setQuantityText(String(normalized));
    setFeedback(null);
  };

  const handleInputChange = (raw: string) => {
    if (!/^\d*$/.test(raw)) return;
    const parsed = Number(raw);
    if (!Number.isSafeInteger(parsed * product.giaCoBan)) return;
    setQuantityText(raw);
    setFeedback(null);
    if (parsed >= 1) setQuantity(parsed);
  };

  const handleInputBlur = () => applyQuantity(Number(quantityText));

  const handleAddToCart = async () => {
    if (blocked || isSubmitting) {
      return;
    }

    setFeedback(null);

    if (!isAuthLoading && (!isAuthenticated || !user)) {
      setFeedback({
        kind: "auth_required",
        message: "Vui lòng đăng nhập để thêm hộp quà vào giỏ hàng.",
      });
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await addCartItem({
        maHopQua: product.maHopQua,
        maThietKe: null,
        soLuong: quantity,
      });

      dispatchCartUpdated(res.tongSoLuongGio);
      onQuickAddToCart?.(product, quantity);

      setFeedback({
        kind: "success",
        message: `Đã thêm ${quantity.toLocaleString("vi-VN")} hộp vào giỏ hàng (tổng ${res.tongSoLuongGio.toLocaleString("vi-VN")} hộp trong giỏ).`,
      });
    } catch (error: unknown) {
      if (error instanceof ApiClientError && error.status === 401) {
        setFeedback({
          kind: "auth_required",
          message: "Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập để tiếp tục.",
        });
      } else {
        setFeedback({
          kind: "error",
          message: getFriendlyErrorMessage(error),
        });
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleBuyNow = async () => {
    if (blocked || isSubmitting || isBuyingNow) {
      return;
    }

    setFeedback(null);

    if (!isAuthLoading && (!isAuthenticated || !user)) {
      setFeedback({
        kind: "auth_required",
        message: "Vui lòng đăng nhập để đặt mua hộp quà ngay.",
      });
      return;
    }

    setIsBuyingNow(true);
    try {
      const res = await addCartItem({
        maHopQua: product.maHopQua,
        maThietKe: null,
        soLuong: quantity,
      });

      dispatchCartUpdated(res.tongSoLuongGio);
      onQuickAddToCart?.(product, quantity);
      router.push("/checkout");
    } catch (error: unknown) {
      if (error instanceof ApiClientError && error.status === 401) {
        setFeedback({
          kind: "auth_required",
          message: "Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập để tiếp tục.",
        });
      } else {
        setFeedback({
          kind: "error",
          message: getFriendlyErrorMessage(error),
        });
      }
      setIsBuyingNow(false);
    }
  };

  const studioHref = `/studio?product=${encodeURIComponent(product.duongDanSlug)}&qty=${quantity}`;

  return (
    <div className="space-y-5">
      {/* Bảng chiết khấu bậc B2B */}
      <QuantityDiscountTable
        basePrice={product.giaCoBan}
        tiers={tiers}
        activeMinQty={pricing.activeTier?.minQty ?? null}
      />

      {/* Bộ chọn số lượng & nút mốc nhanh */}
      <div className="space-y-3 rounded-2xl border border-border bg-page/70 p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <label
            htmlFor="product-qty-input"
            className="text-sm font-bold text-ink"
          >
            Số lượng đặt (hộp)
          </label>
          <span className="text-xs text-muted-foreground">
            {isOutOfStock
              ? "Tạm hết hàng"
              : `Còn sẵn ${product.tonKho.toLocaleString("vi-VN")} hộp`}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="inline-flex items-center rounded-xl border border-border bg-surface">
            <button
              type="button"
              onClick={() => applyQuantity(quantity - 1)}
              disabled={quantity <= 1 || isOutOfStock || isSubmitting}
              aria-label="Giảm số lượng"
              className="flex h-10 w-10 items-center justify-center rounded-l-xl text-ink transition hover:bg-page disabled:cursor-not-allowed disabled:opacity-40"
            >
              <Minus className="h-4 w-4" />
            </button>

            <input
              id="product-qty-input"
              type="text"
              inputMode="numeric"
              value={quantityText}
              disabled={isOutOfStock || isSubmitting}
              onChange={(event) => handleInputChange(event.target.value)}
              onBlur={handleInputBlur}
              aria-label="Số lượng hộp quà"
              className="h-10 w-20 border-x border-border bg-surface text-center font-mono text-sm font-bold text-ink focus:outline-none disabled:opacity-50"
            />

            <button
              type="button"
              onClick={() => applyQuantity(quantity + 1)}
              disabled={isOutOfStock || quantity >= product.tonKho || isSubmitting}
              aria-label="Tăng số lượng"
              className="flex h-10 w-10 items-center justify-center rounded-r-xl text-ink transition hover:bg-page disabled:cursor-not-allowed disabled:opacity-40"
            >
              <Plus className="h-4 w-4" />
            </button>
          </div>

          {sortedQuickMilestones.length > 0 ? (
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-xs text-muted-foreground">Chọn nhanh:</span>
              {sortedQuickMilestones.map((milestone) => (
                <button
                  key={milestone}
                  type="button"
                  disabled={
                    isOutOfStock || milestone > product.tonKho || isSubmitting
                  }
                  onClick={() => applyQuantity(milestone)}
                  className={cn(
                    "rounded-lg border px-2.5 py-1 text-xs font-semibold transition disabled:opacity-40",
                    quantity === milestone
                      ? "border-primary bg-primary text-white"
                      : "border-border bg-surface text-ink hover:border-primary/50 hover:bg-page"
                  )}
                >
                  {milestone} hộp
                </button>
              ))}
            </div>
          ) : null}
        </div>

        {/* Cảnh báo vượt tồn kho */}
        {exceedsStock ? (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-xl border border-amber-300 bg-amber-50 px-3 py-2 text-xs text-amber-900"
          >
            <AlertTriangle
              className="mt-0.5 h-4 w-4 shrink-0 text-amber-700"
              aria-hidden="true"
            />
            <span>
              Chỉ còn {product.tonKho} hộp. Vui lòng giảm số lượng.
            </span>
          </div>
        ) : null}

        {/* Tóm tắt giá realtime */}
        <div className="space-y-2 border-t border-border pt-3 text-sm">
          <div className="flex items-center justify-between">
            <span className="text-muted-foreground">
              Đơn giá tham khảo
              {pricing.discountPercent > 0
                ? ` (giảm ${pricing.discountPercent}%)`
                : ""}
              :
            </span>
            <span className="font-mono font-semibold text-ink">
              {formatVnd(pricing.unitPrice)} / hộp
            </span>
          </div>

          <div className="flex items-baseline justify-between">
            <span className="font-semibold text-ink">
              Tạm tính ({quantity} hộp):
            </span>
            <span className="font-mono text-2xl font-bold text-primary">
              {formatVnd(pricing.subtotal)}
            </span>
          </div>

          {pricing.totalSaved > 0 ? (
            <div className="flex items-center justify-between text-xs font-semibold text-emerald-700">
              <span>Giảm theo số lượng</span>
              <span className="font-mono">-{formatVnd(pricing.totalSaved)}</span>
            </div>
          ) : null}

          {pricing.qualifiesFreePremium && !blocked ? (
            <div className="mt-2 flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-900">
              <CheckCircle2
                className="h-4 w-4 shrink-0 text-emerald-600"
                aria-hidden="true"
              />
              <span>
                Miễn phụ phí Premium (tiền hàng từ{" "}
                {formatVnd(FREE_PREMIUM_THRESHOLD_VND)})
              </span>
            </div>
          ) : null}
        </div>
      </div>

      <div className="space-y-2.5">
        <Button
          type="button"
          size="lg"
          disabled={blocked || isSubmitting || isBuyingNow}
          onClick={() => void handleBuyNow()}
          className="w-full bg-primary font-semibold text-white"
        >
          {isBuyingNow ? (
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
          ) : (
            <CreditCard className="h-4 w-4" aria-hidden="true" />
          )}
          <span>
            {isBuyingNow
              ? "Đang chuyển đến thanh toán..."
              : isOutOfStock
                ? "Tạm hết hàng"
                : "Mua ngay"}
          </span>
        </Button>

        <div
          className={cn(
            "grid gap-2.5",
            product.choPhepCaNhanHoa ? "grid-cols-1 sm:grid-cols-2" : "grid-cols-1"
          )}
        >
          <Button
            type="button"
            size="lg"
            variant="outline"
            disabled={blocked || isSubmitting || isBuyingNow}
            onClick={() => void handleAddToCart()}
            className="w-full border-primary/35 font-semibold text-primary hover:bg-primary/5"
          >
            {isSubmitting ? (
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            ) : (
              <ShoppingCart className="h-4 w-4" aria-hidden="true" />
            )}
            <span>
              {isSubmitting
                ? "Đang thêm..."
                : isOutOfStock
                  ? "Tạm hết hàng"
                  : "Thêm vào giỏ"}
            </span>
          </Button>

          {product.choPhepCaNhanHoa ? (
            blocked ? (
              <Button type="button" size="lg" variant="outline" disabled className="w-full">
                <Palette className="h-4 w-4" aria-hidden="true" />
                <span>Thiết kế thiệp</span>
              </Button>
            ) : (
              <Link
                href={studioHref}
                className={cn(
                  buttonVariants({ size: "lg", variant: "outline" }),
                  "w-full font-semibold text-ink hover:border-primary/40 hover:text-primary"
                )}
              >
                <Palette className="h-4 w-4" aria-hidden="true" />
                <span>Thiết kế thiệp</span>
              </Link>
            )
          ) : null}
        </div>

        {!product.choPhepCaNhanHoa ? (
          <div className="rounded-xl border border-border bg-page px-3.5 py-2.5 text-xs text-muted-foreground">
            Hộp quà này không kèm thiệp.
          </div>
        ) : null}

        {/* Thông báo inline sau khi bấm Thêm vào giỏ hàng */}
        {feedback?.kind === "success" ? (
          <div
            role="status"
            className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs text-emerald-900"
          >
            <div className="flex items-center gap-2 font-medium">
              <CheckCircle2
                className="h-4 w-4 shrink-0 text-emerald-600"
                aria-hidden="true"
              />
              <span>{feedback.message}</span>
            </div>
            <Link
              href="/cart"
              className={cn(
                buttonVariants({ size: "sm" }),
                "h-8 bg-primary px-3 text-xs font-semibold text-white hover:opacity-95"
              )}
            >
              <span>Xem giỏ hàng</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>
        ) : null}

        {feedback?.kind === "auth_required" ? (
          <div
            role="alert"
            className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-300 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-950"
          >
            <div className="flex items-center gap-2 font-medium">
              <AlertTriangle
                className="h-4 w-4 shrink-0 text-amber-700"
                aria-hidden="true"
              />
              <span>{feedback.message}</span>
            </div>
            <Link
              href={"/login?next=" + encodeURIComponent("/products/" + product.duongDanSlug)}
              className={cn(
                buttonVariants({ variant: "outline", size: "sm" }),
                "h-8 border-amber-400 bg-white px-3 text-xs font-semibold text-amber-950 hover:bg-amber-100"
              )}
            >
              <LogIn className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Đăng nhập</span>
            </Link>
          </div>
        ) : null}

        {feedback?.kind === "error" ? (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-800"
          >
            <AlertCircle
              className="mt-0.5 h-4 w-4 shrink-0 text-red-600"
              aria-hidden="true"
            />
            <span>{feedback.message}</span>
          </div>
        ) : null}
      </div>

      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-border bg-surface/95 px-3 py-2.5 shadow-lg backdrop-blur md:hidden">
        <div className="mx-auto flex max-w-lg items-center justify-between gap-2">
          <div className="min-w-0">
            <p className="text-[11px] font-medium text-muted-foreground">
              Tạm tính ({quantity} hộp)
            </p>
            <p className="truncate font-mono text-sm font-bold text-primary">
              {formatVnd(pricing.subtotal)}
            </p>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <Button
              type="button"
              size="default"
              variant="outline"
              disabled={blocked || isSubmitting || isBuyingNow}
              onClick={() => void handleAddToCart()}
              aria-label="Thêm vào giỏ"
              className="border-primary/35 px-3 text-primary"
            >
              {isSubmitting ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              ) : (
                <ShoppingCart className="h-4 w-4" aria-hidden="true" />
              )}
              <span className="hidden xs:inline">Giỏ</span>
            </Button>

            <Button
              type="button"
              size="default"
              disabled={blocked || isSubmitting || isBuyingNow}
              onClick={() => void handleBuyNow()}
              className="bg-primary px-4 font-semibold text-white"
            >
              {isBuyingNow ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              ) : (
                <CreditCard className="h-4 w-4" aria-hidden="true" />
              )}
              <span>
                {isOutOfStock
                  ? "Hết hàng"
                  : isBuyingNow
                    ? "Đang chuyển..."
                    : "Mua ngay"}
              </span>
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
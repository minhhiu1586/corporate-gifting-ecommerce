"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  CheckCircle2,
  Info,
  Minus,
  Palette,
  Plus,
  ShoppingCart,
} from "lucide-react";
import { QuantityDiscountTable } from "@/components/product-detail/QuantityDiscountTable";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  calculateTierPricing,
  formatVnd,
  FREE_PREMIUM_THRESHOLD_VND,
} from "@/lib/catalog-utils";
import { cn } from "@/lib/utils";
import type {
  ProductSummaryResponse,
  QuantityDiscountDto,
} from "@/types/catalog";

interface QuantityTierCalculatorProps {
  product: ProductSummaryResponse;
  tiers: ReadonlyArray<QuantityDiscountDto>;
  onQuickAddToCart?: (product: ProductSummaryResponse, quantity: number) => void;
}

export function QuantityTierCalculator({
  product,
  tiers,
  onQuickAddToCart,
}: QuantityTierCalculatorProps) {
  const [quantity, setQuantity] = useState<number>(1);
  const [quantityText, setQuantityText] = useState<string>("1");
  const [cartNotice, setCartNotice] = useState<string | null>(null);

  const isOutOfStock = product.tonKho <= 0;
  const exceedsStock = !isOutOfStock && quantity > product.tonKho;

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
    setCartNotice(null);
  };

  const handleInputChange = (raw: string) => {
    setQuantityText(raw);
    const trimmed = raw.trim();
    if (trimmed.length === 0) {
      return;
    }
    const parsed = Number(trimmed);
    if (Number.isFinite(parsed) && parsed >= 1) {
      setQuantity(Math.floor(parsed));
    }
  };

  const handleInputBlur = () => {
    const parsed = Number(quantityText.trim());
    if (!Number.isFinite(parsed) || parsed < 1) {
      applyQuantity(1);
    } else {
      applyQuantity(Math.floor(parsed));
    }
  };

  const handleQuickAddClick = () => {
    if (isOutOfStock) {
      return;
    }
    if (onQuickAddToCart) {
      onQuickAddToCart(product, quantity);
      return;
    }
    setCartNotice("Tính năng giỏ hàng sẽ được kích hoạt ở bước kế tiếp.");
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
              disabled={quantity <= 1 || isOutOfStock}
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
              disabled={isOutOfStock}
              onChange={(event) => handleInputChange(event.target.value)}
              onBlur={handleInputBlur}
              aria-label="Số lượng hộp quà"
              className="h-10 w-20 border-x border-border bg-surface text-center font-mono text-sm font-bold text-ink focus:outline-none disabled:opacity-50"
            />

            <button
              type="button"
              onClick={() => applyQuantity(quantity + 1)}
              disabled={isOutOfStock}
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
                  disabled={isOutOfStock}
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
              Số lượng bạn chọn ({quantity} hộp) vượt quá tồn kho hiện có (
              {product.tonKho} hộp). Vui lòng giảm số lượng hoặc liên hệ hotline
              B2B để đặt sản xuất riêng.
            </span>
          </div>
        ) : null}

        {/* Tóm tắt giá realtime */}
        <div className="space-y-2 border-t border-border pt-3 text-sm">
          <div className="flex items-center justify-between">
            <span className="text-muted-foreground">
              Đơn giá áp dụng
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
            <span className="font-semibold text-ink">Tạm tính ({quantity} hộp):</span>
            <span className="font-mono text-2xl font-bold text-primary">
              {formatVnd(pricing.subtotal)}
            </span>
          </div>

          {pricing.totalSaved > 0 ? (
            <div className="flex items-center justify-between text-xs font-semibold text-emerald-700">
              <span>Tiết kiệm theo bậc B2B:</span>
              <span className="font-mono">-{formatVnd(pricing.totalSaved)}</span>
            </div>
          ) : null}

          {pricing.qualifiesFreePremium ? (
            <div className="mt-2 flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-900">
              <CheckCircle2
                className="h-4 w-4 shrink-0 text-emerald-600"
                aria-hidden="true"
              />
              <span>
                Đủ điều kiện MIỄN PHÍ phụ phí Premium Studio (đơn từ{" "}
                {formatVnd(FREE_PREMIUM_THRESHOLD_VND)})
              </span>
            </div>
          ) : null}
        </div>
      </div>

      {/* 2 nút CTA Desktop/Tablet */}
      <div className="space-y-2.5">
        {product.choPhepCaNhanHoa ? (
          isOutOfStock ? (
            <Button type="button" size="lg" disabled className="w-full">
              <Palette className="h-4 w-4" aria-hidden="true" />
              <span>Tạm hết hàng</span>
            </Button>
          ) : (
            <Link
              href={studioHref}
              className={cn(
                buttonVariants({ size: "lg" }),
                "w-full bg-primary font-semibold text-white hover:opacity-95"
              )}
            >
              <Palette className="h-4 w-4" aria-hidden="true" />
              <span>Cá nhân hóa thiệp &amp; hộp quà</span>
            </Link>
          )
        ) : (
          <div className="rounded-xl border border-border bg-page px-3.5 py-2.5 text-xs text-muted-foreground">
            Hộp quà này được đóng gói sẵn theo tiêu chuẩn, không áp dụng tùy
            biến thiệp trên Canvas Studio.
          </div>
        )}

        <Button
          type="button"
          variant="outline"
          size="lg"
          disabled={isOutOfStock}
          onClick={handleQuickAddClick}
          className="w-full border-border bg-surface font-semibold text-ink hover:border-primary hover:bg-page"
        >
          <ShoppingCart className="h-4 w-4" aria-hidden="true" />
          <span>Thêm nhanh vào giỏ hàng</span>
        </Button>

        {cartNotice ? (
          <div
            role="status"
            className="flex items-center gap-2 rounded-xl border border-border bg-page px-3.5 py-2.5 text-xs font-medium text-ink"
          >
            <Info className="h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
            <span>{cartNotice}</span>
          </div>
        ) : null}
      </div>

      {/* Thanh CTA cố định dưới đáy trên Mobile (< 768px) */}
      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-border bg-surface/95 px-4 py-3 shadow-lg backdrop-blur md:hidden">
        <div className="mx-auto flex max-w-lg items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-[11px] font-medium text-muted-foreground">
              Tạm tính ({quantity} hộp)
            </p>
            <p className="truncate font-mono text-base font-bold text-primary">
              {formatVnd(pricing.subtotal)}
            </p>
          </div>

          {product.choPhepCaNhanHoa && !isOutOfStock ? (
            <Link
              href={studioHref}
              className={cn(
                buttonVariants({ size: "default" }),
                "shrink-0 bg-primary font-semibold text-white hover:opacity-95"
              )}
            >
              <Palette className="h-4 w-4" aria-hidden="true" />
              <span>Cá nhân hóa ngay</span>
            </Link>
          ) : (
            <Button
              type="button"
              size="default"
              disabled={isOutOfStock}
              onClick={handleQuickAddClick}
              className="shrink-0 bg-primary text-white"
            >
              <ShoppingCart className="h-4 w-4" aria-hidden="true" />
              <span>{isOutOfStock ? "Hết hàng" : "Thêm vào giỏ"}</span>
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
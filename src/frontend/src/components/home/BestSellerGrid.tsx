"use client";

import Link from "next/link";
import { AlertCircle, ArrowRight, PackageOpen, RotateCcw } from "lucide-react";
import { ProductCard } from "@/components/catalog/ProductCard";
import { ProductCardSkeleton } from "@/components/catalog/ProductCardSkeleton";
import { Button } from "@/components/ui/button";
import { formatOccasionLabel } from "@/lib/catalog-utils";
import type { ProductSummaryResponse } from "@/types/catalog";

interface BestSellerGridProps {
  products: ReadonlyArray<ProductSummaryResponse>;
  selectedOccasion: string;
  isLoading: boolean;
  errorMessage: string | null;
  onRetry: () => void;
  onResetOccasion: () => void;
}

export function BestSellerGrid({
  products,
  selectedOccasion,
  isLoading,
  errorMessage,
  onRetry,
  onResetOccasion,
}: BestSellerGridProps) {
  const viewAllHref = selectedOccasion
    ? `/products?dipLe=${encodeURIComponent(selectedOccasion)}&sort=newest`
    : "/products?collection=newest&sort=newest";

  return (
    <section aria-label="Hộp quà mới về" className="space-y-5">
      <div className="flex items-center justify-between gap-3">
        <div>

          <h2 className="shop-heading">
            {selectedOccasion
              ? `Quà ${formatOccasionLabel(selectedOccasion)}`
              : "Hộp quà mới về"}
          </h2>
        </div>

        <Link
          href={viewAllHref}
          className="inline-flex shrink-0 items-center gap-1.5 text-sm font-semibold text-primary underline-offset-4 transition hover:underline"
        >
          <span>Xem tất cả</span>
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Link>
      </div>

      {isLoading ? (
        <div className="shop-grid">
          {Array.from({ length: 8 }).map((_, index) => (
            <ProductCardSkeleton key={index} />
          ))}
        </div>
      ) : errorMessage ? (
        <div
          role="alert"
          className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-red-200 bg-red-50/70 p-8 text-center"
        >
          <AlertCircle className="h-8 w-8 text-red-600" aria-hidden="true" />
          <div className="space-y-1">
            <h3 className="text-base font-bold text-red-900">
              Chưa tải được hộp quà
            </h3>
            <p className="text-sm text-red-800">{errorMessage}</p>
          </div>
          <Button
            type="button"
            variant="outline"
            onClick={onRetry}
            className="border-red-300 bg-white text-red-900 hover:bg-red-50"
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            <span>Thử lại</span>
          </Button>
        </div>
      ) : products.length === 0 ? (
        <div className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-border bg-surface p-10 text-center">
          <PackageOpen
            className="h-9 w-9 text-muted-foreground"
            aria-hidden="true"
          />
          <div className="space-y-1">
            <h3 className="text-base font-bold text-ink">
              {selectedOccasion ? "Chưa có quà cho dịp này" : "Chưa có hộp quà đang bán"}
            </h3>
            <p className="text-sm text-muted-foreground">
              {selectedOccasion ? "Thử chọn một dịp khác." : "Bạn ghé lại sau nhé."}
            </p>
          </div>
          {selectedOccasion ? (
            <Button
              type="button"
              onClick={onResetOccasion}
              className="bg-primary text-white hover:opacity-95"
            >
              Xem tất cả dịp lễ
            </Button>
          ) : null}
        </div>
      ) : (
        <div className="shop-grid">
          {products.map((product) => (
            <ProductCard key={product.maHopQua} product={product} />
          ))}
        </div>
      )}
    </section>
  );
}
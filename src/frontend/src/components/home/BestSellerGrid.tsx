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
    ? `/products?dipLe=${encodeURIComponent(selectedOccasion)}`
    : "/products";

  return (
    <section aria-label="Combo quà tặng bán chạy" className="space-y-5">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-bold tracking-wider text-primary uppercase">
            Tuyển chọn nổi bật
          </p>
          <h2 className="mt-0.5 text-2xl font-bold text-ink">
            {selectedOccasion
              ? `Combo quà tặng — ${formatOccasionLabel(selectedOccasion)}`
              : "Combo quà tặng bán chạy"}
          </h2>
        </div>

        <Link
          href={viewAllHref}
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary underline-offset-4 transition hover:underline"
        >
          <span>Xem tất cả</span>
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Link>
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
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
              Không thể tải danh sách combo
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
              Chưa có combo phù hợp cho dịp lễ này
            </h3>
            <p className="text-sm text-muted-foreground">
              Bạn có thể quay lại xem toàn bộ danh mục hộp quà đang sẵn hàng.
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
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {products.map((product) => (
            <ProductCard key={product.maHopQua} product={product} />
          ))}
        </div>
      )}
    </section>
  );
}
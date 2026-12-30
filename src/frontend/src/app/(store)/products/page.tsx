import type { Metadata } from "next";
import { Suspense } from "react";
import { ProductCardSkeleton } from "@/components/catalog/ProductCardSkeleton";
import { ProductCatalogView } from "@/components/catalog/ProductCatalogView";

export const metadata: Metadata = {
  title: "Danh sách hộp quà | Quà Tặng Việt",
  description:
    "Khám phá và lọc các bộ hộp quà doanh nghiệp theo dịp lễ, khoảng giá và tùy chọn cá nhân hóa thiệp.",
};

function CatalogFallback() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-6 space-y-2">
        <div className="h-4 w-44 animate-pulse rounded bg-muted" />
        <div className="h-8 w-72 animate-pulse rounded bg-muted" />
      </div>
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 6 }).map((_, index) => (
          <ProductCardSkeleton key={index} />
        ))}
      </div>
    </div>
  );
}

export default function ProductsPage() {
  return (
    <Suspense fallback={<CatalogFallback />}>
      <ProductCatalogView />
    </Suspense>
  );
}
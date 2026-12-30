"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { ProductCard } from "@/components/catalog/ProductCard";
import { ProductCardSkeleton } from "@/components/catalog/ProductCardSkeleton";
import { catalogService } from "@/services/catalog-service";
import type { ProductSummaryResponse } from "@/types/catalog";

interface RelatedProductsProps {
  currentProductId: number;
  dipLe: string | null;
}

export function RelatedProducts({
  currentProductId,
  dipLe,
}: RelatedProductsProps) {
  const [items, setItems] = useState<ProductSummaryResponse[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  useEffect(() => {
    let isMounted = true;

    async function loadRelated(): Promise<void> {
      setIsLoading(true);
      try {
        const result = await catalogService.getProducts({
          dipLe: dipLe ?? undefined,
          limit: 4,
          page: 1,
        });

        if (isMounted) {
          const filtered = result.items.filter(
            (item) => item.maHopQua !== currentProductId
          );
          setItems(filtered.slice(0, 4));
        }
      } catch {
        if (isMounted) {
          setItems([]);
        }
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    }

    void loadRelated();

    return () => {
      isMounted = false;
    };
  }, [currentProductId, dipLe]);

  if (!isLoading && items.length === 0) {
    return null;
  }

  const moreHref = dipLe
    ? `/products?dipLe=${encodeURIComponent(dipLe)}`
    : "/products";

  return (
    <section aria-label="Hộp quà tương tự" className="space-y-5 pt-4">
      <div className="flex items-end justify-between gap-4">
        <div>
          <p className="text-xs font-bold tracking-wider text-primary uppercase">
            Gợi ý dành cho bạn
          </p>
          <h2 className="mt-0.5 text-xl font-bold text-ink sm:text-2xl">
            Hộp quà tương tự
          </h2>
        </div>

        <Link
          href={moreHref}
          className="inline-flex items-center gap-1 text-sm font-semibold text-primary underline-offset-4 hover:underline"
        >
          <span>Xem thêm</span>
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Link>
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, index) => (
            <ProductCardSkeleton key={index} />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {items.map((product) => (
            <ProductCard key={product.maHopQua} product={product} />
          ))}
        </div>
      )}
    </section>
  );
}
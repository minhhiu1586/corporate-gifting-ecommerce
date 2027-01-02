"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { ProductCard } from "@/components/catalog/ProductCard";
import { ProductCardSkeleton } from "@/components/catalog/ProductCardSkeleton";
import { useTheme } from "@/contexts/ThemeContext";
import { featuredOccasion } from "@/lib/season-visibility";
import { catalogService } from "@/services/catalog-service";
import type { ProductSummaryResponse } from "@/types/catalog";

export function CustomizableGiftShelf() {
  const occasion = featuredOccasion(useTheme().campaign);
  const [items, setItems] = useState<ProductSummaryResponse[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let mounted = true;
    async function load() {
      setIsLoading(true);
      try {
        const result = await catalogService.getProducts({
          customizable: true,
          dipLe: occasion,
          sort: "newest",
          page: 1,
          limit: 4,
        });
        if (mounted) {
          setItems(result.items);
        }
      } catch {
        if (mounted) {
          setItems([]);
        }
      } finally {
        if (mounted) {
          setIsLoading(false);
        }
      }
    }
    void load();
    return () => {
      mounted = false;
    };
  }, [occasion]);

  if (!isLoading && items.length === 0) {
    return null;
  }

  return (
    <section aria-label="Hộp quà hỗ trợ in thiệp riêng" className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="shop-heading">Quà tặng kèm thiệp</h2>
        <Link
          href="/products?customizable=true"
          className="inline-flex shrink-0 items-center gap-1.5 text-sm font-semibold text-primary underline-offset-4 transition hover:underline"
        >
          <span>Xem tất cả</span>
          <ArrowRight size={16} aria-hidden="true" />
        </Link>
      </div>

      {isLoading ? (
        <div className="shop-grid">
          {Array.from({ length: 4 }).map((_, index) => (
            <ProductCardSkeleton key={index} />
          ))}
        </div>
      ) : (
        <div className="shop-grid">
          {items.map((product) => (
            <ProductCard key={product.maHopQua} product={product} />
          ))}
        </div>
      )}
    </section>
  );
}

"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, Flame } from "lucide-react";
import { ProductCard } from "@/components/catalog/ProductCard";
import { catalogService } from "@/services/catalog-service";
import type { ProductSummaryResponse } from "@/types/catalog";

function computeDiscountPercent(product: ProductSummaryResponse): number {
  const list = product.giaNiemYet;
  if (typeof list !== "number" || list <= product.giaCoBan) {
    return 0;
  }
  return Math.floor(((list - product.giaCoBan) * 100) / list);
}

export function HotDealsShelf() {
  const [items, setItems] = useState<ProductSummaryResponse[]>([]);

  useEffect(() => {
    let mounted = true;
    async function load() {
      try {
        const result = await catalogService.getProducts({
          sort: "newest",
          page: 1,
          limit: 24,
        });
        if (!mounted) return;
        const discounted = result.items
          .filter(
            (product) =>
              product.tonKho > 0 && computeDiscountPercent(product) > 0
          )
          .sort(
            (a, b) => computeDiscountPercent(b) - computeDiscountPercent(a)
          )
          .slice(0, 4);
        setItems(discounted);
      } catch {
        if (mounted) setItems([]);
      }
    }
    void load();
    return () => {
      mounted = false;
    };
  }, []);

  if (items.length === 0) {
    return null;
  }

  const maxSaving = computeDiscountPercent(items[0]);

  return (
    <section
      aria-label="Hộp quà đang giảm giá"
      className="hot-deals-showcase"
    >
      <div className="hot-deals-header">
        <div className="flex flex-wrap items-center gap-3">
          <span className="hot-deals-icon" aria-hidden="true">
            <Flame size={20} />
          </span>
          <h2 className="shop-heading">Ưu đãi đang giảm giá</h2>
          {maxSaving > 0 && (
            <span className="hot-deals-pill">
              Giảm đến {maxSaving}%
            </span>
          )}
        </div>

        <Link
          href="/products?onSale=true"
          className="inline-flex shrink-0 items-center gap-1.5 text-sm font-semibold text-primary underline-offset-4 transition hover:underline"
        >
          <span>Xem tất cả</span>
          <ArrowRight size={16} aria-hidden="true" />
        </Link>
      </div>

      <div className="shop-grid">
        {items.map((product) => (
          <ProductCard key={product.maHopQua} product={product} />
        ))}
      </div>
    </section>
  );
}

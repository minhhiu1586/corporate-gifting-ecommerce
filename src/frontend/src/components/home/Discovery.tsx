"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, Flame } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { ProductCard } from "@/components/catalog/ProductCard";
import { catalogService } from "@/services/catalog-service";
import type { ProductSummaryResponse } from "@/types/catalog";

const lists = [
  ["Bán chạy", "/products/recommendations/best-sellers"],
  ["Dành cho bạn", "/me/recommendations"],
  ["Đã xem", "/me/recently-viewed"],
];

function Shelf({ path, showRank }: { path: string; showRank: boolean }) {
  const [items, setItems] = useState<ProductSummaryResponse[]>();
  const [failed, setFailed] = useState(false);
  const [version, setVersion] = useState(0);

  useEffect(() => {
    let live = true;
    catalogService
      .discover(path)
      .then((result) => {
        if (live) setItems(result.items);
      })
      .catch(() => {
        if (live) setFailed(true);
      });
    return () => {
      live = false;
    };
  }, [path, version]);

  if (failed) {
    return (
      <button
        type="button"
        onClick={() => {
          setFailed(false);
          setVersion((v) => v + 1);
        }}
        className="rounded-lg bg-white px-4 py-2 text-sm font-semibold text-primary shadow-xs"
      >
        Thử tải lại
      </button>
    );
  }
  if (!items) {
    return (
      <div className="shop-grid">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="h-80 animate-pulse rounded-2xl bg-white/15" />
        ))}
      </div>
    );
  }
  if (!items.length) {
    return <p className="text-sm text-white/80">Chưa có sản phẩm phù hợp.</p>;
  }

  return (
    <div className="shop-grid">
      {items.slice(0, 4).map((product, idx) => (
        <div key={product.maHopQua} className="bestseller-card-wrap">
          {showRank && (
            <span className="bestseller-rank" aria-label={`Hạng ${idx + 1}`}>
              Top {idx + 1}
            </span>
          )}
          <ProductCard product={product} priority={idx < 2} />
        </div>
      ))}
    </div>
  );
}

function DiscoveryTabs({ member }: { member: boolean }) {
  const [index, setIndex] = useState(0);
  const visibleLists = lists.slice(0, member ? 3 : 1);

  return (
    <section aria-label="Hộp quà bán chạy" className="bestseller-showcase">
      <div className="bestseller-header">
        <div className="flex flex-wrap items-center gap-3">
          <span className="bestseller-flame" aria-hidden="true">
            <Flame size={20} />
          </span>
          <h2 className="bestseller-title">
            {index === 0 ? "Hộp quà bán chạy" : lists[index][0]}
          </h2>
          {visibleLists.length > 1 && (
            <div className="bestseller-tabs" role="tablist" aria-label="Nhóm gợi ý">
              {visibleLists.map(([label], i) => (
                <button
                  key={label}
                  type="button"
                  role="tab"
                  aria-selected={index === i}
                  onClick={() => setIndex(i)}
                  className={index === i ? "bestseller-tab active" : "bestseller-tab"}
                >
                  {label}
                </button>
              ))}
            </div>
          )}
        </div>

        <Link
          href={
            index === 0
              ? "/products?collection=best-sellers"
              : index === 1
                ? "/products?collection=for-you"
                : "/products?collection=recently-viewed"
          }
          className="bestseller-more"
        >
          <span>Xem tất cả</span>
          <ArrowRight size={16} aria-hidden="true" />
        </Link>
      </div>

      <Shelf path={lists[index][1]} showRank={index === 0} key={index} />
    </section>
  );
}

export function Discovery() {
  const { user } = useAuth();
  const member = !!user && user.vaiTro !== "ADMIN" && user.vaiTro !== "QUAN_TRI_VIEN";
  return <DiscoveryTabs member={member} key={user?.maNguoiDung ?? "guest"} />;
}

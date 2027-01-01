"use client";

import { useCallback, useEffect, useState } from "react";
import { BestSellerGrid } from "@/components/home/BestSellerGrid";
import { OccasionFilterBar } from "@/components/home/OccasionFilterBar";
import { getFriendlyErrorMessage } from "@/lib/api-client";
import { useTheme } from "@/contexts/ThemeContext";
import { featuredOccasion } from "@/lib/season-visibility";
import { catalogService } from "@/services/catalog-service";
import type { ProductSummaryResponse } from "@/types/catalog";

export function HomeCatalogSection() {
  const occasion = featuredOccasion(useTheme().campaign);
  const [occasions, setOccasions] = useState<string[]>([]);
  const [isLoadingCategories, setIsLoadingCategories] = useState<boolean>(true);
  const [selectedOccasion, setSelectedOccasion] = useState<string>("");

  const [products, setProducts] = useState<ProductSummaryResponse[]>([]);
  const [isLoadingProducts, setIsLoadingProducts] = useState<boolean>(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [retryCounter, setRetryCounter] = useState<number>(0);

  // Nạp danh sách dipLe thực tế từ GET /api/v1/categories để khớp 100% với Database
  useEffect(() => {
    let isMounted = true;

    async function loadOccasions(): Promise<void> {
      setIsLoadingCategories(true);
      try {
        const categories = await catalogService.getCategories();
        if (!isMounted) {
          return;
        }
        const uniqueOccasions: string[] = [];
        for (const cat of categories) {
          if (cat.dipLe && cat.dipLe.trim().length > 0) {
            const val = cat.dipLe.trim();
            if (!uniqueOccasions.includes(val)) {
              uniqueOccasions.push(val);
            }
          }
        }
        setOccasions(uniqueOccasions);
      } catch {
        if (isMounted) {
          setOccasions([]);
        }
      } finally {
        if (isMounted) {
          setIsLoadingCategories(false);
        }
      }
    }

    void loadOccasions();

    return () => {
      isMounted = false;
    };
  }, []);

  // Nạp 8 sản phẩm nổi bật theo dipLe đang chọn
  useEffect(() => {
    let isMounted = true;

    async function loadProducts(): Promise<void> {
      setIsLoadingProducts(true);
      setErrorMessage(null);
      try {
        const result = await catalogService.getProducts({
          dipLe: selectedOccasion || occasion,
          sort: "newest",
          page: 1,
          limit: 8,
        });
        if (isMounted) {
          setProducts(result.items);
        }
      } catch (error: unknown) {
        if (isMounted) {
          setErrorMessage(getFriendlyErrorMessage(error));
          setProducts([]);
        }
      } finally {
        if (isMounted) {
          setIsLoadingProducts(false);
        }
      }
    }

    void loadProducts();

    return () => {
      isMounted = false;
    };
  }, [selectedOccasion, retryCounter, occasion]);

  const handleRetry = useCallback(() => {
    setRetryCounter((prev) => prev + 1);
  }, []);

  const handleResetOccasion = useCallback(() => {
    setSelectedOccasion("");
  }, []);

  return (
    <div id="hop-qua" className="scroll-mt-36 space-y-5">
      {occasions.length > 1 && <OccasionFilterBar
        occasions={occasions}
        selectedOccasion={selectedOccasion}
        isLoading={isLoadingCategories}
        onSelectOccasion={setSelectedOccasion}
      />}

      <BestSellerGrid
        products={products}
        selectedOccasion={selectedOccasion}
        isLoading={isLoadingProducts}
        errorMessage={errorMessage}
        onRetry={handleRetry}
        onResetOccasion={handleResetOccasion}
      />
    </div>
  );
}
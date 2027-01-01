"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { AlertCircle, MessageSquare, RefreshCw } from "lucide-react";
import {
  OrderProductReviewCard,
  type GroupedOrderProduct,
} from "@/components/reviews/OrderProductReviewCard";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { getFriendlyErrorMessage } from "@/lib/api-client";
import { getMyOrderReviews } from "@/services/review-service";
import type { OrderItemDetailDto } from "@/types/order";
import type { ManagedReview } from "@/types/review";

interface OrderReviewSectionProps {
  orderCode: string;
  orderStatus: string;
  items: OrderItemDetailDto[];
}

export function OrderReviewSection({
  orderCode,
  orderStatus,
  items,
}: OrderReviewSectionProps) {
  const isDelivered = orderStatus.trim().toLowerCase() === "delivered";

  const uniqueProducts = useMemo<GroupedOrderProduct[]>(() => {
    const productMap = new Map<number, GroupedOrderProduct>();

    for (const item of items) {
      const existing = productMap.get(item.maHopQua);
      if (existing) {
        existing.tongSoLuong += item.soLuong;
      } else {
        productMap.set(item.maHopQua, {
          maHopQua: item.maHopQua,
          tenHopQuaLucDat: item.tenHopQuaLucDat,
          tongSoLuong: item.soLuong,
        });
      }
    }

    return Array.from(productMap.values());
  }, [items]);

  const [reviewsByProductId, setReviewsByProductId] = useState<
    Record<number, ManagedReview>
  >({});
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  const loadOrderReviews = useCallback(async () => {
    setIsLoading(true);
    setLoadError(null);
    try {
      const list = await getMyOrderReviews(orderCode);
      const mapped: Record<number, ManagedReview> = {};
      for (const entry of list) {
        mapped[entry.danhGia.maHopQua] = entry;
      }
      setReviewsByProductId(mapped);
    } catch (error: unknown) {
      setLoadError(getFriendlyErrorMessage(error));
    } finally {
      setIsLoading(false);
    }
  }, [orderCode]);

  useEffect(() => {
    if (!isDelivered) {
      return;
    }

    let cancelled = false;

    const run = async () => {
      setIsLoading(true);
      setLoadError(null);
      try {
        const list = await getMyOrderReviews(orderCode);
        if (!cancelled) {
          const mapped: Record<number, ManagedReview> = {};
          for (const entry of list) {
            mapped[entry.danhGia.maHopQua] = entry;
          }
          setReviewsByProductId(mapped);
        }
      } catch (error: unknown) {
        if (!cancelled) {
          setLoadError(getFriendlyErrorMessage(error));
        }
      } finally {
        if (!cancelled) {
          setIsLoading(false);
        }
      }
    };

    void run();

    return () => {
      cancelled = true;
    };
  }, [isDelivered, orderCode]);

  const handleReviewChange = useCallback(
    (productId: number, updated: ManagedReview) => {
      setReviewsByProductId((prev) => ({
        ...prev,
        [productId]: updated,
      }));
    },
    []
  );

  if (!isDelivered) {
    return (
      <p className="rounded-xl border border-border bg-surface px-4 py-3 text-xs text-muted-foreground">
        Bạn có thể đánh giá hộp quà sau khi đơn hàng được giao thành công.
      </p>
    );
  }

  if (uniqueProducts.length === 0) {
    return null;
  }

  return (
    <Card className="rounded-2xl border-border bg-surface shadow-xs">
      <CardContent className="space-y-5 p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-4">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-primary">
              <MessageSquare className="h-4 w-4" aria-hidden="true" />
              <span>Đánh giá đơn hàng</span>
            </div>
            <h2 className="text-lg font-bold text-ink">
              Đánh giá hộp quà đã nhận
            </h2>
            <p className="text-xs text-muted-foreground">
              Mỗi hộp quà trong đơn có thể gửi đánh giá 1–5 sao, nhận xét và đính
              kèm ảnh thực tế.
            </p>
          </div>
        </div>

        {isLoading ? (
          <div className="space-y-3">
            <div className="h-44 animate-pulse rounded-2xl bg-page" />
            {uniqueProducts.length > 1 ? (
              <div className="h-44 animate-pulse rounded-2xl bg-page" />
            ) : null}
          </div>
        ) : loadError ? (
          <div className="flex flex-col items-center gap-3 rounded-xl border border-red-200 bg-red-50/70 px-5 py-8 text-center">
            <AlertCircle className="h-7 w-7 text-red-600" aria-hidden="true" />
            <p className="text-sm font-medium text-red-900">{loadError}</p>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => void loadOrderReviews()}
            >
              <RefreshCw className="h-4 w-4" aria-hidden="true" />
              <span>Tải lại đánh giá</span>
            </Button>
          </div>
        ) : (
          <div className="space-y-4">
            {uniqueProducts.map((product) => (
              <OrderProductReviewCard
                key={product.maHopQua}
                orderCode={orderCode}
                product={product}
                review={reviewsByProductId[product.maHopQua] ?? null}
                onReviewChange={handleReviewChange}
              />
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
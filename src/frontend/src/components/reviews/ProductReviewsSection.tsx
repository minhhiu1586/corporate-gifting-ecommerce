"use client";

import { useCallback, useEffect, useState } from "react";
import { StoreLink as Link } from "@/components/layout/StoreLink";
import {
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  MessageSquare,
  RefreshCw,
  X,
} from "lucide-react";
import { StarRating } from "@/components/reviews/StarRating";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { getFriendlyErrorMessage, resolveMediaUrl } from "@/lib/api-client";
import { formatIsoDateTimeVi } from "@/lib/checkout-utils";
import { cn } from "@/lib/utils";
import { getProductReviews } from "@/services/review-service";
import type { PaginationMeta } from "@/types/catalog";
import type { ProductReviews, ReviewPhoto } from "@/types/review";

interface ProductReviewsSectionProps {
  productSlug: string;
}

interface LightboxState {
  photos: ReviewPhoto[];
  index: number;
}

const REVIEWS_PAGE_LIMIT = 6;

export function ProductReviewsSection(props: ProductReviewsSectionProps) {
  return <ProductReviewsSectionBody key={props.productSlug} {...props} />;
}

function ProductReviewsSectionBody({
  productSlug,
}: ProductReviewsSectionProps) {
  const [page, setPage] = useState<number>(1);
  const [reviewsData, setReviewsData] = useState<ProductReviews | null>(null);
  const [meta, setMeta] = useState<PaginationMeta | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [lightbox, setLightbox] = useState<LightboxState | null>(null);

  const loadReviews = useCallback(
    async (targetPage: number) => {
      setIsLoading(true);
      setErrorMessage(null);
      try {
        const result = await getProductReviews(productSlug, {
          page: targetPage,
          limit: REVIEWS_PAGE_LIMIT,
        });
        setReviewsData(result.data);
        setMeta(result.meta);
      } catch (error: unknown) {
        setErrorMessage(getFriendlyErrorMessage(error));
      } finally {
        setIsLoading(false);
      }
    },
    [productSlug]
  );

  useEffect(() => {
    let cancelled = false;

    const run = async () => {
      setIsLoading(true);
      setErrorMessage(null);
      try {
        const result = await getProductReviews(productSlug, {
          page,
          limit: REVIEWS_PAGE_LIMIT,
        });
        if (!cancelled) {
          setReviewsData(result.data);
          setMeta(result.meta);
        }
      } catch (error: unknown) {
        if (!cancelled) {
          setErrorMessage(getFriendlyErrorMessage(error));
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
  }, [productSlug, page]);

  useEffect(() => {
    if (!lightbox) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setLightbox(null);
      } else if (event.key === "ArrowLeft") {
        setLightbox((prev) => {
          if (!prev || prev.photos.length <= 1) return prev;
          const nextIndex =
            (prev.index - 1 + prev.photos.length) % prev.photos.length;
          return { ...prev, index: nextIndex };
        });
      } else if (event.key === "ArrowRight") {
        setLightbox((prev) => {
          if (!prev || prev.photos.length <= 1) return prev;
          const nextIndex = (prev.index + 1) % prev.photos.length;
          return { ...prev, index: nextIndex };
        });
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [lightbox]);

  const averageScore = reviewsData?.diemTrungBinh ?? null;
  const totalReviews = reviewsData?.soDanhGia ?? 0;
  const reviewItems = reviewsData?.items ?? [];
  const currentPage = meta?.page ?? page;
  const totalPages = meta?.totalPages ?? 1;

  const activeLightboxPhoto = lightbox
    ? lightbox.photos[lightbox.index] ?? null
    : null;
  const activeLightboxUrl = activeLightboxPhoto
    ? resolveMediaUrl(activeLightboxPhoto.url)
    : null;

  return (
    <section
      aria-labelledby="product-reviews-heading"
      className="mx-auto max-w-7xl px-4 pb-14 pt-4 sm:px-6 lg:px-8"
    >
      <Card className="rounded-2xl border-border bg-surface shadow-xs">
        <CardContent className="space-y-6 p-5 sm:p-6">
          {/* Thanh tổng quan điểm */}
          <div className="flex flex-col justify-between gap-4 border-b border-border pb-5 sm:flex-row sm:items-center">
            <div className="space-y-1">
              <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-primary">
                <MessageSquare className="h-4 w-4" aria-hidden="true" />
                <span>Phản hồi thực tế</span>
              </div>
              <h2
                id="product-reviews-heading"
                className="text-xl font-bold text-ink"
              >
                Đánh giá khách hàng
              </h2>
            </div>

            {!isLoading && !errorMessage ? (
              <div className="flex flex-wrap items-center gap-4 rounded-xl border border-border bg-page/70 px-4 py-3">
                <div className="flex items-baseline gap-1">
                  <span className="text-2xl font-bold text-ink">
                    {averageScore !== null ? averageScore.toFixed(1) : "0.0"}
                  </span>
                  <span className="text-sm text-muted-foreground">/ 5</span>
                </div>
                <div className="space-y-0.5">
                  <StarRating value={averageScore ?? 0} size="md" />
                  <p className="text-xs text-muted-foreground">
                    {totalReviews} đánh giá
                  </p>
                </div>
              </div>
            ) : null}
          </div>

          {isLoading ? (
            <div className="space-y-3">
              <div className="h-24 animate-pulse rounded-xl bg-page" />
              <div className="h-24 animate-pulse rounded-xl bg-page" />
              <div className="h-24 animate-pulse rounded-xl bg-page" />
            </div>
          ) : errorMessage ? (
            <div className="flex flex-col items-center gap-3 rounded-xl border border-red-200 bg-red-50/70 px-5 py-8 text-center">
              <AlertCircle
                className="h-7 w-7 text-red-600"
                aria-hidden="true"
              />
              <p className="text-sm font-medium text-red-900">{errorMessage}</p>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => void loadReviews(page)}
              >
                <RefreshCw className="h-4 w-4" aria-hidden="true" />
                <span>Thử lại</span>
              </Button>
            </div>
          ) : totalReviews === 0 || reviewItems.length === 0 ? (
            <div className="flex flex-col items-start justify-between gap-3 rounded-xl border border-border bg-page/60 p-5 sm:flex-row sm:items-center">
              <p className="text-sm text-muted-foreground">
                Chưa có đánh giá nào cho hộp quà này. Khách đã nhận hàng có thể
                đánh giá trong mục Đơn hàng của tôi.
              </p>
              <Link
                href="/orders"
                className={cn(
                  buttonVariants({ variant: "outline", size: "sm" }),
                  "shrink-0 font-semibold"
                )}
              >
                Đơn hàng của tôi
              </Link>
            </div>
          ) : (
            <>
              <div className="space-y-4">
                {reviewItems.map((review) => {
                  const createdLabel =
                    formatIsoDateTimeVi(review.ngayTao) || review.ngayTao;
                  const isEdited =
                    Boolean(review.ngayCapNhat) &&
                    review.ngayCapNhat !== review.ngayTao;
                  const validPhotos = review.anh.filter(
                    (photo) => resolveMediaUrl(photo.url) !== null
                  );

                  return (
                    <article
                      key={review.maDanhGia}
                      className="space-y-3 rounded-xl border border-border bg-page/40 p-4"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2.5">
                          <StarRating value={review.soSao} size="sm" />
                          <Badge
                            variant="outline"
                            className="border-amber-200 bg-amber-50 text-xs font-semibold text-amber-900"
                          >
                            {review.soSao}/5 sao
                          </Badge>
                        </div>

                        <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                          <span className="font-mono">{createdLabel}</span>
                          {isEdited ? (
                            <span className="rounded-full bg-page px-2 py-0.5 font-medium text-muted-foreground">
                              Đã chỉnh sửa
                            </span>
                          ) : null}
                        </div>
                      </div>

                      {review.nhanXet && review.nhanXet.trim().length > 0 ? (
                        <p className="whitespace-pre-line text-sm leading-relaxed text-ink">
                          {review.nhanXet}
                        </p>
                      ) : (
                        <p className="text-xs italic text-muted-foreground">
                          Khách hàng chỉ gửi điểm đánh giá sao.
                        </p>
                      )}

                      {validPhotos.length > 0 ? (
                        <div className="flex flex-wrap gap-2.5 pt-1">
                          {validPhotos.map((photo, photoIndex) => {
                            const resolvedUrl = resolveMediaUrl(photo.url);
                            if (!resolvedUrl) return null;

                            return (
                              <button
                                key={photo.maAnh}
                                type="button"
                                onClick={() =>
                                  setLightbox({
                                    photos: validPhotos,
                                    index: photoIndex,
                                  })
                                }
                                aria-label={`Phóng to ảnh đánh giá ${photoIndex + 1}`}
                                className="group relative h-20 w-20 overflow-hidden rounded-xl border border-border bg-surface transition hover:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50"
                              >
                                <img
                                  src={resolvedUrl}
                                  alt={`Ảnh đánh giá thực tế ${photoIndex + 1}`}
                                  loading="lazy"
                                  className="h-full w-full object-cover transition duration-200 group-hover:scale-105"
                                />
                              </button>
                            );
                          })}
                        </div>
                      ) : null}
                    </article>
                  );
                })}
              </div>

              {totalPages > 1 ? (
                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
                  <p className="text-xs text-muted-foreground">
                    Trang{" "}
                    <span className="font-semibold text-ink">
                      {currentPage}
                    </span>{" "}
                    /{" "}
                    <span className="font-semibold text-ink">{totalPages}</span>
                  </p>
                  <div className="flex items-center gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={currentPage <= 1 || isLoading}
                      onClick={() => setPage((prev) => Math.max(1, prev - 1))}
                    >
                      <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                      <span>Trang trước</span>
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={currentPage >= totalPages || isLoading}
                      onClick={() =>
                        setPage((prev) => Math.min(totalPages, prev + 1))
                      }
                    >
                      <span>Trang sau</span>
                      <ChevronRight className="h-4 w-4" aria-hidden="true" />
                    </Button>
                  </div>
                </div>
              ) : null}
            </>
          )}
        </CardContent>
      </Card>

      {/* Modal phóng to ảnh đánh giá */}
      {lightbox && activeLightboxUrl ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Xem ảnh đánh giá kích thước lớn"
          onClick={() => setLightbox(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-xs"
        >
          <div
            onClick={(event) => event.stopPropagation()}
            className="relative flex max-h-[90vh] max-w-4xl flex-col items-center gap-3"
          >
            <button
              type="button"
              onClick={() => setLightbox(null)}
              aria-label="Đóng xem ảnh"
              className="absolute -right-2 -top-2 z-10 flex h-9 w-9 items-center justify-center rounded-full bg-surface text-ink shadow-md transition hover:bg-page"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>

            <div className="relative flex items-center justify-center">
              {lightbox.photos.length > 1 ? (
                <button
                  type="button"
                  onClick={() =>
                    setLightbox((prev) => {
                      if (!prev) return null;
                      return {
                        ...prev,
                        index:
                          (prev.index - 1 + prev.photos.length) %
                          prev.photos.length,
                      };
                    })
                  }
                  aria-label="Ảnh trước"
                  className="mr-2 flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-surface/90 text-ink shadow-md transition hover:bg-surface"
                >
                  <ChevronLeft className="h-5 w-5" aria-hidden="true" />
                </button>
              ) : null}

              <img
                src={activeLightboxUrl}
                alt={`Ảnh đánh giá ${lightbox.index + 1}`}
                className="max-h-[80vh] max-w-[82vw] rounded-2xl border border-white/15 bg-black/40 object-contain shadow-2xl"
              />

              {lightbox.photos.length > 1 ? (
                <button
                  type="button"
                  onClick={() =>
                    setLightbox((prev) => {
                      if (!prev) return null;
                      return {
                        ...prev,
                        index: (prev.index + 1) % prev.photos.length,
                      };
                    })
                  }
                  aria-label="Ảnh tiếp theo"
                  className="ml-2 flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-surface/90 text-ink shadow-md transition hover:bg-surface"
                >
                  <ChevronRight className="h-5 w-5" aria-hidden="true" />
                </button>
              ) : null}
            </div>

            {lightbox.photos.length > 1 ? (
              <span className="rounded-full bg-black/60 px-3 py-1 text-xs font-medium text-white">
                {lightbox.index + 1} / {lightbox.photos.length}
              </span>
            ) : null}
          </div>
        </div>
      ) : null}
    </section>
  );
}
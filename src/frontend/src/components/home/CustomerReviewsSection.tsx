"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { ArrowRight, CheckCircle2, ChevronDown, Star } from "lucide-react";
import { ProductImage } from "@/components/catalog/ProductImage";
import { apiRequest, resolveMediaUrl } from "@/lib/api-client";
import { cn } from "@/lib/utils";
import { catalogService } from "@/services/catalog-service";
import type { ProductSummaryResponse } from "@/types/catalog";

interface ReviewPhoto {
  maAnh: number;
  url: string;
}

interface ReviewItem {
  maDanhGia: number;
  maHopQua: number;
  tenNguoiDanhGia?: string | null;
  soSao: number;
  nhanXet: string | null;
  anh: ReviewPhoto[];
  ngayTao: string;
}

interface ReviewSummaryResponse {
  items: ReviewItem[];
  soDanhGia: number;
  diemTrungBinh: number | null;
}

interface EnrichedReview extends ReviewItem {
  product: ProductSummaryResponse;
}

const PAGE_SIZE = 6;

function getInitial(name?: string | null): string {
  const trimmed = name?.trim();
  if (!trimmed) return "K";
  const parts = trimmed.split(/\s+/);
  return (parts[parts.length - 1]?.[0] ?? "K").toUpperCase();
}

export function CustomerReviewsSection() {
  const [reviews, setReviews] = useState<EnrichedReview[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedStar, setSelectedStar] = useState<number | null>(null);
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);

  useEffect(() => {
    let mounted = true;

    async function load() {
      setIsLoading(true);
      try {
        const [bestRes, newestRes] = await Promise.all([
          catalogService
            .discover("/products/recommendations/best-sellers?limit=8")
            .catch(() => ({ items: [] as ProductSummaryResponse[] })),
          catalogService
            .getProducts({ sort: "newest", page: 1, limit: 12 })
            .catch(() => ({ items: [] as ProductSummaryResponse[] })),
        ]);

        const uniqueProducts = new Map<number, ProductSummaryResponse>();
        if (!mounted) return;
        for (const product of [...bestRes.items, ...newestRes.items]) {
          if (!uniqueProducts.has(product.maHopQua)) {
            uniqueProducts.set(product.maHopQua, product);
          }
        }

        const candidates = Array.from(uniqueProducts.values()).slice(0, 16);
        const summaries = await Promise.all(
          candidates.map(async (product) => {
            try {
              const res = await apiRequest<ReviewSummaryResponse>(
                `/products/${encodeURIComponent(product.duongDanSlug)}/reviews?page=1&limit=6`
              );
              return { product, summary: res.data };
            } catch {
              return { product, summary: null };
            }
          })
        );

        if (!mounted) return;

        const collected: EnrichedReview[] = [];

        for (const { product, summary } of summaries) {
          if (!summary || summary.soDanhGia <= 0) continue;
          for (const item of summary.items) {
            if (item.nhanXet && item.nhanXet.trim().length > 0) {
              collected.push({ ...item, product });
            }
          }
        }

        collected.sort((a, b) => Date.parse(b.ngayTao) - Date.parse(a.ngayTao));
        const seen = new Set<string>();
        const distinct: EnrichedReview[] = [];
        const repeated: EnrichedReview[] = [];
        for (const review of collected) {
          const content = review.nhanXet?.trim().toLowerCase() ?? "";
          (seen.has(content) ? repeated : distinct).push(review);
          seen.add(content);
        }
        setReviews([...distinct, ...repeated]);
      } catch {
        if (mounted) setReviews([]);
      } finally {
        if (mounted) setIsLoading(false);
      }
    }

    void load();
    return () => {
      mounted = false;
    };
  }, []);

  const starCounts = useMemo(() => {
    const counts: Record<number, number> = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
    for (const review of reviews) {
      if (counts[review.soSao] !== undefined) {
        counts[review.soSao] += 1;
      }
    }
    return counts;
  }, [reviews]);

  const filteredReviews = useMemo(() => {
    if (selectedStar === null) return reviews;
    return reviews.filter((review) => review.soSao === selectedStar);
  }, [reviews, selectedStar]);

  const displayedReviews = filteredReviews.slice(0, visibleCount);
  const remainingCount = Math.max(0, filteredReviews.length - visibleCount);

  if (isLoading || reviews.length === 0) {
    return null;
  }

  const totalCount = reviews.length;
  const averageScore = reviews.reduce((sum, review) => sum + review.soSao, 0) / totalCount;

  return (
    <section id="danh-gia" aria-label="Đánh giá từ khách hàng" className="scroll-mt-32 space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-1.5">
          <h2 className="shop-heading">Khách hàng đánh giá</h2>
            <div className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
              <span className="inline-flex items-center gap-1 font-bold text-ink">
                <Star
                  className="h-4 w-4 fill-amber-400 text-amber-400"
                  aria-hidden="true"
                />
                {averageScore.toFixed(1)} / 5
              </span>
              <span>·</span>
              <span>
                {totalCount.toLocaleString("vi-VN")} nhận xét gần đây
              </span>
            </div>
        </div>

        <Link
          href="/products"
          className="inline-flex shrink-0 items-center gap-1.5 text-sm font-semibold text-primary underline-offset-4 transition hover:underline"
        >
          <span>Xem tất cả hộp quà</span>
          <ArrowRight size={16} aria-hidden="true" />
        </Link>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => {
            setSelectedStar(null);
            setVisibleCount(PAGE_SIZE);
          }}
          className={cn(
            "rounded-[8px] border px-3 py-1.5 text-xs font-semibold transition",
            selectedStar === null
              ? "border-primary bg-primary text-white"
              : "border-border bg-white text-ink hover:bg-[#faf6f3]"
          )}
        >
          Tất cả ({reviews.length})
        </button>

        {[5, 4, 3, 2, 1].map((star) => {
          const count = starCounts[star];
          if (count === 0) return null;
          const active = selectedStar === star;
          return (
            <button
              key={star}
              type="button"
              onClick={() => {
                setSelectedStar(active ? null : star);
                setVisibleCount(PAGE_SIZE);
              }}
              className={cn(
                "inline-flex items-center gap-1 rounded-[8px] border px-3 py-1.5 text-xs font-semibold transition",
                active
                  ? "border-primary bg-primary text-white"
                  : "border-border bg-white text-ink hover:bg-[#faf6f3]"
              )}
            >
              <span>{star}</span>
              <Star
                className={cn(
                  "h-3 w-3",
                  active
                    ? "fill-amber-300 text-amber-300"
                    : "fill-amber-400 text-amber-400"
                )}
                aria-hidden="true"
              />
              <span className={active ? "text-white/85" : "text-muted-foreground"}>
                ({count})
              </span>
            </button>
          );
        })}
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
        {displayedReviews.map((review) => {
          const reviewerName = review.tenNguoiDanhGia?.trim() || "Khách hàng";
          const validPhotos = (review.anh ?? [])
            .map((photo) => ({
              id: photo.maAnh,
              url: photo.url.startsWith("/assets/")
                ? photo.url
                : resolveMediaUrl(photo.url),
            }))
            .filter(
              (photo): photo is { id: number; url: string } =>
                typeof photo.url === "string" &&
                /^(https?:\/\/|\/[^/])/.test(photo.url)
            )
            .slice(0, 3);

          return (
            <article
              key={review.maDanhGia}
              className="flex flex-col justify-between gap-4 rounded-[14px] border border-border bg-white p-5 shadow-[0_2px_12px_rgba(50,32,43,0.03)] transition hover:border-primary/30"
            >
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex min-w-0 items-center gap-2.5">
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#faf4f0] text-xs font-bold text-primary ring-1 ring-inset ring-primary/15">
                      {getInitial(reviewerName)}
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-ink">
                        {reviewerName}
                      </p>
                      <div className="flex items-center gap-1.5 text-[11px] text-emerald-700">
                        <CheckCircle2 className="h-3 w-3 shrink-0" aria-hidden="true" />
                        <span>Đã mua hàng</span>
                      </div>
                    </div>
                  </div>
                  <time className="shrink-0 text-xs text-muted-foreground">
                    {new Date(review.ngayTao).toLocaleDateString("vi-VN")}
                  </time>
                </div>

                <div
                  className="flex items-center gap-0.5"
                  aria-label={`${review.soSao} trên 5 sao`}
                >
                  {Array.from({ length: 5 }).map((_, starIndex) => (
                    <Star
                      key={starIndex}
                      className={
                        starIndex < review.soSao
                          ? "h-4 w-4 fill-amber-400 text-amber-400"
                          : "h-4 w-4 text-border"
                      }
                      aria-hidden="true"
                    />
                  ))}
                </div>

                <p className="line-clamp-4 text-sm leading-relaxed text-ink">
                  &ldquo;{review.nhanXet}&rdquo;
                </p>

                {validPhotos.length > 0 ? (
                  <div className="flex flex-wrap gap-2 pt-1">
                    {validPhotos.map((photo) => (
                      <div
                        key={photo.id}
                        className="relative h-14 w-14 overflow-hidden rounded-[8px] border border-border bg-[#faf6f3]"
                      >
                        <Image
                          unoptimized
                          src={photo.url}
                          alt="Ảnh thực tế từ khách hàng"
                          fill
                          sizes="56px"
                          className="object-cover"
                        />
                      </div>
                    ))}
                  </div>
                ) : null}
              </div>

              <div className="border-t border-border/80 pt-3">
                <Link
                  href={`/products/${encodeURIComponent(review.product.duongDanSlug)}`}
                  className="group flex items-center gap-3 rounded-[8px] bg-[#faf6f3] p-2 transition hover:bg-[#f4ece7]"
                >
                  <div className="relative h-10 w-10 shrink-0 overflow-hidden rounded-[6px] border border-border/60 bg-white">
                    <ProductImage
                      productId={review.product.maHopQua}
                      src={review.product.anhDaiDienUrl}
                      alt={review.product.tenHopQua}
                      sizes="40px"
                      aspectRatio="1/1"
                    />
                  </div>
                  <span className="min-w-0 flex-1 truncate text-xs font-semibold text-ink group-hover:text-primary">
                    {review.product.tenHopQua}
                  </span>
                  <ArrowRight
                    size={14}
                    className="shrink-0 text-muted-foreground transition group-hover:translate-x-0.5 group-hover:text-primary"
                    aria-hidden="true"
                  />
                </Link>
              </div>
            </article>
          );
        })}
      </div>

      {filteredReviews.length > PAGE_SIZE ? (
        <div className="flex justify-center pt-1">
          {remainingCount > 0 ? (
            <button
              type="button"
              onClick={() => setVisibleCount((prev) => prev + PAGE_SIZE)}
              className="inline-flex h-10 items-center gap-2 rounded-[8px] border border-border bg-white px-5 text-sm font-semibold text-ink transition hover:border-primary/40 hover:text-primary"
            >
              <span>
                Xem thêm {Math.min(PAGE_SIZE, remainingCount)} đánh giá (còn{" "}
                {remainingCount})
              </span>
              <ChevronDown className="h-4 w-4" aria-hidden="true" />
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setVisibleCount(PAGE_SIZE)}
              className="inline-flex h-10 items-center gap-1.5 rounded-[8px] border border-border bg-white px-5 text-sm font-semibold text-muted-foreground transition hover:text-ink"
            >
              <span>Thu gọn</span>
            </button>
          )}
        </div>
      ) : null}
    </section>
  );
}

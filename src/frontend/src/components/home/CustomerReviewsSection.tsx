"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { ArrowRight, CheckCircle2, ChevronDown, Star } from "lucide-react";
import { ProductImage } from "@/components/catalog/ProductImage";
import { apiRequest, resolveMediaUrl } from "@/lib/api-client";
import { cn } from "@/lib/utils";
interface ReviewPhoto {
  maAnh: number;
  url: string;
}

interface ReviewItem {
  tenHopQua: string;
  duongDanSlug: string;
  anhDaiDienUrl: string | null;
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
  theoSao: Record<number, number>;
}

const PAGE_SIZE = 6;

function getInitial(name?: string | null): string {
  const trimmed = name?.trim();
  if (!trimmed) return "K";
  const parts = trimmed.split(/\s+/);
  return (parts[parts.length - 1]?.[0] ?? "K").toUpperCase();
}

export function CustomerReviewsSection() {
  const [data, setData] = useState<ReviewSummaryResponse>();
  const [selectedStar, setSelectedStar] = useState<number | null>(null);
  const [page, setPage] = useState(1);
  const [retry, setRetry] = useState(0);
  const [failed, setFailed] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let live = true;
    const filter = selectedStar === null ? "" : "&stars=" + selectedStar;
    apiRequest<ReviewSummaryResponse>(`/reviews?page=${page}&limit=${PAGE_SIZE}${filter}`, { includeAuth: false })
      .then(({ data: next }) => {
        if (!live) return;
        setData(previous => {
          if (page === 1 || !previous) return next;
          const merged = new Map([...previous.items, ...next.items].map(item => [item.maDanhGia, item]));
          return { ...next, items: Array.from(merged.values()) };
        });
      })
      .catch(() => { if (live) setFailed(true); })
      .finally(() => { if (live) setLoading(false); });
    return () => { live = false; };
  }, [page, selectedStar, retry]);

  function changeFilter(star: number | null) {
    if (selectedStar === star && page === 1 && !failed) return;
    setLoading(true);
    setFailed(false);
    setSelectedStar(star);
    setPage(1);
    setRetry(value => value + 1);
    setData(previous => previous && { ...previous, items: [] });
  }

  const retryButton = failed && (
    <button type="button" className="text-sm font-semibold text-primary" onClick={() => {
      setFailed(false);
      setLoading(true);
      setRetry(value => value + 1);
    }}>Tải lại đánh giá</button>
  );
  if (!data || !data.soDanhGia) return retryButton || null;
  const { soDanhGia: totalCount, theoSao: starCounts, items: displayedReviews } = data;
  const averageScore = data.diemTrungBinh ?? 0;
  const filteredTotal = selectedStar === null ? totalCount : starCounts[selectedStar] ?? 0;
  const remainingCount = Math.max(0, filteredTotal - page * PAGE_SIZE);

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
                {totalCount.toLocaleString("vi-VN")} đánh giá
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
            changeFilter(null);
          }}
          className={cn(
            "rounded-[8px] border px-3 py-1.5 text-xs font-semibold transition",
            selectedStar === null
              ? "border-primary bg-primary text-white"
              : "border-border bg-white text-ink hover:bg-[#faf6f3]"
          )}
        >
          Tất cả ({totalCount})
        </button>

        {[5, 4, 3, 2, 1].map((star) => {
          const count = starCounts[star];
          if (!count) return null;
          const active = selectedStar === star;
          return (
            <button
              key={star}
              type="button"
              onClick={() => {
                changeFilter(active ? null : star);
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

                {review.nhanXet?.trim() && <p className="line-clamp-4 text-sm leading-relaxed text-ink">
                  &ldquo;{review.nhanXet}&rdquo;
                </p>}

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
                  href={`/products/${encodeURIComponent(review.duongDanSlug)}`}
                  className="group flex items-center gap-3 rounded-[8px] bg-[#faf6f3] p-2 transition hover:bg-[#f4ece7]"
                >
                  <div className="relative h-10 w-10 shrink-0 overflow-hidden rounded-[6px] border border-border/60 bg-white">
                    <ProductImage
                      productId={review.maHopQua}
                      src={review.anhDaiDienUrl}
                      alt={review.tenHopQua}
                      sizes="40px"
                      aspectRatio="1/1"
                    />
                  </div>
                  <span className="min-w-0 flex-1 truncate text-xs font-semibold text-ink group-hover:text-primary">
                    {review.tenHopQua}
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

      {retryButton}
      {loading && <p role="status">Đang tải đánh giá…</p>}
      {!failed && !loading && filteredTotal > PAGE_SIZE ? (
        <div className="flex justify-center pt-1">
          {remainingCount > 0 ? (
            <button
              type="button"
              onClick={() => { setLoading(true); setPage(value => value + 1); }}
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
              onClick={() => changeFilter(selectedStar)}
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

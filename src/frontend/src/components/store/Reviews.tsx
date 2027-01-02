"use client";

import Image from "next/image";
import { useState } from "react";
import { Camera, CheckCircle2, Loader2, Star, Trash2 } from "lucide-react";
import {
  apiRequest,
  apiUpload,
  getFriendlyErrorMessage,
  resolveMediaUrl,
} from "@/lib/api-client";
import { useResource } from "@/lib/use-resource";
import { cn } from "@/lib/utils";
import type { OrderDetailResponse } from "@/types/order";
import { RequestState } from "./RequestState";

type Photo = { maAnh: number; url: string };
type Review = {
  maDanhGia: number;
  maHopQua: number;
  tenNguoiDanhGia?: string | null;
  soSao: number;
  nhanXet: string | null;
  anh: Photo[];
  ngayTao: string;
};
export type ManagedReview = {
  danhGia: Review;
  biAn: boolean;
  lyDoKiemDuyet: string | null;
};
type Summary = {
  items: Review[];
  soDanhGia: number;
  diemTrungBinh: number | null;
};

const STAR_LABELS: Record<number, string> = {
  1: "Rất tệ",
  2: "Chưa hài lòng",
  3: "Bình thường",
  4: "Hài lòng",
  5: "Rất hài lòng",
};

function getInitial(name?: string | null): string {
  const trimmed = name?.trim();
  if (!trimmed) return "K";
  const parts = trimmed.split(/\s+/);
  return (parts[parts.length - 1]?.[0] ?? "K").toUpperCase();
}

export function ReviewText({ review }: { review: Review }) {
  const reviewerName = review.tenNguoiDanhGia?.trim() || "Khách hàng";
  const photos = (review.anh ?? [])
    .map((photo) => ({
      id: photo.maAnh,
      url: photo.url.startsWith("/assets/")
        ? photo.url
        : resolveMediaUrl(photo.url),
    }))
    .filter(
      (photo): photo is { id: number; url: string } =>
        typeof photo.url === "string" && /^(https?:\/\/|\/[^/])/.test(photo.url)
    );

  return (
    <article className="space-y-2.5 border-t border-border/80 py-4 first:border-t-0 first:pt-0">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#faf4f0] text-xs font-bold text-primary ring-1 ring-inset ring-primary/15">
            {getInitial(reviewerName)}
          </span>
          <div>
            <p className="text-sm font-semibold text-ink">{reviewerName}</p>
            <div className="flex items-center gap-2">
              <div
                className="flex items-center gap-0.5"
                aria-label={`${review.soSao} trên 5 sao`}
              >
                {Array.from({ length: 5 }).map((_, i) => (
                  <Star
                    key={i}
                    className={
                      i < review.soSao
                        ? "h-3.5 w-3.5 fill-amber-400 text-amber-400"
                        : "h-3.5 w-3.5 text-border"
                    }
                    aria-hidden="true"
                  />
                ))}
              </div>
              <span className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-700">
                <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                Đã mua hàng
              </span>
            </div>
          </div>
        </div>
        <time className="text-xs text-muted-foreground">
          {new Date(review.ngayTao).toLocaleDateString("vi-VN")}
        </time>
      </div>

      {review.nhanXet ? (
        <p className="whitespace-pre-wrap text-sm leading-relaxed text-ink">
          {review.nhanXet}
        </p>
      ) : null}

      {photos.length > 0 ? (
        <div className="flex flex-wrap gap-2 pt-1">
          {photos.map((photo) => (
            <a
              key={photo.id}
              href={photo.url}
              target="_blank"
              rel="noreferrer"
              className="relative block h-20 w-20 overflow-hidden rounded-[8px] border border-border bg-[#faf6f3]"
            >
              <Image
                unoptimized
                src={photo.url}
                fill
                sizes="80px"
                className="object-cover transition hover:scale-105"
                alt="Ảnh khách đã nhận quà"
              />
            </a>
          ))}
        </div>
      ) : null}
    </article>
  );
}

export function PublicReviews({ slug }: { slug: string }) {
  const [page, setPage] = useState(1);
  const [selectedStar, setSelectedStar] = useState<number | null>(null);
  const [onlyPhotos, setOnlyPhotos] = useState(false);

  const params = new URLSearchParams({ page: String(page), limit: "6" });
  if (selectedStar !== null) params.set("stars", String(selectedStar));
  if (onlyPhotos) params.set("hasPhotos", "true");

  const state = useResource<Summary>(
    "/products/" + encodeURIComponent(slug) + "/reviews?" + params.toString()
  );
  const reviews = state.data;
  const totalPages = Math.max(1, state.pages || 1);

  return (
    <section className="rounded-[14px] border border-border bg-white p-5 shadow-[0_2px_12px_rgba(50,32,43,0.03)] sm:p-6">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
        <h2 className="font-serif text-xl font-bold text-ink">
          Đánh giá sản phẩm
        </h2>
        {reviews && reviews.soDanhGia > 0 ? (
          <div className="flex items-center gap-2 rounded-[8px] bg-[#faf6f3] px-3 py-1.5">
            <Star
              className="h-4 w-4 fill-amber-400 text-amber-400"
              aria-hidden="true"
            />
            <span className="font-mono text-base font-bold text-ink">
              {reviews.diemTrungBinh?.toFixed(1)}
            </span>
            <span className="text-xs text-muted-foreground">
              / 5 ({reviews.soDanhGia.toLocaleString("vi-VN")} đánh giá)
            </span>
          </div>
        ) : null}
      </div>

      {reviews && reviews.soDanhGia > 0 ? (
        <div className="mb-4 flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setSelectedStar(null);
              setOnlyPhotos(false);
              setPage(1);
            }}
            className={cn(
              "rounded-[8px] border px-3 py-1.5 text-xs font-semibold transition",
              selectedStar === null && !onlyPhotos
                ? "border-primary bg-primary text-white"
                : "border-border bg-white text-ink hover:bg-[#faf6f3]"
            )}
          >
            Tất cả
          </button>
          <button
            type="button"
            onClick={() => {
              setOnlyPhotos((prev) => !prev);
              setPage(1);
            }}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-[8px] border px-3 py-1.5 text-xs font-semibold transition",
              onlyPhotos
                ? "border-primary bg-primary text-white"
                : "border-border bg-white text-ink hover:bg-[#faf6f3]"
            )}
          >
            <Camera className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Có hình ảnh</span>
          </button>
          {[5, 4, 3, 2, 1].map((star) => {
            const active = selectedStar === star;
            return (
              <button
                key={star}
                type="button"
                onClick={() => {
                  setSelectedStar(active ? null : star);
                  setPage(1);
                }}
                className={cn(
                  "inline-flex items-center gap-1 rounded-[8px] border px-2.5 py-1.5 text-xs font-semibold transition",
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
              </button>
            );
          })}
        </div>
      ) : null}

      <RequestState {...state} />

      {reviews ? (
        reviews.soDanhGia > 0 ? (
          reviews.items.length > 0 ? (
            <div>
              <div>
                {reviews.items.map((review) => (
                  <ReviewText key={review.maDanhGia} review={review} />
                ))}
              </div>

              {totalPages > 1 ? (
                <div className="mt-4 flex items-center justify-center gap-3 border-t border-border pt-4">
                  <button
                    type="button"
                    disabled={page <= 1}
                    onClick={() => setPage(page - 1)}
                    className="h-9 rounded-[8px] border border-border bg-white px-3.5 text-xs font-semibold text-ink transition hover:bg-[#faf6f3] disabled:opacity-40"
                  >
                    Trang trước
                  </button>
                  <span className="text-xs font-medium text-muted-foreground">
                    Trang {page} / {totalPages}
                  </span>
                  <button
                    type="button"
                    disabled={page >= totalPages}
                    onClick={() => setPage(page + 1)}
                    className="h-9 rounded-[8px] border border-border bg-white px-3.5 text-xs font-semibold text-ink transition hover:bg-[#faf6f3] disabled:opacity-40"
                  >
                    Trang sau
                  </button>
                </div>
              ) : null}
            </div>
          ) : (
            <p className="py-4 text-sm text-muted-foreground">
              Không có đánh giá nào khớp bộ lọc đang chọn.
            </p>
          )
        ) : (
          <p className="py-4 text-sm text-muted-foreground">
            Hộp quà này chưa có đánh giá.
          </p>
        )
      ) : null}
    </section>
  );
}

function ReviewEditor({
  path,
  title,
  entry,
  reload,
}: {
  path: string;
  title: string;
  entry?: ManagedReview;
  reload: () => void;
}) {
  const review = entry?.danhGia;
  const [stars, setStars] = useState<number>(review?.soSao ?? 5);
  const [hoverStars, setHoverStars] = useState<number | null>(null);
  const [comment, setComment] = useState<string>(review?.nhanXet ?? "");
  const [editing, setEditing] = useState<boolean>(!review);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function save(operation: () => Promise<unknown>, closeAfter = false) {
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      await operation();
      if (closeAfter) setEditing(false);
      reload();
    } catch (e) {
      setError(getFriendlyErrorMessage(e));
    } finally {
      setBusy(false);
    }
  }

  const activeStarValue = hoverStars ?? stars;

  return (
    <div className="rounded-[12px] border border-border bg-white p-5 shadow-[0_2px_12px_rgba(50,32,43,0.03)]">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-base font-bold text-ink">{title}</h3>
        {review && !editing ? (
          <button
            type="button"
            onClick={() => {
              setStars(review.soSao);
              setComment(review.nhanXet ?? "");
              setEditing(true);
            }}
            className="text-xs font-semibold text-primary hover:underline"
          >
            Chỉnh sửa
          </button>
        ) : null}
      </div>

      {entry?.biAn ? (
        <p className="mb-3 rounded-[8px] border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900">
          Đánh giá đang tạm ẩn. {entry.lyDoKiemDuyet}
        </p>
      ) : null}

      {review && !editing ? (
        <ReviewText review={review} />
      ) : (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void save(
              () =>
                apiRequest(path, {
                  method: review ? "PUT" : "POST",
                  body: { soSao: stars, nhanXet: comment },
                }),
              true
            );
          }}
          className="space-y-4"
        >
          <div className="space-y-1.5">
            <span className="block text-xs font-semibold text-muted-foreground">
              Chất lượng hộp quà
            </span>
            <div className="flex flex-wrap items-center gap-3">
              <div
                className="inline-flex items-center gap-1"
                onMouseLeave={() => setHoverStars(null)}
              >
                {[1, 2, 3, 4, 5].map((value) => (
                  <button
                    key={value}
                    type="button"
                    disabled={busy}
                    onMouseEnter={() => setHoverStars(value)}
                    onClick={() => setStars(value)}
                    aria-label={`Chọn ${value} sao`}
                    className="p-0.5 transition hover:scale-110"
                  >
                    <Star
                      className={cn(
                        "h-7 w-7 transition-colors",
                        value <= activeStarValue
                          ? "fill-amber-400 text-amber-400"
                          : "text-border"
                      )}
                    />
                  </button>
                ))}
              </div>
              <span className="text-sm font-semibold text-ink">
                {STAR_LABELS[activeStarValue]}
              </span>
            </div>
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor={`review-text-${path}`}
              className="block text-xs font-semibold text-muted-foreground"
            >
              Chia sẻ cảm nhận của bạn
            </label>
            <textarea
              id={`review-text-${path}`}
              rows={3}
              maxLength={1000}
              disabled={busy}
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="Chất lượng đóng gói, hương vị, hình thức hộp quà..."
              className="w-full rounded-[8px] border border-border bg-white p-3 text-sm text-ink placeholder:text-muted-foreground/70 focus:border-primary focus:outline-none"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="submit"
              disabled={busy}
              className="inline-flex h-10 items-center gap-2 rounded-[8px] bg-primary px-5 text-sm font-semibold text-white transition hover:opacity-95 disabled:opacity-50"
            >
              {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
              <span>{review ? "Cập nhật đánh giá" : "Gửi đánh giá"}</span>
            </button>
            {review ? (
              <button
                type="button"
                disabled={busy}
                onClick={() => setEditing(false)}
                className="h-10 rounded-[8px] border border-border bg-white px-4 text-sm font-semibold text-muted-foreground hover:text-ink"
              >
                Hủy
              </button>
            ) : null}
          </div>
        </form>
      )}

      {review ? (
        <div className="mt-4 space-y-2.5 border-t border-border/80 pt-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-semibold text-muted-foreground">
              Ảnh thực tế ({review.anh.length})
            </span>
            <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-[7px] border border-border bg-[#faf6f3] px-3 py-1.5 text-xs font-semibold text-ink transition hover:border-primary/40 hover:text-primary">
              <Camera className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Thêm ảnh</span>
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="sr-only"
                disabled={busy}
                onChange={(event) => {
                  const file = event.target.files?.[0];
                  if (!file) return;
                  event.target.value = "";
                  const form = new FormData();
                  form.set("file", file);
                  void save(() => apiUpload(path + "/photos", form, "POST"));
                }}
              />
            </label>
          </div>

          {review.anh.length > 0 ? (
            <div className="flex flex-wrap gap-2.5">
              {review.anh.map((photo) => {
                const url = photo.url.startsWith("/assets/")
                  ? photo.url
                  : resolveMediaUrl(photo.url);
                if (!url) return null;
                return (
                  <div
                    key={photo.maAnh}
                    className="group relative h-20 w-20 overflow-hidden rounded-[8px] border border-border bg-[#faf6f3]"
                  >
                    <Image
                      unoptimized
                      src={url}
                      fill
                      sizes="80px"
                      className="object-cover"
                      alt="Ảnh đánh giá"
                    />
                    <button
                      type="button"
                      disabled={busy}
                      aria-label="Xóa ảnh"
                      onClick={() => {
                        if (confirm("Xóa ảnh này khỏi đánh giá?")) {
                          void save(() =>
                            apiRequest(path + "/photos/" + photo.maAnh, {
                              method: "DELETE",
                            })
                          );
                        }
                      }}
                      className="absolute right-1 top-1 flex h-6 w-6 items-center justify-center rounded-full bg-black/65 text-white opacity-90 transition hover:bg-red-600"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                );
              })}
            </div>
          ) : null}
        </div>
      ) : null}

      {error ? (
        <p role="alert" className="mt-3 text-xs font-medium text-red-700">
          {error}
        </p>
      ) : null}
    </div>
  );
}

export function MyReviews({ order }: { order: OrderDetailResponse }) {
  const path = "/orders/" + encodeURIComponent(order.soDonHang) + "/reviews";
  const state = useResource<ManagedReview[]>(path);
  const products = new Map(
    order.items.map((item) => [item.maHopQua, item.tenHopQuaLucDat])
  );

  return (
    <section className="mt-6 space-y-4">
      <h2 className="font-serif text-xl font-bold text-ink">
        Đánh giá sản phẩm đã mua
      </h2>
      <RequestState {...state} />
      {state.data ? (
        <div className="space-y-4">
          {Array.from(products, ([id, title]) => (
            <ReviewEditor
              key={id}
              title={title}
              path={path + "/" + id}
              entry={state.data?.find((item) => item.danhGia.maHopQua === id)}
              reload={state.reload}
            />
          ))}
        </div>
      ) : null}
    </section>
  );
}

"use client";

import { scheduleLoad } from "@/lib/schedule-load";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import {
  AlertCircle,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Eye,
  EyeOff,
  Loader2,
  MessageSquare,
  RefreshCw,
  X,
} from "lucide-react";
import { StarRating } from "@/components/reviews/StarRating";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import {
  ApiClientError,
  getFriendlyErrorMessage,
  resolveMediaUrl,
} from "@/lib/api-client";
import { formatIsoDateTimeVi } from "@/lib/checkout-utils";
import { cn } from "@/lib/utils";
import {
  getAdminReviews,
  moderateAdminReview,
} from "@/services/admin-service";
import type { PaginationMeta } from "@/types/catalog";
import type { ManagedReview, ReviewPhoto } from "@/types/review";

interface AdminReviewsTabProps {
  refreshKey: number;
}

type ReviewVisibilityFilter = "all" | "visible" | "hidden";

interface LightboxState {
  photos: ReviewPhoto[];
  index: number;
}

const REVIEWS_PAGE_LIMIT = 12;
const MAX_REASON_LENGTH = 300;

const FILTER_OPTIONS: ReadonlyArray<{
  value: ReviewVisibilityFilter;
  label: string;
}> = [
  { value: "all", label: "Tất cả" },
  { value: "visible", label: "Đang hiển thị" },
  { value: "hidden", label: "Đang bị ẩn" },
];

const REASON_PRESETS: ReadonlyArray<string> = [
  "Nội dung không phù hợp / spam",
  "Ảnh không liên quan sản phẩm",
  "Ngôn từ thiếu chuẩn mực",
  "Đã xác minh lại, khôi phục hiển thị",
];

function mapFilterToBiAn(filter: ReviewVisibilityFilter): boolean | undefined {
  if (filter === "visible") return false;
  if (filter === "hidden") return true;
  return undefined;
}

function formatModerationError(error: unknown): string {
  if (error instanceof ApiClientError) {
    if (error.fields) {
      const details = Object.values(error.fields);
      if (details.length > 0) {
        return `${error.message} (${details.join(" · ")})`;
      }
    }
    return error.message;
  }
  return getFriendlyErrorMessage(error);
}

export function AdminReviewsTab({ refreshKey }: AdminReviewsTabProps) {
  const [filter, setFilter] = useState<ReviewVisibilityFilter>("all");
  const [page, setPage] = useState<number>(1);

  const [reviews, setReviews] = useState<ManagedReview[]>([]);
  const [meta, setMeta] = useState<PaginationMeta | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [editingReviewId, setEditingReviewId] = useState<number | null>(null);
  const [reasonDraft, setReasonDraft] = useState<string>("");
  const [reasonError, setReasonError] = useState<string | null>(null);
  const [submittingReviewId, setSubmittingReviewId] = useState<number | null>(
    null
  );
  const [actionFeedback, setActionFeedback] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

  const [lightbox, setLightbox] = useState<LightboxState | null>(null);

  const loadReviews = useCallback(
    async (targetFilter: ReviewVisibilityFilter, targetPage: number) => {
      setIsLoading(true);
      setLoadError(null);

      try {
        const response = await getAdminReviews({
          biAn: mapFilterToBiAn(targetFilter),
          page: targetPage,
          limit: REVIEWS_PAGE_LIMIT,
        });
        setReviews(Array.isArray(response.data) ? response.data : []);
        setMeta(response.meta);
      } catch (error: unknown) {
        setLoadError(getFriendlyErrorMessage(error));
      } finally {
        setIsLoading(false);
      }
    },
    []
  );

  useEffect(() => {
    return scheduleLoad(() => loadReviews(filter, page));
  }, [loadReviews, filter, page, refreshKey]);

  useEffect(() => {
    if (!lightbox) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setLightbox(null);
      } else if (event.key === "ArrowLeft") {
        setLightbox((prev) => {
          if (!prev || prev.photos.length <= 1) return prev;
          return {
            ...prev,
            index: (prev.index - 1 + prev.photos.length) % prev.photos.length,
          };
        });
      } else if (event.key === "ArrowRight") {
        setLightbox((prev) => {
          if (!prev || prev.photos.length <= 1) return prev;
          return {
            ...prev,
            index: (prev.index + 1) % prev.photos.length,
          };
        });
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [lightbox]);

  const handleChangeFilter = (nextFilter: ReviewVisibilityFilter) => {
    if (nextFilter === filter) return;
    setFilter(nextFilter);
    setPage(1);
    setEditingReviewId(null);
    setReasonDraft("");
    setReasonError(null);
    setActionFeedback(null);
  };

  const handleOpenModeration = (item: ManagedReview) => {
    setEditingReviewId(item.danhGia.maDanhGia);
    setReasonDraft(
      item.biAn ? "Đã xác minh lại, khôi phục hiển thị" : ""
    );
    setReasonError(null);
    setActionFeedback(null);
  };

  const handleCancelModeration = () => {
    setEditingReviewId(null);
    setReasonDraft("");
    setReasonError(null);
  };

  const handleSubmitModeration = async (
    event: FormEvent<HTMLFormElement>,
    item: ManagedReview
  ) => {
    event.preventDefault();
    if (submittingReviewId !== null) return;

    const trimmedReason = reasonDraft.trim();
    if (trimmedReason.length === 0) {
      setReasonError("Vui lòng nhập lý do kiểm duyệt.");
      return;
    }
    if (trimmedReason.length > MAX_REASON_LENGTH) {
      setReasonError(`Lý do kiểm duyệt tối đa ${MAX_REASON_LENGTH} ký tự.`);
      return;
    }

    const reviewId = item.danhGia.maDanhGia;
    const nextHidden = !item.biAn;

    setSubmittingReviewId(reviewId);
    setReasonError(null);
    setActionFeedback(null);

    try {
      const updated = await moderateAdminReview(reviewId, {
        biAn: nextHidden,
        lyDo: trimmedReason,
      });

      setReviews((prev) =>
        prev.map((entry) =>
          entry.danhGia.maDanhGia === reviewId ? updated : entry
        )
      );
      setEditingReviewId(null);
      setReasonDraft("");
      setActionFeedback({
        type: "success",
        message: updated.biAn
          ? `Đã ẩn đánh giá #${reviewId} khỏi trang sản phẩm.`
          : `Đã khôi phục hiển thị đánh giá #${reviewId}.`,
      });
    } catch (error: unknown) {
      setActionFeedback({
        type: "error",
        message: formatModerationError(error),
      });
    } finally {
      setSubmittingReviewId(null);
    }
  };

  const currentPage = meta?.page ?? page;
  const totalPages = meta?.totalPages ?? 1;
  const totalCount = meta?.total ?? reviews.length;

  const activeLightboxPhoto = lightbox
    ? lightbox.photos[lightbox.index] ?? null
    : null;
  const activeLightboxUrl = activeLightboxPhoto
    ? resolveMediaUrl(activeLightboxPhoto.url)
    : null;

  return (
    <div className="space-y-5">
      {/* Thanh lọc trạng thái hiển thị */}
      <Card className="rounded-2xl border-border bg-surface shadow-xs">
        <CardContent className="flex flex-col justify-between gap-4 p-4 sm:flex-row sm:items-center sm:p-5">
          <div className="space-y-1">
            <h2 className="flex items-center gap-2 text-base font-bold text-ink sm:text-lg">
              <MessageSquare
                className="h-5 w-5 text-primary"
                aria-hidden="true"
              />
              <span>Kiểm duyệt đánh giá hộp quà</span>
            </h2>
            <p className="text-xs text-muted-foreground">
              Quản lý hiển thị phản hồi khách hàng và lưu lịch sử lý do kiểm
              duyệt ({totalCount} đánh giá).
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div
              role="group"
              aria-label="Lọc trạng thái hiển thị đánh giá"
              className="inline-flex rounded-xl border border-border bg-page p-1"
            >
              {FILTER_OPTIONS.map((option) => {
                const isSelected = filter === option.value;
                return (
                  <button
                    key={option.value}
                    type="button"
                    onClick={() => handleChangeFilter(option.value)}
                    className={cn(
                      "rounded-lg px-3 py-1.5 text-xs font-semibold transition",
                      isSelected
                        ? "bg-primary text-white shadow-xs"
                        : "text-muted-foreground hover:text-ink"
                    )}
                  >
                    {option.label}
                  </button>
                );
              })}
            </div>

            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={isLoading}
              onClick={() => void loadReviews(filter, page)}
              className="font-semibold"
            >
              <RefreshCw
                className={cn("h-3.5 w-3.5", isLoading && "animate-spin")}
                aria-hidden="true"
              />
              <span>Tải lại</span>
            </Button>
          </div>
        </CardContent>
      </Card>

      {actionFeedback ? (
        <div
          role={actionFeedback.type === "error" ? "alert" : "status"}
          className={cn(
            "flex items-start gap-2.5 rounded-xl border px-4 py-3 text-xs font-medium",
            actionFeedback.type === "success"
              ? "border-emerald-200 bg-emerald-50 text-emerald-900"
              : "border-red-200 bg-red-50 text-red-800"
          )}
        >
          {actionFeedback.type === "success" ? (
            <CheckCircle2
              className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600"
              aria-hidden="true"
            />
          ) : (
            <AlertCircle
              className="mt-0.5 h-4 w-4 shrink-0 text-red-600"
              aria-hidden="true"
            />
          )}
          <span>{actionFeedback.message}</span>
        </div>
      ) : null}

      {/* Danh sách đánh giá */}
      <Card className="rounded-2xl border-border bg-surface shadow-xs">
        <CardContent className="space-y-4 p-4 sm:p-5">
          {isLoading ? (
            <div className="space-y-3">
              <div className="h-32 animate-pulse rounded-xl bg-page" />
              <div className="h-32 animate-pulse rounded-xl bg-page" />
              <div className="h-32 animate-pulse rounded-xl bg-page" />
            </div>
          ) : loadError ? (
            <div className="flex flex-col items-center gap-3 rounded-xl border border-red-200 bg-red-50/70 px-5 py-10 text-center">
              <AlertCircle
                className="h-8 w-8 text-red-600"
                aria-hidden="true"
              />
              <p className="text-sm font-medium text-red-900">{loadError}</p>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => void loadReviews(filter, page)}
              >
                <RefreshCw className="h-4 w-4" aria-hidden="true" />
                <span>Thử lại</span>
              </Button>
            </div>
          ) : reviews.length === 0 ? (
            <div className="rounded-xl border border-border bg-page/60 px-5 py-12 text-center">
              <p className="text-sm font-semibold text-ink">
                Không có đánh giá nào trong bộ lọc này
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                Thử chuyển sang mục Tất cả hoặc chờ khách hàng gửi thêm phản
                hồi.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {reviews.map((item) => {
                const { danhGia, biAn, lyDoKiemDuyet } = item;
                const isEditing = editingReviewId === danhGia.maDanhGia;
                const isSubmitting = submittingReviewId === danhGia.maDanhGia;
                const validPhotos = danhGia.anh.filter(
                  (photo) => resolveMediaUrl(photo.url) !== null
                );
                const isEdited =
                  Boolean(danhGia.ngayCapNhat) &&
                  danhGia.ngayCapNhat !== danhGia.ngayTao;

                return (
                  <article
                    key={danhGia.maDanhGia}
                    className={cn(
                      "space-y-3 rounded-2xl border p-4 transition",
                      biAn
                        ? "border-amber-200 bg-amber-50/30"
                        : "border-border bg-page/30"
                    )}
                  >
                    <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
                      <div className="space-y-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-mono text-xs font-bold text-ink">
                            Đánh giá #{danhGia.maDanhGia}
                          </span>
                          <Badge
                            variant="outline"
                            className="border-border bg-surface font-mono text-xs text-muted-foreground"
                          >
                            Hộp quà #{danhGia.maHopQua}
                          </Badge>
                          <Badge
                            variant="outline"
                            className={cn(
                              "text-xs font-semibold",
                              biAn
                                ? "border-amber-300 bg-amber-50 text-amber-900"
                                : "border-emerald-200 bg-emerald-50 text-emerald-800"
                            )}
                          >
                            {biAn ? "Đã ẩn" : "Đang hiển thị"}
                          </Badge>
                        </div>

                        <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
                          <div className="flex items-center gap-1.5">
                            <StarRating value={danhGia.soSao} size="sm" />
                            <span className="font-semibold text-ink">
                              {danhGia.soSao}/5
                            </span>
                          </div>
                          <span className="font-mono">
                            {formatIsoDateTimeVi(danhGia.ngayTao) ||
                              danhGia.ngayTao}
                          </span>
                          {isEdited ? (
                            <span className="rounded-full bg-page px-2 py-0.5 font-medium text-muted-foreground">
                              Đã chỉnh sửa
                            </span>
                          ) : null}
                        </div>
                      </div>

                      <div className="shrink-0">
                        {!isEditing ? (
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            disabled={submittingReviewId !== null}
                            onClick={() => handleOpenModeration(item)}
                            className={cn(
                              "font-semibold",
                              biAn
                                ? "border-emerald-300 text-emerald-800 hover:bg-emerald-50"
                                : "border-amber-300 text-amber-900 hover:bg-amber-50"
                            )}
                          >
                            {biAn ? (
                              <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                            ) : (
                              <EyeOff
                                className="h-3.5 w-3.5"
                                aria-hidden="true"
                              />
                            )}
                            <span>
                              {biAn ? "Khôi phục hiển thị" : "Ẩn đánh giá"}
                            </span>
                          </Button>
                        ) : null}
                      </div>
                    </div>

                    {/* Nội dung đánh giá thuần */}
                    {danhGia.nhanXet && danhGia.nhanXet.trim().length > 0 ? (
                      <p className="whitespace-pre-line rounded-xl border border-border/70 bg-surface px-3.5 py-2.5 text-sm leading-relaxed text-ink">
                        {danhGia.nhanXet}
                      </p>
                    ) : (
                      <p className="text-xs italic text-muted-foreground">
                        Khách hàng chỉ gửi điểm đánh giá sao, không kèm nhận
                        xét.
                      </p>
                    )}

                    {/* Ảnh đính kèm */}
                    {validPhotos.length > 0 ? (
                      <div className="flex flex-wrap gap-2">
                        {validPhotos.map((photo, index) => {
                          const resolvedUrl = resolveMediaUrl(photo.url);
                          if (!resolvedUrl) return null;

                          return (
                            <button
                              key={photo.maAnh}
                              type="button"
                              onClick={() =>
                                setLightbox({ photos: validPhotos, index })
                              }
                              aria-label={`Xem ảnh đánh giá ${index + 1}`}
                              className="group h-16 w-16 overflow-hidden rounded-xl border border-border bg-surface transition hover:border-primary"
                            >
                              <img
                                src={resolvedUrl}
                                alt={`Ảnh đánh giá #${danhGia.maDanhGia} - ${index + 1}`}
                                loading="lazy"
                                className="h-full w-full object-cover transition group-hover:scale-105"
                              />
                            </button>
                          );
                        })}
                      </div>
                    ) : null}

                    {/* Lý do kiểm duyệt hiện có */}
                    {lyDoKiemDuyet ? (
                      <div className="rounded-xl border border-border/80 bg-surface px-3 py-2 text-xs text-muted-foreground">
                        <span className="font-semibold text-ink">
                          Lý do kiểm duyệt gần nhất:
                        </span>{" "}
                        {lyDoKiemDuyet}
                      </div>
                    ) : null}

                    {/* Form xác nhận kiểm duyệt inline */}
                    {isEditing ? (
                      <form
                        onSubmit={(event) =>
                          void handleSubmitModeration(event, item)
                        }
                        className="space-y-3 rounded-xl border border-primary/30 bg-surface p-3.5"
                        noValidate
                      >
                        <div className="flex items-center justify-between gap-2">
                          <Label
                            htmlFor={`moderation-reason-${danhGia.maDanhGia}`}
                            className="text-xs font-semibold text-ink"
                          >
                            {biAn
                              ? "Lý do khôi phục hiển thị"
                              : "Lý do ẩn đánh giá"}{" "}
                            <span className="text-red-600">*</span>
                          </Label>
                          <span className="text-xs text-muted-foreground">
                            {reasonDraft.length}/{MAX_REASON_LENGTH}
                          </span>
                        </div>

                        <div className="flex flex-wrap gap-1.5">
                          {REASON_PRESETS.map((preset) => (
                            <button
                              key={preset}
                              type="button"
                              onClick={() => {
                                setReasonDraft(preset);
                                setReasonError(null);
                              }}
                              className={cn(
                                "rounded-full border px-2.5 py-1 text-xs font-medium transition",
                                reasonDraft.trim() === preset
                                  ? "border-primary bg-primary text-white"
                                  : "border-border bg-page text-ink hover:border-primary/50"
                              )}
                            >
                              {preset}
                            </button>
                          ))}
                        </div>

                        <textarea
                          id={`moderation-reason-${danhGia.maDanhGia}`}
                          rows={2}
                          maxLength={MAX_REASON_LENGTH}
                          value={reasonDraft}
                          onChange={(e) => {
                            setReasonDraft(e.target.value);
                            if (reasonError) setReasonError(null);
                          }}
                          placeholder="Nhập lý do ẩn hoặc khôi phục đánh giá..."
                          className={cn(
                            "w-full rounded-xl border border-border bg-surface px-3 py-2 text-sm text-ink placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40",
                            reasonError && "border-red-400"
                          )}
                        />

                        {reasonError ? (
                          <p className="text-xs font-medium text-red-600">
                            {reasonError}
                          </p>
                        ) : null}

                        <div className="flex flex-wrap items-center justify-end gap-2">
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            disabled={isSubmitting}
                            onClick={handleCancelModeration}
                          >
                            Hủy
                          </Button>
                          <Button
                            type="submit"
                            size="sm"
                            disabled={isSubmitting}
                            className={cn(
                              "font-semibold text-white",
                              biAn
                                ? "bg-emerald-600 hover:bg-emerald-700"
                                : "bg-amber-600 hover:bg-amber-700"
                            )}
                          >
                            {isSubmitting ? (
                              <Loader2
                                className="h-3.5 w-3.5 animate-spin"
                                aria-hidden="true"
                              />
                            ) : biAn ? (
                              <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                            ) : (
                              <EyeOff
                                className="h-3.5 w-3.5"
                                aria-hidden="true"
                              />
                            )}
                            <span>
                              {isSubmitting
                                ? "Đang lưu..."
                                : biAn
                                  ? "Xác nhận khôi phục"
                                  : "Xác nhận ẩn đánh giá"}
                            </span>
                          </Button>
                        </div>
                      </form>
                    ) : null}
                  </article>
                );
              })}
            </div>
          )}

          {/* Phân trang */}
          {!isLoading && !loadError && totalCount > 0 ? (
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
              <p className="text-xs text-muted-foreground">
                Tổng{" "}
                <span className="font-semibold text-ink">{totalCount}</span>{" "}
                đánh giá · Trang{" "}
                <span className="font-semibold text-ink">{currentPage}</span> /{" "}
                <span className="font-semibold text-ink">
                  {Math.max(1, totalPages)}
                </span>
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
    </div>
  );
}
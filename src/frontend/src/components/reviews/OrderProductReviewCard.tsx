"use client";

import {
  useRef,
  useState,
  type ChangeEvent,
  type FormEvent,
} from "react";
import {
  AlertCircle,
  AlertTriangle,
  Camera,
  CheckCircle2,
  ImagePlus,
  Loader2,
  RefreshCw,
  Send,
  Trash2,
} from "lucide-react";
import { StarRating } from "@/components/reviews/StarRating";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import {
  ApiClientError,
  getFriendlyErrorMessage,
  resolveMediaUrl,
} from "@/lib/api-client";
import { formatIsoDateTimeVi } from "@/lib/checkout-utils";
import { cn } from "@/lib/utils";
import {
  createOrderReview,
  deleteReviewPhoto,
  replaceReviewPhoto,
  updateOrderReview,
  uploadReviewPhoto,
} from "@/services/review-service";
import type { ManagedReview } from "@/types/review";

export interface GroupedOrderProduct {
  maHopQua: number;
  tenHopQuaLucDat: string;
  tongSoLuong: number;
}

interface OrderProductReviewCardProps {
  orderCode: string;
  product: GroupedOrderProduct;
  review: ManagedReview | null;
  onReviewChange: (productId: number, updated: ManagedReview) => void;
}

const MAX_COMMENT_LENGTH = 1000;
const MAX_IMAGE_SIZE_BYTES = 5 * 1024 * 1024;
const ALLOWED_IMAGE_MIME_TYPES: ReadonlySet<string> = new Set([
  "image/png",
  "image/jpeg",
  "image/webp",
]);

function validateReviewImageFile(file: File): string | null {
  if (!ALLOWED_IMAGE_MIME_TYPES.has(file.type)) {
    return "Chỉ hỗ trợ ảnh định dạng PNG, JPG hoặc WEBP.";
  }
  if (file.size <= 0) {
    return "Tệp ảnh không hợp lệ hoặc đang trống.";
  }
  if (file.size > MAX_IMAGE_SIZE_BYTES) {
    return "Dung lượng ảnh tối đa là 5MB. Vui lòng chọn ảnh nhỏ hơn.";
  }
  return null;
}

function formatBackendErrorDetail(error: unknown): string {
  if (error instanceof ApiClientError) {
    if (error.fields) {
      const fieldMessages = Object.values(error.fields);
      if (fieldMessages.length > 0) {
        return `${error.message} (${fieldMessages.join(" · ")})`;
      }
    }
    return error.message;
  }
  return getFriendlyErrorMessage(error);
}

export function OrderProductReviewCard({
  orderCode,
  product,
  review,
  onReviewChange,
}: OrderProductReviewCardProps) {
  const [soSao, setSoSao] = useState<number>(review?.danhGia.soSao ?? 5);
  const [nhanXet, setNhanXet] = useState<string>(review?.danhGia.nhanXet ?? "");

  const [isSavingReview, setIsSavingReview] = useState<boolean>(false);
  const [reviewError, setReviewError] = useState<string | null>(null);
  const [reviewSuccess, setReviewSuccess] = useState<string | null>(null);

  const [isUploadingPhoto, setIsUploadingPhoto] = useState<boolean>(false);
  const [replacingPhotoId, setReplacingPhotoId] = useState<number | null>(null);
  const [deletingPhotoId, setDeletingPhotoId] = useState<number | null>(null);
  const [photoError, setPhotoError] = useState<string | null>(null);
  const [photoSuccess, setPhotoSuccess] = useState<string | null>(null);

  const addPhotoInputRef = useRef<HTMLInputElement | null>(null);
  const replacePhotoInputRef = useRef<HTMLInputElement | null>(null);
  const replaceTargetPhotoIdRef = useRef<number | null>(null);

  const reviewId = review?.danhGia.maDanhGia ?? null;
  const reviewStars = review?.danhGia.soSao ?? null;
  const reviewComment = review?.danhGia.nhanXet ?? null;

  const [previousReview, setPreviousReview] = useState({ reviewId, reviewStars, reviewComment });
  if (previousReview.reviewId !== reviewId || previousReview.reviewStars !== reviewStars ||
      previousReview.reviewComment !== reviewComment) {
    setPreviousReview({ reviewId, reviewStars, reviewComment });
    setSoSao(reviewStars ?? 5);
    setNhanXet(reviewComment ?? "");
  }

  const isExistingReview = review !== null;
  const photos = review?.danhGia.anh ?? [];
  const isBusyPhotoAction =
    isUploadingPhoto || replacingPhotoId !== null || deletingPhotoId !== null;

  const handleReviewSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isSavingReview) return;

    setReviewError(null);
    setReviewSuccess(null);

    if (!Number.isInteger(soSao) || soSao < 1 || soSao > 5) {
      setReviewError("Vui lòng chọn số sao đánh giá từ 1 đến 5.");
      return;
    }

    const trimmedComment = nhanXet.trim();
    if (trimmedComment.length > MAX_COMMENT_LENGTH) {
      setReviewError(`Nhận xét tối đa ${MAX_COMMENT_LENGTH} ký tự.`);
      return;
    }

    setIsSavingReview(true);
    try {
      const payload = {
        soSao,
        nhanXet: trimmedComment.length > 0 ? trimmedComment : null,
      };
      const saved = isExistingReview
        ? await updateOrderReview(orderCode, product.maHopQua, payload)
        : await createOrderReview(orderCode, product.maHopQua, payload);

      onReviewChange(product.maHopQua, saved);
      setReviewSuccess(
        isExistingReview
          ? "Đã cập nhật đánh giá thành công."
          : "Cảm ơn bạn! Đánh giá hộp quà đã được ghi nhận."
      );
    } catch (error: unknown) {
      setReviewError(formatBackendErrorDetail(error));
    } finally {
      setIsSavingReview(false);
    }
  };

  const handleAddPhotoChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file || !review || isBusyPhotoAction) return;

    setPhotoError(null);
    setPhotoSuccess(null);

    const validationError = validateReviewImageFile(file);
    if (validationError) {
      setPhotoError(validationError);
      return;
    }

    setIsUploadingPhoto(true);
    try {
      const addedPhoto = await uploadReviewPhoto(
        orderCode,
        product.maHopQua,
        file
      );
      const updatedReview: ManagedReview = {
        ...review,
        danhGia: {
          ...review.danhGia,
          anh: [...review.danhGia.anh, addedPhoto],
        },
      };
      onReviewChange(product.maHopQua, updatedReview);
      setPhotoSuccess("Đã tải ảnh đánh giá lên thành công.");
    } catch (error: unknown) {
      setPhotoError(formatBackendErrorDetail(error));
    } finally {
      setIsUploadingPhoto(false);
    }
  };

  const handleTriggerReplacePhoto = (photoId: number) => {
    if (isBusyPhotoAction) return;
    replaceTargetPhotoIdRef.current = photoId;
    replacePhotoInputRef.current?.click();
  };

  const handleReplacePhotoChange = async (
    event: ChangeEvent<HTMLInputElement>
  ) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    const targetPhotoId = replaceTargetPhotoIdRef.current;
    replaceTargetPhotoIdRef.current = null;

    if (!file || targetPhotoId === null || !review || isBusyPhotoAction) {
      return;
    }

    setPhotoError(null);
    setPhotoSuccess(null);

    const validationError = validateReviewImageFile(file);
    if (validationError) {
      setPhotoError(validationError);
      return;
    }

    setReplacingPhotoId(targetPhotoId);
    try {
      const replacedPhoto = await replaceReviewPhoto(
        orderCode,
        product.maHopQua,
        targetPhotoId,
        file
      );
      const updatedReview: ManagedReview = {
        ...review,
        danhGia: {
          ...review.danhGia,
          anh: review.danhGia.anh.map((item) =>
            item.maAnh === targetPhotoId ? replacedPhoto : item
          ),
        },
      };
      onReviewChange(product.maHopQua, updatedReview);
      setPhotoSuccess("Đã thay thế ảnh đánh giá thành công.");
    } catch (error: unknown) {
      setPhotoError(formatBackendErrorDetail(error));
    } finally {
      setReplacingPhotoId(null);
    }
  };

  const handleDeletePhoto = async (photoId: number) => {
    if (!review || isBusyPhotoAction) return;

    setPhotoError(null);
    setPhotoSuccess(null);
    setDeletingPhotoId(photoId);

    try {
      await deleteReviewPhoto(orderCode, product.maHopQua, photoId);
      const updatedReview: ManagedReview = {
        ...review,
        danhGia: {
          ...review.danhGia,
          anh: review.danhGia.anh.filter((item) => item.maAnh !== photoId),
        },
      };
      onReviewChange(product.maHopQua, updatedReview);
      setPhotoSuccess("Đã gỡ ảnh đánh giá.");
    } catch (error: unknown) {
      setPhotoError(formatBackendErrorDetail(error));
    } finally {
      setDeletingPhotoId(null);
    }
  };

  return (
    <div className="space-y-4 rounded-2xl border border-border bg-page/40 p-4 sm:p-5">
      {/* Tiêu đề hộp quà */}
      <div className="flex flex-wrap items-start justify-between gap-2 border-b border-border/80 pb-3">
        <div className="space-y-0.5">
          <h3 className="text-base font-bold text-ink">
            {product.tenHopQuaLucDat}
          </h3>
          <p className="text-xs text-muted-foreground">
            Số lượng trong đơn:{" "}
            <span className="font-semibold text-ink">
              {product.tongSoLuong}
            </span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Badge
            variant="outline"
            className={cn(
              "text-xs font-semibold",
              isExistingReview
                ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                : "border-border bg-surface text-muted-foreground"
            )}
          >
            {isExistingReview ? "Đã đánh giá" : "Chưa đánh giá"}
          </Badge>
          {review ? (
            <span className="font-mono text-xs text-muted-foreground">
              {formatIsoDateTimeVi(review.danhGia.ngayTao) ||
                review.danhGia.ngayTao}
            </span>
          ) : null}
        </div>
      </div>

      {/* Banner cảnh báo khi đánh giá bị ẩn */}
      {review?.biAn ? (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-xl border border-amber-300 bg-amber-50 px-3.5 py-3 text-xs text-amber-950"
        >
          <AlertTriangle
            className="mt-0.5 h-4 w-4 shrink-0 text-amber-700"
            aria-hidden="true"
          />
          <div className="space-y-0.5">
            <p className="font-semibold">
              Đánh giá này đang bị quản trị viên ẩn
            </p>
            {review.lyDoKiemDuyet ? (
              <p className="text-amber-900">
                Lý do kiểm duyệt: {review.lyDoKiemDuyet}
              </p>
            ) : null}
          </div>
        </div>
      ) : null}

      {/* Bước 1: Viết hoặc sửa đánh giá */}
      <form onSubmit={handleReviewSubmit} className="space-y-3" noValidate>
        <div className="flex flex-wrap items-center gap-3">
          <span className="text-sm font-medium text-ink">
            Mức độ hài lòng:
          </span>
          <StarRating
            value={soSao}
            size="lg"
            interactive
            disabled={isSavingReview}
            onChange={(rating) => {
              setSoSao(rating);
              setReviewError(null);
            }}
            ariaLabel={`Chọn số sao cho ${product.tenHopQuaLucDat}`}
          />
          <span className="text-xs font-semibold text-muted-foreground">
            {soSao}/5 sao
          </span>
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <Label
              htmlFor={`review-comment-${product.maHopQua}`}
              className="text-ink"
            >
              Nhận xét của bạn
            </Label>
            <span className="text-xs text-muted-foreground">
              {nhanXet.length}/{MAX_COMMENT_LENGTH}
            </span>
          </div>
          <textarea
            id={`review-comment-${product.maHopQua}`}
            rows={3}
            maxLength={MAX_COMMENT_LENGTH}
            disabled={isSavingReview}
            value={nhanXet}
            onChange={(e) => {
              setNhanXet(e.target.value);
              if (reviewError) setReviewError(null);
            }}
            placeholder="Chia sẻ cảm nhận về chất lượng hộp quà, đóng gói, thời gian giao hàng hoặc thiệp cá nhân hóa..."
            className="w-full rounded-xl border border-border bg-surface px-3 py-2 text-sm text-ink placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 disabled:cursor-not-allowed disabled:opacity-60"
          />
        </div>

        {reviewError ? (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-3 py-2.5 text-xs font-medium text-red-800"
          >
            <AlertCircle
              className="mt-0.5 h-4 w-4 shrink-0 text-red-600"
              aria-hidden="true"
            />
            <span>{reviewError}</span>
          </div>
        ) : null}

        {reviewSuccess ? (
          <div
            role="status"
            className="flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2.5 text-xs font-medium text-emerald-900"
          >
            <CheckCircle2
              className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600"
              aria-hidden="true"
            />
            <span>{reviewSuccess}</span>
          </div>
        ) : null}

        <div className="flex flex-wrap items-center justify-between gap-2">
          <Button
            type="submit"
            size="sm"
            disabled={isSavingReview}
            className="bg-primary font-semibold text-white hover:opacity-95"
          >
            {isSavingReview ? (
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            ) : (
              <Send className="h-4 w-4" aria-hidden="true" />
            )}
            <span>
              {isSavingReview
                ? "Đang lưu..."
                : isExistingReview
                  ? "Cập nhật đánh giá"
                  : "Gửi đánh giá"}
            </span>
          </Button>

          {review?.danhGia.ngayCapNhat &&
          review.danhGia.ngayCapNhat !== review.danhGia.ngayTao ? (
            <span className="text-xs text-muted-foreground">
              Cập nhật lần cuối:{" "}
              {formatIsoDateTimeVi(review.danhGia.ngayCapNhat) ||
                review.danhGia.ngayCapNhat}
            </span>
          ) : null}
        </div>
      </form>

      {/* Bước 2: Quản lý ảnh đánh giá */}
      <div className="space-y-3 border-t border-border/80 pt-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Camera className="h-4 w-4 text-primary" aria-hidden="true" />
            <span className="text-sm font-semibold text-ink">
              Ảnh thực tế hộp quà
            </span>
          </div>

          {isExistingReview ? (
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={isBusyPhotoAction}
              onClick={() => addPhotoInputRef.current?.click()}
              className="font-semibold"
            >
              {isUploadingPhoto ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              ) : (
                <ImagePlus className="h-4 w-4" aria-hidden="true" />
              )}
              <span>{isUploadingPhoto ? "Đang tải lên..." : "Thêm ảnh"}</span>
            </Button>
          ) : null}
        </div>

        <input
          ref={addPhotoInputRef}
          type="file"
          accept="image/png,image/jpeg,image/webp"
          onChange={(e) => void handleAddPhotoChange(e)}
          className="hidden"
          aria-label={`Thêm ảnh đánh giá cho ${product.tenHopQuaLucDat}`}
        />

        <input
          ref={replacePhotoInputRef}
          type="file"
          accept="image/png,image/jpeg,image/webp"
          onChange={(e) => void handleReplacePhotoChange(e)}
          className="hidden"
          aria-label={`Thay ảnh đánh giá cho ${product.tenHopQuaLucDat}`}
        />

        {!isExistingReview ? (
          <p className="text-xs text-muted-foreground">
            Gửi đánh giá trước để thêm ảnh thực tế hộp quà.
          </p>
        ) : (
          <>
            <p className="text-xs text-muted-foreground">
              Chấp nhận ảnh PNG, JPG, WEBP với dung lượng tối đa 5MB mỗi ảnh.
            </p>

            {photoError ? (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-3 py-2.5 text-xs font-medium text-red-800"
              >
                <AlertCircle
                  className="mt-0.5 h-4 w-4 shrink-0 text-red-600"
                  aria-hidden="true"
                />
                <span>{photoError}</span>
              </div>
            ) : null}

            {photoSuccess ? (
              <div
                role="status"
                className="flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2.5 text-xs font-medium text-emerald-900"
              >
                <CheckCircle2
                  className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600"
                  aria-hidden="true"
                />
                <span>{photoSuccess}</span>
              </div>
            ) : null}

            {photos.length === 0 ? (
              <p className="text-xs text-muted-foreground">
                Chưa có ảnh nào được tải lên cho đánh giá này.
              </p>
            ) : (
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
                {photos.map((photo, index) => {
                  const resolvedUrl = resolveMediaUrl(photo.url);
                  const isReplacing = replacingPhotoId === photo.maAnh;
                  const isDeleting = deletingPhotoId === photo.maAnh;

                  return (
                    <div
                      key={photo.maAnh}
                      className="flex flex-col overflow-hidden rounded-xl border border-border bg-surface"
                    >
                      <div className="relative aspect-square w-full bg-page">
                        {resolvedUrl ? (
                          <img
                            src={resolvedUrl}
                            alt={`Ảnh đánh giá ${index + 1} của ${product.tenHopQuaLucDat}`}
                            loading="lazy"
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <div className="flex h-full w-full items-center justify-center text-xs text-muted-foreground">
                            Không thể tải ảnh
                          </div>
                        )}
                      </div>

                      <div className="grid grid-cols-2 gap-1 border-t border-border p-1.5">
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          disabled={isBusyPhotoAction}
                          onClick={() => handleTriggerReplacePhoto(photo.maAnh)}
                          className="h-7 px-2 text-xs"
                        >
                          {isReplacing ? (
                            <Loader2
                              className="h-3.5 w-3.5 animate-spin"
                              aria-hidden="true"
                            />
                          ) : (
                            <RefreshCw
                              className="h-3 w-3"
                              aria-hidden="true"
                            />
                          )}
                          <span>Thay ảnh</span>
                        </Button>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          disabled={isBusyPhotoAction}
                          onClick={() => void handleDeletePhoto(photo.maAnh)}
                          className="h-7 border-red-200 px-2 text-xs text-red-700 hover:bg-red-50"
                        >
                          {isDeleting ? (
                            <Loader2
                              className="h-3.5 w-3.5 animate-spin"
                              aria-hidden="true"
                            />
                          ) : (
                            <Trash2 className="h-3 w-3" aria-hidden="true" />
                          )}
                          <span>Gỡ ảnh</span>
                        </Button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
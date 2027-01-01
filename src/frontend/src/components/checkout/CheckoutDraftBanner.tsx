"use client";

import {
  AlertTriangle,
  Clock,
  History,
  Loader2,
  Trash2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { formatIsoDateTimeVi } from "@/lib/checkout-utils";
import type { DraftResponse } from "@/types/order";

interface CheckoutDraftBannerProps {
  draft: DraftResponse;
  isDiscarding: boolean;
  onRestore: () => void;
  onDiscard: () => Promise<void>;
}

export function CheckoutDraftBanner({
  draft,
  isDiscarding,
  onRestore,
  onDiscard,
}: CheckoutDraftBannerProps) {
  if (!draft.coBanNhap) {
    return null;
  }

  const review = draft.kiemTra ?? null;
  const updatedText = formatIsoDateTimeVi(draft.ngayCapNhat);
  const expiresText = formatIsoDateTimeVi(draft.hetHanLuc);

  const hasWarnings = Boolean(
    review &&
      (review.gioHangThayDoi ||
        review.canPhanBoLai ||
        review.loiTonKho.length > 0)
  );

  return (
    <div
      role="region"
      aria-label="Bản nháp đặt hàng 12 giờ"
      className="rounded-2xl border border-amber-300 bg-amber-50/90 p-4 shadow-xs sm:p-5"
    >
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <History className="h-5 w-5 text-amber-800" aria-hidden="true" />
            <h2 className="text-sm font-bold text-amber-950 sm:text-base">
              Tìm thấy bản nháp đặt hàng đã lưu (hiệu lực 12 giờ)
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-amber-900">
            {updatedText ? (
              <span className="inline-flex items-center gap-1">
                <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                Cập nhật lúc:{" "}
                <strong className="font-mono">{updatedText}</strong>
              </span>
            ) : null}
            {expiresText ? (
              <span>
                Hết hạn lúc:{" "}
                <strong className="font-mono">{expiresText}</strong>
              </span>
            ) : null}
          </div>

          {hasWarnings && review ? (
            <ul className="space-y-1 rounded-xl border border-amber-300/80 bg-white/80 px-3 py-2 text-xs text-amber-950">
              {review.gioHangThayDoi ? (
                <li className="flex items-start gap-1.5">
                  <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-700" />
                  <span>
                    Giỏ hàng của bạn đã thay đổi kể từ lần lưu bản nháp gần nhất.
                  </span>
                </li>
              ) : null}
              {review.canPhanBoLai ? (
                <li className="flex items-start gap-1.5">
                  <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-700" />
                  <span>
                    Vui lòng kiểm tra và phân bổ lại số lượng hộp quà cho các
                    điểm giao sau khi khôi phục.
                  </span>
                </li>
              ) : null}
              {review.loiTonKho.map((issue, idx) => (
                <li key={`${issue}-${idx}`} className="flex items-start gap-1.5">
                  <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-red-600" />
                  <span className="font-medium text-red-800">{issue}</span>
                </li>
              ))}
            </ul>
          ) : null}
        </div>

        <div className="flex shrink-0 flex-wrap items-center gap-2">
          <Button
            type="button"
            size="sm"
            disabled={isDiscarding}
            onClick={onRestore}
            className="bg-primary font-semibold text-white hover:opacity-95"
          >
            <History className="h-4 w-4" aria-hidden="true" />
            <span>Khôi phục bản nháp</span>
          </Button>

          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={isDiscarding}
            onClick={() => void onDiscard()}
            className="border-amber-400 bg-white text-amber-950 hover:bg-amber-100"
          >
            {isDiscarding ? (
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            ) : (
              <Trash2 className="h-4 w-4" aria-hidden="true" />
            )}
            <span>Bỏ bản nháp</span>
          </Button>
        </div>
      </div>
    </div>
  );
}
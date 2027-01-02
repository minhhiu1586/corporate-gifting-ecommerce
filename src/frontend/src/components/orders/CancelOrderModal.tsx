"use client";

import { useEffect, useState, type FormEvent } from "react";
import { AlertCircle, AlertTriangle, Loader2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { ApiClientError, getFriendlyErrorMessage } from "@/lib/api-client";
import { normalizeStatus } from "@/lib/order-status";
import { cn } from "@/lib/utils";
import { cancelOrder } from "@/services/order-service";

interface CancelOrderModalProps {
  open: boolean;
  soDonHang: string;
  trangThai: string;
  onClose: () => void;
  onCancelled: () => Promise<void>;
}

const MAX_REASON_LENGTH = 255;

const QUICK_REASONS: ReadonlyArray<string> = [
  "Đổi địa chỉ / số lượng giao hàng",
  "Đổi mẫu thiệp hoặc sản phẩm",
  "Đặt nhầm đơn hàng",
  "Khác",
];

export function CancelOrderModal({
  open,
  soDonHang,
  trangThai,
  onClose,
  onCancelled,
}: CancelOrderModalProps) {
  const [selectedChip, setSelectedChip] = useState<string>("");
  const [lyDoHuy, setLyDoHuy] = useState<string>("");
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const isPaidOrder = normalizeStatus(trangThai) === "paid";

  const [wasOpen, setWasOpen] = useState(open);
  if (wasOpen !== open) {
    setWasOpen(open);
    if (!open) {
      setSelectedChip("");
      setLyDoHuy("");
      setErrorMessage(null);
    }
  }

  useEffect(() => {
    if (!open) {
      return;
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !isSubmitting) {
        onClose();
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [open, isSubmitting, onClose]);

  const handlePickChip = (reason: string) => {
    setSelectedChip(reason);
    setErrorMessage(null);
    if (reason === "Khác") {
      setLyDoHuy("");
      return;
    }
    setLyDoHuy(reason);
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmed = lyDoHuy.trim();

    if (trimmed.length === 0) {
      setErrorMessage("Vui lòng chọn hoặc nhập lý do hủy đơn hàng.");
      return;
    }

    if (trimmed.length > MAX_REASON_LENGTH) {
      setErrorMessage(`Lý do hủy không được vượt quá ${MAX_REASON_LENGTH} ký tự.`);
      return;
    }

    setIsSubmitting(true);
    setErrorMessage(null);
    try {
      await cancelOrder(soDonHang, { lyDoHuy: trimmed });
      await onCancelled();
      onClose();
    } catch (error: unknown) {
      if (error instanceof ApiClientError) {
        const fieldError = error.fields?.lyDoHuy;
        setErrorMessage(fieldError || error.message);
      } else {
        setErrorMessage(getFriendlyErrorMessage(error));
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!open) {
    return null;
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="cancel-order-modal-title"
    >
      <div
        className="fixed inset-0 bg-black/50 backdrop-blur-[1px]"
        onClick={() => {
          if (!isSubmitting) onClose();
        }}
      />

      <div className="relative z-10 w-full max-w-lg overflow-hidden rounded-2xl border border-border bg-surface shadow-xl">
        <div className="flex items-center justify-between border-b border-border px-5 py-4">
          <h2
            id="cancel-order-modal-title"
            className="text-lg font-bold text-ink"
          >
            Hủy đơn hàng <span className="font-mono">{soDonHang}</span>
          </h2>
          <button
            type="button"
            disabled={isSubmitting}
            onClick={onClose}
            aria-label="Đóng hộp thoại hủy đơn"
            className="rounded-lg p-1.5 text-muted-foreground transition hover:bg-page hover:text-ink disabled:opacity-50"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4 p-5">
          {isPaidOrder ? (
            <div
              role="note"
              className="flex items-start gap-2.5 rounded-xl border border-orange-300 bg-orange-50 px-3.5 py-3 text-xs font-medium text-orange-950"
            >
              <AlertTriangle
                className="mt-0.5 h-4 w-4 shrink-0 text-orange-700"
                aria-hidden="true"
              />
              <span>
                Đơn đã thanh toán khi hủy sẽ chuyển sang trạng thái chờ hoàn
                tiền để bộ phận hỗ trợ xử lý.
              </span>
            </div>
          ) : null}

          <div className="space-y-2">
            <p className="text-xs font-semibold text-ink">
              Chọn nhanh lý do hủy
            </p>
            <div className="flex flex-wrap gap-2">
              {QUICK_REASONS.map((reason) => {
                const isSelected = selectedChip === reason;
                return (
                  <button
                    key={reason}
                    type="button"
                    disabled={isSubmitting}
                    onClick={() => handlePickChip(reason)}
                    className={cn(
                      "rounded-xl border px-3 py-1.5 text-xs font-medium transition",
                      isSelected
                        ? "border-primary bg-primary text-white"
                        : "border-border bg-page text-ink hover:border-primary/50"
                    )}
                  >
                    {reason}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <Label htmlFor="cancel-reason-textarea" className="text-sm">
                Lý do hủy đơn *
              </Label>
              <span className="font-mono text-xs text-muted-foreground">
                {lyDoHuy.length} / {MAX_REASON_LENGTH}
              </span>
            </div>
            <textarea
              id="cancel-reason-textarea"
              rows={3}
              maxLength={MAX_REASON_LENGTH}
              disabled={isSubmitting}
              value={lyDoHuy}
              onChange={(event) => {
                setLyDoHuy(event.target.value.slice(0, MAX_REASON_LENGTH));
                setErrorMessage(null);
              }}
              placeholder="Nhập lý do hủy đơn hàng của bạn..."
              className="w-full rounded-xl border border-border bg-surface px-3.5 py-2.5 text-sm text-ink placeholder:text-muted-foreground focus:border-primary focus:outline-none disabled:opacity-60"
            />
          </div>

          {errorMessage ? (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-800"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
              <span>{errorMessage}</span>
            </div>
          ) : null}

          <div className="flex flex-wrap items-center justify-end gap-2 border-t border-border pt-4">
            <Button
              type="button"
              variant="outline"
              disabled={isSubmitting}
              onClick={onClose}
            >
              Giữ lại đơn hàng
            </Button>
            <Button
              type="submit"
              disabled={isSubmitting || lyDoHuy.trim().length === 0}
              className="bg-red-600 font-semibold text-white hover:bg-red-700"
            >
              {isSubmitting ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              ) : null}
              <span>{isSubmitting ? "Đang hủy đơn..." : "Xác nhận hủy đơn"}</span>
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
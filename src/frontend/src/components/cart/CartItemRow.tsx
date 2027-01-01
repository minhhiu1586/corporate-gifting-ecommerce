"use client";

import { useEffect, useState, type KeyboardEvent } from "react";
import { StoreLink as Link } from "@/components/layout/StoreLink";
import {
  AlertTriangle,
  Gift,
  Loader2,
  Minus,
  Palette,
  Plus,
  Trash2,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { resolveMediaUrl } from "@/lib/api-client";
import { formatVnd } from "@/lib/catalog-utils";
import type { CartItemDto } from "@/types/cart";

interface CartItemRowProps {
  item: CartItemDto;
  mienPhiPremium: boolean;
  isUpdating: boolean;
  isDeleting: boolean;
  rowError: string | null;
  onQuantityChange: (itemId: number, nextQuantity: number) => Promise<boolean>;
  onDelete: (itemId: number) => Promise<void>;
}

export function CartItemRow({
  item,
  mienPhiPremium,
  isUpdating,
  isDeleting,
  rowError,
  onQuantityChange,
  onDelete,
}: CartItemRowProps) {
  const [qtyInput, setQtyInput] = useState<string>(String(item.soLuong));
  const [imgFailed, setImgFailed] = useState<boolean>(false);

  useEffect(() => {
    setQtyInput(String(item.soLuong));
  }, [item.soLuong]);

  useEffect(() => {
    setImgFailed(false);
  }, [item.anhDaiDienUrl]);

  const resolvedImageUrl = resolveMediaUrl(item.anhDaiDienUrl);
  const productHref = `/products/${encodeURIComponent(item.duongDanSlug)}`;
  const isBusy = isUpdating || isDeleting;
  const exceedsStock = item.soLuong > item.tonKho;
  const isOutOfStock = item.tonKho <= 0;

  const commitQuantity = async (candidate: number) => {
    const normalized =
      Number.isFinite(candidate) && candidate >= 1
        ? Math.floor(candidate)
        : item.soLuong;

    if (normalized === item.soLuong) {
      setQtyInput(String(item.soLuong));
      return;
    }

    setQtyInput(String(normalized));
    const succeeded = await onQuantityChange(item.maMucGioHang, normalized);
    if (!succeeded) {
      setQtyInput(String(item.soLuong));
    }
  };

  const handleInputChange = (raw: string) => {
    if (!/^\d*$/.test(raw)) {
      return;
    }
    setQtyInput(raw);
  };

  const handleInputBlur = () => {
    if (!/^[1-9]\d*$/.test(qtyInput)) {
      setQtyInput(String(item.soLuong));
      return;
    }
    void commitQuantity(Number(qtyInput));
  };

  const handleInputKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Enter") {
      event.currentTarget.blur();
    } else if (event.key === "Escape") {
      setQtyInput(String(item.soLuong));
      event.currentTarget.blur();
    }
  };

  const designLabel =
    item.maThietKe !== null
      ? item.tenThietKe?.trim() || `Thiết kế #${item.maThietKe}`
      : null;

  return (
    <article className="rounded-2xl border border-border bg-surface p-4 shadow-xs transition hover:border-primary/30 sm:p-5">
      <div className="flex flex-col gap-4 sm:flex-row">
        {/* Ảnh đại diện */}
        <Link
          href={productHref}
          className="relative flex h-24 w-24 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-border bg-page sm:h-28 sm:w-28"
        >
          {resolvedImageUrl && !imgFailed ? (
            <img
              src={resolvedImageUrl}
              alt={item.tenHopQua}
              onError={() => setImgFailed(true)}
              className="h-full w-full object-cover"
            />
          ) : (
            <div className="flex flex-col items-center justify-center gap-1 text-muted-foreground">
              <Gift className="h-7 w-7 opacity-60" aria-hidden="true" />
              <span className="text-[10px] font-medium">Quà Tặng Việt</span>
            </div>
          )}
        </Link>

        {/* Nội dung chính */}
        <div className="flex min-w-0 flex-1 flex-col justify-between gap-3">
          <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-start">
            <div className="min-w-0 space-y-1.5">
              <Link
                href={productHref}
                className="line-clamp-2 text-base font-bold text-ink transition hover:text-primary"
              >
                {item.tenHopQua}
              </Link>

              {/* Badge thiết kế cá nhân hóa & phụ phí Premium */}
              {designLabel !== null ? (
                <div className="flex flex-wrap items-center gap-2">
                  <Badge
                    variant="secondary"
                    className="inline-flex items-center gap-1 rounded-lg bg-page px-2 py-0.5 text-xs font-medium text-ink"
                  >
                    <Palette
                      className="h-3.5 w-3.5 text-primary"
                      aria-hidden="true"
                    />
                    <span className="max-w-52 truncate">{designLabel}</span>
                  </Badge>

                  {item.phuPhiPremium > 0 ? (
                    mienPhiPremium ? (
                      <span className="inline-flex items-center gap-1.5 text-xs">
                        <span className="font-mono text-muted-foreground line-through">
                          +{formatVnd(item.phuPhiPremium)}/hộp
                        </span>
                        <Badge
                          variant="outline"
                          className="border-emerald-300 bg-emerald-50 px-2 py-0 text-[11px] font-semibold text-emerald-800"
                        >
                          Miễn phí
                        </Badge>
                      </span>
                    ) : (
                      <span className="text-xs text-muted-foreground">
                        Phụ phí Premium:{" "}
                        <span className="font-mono font-semibold text-ink">
                          +{formatVnd(item.phuPhiPremium)}/hộp
                        </span>
                      </span>
                    )
                  ) : null}
                </div>
              ) : null}

              {/* Đơn giá + Chiết khấu số lượng */}
              <div className="flex flex-wrap items-center gap-2 text-sm">
                <span className="text-muted-foreground">
                  Đơn giá:{" "}
                  <span className="font-mono font-semibold text-ink">
                    {formatVnd(item.donGia)}
                  </span>
                </span>

                {item.phanTramGiam > 0 ? (
                  <Badge
                    variant="outline"
                    className="border-emerald-300 bg-emerald-50 px-2 py-0 text-xs font-semibold text-emerald-800"
                  >
                    -{item.phanTramGiam}%
                  </Badge>
                ) : null}

                <span className="text-xs text-muted-foreground">
                  •{" "}
                  {isOutOfStock
                    ? "Tạm hết hàng"
                    : `Còn ${item.tonKho.toLocaleString("vi-VN")} hộp`}
                </span>
              </div>
            </div>

            {/* Thành tiền */}
            <div className="shrink-0 text-left sm:text-right">
              <p className="text-xs text-muted-foreground">Thành tiền</p>
              <p className="font-mono text-lg font-bold text-primary">
                {formatVnd(item.thanhTien)}
              </p>
            </div>
          </div>

          {/* Điều khiển số lượng & Xóa */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border/70 pt-3">
            <div className="flex items-center gap-2.5">
              <div className="inline-flex items-center rounded-xl border border-border bg-surface">
                <button
                  type="button"
                  disabled={isBusy || item.soLuong <= 1}
                  onClick={() => void commitQuantity(item.soLuong - 1)}
                  aria-label={`Giảm số lượng ${item.tenHopQua}`}
                  className="flex h-9 w-9 items-center justify-center rounded-l-xl text-ink transition hover:bg-page disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <Minus className="h-3.5 w-3.5" />
                </button>

                <input
                  type="text"
                  inputMode="numeric"
                  value={qtyInput}
                  disabled={isBusy}
                  onChange={(event) => handleInputChange(event.target.value)}
                  onBlur={handleInputBlur}
                  onKeyDown={handleInputKeyDown}
                  aria-label={`Số lượng ${item.tenHopQua}`}
                  className="h-9 w-16 border-x border-border bg-surface text-center font-mono text-sm font-bold text-ink focus:outline-none disabled:opacity-50"
                />

                <button
                  type="button"
                  disabled={isBusy}
                  onClick={() => void commitQuantity(item.soLuong + 1)}
                  aria-label={`Tăng số lượng ${item.tenHopQua}`}
                  className="flex h-9 w-9 items-center justify-center rounded-r-xl text-ink transition hover:bg-page disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <Plus className="h-3.5 w-3.5" />
                </button>
              </div>

              {isUpdating ? (
                <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  Đang cập nhật...
                </span>
              ) : null}
            </div>

            <Button
              type="button"
              variant="ghost"
              size="sm"
              disabled={isBusy}
              onClick={() => void onDelete(item.maMucGioHang)}
              className="text-muted-foreground hover:bg-red-50 hover:text-red-700"
            >
              {isDeleting ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              ) : (
                <Trash2 className="h-4 w-4" aria-hidden="true" />
              )}
              <span>{isDeleting ? "Đang xóa..." : "Xóa"}</span>
            </Button>
          </div>
        </div>
      </div>

      {/* Cảnh báo tồn kho trực tiếp trên dòng */}
      {exceedsStock ? (
        <div
          role="alert"
          className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-300 bg-amber-50 px-3 py-2 text-xs text-amber-950"
        >
          <div className="flex items-start gap-2">
            <AlertTriangle
              className="mt-0.5 h-4 w-4 shrink-0 text-amber-700"
              aria-hidden="true"
            />
            <span>
              {isOutOfStock
                ? "Hộp quà này hiện đã hết hàng. Vui lòng xóa khỏi giỏ để tiếp tục đặt hàng."
                : `Số lượng trong giỏ (${item.soLuong.toLocaleString("vi-VN")} hộp) vượt tồn kho hiện có (${item.tonKho.toLocaleString("vi-VN")} hộp).`}
            </span>
          </div>

          {!isOutOfStock ? (
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={isBusy}
              onClick={() => void commitQuantity(item.tonKho)}
              className="h-7 border-amber-400 bg-white px-2.5 text-xs font-semibold text-amber-950 hover:bg-amber-100"
            >
              Giảm còn {item.tonKho.toLocaleString("vi-VN")} hộp
            </Button>
          ) : null}
        </div>
      ) : null}

      {/* Cảnh báo lỗi từ server (409 tồn kho / 400) */}
      {rowError ? (
        <div
          role="alert"
          className="mt-3 flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-800"
        >
          <AlertTriangle
            className="mt-0.5 h-4 w-4 shrink-0 text-red-600"
            aria-hidden="true"
          />
          <span>{rowError}</span>
        </div>
      ) : null}
    </article>
  );
}
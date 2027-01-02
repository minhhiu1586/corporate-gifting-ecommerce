"use client";

import { useState, type KeyboardEvent } from "react";
import { StoreLink as Link } from "@/components/layout/StoreLink";
import {
  AlertTriangle,
  Loader2,
  Minus,
  Palette,
  Plus,
  Trash2,
} from "lucide-react";
import { ProductImage } from "@/components/catalog/ProductImage";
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

function getNextDiscountNudge(quantity: number): string | null {
  if (quantity < 10) {
    return `Thêm ${(10 - quantity).toLocaleString("vi-VN")} hộp để giảm 5%`;
  }
  if (quantity < 30) {
    return `Thêm ${(30 - quantity).toLocaleString("vi-VN")} hộp để giảm 10%`;
  }
  if (quantity < 100) {
    return `Thêm ${(100 - quantity).toLocaleString("vi-VN")} hộp để giảm 15%`;
  }
  return null;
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
  const [lastQuantity, setLastQuantity] = useState(item.soLuong);
  if (item.soLuong !== lastQuantity) {
    setLastQuantity(item.soLuong);
    setQtyInput(String(item.soLuong));
  }

  const productHref = `/products/${encodeURIComponent(item.duongDanSlug)}`;
  const isBusy = isUpdating || isDeleting;
  const exceedsStock = item.soLuong > item.tonKho;
  const isOutOfStock = item.tonKho <= 0;
  const isLowStock = !isOutOfStock && item.tonKho <= 10;
  const discountNudge = getNextDiscountNudge(item.soLuong);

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
      ? item.tenThietKe?.trim() || `Thiệp #${item.maThietKe}`
      : null;

  return (
    <article className="px-5 py-5 transition hover:bg-[#fffcfa]">
      <div className="grid grid-cols-1 items-center gap-4 sm:grid-cols-12">
        <div className="flex items-start gap-4 sm:col-span-6">
          <Link
            href={productHref}
            className="relative h-20 w-20 shrink-0 overflow-hidden rounded-[8px] border border-border/80 bg-[#faf6f3] sm:h-[88px] sm:w-[88px]"
          >
            <ProductImage
              productId={item.maHopQua}
              src={item.anhDaiDienUrl}
              alt={item.tenHopQua}
              sizes="88px"
              aspectRatio="1/1"
            />
          </Link>

          <div className="min-w-0 flex-1 space-y-1.5">
            <Link
              href={productHref}
              className="line-clamp-2 text-[15px] font-semibold leading-snug text-ink transition hover:text-primary"
            >
              {item.tenHopQua}
            </Link>

            <div className="flex flex-wrap items-center gap-2 text-sm">
              <span className="font-mono font-semibold text-ink">
                {formatVnd(item.donGia)}
              </span>

              {item.phanTramGiam > 0 ? (
                <span className="rounded-[5px] bg-emerald-50 px-1.5 py-0.5 text-[11px] font-semibold text-emerald-700 ring-1 ring-inset ring-emerald-200">
                  -{item.phanTramGiam}%
                </span>
              ) : null}

              {isOutOfStock ? (
                <span className="text-xs font-medium text-red-600">
                  Hết hàng
                </span>
              ) : isLowStock ? (
                <span className="text-xs font-medium text-amber-700">
                  Chỉ còn {item.tonKho.toLocaleString("vi-VN")} hộp
                </span>
              ) : null}
            </div>

            {designLabel !== null ? (
              <div className="flex flex-wrap items-center gap-2 pt-0.5">
                <span className="inline-flex items-center gap-1 rounded-[6px] bg-[#faf4f0] px-2 py-0.5 text-xs font-medium text-ink">
                  <Palette
                    className="h-3.5 w-3.5 text-primary"
                    aria-hidden="true"
                  />
                  <span className="max-w-44 truncate">{designLabel}</span>
                </span>

                {item.phuPhiPremium > 0 ? (
                  mienPhiPremium ? (
                    <span className="inline-flex items-center gap-1 text-xs">
                      <span className="font-mono text-muted-foreground line-through">
                        +{formatVnd(item.phuPhiPremium)}
                      </span>
                      <span className="font-semibold text-emerald-700">
                        Miễn phí
                      </span>
                    </span>
                  ) : (
                    <span className="text-xs text-muted-foreground">
                      +{formatVnd(item.phuPhiPremium)}/hộp
                    </span>
                  )
                ) : null}
              </div>
            ) : null}

            {discountNudge && !isOutOfStock ? (
              <p className="text-xs text-emerald-700">{discountNudge}</p>
            ) : null}
          </div>
        </div>

        <div className="flex items-center justify-between gap-3 sm:col-span-3 sm:flex-col sm:justify-center">
          <span className="text-xs font-medium text-muted-foreground sm:hidden">
            Số lượng
          </span>

          <div className="flex items-center gap-2">
            <div className="inline-flex items-center overflow-hidden rounded-[8px] border border-border bg-white">
              <button
                type="button"
                disabled={isBusy || item.soLuong <= 1}
                onClick={() => void commitQuantity(item.soLuong - 1)}
                aria-label={`Giảm số lượng ${item.tenHopQua}`}
                className="flex h-8 w-8 items-center justify-center text-ink transition hover:bg-[#faf6f3] disabled:cursor-not-allowed disabled:opacity-35"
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
                className="h-8 w-12 border-x border-border bg-white text-center font-mono text-sm font-semibold text-ink focus:outline-none disabled:opacity-50"
              />

              <button
                type="button"
                disabled={isBusy}
                onClick={() => void commitQuantity(item.soLuong + 1)}
                aria-label={`Tăng số lượng ${item.tenHopQua}`}
                className="flex h-8 w-8 items-center justify-center text-ink transition hover:bg-[#faf6f3] disabled:cursor-not-allowed disabled:opacity-35"
              >
                <Plus className="h-3.5 w-3.5" />
              </button>
            </div>

            {isUpdating ? (
              <Loader2
                className="h-3.5 w-3.5 animate-spin text-muted-foreground"
                aria-hidden="true"
              />
            ) : null}
          </div>
        </div>

        <div className="flex items-center justify-between gap-2 border-t border-border/60 pt-3 sm:col-span-3 sm:flex-col sm:items-end sm:border-t-0 sm:pt-0">
          <p className="font-mono text-base font-bold text-primary">
            {formatVnd(item.thanhTien)}
          </p>

          <button
            type="button"
            disabled={isBusy}
            onClick={() => void onDelete(item.maMucGioHang)}
            className="inline-flex items-center gap-1 rounded-[6px] px-2 py-1 text-xs font-medium text-muted-foreground transition hover:bg-red-50 hover:text-red-700 disabled:opacity-50"
          >
            {isDeleting ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
            ) : (
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            <span>{isDeleting ? "Đang xóa" : "Xóa"}</span>
          </button>
        </div>
      </div>

      {exceedsStock ? (
        <div
          role="alert"
          className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-[8px] border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-950"
        >
          <div className="flex items-start gap-2">
            <AlertTriangle
              className="mt-0.5 h-4 w-4 shrink-0 text-amber-700"
              aria-hidden="true"
            />
            <span>
              {isOutOfStock
                ? "Hộp quà này đã hết hàng. Vui lòng xóa khỏi giỏ."
                : `Trong kho chỉ còn ${item.tonKho.toLocaleString("vi-VN")} hộp.`}
            </span>
          </div>

          {!isOutOfStock ? (
            <button
              type="button"
              disabled={isBusy}
              onClick={() => void commitQuantity(item.tonKho)}
              className="rounded-[6px] border border-amber-300 bg-white px-2.5 py-1 text-xs font-semibold text-amber-950 transition hover:bg-amber-100"
            >
              Cập nhật còn {item.tonKho.toLocaleString("vi-VN")} hộp
            </button>
          ) : null}
        </div>
      ) : null}

      {rowError ? (
        <div
          role="alert"
          className="mt-3 flex items-start gap-2 rounded-[8px] border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-800"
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

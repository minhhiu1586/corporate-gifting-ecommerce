"use client";

import type { FormEvent } from "react";
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  FileText,
  Loader2,
  RefreshCw,
  Save,
  Tag,
  X,
} from "lucide-react";
import { formatVnd } from "@/lib/catalog-utils";
import {
  isValidVietnameseTaxCode,
  type AllocationSummary,
} from "@/lib/checkout-utils";
import { cn } from "@/lib/utils";
import type {
  AvailableVoucherResponse,
  CartResponse,
  VoucherValidateResponse,
} from "@/types/cart";
import type { ShippingQuoteResponse } from "@/types/order";

interface CheckoutSummaryPanelProps {
  cart: CartResponse;
  allocation: AllocationSummary;
  voucherCodeInput: string;
  onVoucherCodeInputChange: (value: string) => void;
  appliedVoucherCode: string | null;
  voucherResult: VoucherValidateResponse | null;
  voucherError: string | null;
  isValidatingVoucher: boolean;
  availableVouchers: AvailableVoucherResponse[];
  onApplyVoucher: () => Promise<void>;
  onQuickApplyVoucher: (code: string) => Promise<void>;
  onRemoveVoucher: () => void;
  xuatHoaDonVat: boolean;
  onXuatHoaDonVatChange: (checked: boolean) => void;
  tenCongTyVat: string;
  onTenCongTyVatChange: (value: string) => void;
  maSoThueVat: string;
  onMaSoThueVatChange: (value: string) => void;
  shippingQuote: ShippingQuoteResponse | null;
  shippingStale: boolean;
  isQuotingShipping: boolean;
  shippingError: string | null;
  onRequoteShipping: () => Promise<void>;
  isSavingDraft: boolean;
  draftSavedText: string | null;
  onSaveDraft: () => Promise<void>;
  isSubmittingOrder: boolean;
  submitError: string | null;
  onSubmitOrder: () => Promise<void>;
}

export function CheckoutSummaryPanel({
  cart,
  allocation,
  voucherCodeInput,
  onVoucherCodeInputChange,
  appliedVoucherCode,
  voucherResult,
  voucherError,
  isValidatingVoucher,
  availableVouchers,
  onApplyVoucher,
  onQuickApplyVoucher,
  onRemoveVoucher,
  xuatHoaDonVat,
  onXuatHoaDonVatChange,
  tenCongTyVat,
  onTenCongTyVatChange,
  maSoThueVat,
  onMaSoThueVatChange,
  shippingQuote,
  shippingStale,
  isQuotingShipping,
  shippingError,
  onRequoteShipping,
  isSavingDraft,
  draftSavedText,
  onSaveDraft,
  isSubmittingOrder,
  submitError,
  onSubmitOrder,
}: CheckoutSummaryPanelProps) {
  const voucherDiscount =
    appliedVoucherCode && voucherResult?.hopLe
      ? Math.max(0, voucherResult.soTienGiam)
      : 0;
  const merchandiseTotal = Math.max(0, cart.tamTinh - cart.giamTheoSoLuong);
  const hasValidQuote =
    Boolean(shippingQuote) && !shippingStale && !isQuotingShipping;
  const shippingFee = hasValidQuote ? shippingQuote?.tongPhiShip ?? 0 : 0;
  const totalPayable = Math.max(
    0,
    cart.tongTamTinhThanhToan - voucherDiscount + shippingFee
  );

  const taxCodeInvalid =
    xuatHoaDonVat &&
    maSoThueVat.trim().length > 0 &&
    !isValidVietnameseTaxCode(maSoThueVat);

  const handleVoucherSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    void onApplyVoucher();
  };

  return (
    <div className="rounded-[12px] border border-border bg-white shadow-[0_2px_12px_rgba(50,32,43,0.04)] lg:sticky lg:top-32">
      <div className="border-b border-border px-5 py-4">
        <h2 className="text-base font-bold text-ink">Đơn hàng của bạn</h2>
      </div>

      <div className="space-y-5 p-5">
        {!allocation.isMatched ? (
          <div className="space-y-1.5 rounded-[8px] border border-amber-200 bg-amber-50 p-3 text-xs text-amber-950">
            <div className="flex items-center justify-between gap-2 font-semibold">
              <span className="inline-flex items-center gap-1.5">
                <AlertTriangle className="h-4 w-4 text-amber-700" />
                Chưa chia đủ số hộp
              </span>
              <span className="font-mono font-bold">
                {allocation.totalAllocated}/{allocation.totalRequired} hộp
              </span>
            </div>

            {allocation.requiresLineAllocation ? (
              <ul className="space-y-1 pt-0.5">
                {allocation.lineStatuses
                  .filter((line) => line.diff !== 0)
                  .map((line) => (
                    <li
                      key={line.maMucGioHang}
                      className="flex items-center justify-between gap-2 text-[11px]"
                    >
                      <span className="truncate">{line.tenHopQua}</span>
                      <span className="shrink-0 font-mono font-semibold text-red-700">
                        {line.diff < 0
                          ? `Thiếu ${Math.abs(line.diff)}`
                          : `Dư ${line.diff}`}
                      </span>
                    </li>
                  ))}
              </ul>
            ) : (
              <p className="text-[11px]">
                {allocation.totalAllocated < allocation.totalRequired
                  ? `Còn thiếu ${allocation.totalRequired - allocation.totalAllocated} hộp chưa phân bổ.`
                  : `Đang vượt ${allocation.totalAllocated - allocation.totalRequired} hộp so với giỏ hàng.`}
              </p>
            )}
          </div>
        ) : null}

        <div className="space-y-2">
          <label
            htmlFor="checkout-voucher-input"
            className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-muted-foreground"
          >
            <Tag className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
            <span>Mã giảm giá</span>
          </label>

          <form onSubmit={handleVoucherSubmit} className="flex gap-2">
            <input
              id="checkout-voucher-input"
              type="text"
              maxLength={30}
              value={voucherCodeInput}
              disabled={isValidatingVoucher || isSubmittingOrder}
              onChange={(e) =>
                onVoucherCodeInputChange(
                  e.target.value.slice(0, 30).toUpperCase()
                )
              }
              placeholder="Nhập mã giảm giá"
              autoComplete="off"
              className="h-10 min-w-0 flex-1 rounded-[8px] border border-border bg-white px-3 text-sm text-ink placeholder:text-muted-foreground/70 focus:border-primary focus:outline-none disabled:opacity-50"
            />
            <button
              type="submit"
              disabled={
                isValidatingVoucher ||
                isSubmittingOrder ||
                voucherCodeInput.trim().length === 0
              }
              className="h-10 shrink-0 rounded-[8px] border border-ink/20 bg-[#faf6f3] px-4 text-sm font-semibold text-ink transition hover:border-ink hover:bg-ink hover:text-white disabled:cursor-not-allowed disabled:opacity-45"
            >
              {isValidatingVoucher ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                "Áp dụng"
              )}
            </button>
          </form>

          {appliedVoucherCode && voucherResult?.hopLe ? (
            <div className="flex items-start justify-between gap-2 rounded-[8px] border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-900">
              <div className="space-y-0.5">
                <div className="flex items-center gap-1.5 font-semibold">
                  <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
                  <span className="font-mono font-bold">
                    {appliedVoucherCode}
                  </span>
                </div>
                <p className="text-emerald-800">{voucherResult.thongBao}</p>
              </div>
              <button
                type="button"
                onClick={onRemoveVoucher}
                disabled={isValidatingVoucher || isSubmittingOrder}
                className="inline-flex shrink-0 items-center gap-0.5 rounded-[6px] px-1.5 py-0.5 text-xs font-semibold text-emerald-900 hover:bg-emerald-100"
              >
                <X className="h-3.5 w-3.5" />
                <span>Gỡ</span>
              </button>
            </div>
          ) : null}

          {voucherError ? (
            <p role="alert" className="text-xs font-medium text-red-700">
              {voucherError}
            </p>
          ) : null}

          {availableVouchers.length > 0 ? (
            <div className="space-y-1.5 pt-1">
              <p className="text-[11px] font-medium text-muted-foreground">
                Chọn nhanh mã đang có hiệu lực:
              </p>
              <div className="max-h-44 space-y-1.5 overflow-y-auto pr-0.5">
                {availableVouchers.map((voucher) => {
                  const isApplied =
                    appliedVoucherCode?.toUpperCase() ===
                    voucher.maCode.toUpperCase();
                  const shortfall = Math.max(
                    0,
                    voucher.donToiThieu - merchandiseTotal
                  );
                  const eligible = shortfall === 0;
                  const discountLabel =
                    voucher.loaiGiam.toUpperCase() === "PERCENT"
                      ? `Giảm ${voucher.giaTriGiam}%${voucher.giamToiDa ? ` (tối đa ${formatVnd(voucher.giamToiDa)})` : ""}`
                      : `Giảm ${formatVnd(voucher.giaTriGiam)}`;

                  return (
                    <div
                      key={voucher.maCode}
                      className={cn(
                        "flex items-center justify-between gap-2 rounded-[8px] border px-2.5 py-2 text-xs transition",
                        isApplied
                          ? "border-emerald-300 bg-emerald-50/70"
                          : "border-border bg-[#faf6f3]/60"
                      )}
                    >
                      <div className="min-w-0 space-y-0.5">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="font-mono font-bold text-ink">
                            {voucher.maCode}
                          </span>
                          <span className="rounded bg-primary/10 px-1.5 py-0.5 text-[10px] font-semibold text-primary">
                            {discountLabel}
                          </span>
                        </div>
                        <p className="truncate text-[11px] text-muted-foreground">
                          {voucher.donToiThieu > 0
                            ? `Đơn từ ${formatVnd(voucher.donToiThieu)}`
                            : "Áp dụng mọi đơn hàng"}
                          {voucher.moTa ? ` · ${voucher.moTa}` : ""}
                        </p>
                        {!eligible ? (
                          <p className="text-[10px] font-medium text-amber-700">
                            Cần thêm {formatVnd(shortfall)} tiền hàng
                          </p>
                        ) : null}
                      </div>
                      <button
                        type="button"
                        disabled={
                          isApplied ||
                          !eligible ||
                          isValidatingVoucher ||
                          isSubmittingOrder
                        }
                        onClick={() => void onQuickApplyVoucher(voucher.maCode)}
                        className={cn(
                          "h-7 shrink-0 rounded-[6px] px-2.5 text-[11px] font-semibold transition",
                          isApplied
                            ? "border border-emerald-300 bg-emerald-100 text-emerald-800"
                            : eligible
                              ? "bg-primary text-white hover:opacity-95 disabled:opacity-50"
                              : "border border-border bg-white text-muted-foreground opacity-60"
                        )}
                      >
                        {isApplied ? "Đang dùng" : "Áp dụng"}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          ) : null}
        </div>

        <div className="rounded-[8px] border border-border bg-[#faf6f3]/70 p-3.5">
          <label className="flex cursor-pointer items-center gap-2.5 text-sm font-medium text-ink">
            <input
              type="checkbox"
              checked={xuatHoaDonVat}
              onChange={(e) => onXuatHoaDonVatChange(e.target.checked)}
              className="h-4 w-4 rounded border-border accent-primary"
            />
            <FileText className="h-4 w-4 text-primary" aria-hidden="true" />
            <span>Xuất hóa đơn VAT</span>
          </label>

          {xuatHoaDonVat ? (
            <div className="mt-3 space-y-2.5">
              <div className="space-y-1">
                <label
                  htmlFor="vat-company"
                  className="block text-xs font-semibold text-ink"
                >
                  Tên công ty <span className="text-primary">*</span>
                </label>
                <input
                  id="vat-company"
                  type="text"
                  maxLength={150}
                  value={tenCongTyVat}
                  onChange={(e) => onTenCongTyVatChange(e.target.value)}
                  placeholder="Tên công ty hoặc đơn vị"
                  className="h-9 w-full rounded-[7px] border border-border bg-white px-3 text-xs text-ink focus:border-primary focus:outline-none"
                />
              </div>
              <div className="space-y-1">
                <label
                  htmlFor="vat-tax-code"
                  className="block text-xs font-semibold text-ink"
                >
                  Mã số thuế <span className="text-primary">*</span>
                </label>
                <input
                  id="vat-tax-code"
                  type="text"
                  maxLength={20}
                  value={maSoThueVat}
                  onChange={(e) => onMaSoThueVatChange(e.target.value)}
                  placeholder="0312345678"
                  className="h-9 w-full rounded-[7px] border border-border bg-white px-3 font-mono text-xs text-ink focus:border-primary focus:outline-none"
                />
                {taxCodeInvalid ? (
                  <p className="text-[11px] text-red-600">
                    Mã số thuế gồm 10 hoặc 13 chữ số.
                  </p>
                ) : null}
              </div>
            </div>
          ) : null}
        </div>

        <div className="space-y-2.5 border-t border-border pt-4 text-sm">
          <div className="flex items-center justify-between gap-2">
            <span className="text-muted-foreground">
              Tạm tính ({cart.tongSoLuong.toLocaleString("vi-VN")} hộp)
            </span>
            <span className="font-mono font-semibold text-ink">
              {formatVnd(cart.tamTinh)}
            </span>
          </div>

          {cart.giamTheoSoLuong > 0 ? (
            <div className="flex items-center justify-between gap-2">
              <span className="text-muted-foreground">Chiết khấu số lượng</span>
              <span className="font-mono font-semibold text-emerald-700">
                -{formatVnd(cart.giamTheoSoLuong)}
              </span>
            </div>
          ) : null}

          {cart.tongPhuPhiPremium > 0 || cart.mienPhiPremium ? (
            <div className="flex items-center justify-between gap-2">
              <span className="text-muted-foreground">Phụ phí thiết kế</span>
              <span
                className={cn(
                  "font-mono font-semibold",
                  cart.mienPhiPremium ? "text-emerald-700" : "text-ink"
                )}
              >
                {cart.mienPhiPremium
                  ? "Miễn phí"
                  : formatVnd(cart.tongPhuPhiPremium)}
              </span>
            </div>
          ) : null}

          {voucherDiscount > 0 ? (
            <div className="flex items-center justify-between gap-2">
              <span className="text-muted-foreground">Mã giảm giá</span>
              <span className="font-mono font-semibold text-emerald-700">
                -{formatVnd(voucherDiscount)}
              </span>
            </div>
          ) : null}

          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              <span className="text-muted-foreground">Phí giao hàng</span>
              <button
                type="button"
                disabled={isQuotingShipping || isSubmittingOrder}
                onClick={() => void onRequoteShipping()}
                title="Tính lại phí giao hàng"
                className="inline-flex h-6 w-6 items-center justify-center rounded-full text-primary transition hover:bg-[#faf6f3] disabled:opacity-40"
              >
                <RefreshCw
                  className={cn(
                    "h-3.5 w-3.5",
                    isQuotingShipping && "animate-spin"
                  )}
                />
              </button>
            </div>
            <span className="font-mono font-semibold text-ink">
              {isQuotingShipping || shippingStale
                ? "Đang tính..."
                : shippingQuote
                  ? formatVnd(shippingQuote.tongPhiShip)
                  : "Chờ địa chỉ"}
            </span>
          </div>

          {shippingError ? (
            <p role="alert" className="text-xs font-medium text-red-700">
              {shippingError}
            </p>
          ) : null}

          <div className="flex items-baseline justify-between gap-2 border-t border-border pt-3.5">
            <span className="text-sm font-bold text-ink">
              {hasValidQuote ? "Tổng thanh toán" : "Tổng tạm tính"}
            </span>
            <span className="font-mono text-2xl font-bold text-primary">
              {formatVnd(totalPayable)}
            </span>
          </div>
        </div>

        {submitError ? (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-[8px] border border-red-200 bg-red-50 px-3 py-2.5 text-xs font-medium text-red-800"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
            <span>{submitError}</span>
          </div>
        ) : null}

        {draftSavedText ? (
          <p className="text-center text-xs font-medium text-emerald-700">
            {draftSavedText}
          </p>
        ) : null}

        <div className="space-y-2 pt-1">
          <button
            type="button"
            disabled={isSubmittingOrder || isQuotingShipping}
            onClick={() => void onSubmitOrder()}
            className="flex h-11 w-full items-center justify-center gap-2 rounded-[8px] bg-primary text-sm font-semibold text-white transition hover:opacity-95 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {isSubmittingOrder ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : null}
            <span>
              {isSubmittingOrder ? "Đang tạo đơn hàng..." : "Xác nhận đặt hàng"}
            </span>
          </button>

          <button
            type="button"
            disabled={isSavingDraft || isSubmittingOrder}
            onClick={() => void onSaveDraft()}
            className="flex h-9 w-full items-center justify-center gap-1.5 rounded-[8px] border border-border bg-white text-xs font-semibold text-muted-foreground transition hover:border-ink/30 hover:text-ink disabled:opacity-50"
          >
            {isSavingDraft ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Save className="h-3.5 w-3.5" />
            )}
            <span>{isSavingDraft ? "Đang lưu..." : "Lưu bản nháp"}</span>
          </button>
        </div>
      </div>
    </div>
  );
}

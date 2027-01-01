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
  ShieldCheck,
  Tag,
  X,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { formatVnd } from "@/lib/catalog-utils";
import {
  isValidVietnameseTaxCode,
  type AllocationSummary,
} from "@/lib/checkout-utils";
import { cn } from "@/lib/utils";
import type { CartResponse, VoucherValidateResponse } from "@/types/cart";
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
  onApplyVoucher: () => Promise<void>;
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
  onApplyVoucher,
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
  const shippingFee = shippingQuote?.tongPhiShip ?? 0;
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
    <Card className="sticky top-20 rounded-2xl border-border bg-surface shadow-xs">
      <CardHeader className="border-b border-border pb-4">
        <CardTitle className="text-lg font-bold text-ink">
          Xác nhận thanh toán
        </CardTitle>
      </CardHeader>

      <CardContent className="space-y-5 pt-5">
        {/* Bảng phân bổ tổng quan */}
        <div
          className={cn(
            "space-y-2 rounded-xl border p-3.5 text-xs",
            allocation.isMatched
              ? "border-emerald-200 bg-emerald-50 text-emerald-950"
              : "border-amber-300 bg-amber-50 text-amber-950"
          )}
        >
          <div className="flex items-center justify-between gap-2 font-semibold">
            <span className="inline-flex items-center gap-1.5">
              {allocation.isMatched ? (
                <CheckCircle2 className="h-4 w-4 text-emerald-600" />
              ) : (
                <AlertTriangle className="h-4 w-4 text-amber-700" />
              )}
              Phân bổ hộp quà
            </span>
            <span className="font-mono text-sm font-bold">
              {allocation.totalAllocated.toLocaleString("vi-VN")} /{" "}
              {allocation.totalRequired.toLocaleString("vi-VN")} hộp
            </span>
          </div>

          {!allocation.isMatched ? (
            allocation.requiresLineAllocation ? (
              <ul className="space-y-1 pt-1">
                {allocation.lineStatuses
                  .filter((line) => line.diff !== 0)
                  .map((line) => (
                    <li
                      key={line.maMucGioHang}
                      className="flex items-center justify-between gap-2 text-[11px]"
                    >
                      <span className="truncate font-medium">
                        {line.tenHopQua}
                      </span>
                      <span className="shrink-0 font-mono font-semibold text-red-700">
                        {line.diff < 0
                          ? `Thiếu ${Math.abs(line.diff)} hộp`
                          : `Dư ${line.diff} hộp`}
                      </span>
                    </li>
                  ))}
              </ul>
            ) : (
              <p className="text-[11px] font-medium">
                {allocation.totalAllocated < allocation.totalRequired
                  ? `Còn thiếu ${allocation.totalRequired - allocation.totalAllocated} hộp chưa được phân bổ vào các điểm giao.`
                  : `Đang phân bổ dư ${allocation.totalAllocated - allocation.totalRequired} hộp so với giỏ hàng.`}
              </p>
            )
          ) : (
            <p className="text-[11px] text-emerald-800">
              Toàn bộ hộp quà trong giỏ đã được phân bổ khớp 100%.
            </p>
          )}
        </div>

        {/* Ô áp mã giảm giá */}
        <div className="space-y-2">
          <Label
            htmlFor="checkout-voucher-input"
            className="flex items-center gap-1.5 text-sm font-semibold text-ink"
          >
            <Tag className="h-4 w-4 text-primary" aria-hidden="true" />
            <span>Mã giảm giá</span>
          </Label>

          <form onSubmit={handleVoucherSubmit} className="flex gap-2">
            <Input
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
              placeholder="Nhập mã khuyến mãi..."
              className="font-mono uppercase"
            />
            <Button
              type="submit"
              variant="outline"
              disabled={
                isValidatingVoucher ||
                isSubmittingOrder ||
                voucherCodeInput.trim().length === 0
              }
              className="shrink-0 font-semibold"
            >
              {isValidatingVoucher ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                "Áp dụng"
              )}
            </Button>
          </form>

          {appliedVoucherCode && voucherResult?.hopLe ? (
            <div className="flex items-start justify-between gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-900">
              <div className="space-y-0.5">
                <Badge
                  variant="outline"
                  className="border-emerald-300 bg-white font-mono text-[11px] font-bold text-emerald-900"
                >
                  {appliedVoucherCode}
                </Badge>
                <p>{voucherResult.thongBao}</p>
              </div>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={onRemoveVoucher}
                disabled={isValidatingVoucher || isSubmittingOrder}
                className="h-7 shrink-0 px-2 text-xs text-emerald-900 hover:bg-emerald-100"
              >
                <X className="h-3.5 w-3.5" />
                <span>Gỡ</span>
              </Button>
            </div>
          ) : null}

          {voucherError ? (
            <p role="alert" className="text-xs font-medium text-red-700">
              {voucherError}
            </p>
          ) : null}
        </div>

        {/* Hóa đơn VAT doanh nghiệp */}
        <div className="space-y-3 rounded-xl border border-border bg-page/50 p-3.5">
          <label className="flex cursor-pointer items-center gap-2.5 text-sm font-semibold text-ink">
            <input
              type="checkbox"
              checked={xuatHoaDonVat}
              onChange={(e) => onXuatHoaDonVatChange(e.target.checked)}
              className="h-4 w-4 rounded border-border accent-primary"
            />
            <FileText className="h-4 w-4 text-primary" aria-hidden="true" />
            <span>Xuất hóa đơn VAT doanh nghiệp</span>
          </label>

          {xuatHoaDonVat ? (
            <div className="space-y-2.5 pt-1">
              <div className="space-y-1">
                <Label htmlFor="vat-company" className="text-xs">
                  Tên công ty / đơn vị *
                </Label>
                <Input
                  id="vat-company"
                  maxLength={150}
                  value={tenCongTyVat}
                  onChange={(e) => onTenCongTyVatChange(e.target.value)}
                  placeholder="Công ty TNHH ABC Việt Nam"
                  className="h-9 text-xs"
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="vat-tax-code" className="text-xs">
                  Mã số thuế *
                </Label>
                <Input
                  id="vat-tax-code"
                  maxLength={20}
                  value={maSoThueVat}
                  onChange={(e) => onMaSoThueVatChange(e.target.value)}
                  placeholder="0312345678 hoặc 0312345678-001"
                  className="h-9 font-mono text-xs"
                />
                {taxCodeInvalid ? (
                  <p className="text-[11px] text-red-600">
                    MST phải gồm 10 chữ số hoặc định dạng 10 chữ số - 3 chữ số.
                  </p>
                ) : null}
              </div>
            </div>
          ) : null}
        </div>

        {/* Chi tiết tiền */}
        <div className="space-y-2.5 border-t border-border pt-4 text-sm">
          <div className="flex items-center justify-between gap-2">
            <span className="text-muted-foreground">Tạm tính</span>
            <span className="font-mono font-semibold text-ink">
              {formatVnd(cart.tamTinh)}
            </span>
          </div>

          <div className="flex items-center justify-between gap-2">
            <span className="text-muted-foreground">Chiết khấu số lượng</span>
            <span className="font-mono font-semibold text-emerald-700">
              {cart.giamTheoSoLuong > 0
                ? `-${formatVnd(cart.giamTheoSoLuong)}`
                : formatVnd(0)}
            </span>
          </div>

          <div className="flex items-center justify-between gap-2">
            <span className="text-muted-foreground">Phụ phí Premium</span>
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

          {voucherDiscount > 0 ? (
            <div className="flex items-center justify-between gap-2">
              <span className="text-muted-foreground">Giảm voucher</span>
              <span className="font-mono font-semibold text-emerald-700">
                -{formatVnd(voucherDiscount)}
              </span>
            </div>
          ) : null}

          <div className="flex items-center justify-between gap-2">
            <span className="text-muted-foreground">Phí vận chuyển</span>
            <span className="font-mono font-semibold text-ink">
              {isQuotingShipping
                ? "Đang tính..."
                : shippingQuote
                  ? formatVnd(shippingQuote.tongPhiShip)
                  : "Chưa tính"}
            </span>
          </div>

          <div className="flex items-center justify-end">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              disabled={isQuotingShipping || isSubmittingOrder}
              onClick={() => void onRequoteShipping()}
              className="h-7 px-2 text-xs text-primary hover:bg-page"
            >
              <RefreshCw
                className={cn("h-3.5 w-3.5", isQuotingShipping && "animate-spin")}
              />
              <span>Tính lại phí giao hàng</span>
            </Button>
          </div>

          {shippingStale && shippingQuote ? (
            <p className="text-xs text-amber-800">
              Địa chỉ hoặc số hộp vừa thay đổi — đang cập nhật phí vận chuyển mới.
            </p>
          ) : null}

          {shippingError ? (
            <p role="alert" className="text-xs font-medium text-red-700">
              {shippingError}
            </p>
          ) : null}

          <div className="flex items-baseline justify-between gap-2 border-t border-border pt-3">
            <span className="text-base font-bold text-ink">
              Tổng thanh toán
            </span>
            <span className="font-mono text-2xl font-bold text-primary">
              {formatVnd(totalPayable)}
            </span>
          </div>
        </div>

        {submitError ? (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-3 py-2.5 text-xs font-medium text-red-800"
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

        {/* 2 nút hành động */}
        <div className="space-y-2.5 pt-1">
          <Button
            type="button"
            size="lg"
            disabled={isSubmittingOrder || isQuotingShipping}
            onClick={() => void onSubmitOrder()}
            className="w-full bg-primary font-semibold text-white hover:opacity-95"
          >
            {isSubmittingOrder ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <ShieldCheck className="h-4 w-4" />
            )}
            <span>
              {isSubmittingOrder
                ? "Đang tạo đơn hàng..."
                : "Xác nhận đặt hàng"}
            </span>
          </Button>

          <Button
            type="button"
            variant="outline"
            size="default"
            disabled={isSavingDraft || isSubmittingOrder}
            onClick={() => void onSaveDraft()}
            className="w-full font-semibold"
          >
            {isSavingDraft ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Save className="h-4 w-4" />
            )}
            <span>
              {isSavingDraft ? "Đang lưu bản nháp..." : "Lưu bản nháp 12 giờ"}
            </span>
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
"use client";

import { useState } from "react";
import { Check, Copy, CreditCard, FileText, Receipt } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatVnd } from "@/lib/catalog-utils";
import { formatIsoDateTimeVi } from "@/lib/checkout-utils";
import { getPaymentStatusMeta, normalizeStatus } from "@/lib/order-status";
import { cn } from "@/lib/utils";
import type { OrderDetailResponse } from "@/types/order";

interface OrderFinancialSidebarProps {
  order: OrderDetailResponse;
}

export function OrderFinancialSidebar({ order }: OrderFinancialSidebarProps) {
  const [copiedField, setCopiedField] = useState<string | null>(null);

  const handleCopy = async (field: string, value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedField(field);
      setTimeout(() => {
        setCopiedField((prev) => (prev === field ? null : prev));
      }, 2000);
    } catch {
      // Bỏ qua nếu trình duyệt không cho phép truy cập clipboard
    }
  };

  const payment = order.thanhToan;
  const orderIsCancelled = normalizeStatus(order.trangThai) === "cancelled";
  const paymentMeta = payment
    ? orderIsCancelled && normalizeStatus(payment.trangThai) === "pending"
      ? {
          label: "Đã hủy",
          badgeClassName: "border-red-200 bg-red-50 text-red-700",
        }
      : getPaymentStatusMeta(payment.trangThai)
    : null;

  return (
    <div className="space-y-5">
      <div className="overflow-hidden rounded-[12px] border border-border bg-white shadow-[0_2px_12px_rgba(50,32,43,0.03)]">
        <div className="border-b border-border bg-[#faf6f3] px-5 py-3.5">
          <h2 className="flex items-center gap-2 text-sm font-bold text-ink sm:text-base">
            <Receipt className="h-4 w-4 text-primary" aria-hidden="true" />
            <span>Chi tiết thanh toán</span>
          </h2>
        </div>

        <div className="space-y-2.5 p-5 text-sm">
          <div className="flex items-center justify-between gap-2">
            <span className="text-muted-foreground">Tạm tính</span>
            <span className="font-mono font-semibold text-ink">
              {formatVnd(order.tamTinh)}
            </span>
          </div>

          {order.giamTheoSoLuong > 0 ? (
            <div className="flex items-center justify-between gap-2">
              <span className="text-muted-foreground">Chiết khấu số lượng</span>
              <span className="font-mono font-semibold text-emerald-700">
                -{formatVnd(order.giamTheoSoLuong)}
              </span>
            </div>
          ) : null}

          {order.giamVoucher > 0 ? (
            <div className="flex items-center justify-between gap-2">
              <span className="text-muted-foreground">Mã giảm giá</span>
              <span className="font-mono font-semibold text-emerald-700">
                -{formatVnd(order.giamVoucher)}
              </span>
            </div>
          ) : null}

          {order.tongPhuPhiPremium > 0 || order.mienPhiPremium ? (
            <div className="flex items-center justify-between gap-2">
              <span className="text-muted-foreground">Phụ phí thiết kế</span>
              <span
                className={cn(
                  "font-mono font-semibold",
                  order.mienPhiPremium ? "text-emerald-700" : "text-ink"
                )}
              >
                {order.mienPhiPremium
                  ? "Miễn phí"
                  : formatVnd(order.tongPhuPhiPremium)}
              </span>
            </div>
          ) : null}

          <div className="flex items-center justify-between gap-2">
            <span className="text-muted-foreground">Phí giao hàng</span>
            <span className="font-mono font-semibold text-ink">
              {formatVnd(order.tongPhiShip)}
            </span>
          </div>

          <div className="flex items-baseline justify-between gap-2 border-t border-border pt-3.5">
            <span className="text-sm font-bold text-ink">Tổng thanh toán</span>
            <span className="font-mono text-2xl font-bold text-primary">
              {formatVnd(order.tongThanhToan)}
            </span>
          </div>
        </div>
      </div>

      {/* Thông tin hóa đơn VAT */}
      {order.xuatHoaDonVat ? (
        <Card className="rounded-2xl border-border bg-surface shadow-xs">
          <CardHeader className="border-b border-border pb-3.5">
            <CardTitle className="flex items-center gap-2 text-sm font-bold text-ink">
              <FileText className="h-4 w-4 text-primary" aria-hidden="true" />
              <span>Thông tin xuất hóa đơn VAT</span>
            </CardTitle>
          </CardHeader>

          <CardContent className="space-y-2 pt-4 text-xs">
            <div>
              <p className="text-muted-foreground">Tên công ty / đơn vị</p>
              <p className="mt-0.5 font-semibold text-ink">
                {order.tenCongTyVat || "—"}
              </p>
            </div>
            <div>
              <p className="text-muted-foreground">Mã số thuế</p>
              <p className="mt-0.5 font-mono font-semibold text-ink">
                {order.maSoThueVat || "—"}
              </p>
            </div>
          </CardContent>
        </Card>
      ) : null}

      {/* Thông tin giao dịch thanh toán */}
      {payment && paymentMeta ? (
        <Card className="rounded-2xl border-border bg-surface shadow-xs">
          <CardHeader className="border-b border-border pb-3.5">
            <CardTitle className="flex items-center justify-between gap-2 text-sm font-bold text-ink">
              <span className="inline-flex items-center gap-2">
                <CreditCard
                  className="h-4 w-4 text-primary"
                  aria-hidden="true"
                />
                Thông tin giao dịch
              </span>
              <Badge
                variant="outline"
                className={cn(
                  "px-2 py-0.5 text-[11px] font-semibold",
                  paymentMeta.badgeClassName
                )}
              >
                {paymentMeta.label}
              </Badge>
            </CardTitle>
          </CardHeader>

          <CardContent className="space-y-2.5 pt-4 text-xs">
            <div className="flex items-center justify-between gap-2">
              <span className="text-muted-foreground">Cổng thanh toán</span>
              <span className="font-semibold text-ink">
                {payment.congThanhToan}
              </span>
            </div>

            {payment.maGiaoDich ? (
              <div className="flex items-center justify-between gap-2">
                <span className="text-muted-foreground">Mã giao dịch</span>
                <div className="flex items-center gap-1">
                  <span className="font-mono font-semibold text-ink">
                    {payment.maGiaoDich}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      void handleCopy("tx", payment.maGiaoDich ?? "")
                    }
                    aria-label="Sao chép mã giao dịch"
                    className="rounded p-0.5 text-muted-foreground hover:text-ink"
                  >
                    {copiedField === "tx" ? (
                      <Check className="h-3.5 w-3.5 text-emerald-600" />
                    ) : (
                      <Copy className="h-3.5 w-3.5" />
                    )}
                  </button>
                </div>
              </div>
            ) : null}

            <div className="flex items-center justify-between gap-2">
              <span className="text-muted-foreground">Số tiền</span>
              <span className="font-mono font-semibold text-ink">
                {formatVnd(payment.soTien)}
              </span>
            </div>

            {payment.thoiDiemThanhToan ? (
              <div className="flex items-center justify-between gap-2">
                <span className="text-muted-foreground">
                  Thời điểm thanh toán
                </span>
                <span className="font-mono font-medium text-ink">
                  {formatIsoDateTimeVi(payment.thoiDiemThanhToan)}
                </span>
              </div>
            ) : null}

            {payment.maXacThucPdf ? (
              <div className="space-y-1 rounded-xl border border-border bg-page/60 p-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-ink">
                    Mã xác thực PDF
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      void handleCopy("pdf-code", payment.maXacThucPdf ?? "")
                    }
                    className="inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[11px] font-semibold text-primary hover:bg-surface"
                  >
                    {copiedField === "pdf-code" ? (
                      <Check className="h-3 w-3 text-emerald-600" />
                    ) : (
                      <Copy className="h-3 w-3" />
                    )}
                    <span>
                      {copiedField === "pdf-code" ? "Đã chép" : "Sao chép"}
                    </span>
                  </button>
                </div>
                <p className="break-all font-mono text-[11px] text-muted-foreground">
                  {payment.maXacThucPdf}
                </p>
              </div>
            ) : null}
          </CardContent>
        </Card>
      ) : null}
    </div>
  );
}
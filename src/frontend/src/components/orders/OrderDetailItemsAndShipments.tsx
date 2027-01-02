"use client";

import Image from "next/image";

import { useMemo, useState } from "react";
import { StoreLink as Link } from "@/components/layout/StoreLink";
import {
  Check,
  Copy,
  ExternalLink,
  MapPin,
  Package,
  QrCode,
  Truck,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { formatVnd } from "@/lib/catalog-utils";
import {
  getShipmentStatusMeta,
  normalizeQrImageSrc,
  normalizeStatus,
} from "@/lib/order-status";
import { cn } from "@/lib/utils";
import type { OrderDetailResponse, OrderItemDetailDto } from "@/types/order";

interface OrderDetailItemsAndShipmentsProps {
  order: OrderDetailResponse;
}

export function OrderDetailItemsAndShipments({
  order,
}: OrderDetailItemsAndShipmentsProps) {
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const isPending = normalizeStatus(order.trangThai) === "pending";

  const itemByLineId = useMemo(
      () =>
        new Map<number, OrderItemDetailDto>(
          order.items.map((item) => [item.maDongDon, item])
        ),
      [order.items]
    );

  const handleCopy = async (key: string, value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedKey(key);
      setTimeout(() => {
        setCopiedKey((prev) => (prev === key ? null : prev));
      }, 2000);
    } catch {
      // Bỏ qua nếu trình duyệt không hỗ trợ clipboard
    }
  };

  const totalBoxes = order.items.reduce((sum, item) => sum + item.soLuong, 0);

  return (
    <div className="space-y-5">
      <div className="overflow-hidden rounded-[12px] border border-border bg-white shadow-[0_2px_12px_rgba(50,32,43,0.03)]">
        <div className="flex items-center justify-between gap-2 border-b border-border bg-[#faf6f3] px-5 py-3.5">
          <h2 className="flex items-center gap-2 text-sm font-bold text-ink sm:text-base">
            <Package className="h-4 w-4 text-primary" aria-hidden="true" />
            <span>Sản phẩm đã đặt</span>
          </h2>
          <span className="font-mono text-xs font-semibold text-muted-foreground">
            {totalBoxes.toLocaleString("vi-VN")} hộp
          </span>
        </div>

        <div className="divide-y divide-border/80">
          {order.items.map((item) => {
            const qr = item.qrLoiChuc;
            const greetingHref = qr
              ? `/greeting/${encodeURIComponent(qr.maQrDuyNhat)}`
              : null;
            const shareUrl = qr
              ? qr.urlQr.trim() ||
                (typeof window !== "undefined" && greetingHref
                  ? `${window.location.origin}${greetingHref}`
                  : greetingHref ?? "")
              : "";

            return (
              <div key={item.maDongDon} className="space-y-3 p-4 sm:p-5">
                <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-start">
                  <div className="min-w-0 space-y-1.5">
                    <p className="text-sm font-bold text-ink sm:text-base">
                      {item.tenHopQuaLucDat}
                    </p>

                    <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                      <span>
                        SL:{" "}
                        <strong className="font-mono text-ink">
                          {item.soLuong.toLocaleString("vi-VN")} hộp
                        </strong>
                      </span>
                      <span>•</span>
                      <span>
                        Đơn giá:{" "}
                        <strong className="font-mono text-ink">
                          {formatVnd(item.donGia)}
                        </strong>
                      </span>

                      {item.phanTramGiam > 0 ? (
                        <Badge
                          variant="outline"
                          className="border-emerald-300 bg-emerald-50 px-2 py-0 text-[11px] font-semibold text-emerald-800"
                        >
                          -{item.phanTramGiam}%
                        </Badge>
                      ) : null}

                      {item.phuPhiPremium > 0 ? (
                        <span>
                          • Phụ phí Premium:{" "}
                          {order.mienPhiPremium ? (
                            <span className="font-semibold text-emerald-700">
                              Miễn phí
                            </span>
                          ) : (
                            <strong className="font-mono text-ink">
                              +{formatVnd(item.phuPhiPremium)}/hộp
                            </strong>
                          )}
                        </span>
                      ) : null}
                    </div>
                  </div>

                  <div className="shrink-0 text-left sm:text-right">
                    <p className="text-xs text-muted-foreground">Thành tiền</p>
                    <p className="font-mono text-base font-bold text-primary">
                      {formatVnd(item.thanhTien)}
                    </p>
                  </div>
                </div>

                {/* Khung QR lời chúc */}
                {qr && greetingHref ? (
                  <div className="flex flex-col gap-3 rounded-xl border border-border bg-page/60 p-3.5 sm:flex-row sm:items-center">
                    <Image unoptimized width={224} height={224}
                      src={normalizeQrImageSrc(qr.qrImageBase64)}
                      alt={`Mã QR lời chúc ${qr.maQrDuyNhat}`}
                      className="h-20 w-20 shrink-0 rounded-lg border border-border bg-white object-contain p-1"
                    />

                    <div className="min-w-0 flex-1 space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="inline-flex items-center gap-1 text-xs font-bold text-ink">
                          <QrCode className="h-3.5 w-3.5 text-primary" />
                          Mã QR lời chúc
                        </span>
                        <Badge
                          variant="secondary"
                          className="font-mono text-[11px]"
                        >
                          {qr.maQrDuyNhat}
                        </Badge>
                      </div>

                      {isPending ? (
                        <p className="text-xs text-amber-800">
                          Mã QR dùng được sau khi thanh toán.
                        </p>
                      ) : null}

                      <div className="flex flex-wrap items-center gap-2 pt-0.5">
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() =>
                            void handleCopy(`qr-${item.maDongDon}`, shareUrl)
                          }
                          className="h-7 px-2.5 text-xs font-semibold"
                        >
                          {copiedKey === `qr-${item.maDongDon}` ? (
                            <Check className="h-3.5 w-3.5 text-emerald-600" />
                          ) : (
                            <Copy className="h-3.5 w-3.5" />
                          )}
                          <span>
                            {copiedKey === `qr-${item.maDongDon}`
                              ? "Đã sao chép liên kết"
                              : "Sao chép liên kết"}
                          </span>
                        </Button>

                        <Link
                          href={greetingHref}
                          className={cn(
                            buttonVariants({ variant: "outline", size: "sm" }),
                            "h-7 px-2.5 text-xs font-semibold"
                          )}
                        >
                          <ExternalLink className="h-3.5 w-3.5" />
                          <span>Mở trang lời chúc</span>
                        </Link>
                      </div>
                    </div>
                  </div>
                ) : null}
              </div>
            );
          })}
        </div>
      </div>

      <div className="overflow-hidden rounded-[12px] border border-border bg-white shadow-[0_2px_12px_rgba(50,32,43,0.03)]">
        <div className="flex items-center justify-between gap-2 border-b border-border bg-[#faf6f3] px-5 py-3.5">
          <h2 className="flex items-center gap-2 text-sm font-bold text-ink sm:text-base">
            <Truck className="h-4 w-4 text-primary" aria-hidden="true" />
            <span>
              {order.shipments.length > 1
                ? `Địa chỉ giao hàng (${order.shipments.length} nơi)`
                : "Địa chỉ nhận hàng"}
            </span>
          </h2>
        </div>

        <div className="divide-y divide-border/80">
          {order.shipments.map((shipment, index) => {
            const shipMeta = getShipmentStatusMeta(shipment.trangThaiGiao);
            const fullAddress = [
              shipment.diaChiChiTiet,
              shipment.phuongXa,
              shipment.quanHuyen,
              shipment.tinhThanh,
            ]
              .map((part) => (part ? part.trim() : ""))
              .filter((part) => part.length > 0)
              .join(", ");

            return (
              <div
                key={shipment.maDiemGiao}
                className="space-y-3 p-5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-1.5 text-sm font-bold text-ink">
                      <MapPin className="h-4 w-4 text-primary" />
                      {order.shipments.length > 1
                        ? `Địa chỉ #${index + 1}`
                        : shipment.tenNguoiNhan}
                    </span>
                    <Badge
                      variant="outline"
                      className={cn(
                        "px-2 py-0.5 text-[11px] font-semibold",
                        shipMeta.badgeClassName
                      )}
                    >
                      {shipMeta.label}
                    </Badge>
                  </div>

                  <span className="font-mono text-xs font-semibold text-ink">
                    {shipment.khoangCachKm.toFixed(1)} km ·{" "}
                    {shipment.soHopGiao.toLocaleString("vi-VN")} hộp ·{" "}
                    <span className="text-primary">
                      {formatVnd(shipment.phiVanChuyen)}
                    </span>
                  </span>
                </div>

                <div className="space-y-1 text-xs">
                  <p className="font-semibold text-ink">
                    {shipment.tenNguoiNhan} —{" "}
                    <span className="font-mono text-muted-foreground">
                      {shipment.sdtNguoiNhan}
                    </span>
                  </p>
                  <p className="text-muted-foreground">{fullAddress}</p>

                  {shipment.maVanDon ? (
                    <div className="flex flex-wrap items-center gap-1.5 pt-1">
                      <span className="text-muted-foreground">Mã vận đơn:</span>
                      <span className="font-mono font-semibold text-ink">
                        {shipment.maVanDon}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          void handleCopy(
                            `tracking-${shipment.maDiemGiao}`,
                            shipment.maVanDon ?? ""
                          )
                        }
                        aria-label="Sao chép mã vận đơn"
                        className="rounded p-0.5 text-muted-foreground hover:text-ink"
                      >
                        {copiedKey === `tracking-${shipment.maDiemGiao}` ? (
                          <Check className="h-3.5 w-3.5 text-emerald-600" />
                        ) : (
                          <Copy className="h-3.5 w-3.5" />
                        )}
                      </button>
                    </div>
                  ) : null}
                </div>

                {order.shipments.length > 1 ? (
                  <div className="rounded-[8px] border border-border bg-[#faf6f3]/70 px-3 py-2.5 text-xs">
                    <p className="mb-1.5 font-semibold text-ink">
                      Hộp quà giao tại địa chỉ này:
                    </p>
                    {!shipment.phanBo?.length ? (
                      <p className="text-muted-foreground">
                        Giao theo danh sách chung của đơn hàng.
                      </p>
                    ) : (
                      <ul className="space-y-1">
                        {shipment.phanBo.map((line) => {
                          const matchedItem = itemByLineId.get(line.maDongDon);
                          return (
                            <li
                              key={`${shipment.maDiemGiao}-${line.maDongDon}`}
                              className="flex items-center justify-between gap-2"
                            >
                              <span className="truncate text-ink">
                                {matchedItem
                                  ? matchedItem.tenHopQuaLucDat
                                  : `Sản phẩm #${line.maDongDon}`}
                              </span>
                              <span className="shrink-0 font-mono font-semibold text-primary">
                                ×{line.soLuong.toLocaleString("vi-VN")} hộp
                              </span>
                            </li>
                          );
                        })}
                      </ul>
                    )}
                  </div>
                ) : null}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
"use client";

import { useState } from "react";
import {
  BookUser,
  Crosshair,
  Loader2,
  Map as MapIcon,
  Palette,
  Package,
  Trash2,
  Truck,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { formatVnd } from "@/lib/catalog-utils";
import {
  buildOpenStreetMapEmbedUrl,
  getEffectiveShipmentBoxes,
  getProvinceCoordinates,
  isValidLatitude,
  isValidLongitude,
  type CheckoutShipmentForm,
} from "@/lib/checkout-utils";
import type { ProvinceResponse, WardResponse } from "@/types/address";
import type { CartResponse } from "@/types/cart";
import type { ShipmentFeeDetail } from "@/types/order";

interface ShipmentCardProps {
  index: number;
  totalShipments: number;
  shipment: CheckoutShipmentForm;
  cart: CartResponse;
  provinces: ProvinceResponse[];
  wards: WardResponse[];
  isLoadingWards: boolean;
  remainingByCartItem: Record<number, number>;
  feeDetail: ShipmentFeeDetail | null;
  shippingStale: boolean;
  onChange: (next: CheckoutShipmentForm) => void;
  onProvinceSelected: (maTinh: string) => void;
  onOpenAddressBook: () => void;
  onRemove?: () => void;
}

export function ShipmentCard({
  index,
  totalShipments,
  shipment,
  cart,
  provinces,
  wards,
  isLoadingWards,
  remainingByCartItem,
  feeDetail,
  shippingStale,
  onChange,
  onProvinceSelected,
  onOpenAddressBook,
  onRemove,
}: ShipmentCardProps) {
  const [showMap, setShowMap] = useState<boolean>(false);
  const [isLocating, setIsLocating] = useState<boolean>(false);
  const [geoError, setGeoError] = useState<string | null>(null);

  const requiresLineAllocation = cart.items.length > 1 && totalShipments > 1;
  const effectiveBoxes = getEffectiveShipmentBoxes(
    shipment,
    cart,
    totalShipments
  );

  const handleProvinceChange = (maTinh: string) => {
    const matched = provinces.find((p) => p.maTinh === maTinh);
    const coords = getProvinceCoordinates(maTinh);
    onProvinceSelected(maTinh);
    onChange({
      ...shipment,
      maTinh,
      tinhThanh: matched?.tenTinh ?? "",
      maPhuongXa: "",
      phuongXa: "",
      viDo: coords.viDo,
      kinhDo: coords.kinhDo,
    });
  };

  const handleWardChange = (maPhuongXa: string) => {
    const matched = wards.find((w) => w.maPhuongXa === maPhuongXa);
    onChange({
      ...shipment,
      maPhuongXa,
      phuongXa: matched?.tenPhuongXa ?? "",
    });
  };

  const handleGeolocate = () => {
    setGeoError(null);
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      setGeoError("Trình duyệt không hỗ trợ định vị.");
      return;
    }

    setIsLocating(true);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        onChange({
          ...shipment,
          viDo: Number(position.coords.latitude.toFixed(6)),
          kinhDo: Number(position.coords.longitude.toFixed(6)),
        });
        setIsLocating(false);
      },
      () => {
        setGeoError("Không lấy được tọa độ hiện tại. Vui lòng nhập thủ công.");
        setIsLocating(false);
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  const handleLineAllocationChange = (
    maMucGioHang: number,
    rawValue: string,
    maxAllowed: number
  ) => {
    const parsed = rawValue.trim() === "" ? 0 : Math.floor(Number(rawValue));
    const safeQty =
      Number.isFinite(parsed) && parsed >= 0
        ? Math.min(parsed, Math.max(0, maxAllowed))
        : 0;

    const nextPhanBo: Record<number, number> = {
      ...shipment.phanBo,
      [maMucGioHang]: safeQty,
    };

    const nextTotal = cart.items.reduce(
      (sum, item) => sum + (nextPhanBo[item.maMucGioHang] ?? 0),
      0
    );

    onChange({
      ...shipment,
      phanBo: nextPhanBo,
      soHopGiao: nextTotal,
    });
  };

  const handleFillRemaining = () => {
    const nextPhanBo: Record<number, number> = { ...shipment.phanBo };
    for (const item of cart.items) {
      const currentHeld = nextPhanBo[item.maMucGioHang] ?? 0;
      const remaining = Math.max(0, remainingByCartItem[item.maMucGioHang] ?? 0);
      nextPhanBo[item.maMucGioHang] = currentHeld + remaining;
    }

    const nextTotal = cart.items.reduce(
      (sum, item) => sum + (nextPhanBo[item.maMucGioHang] ?? 0),
      0
    );

    onChange({
      ...shipment,
      phanBo: nextPhanBo,
      soHopGiao: nextTotal,
    });
  };

  const canPreviewMap =
    isValidLatitude(shipment.viDo) && isValidLongitude(shipment.kinhDo);
  const idPrefix = `shipment-${shipment.clientId}`;

  return (
    <Card className="rounded-2xl border-border bg-surface shadow-xs">
      <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2 border-b border-border pb-4">
        <div className="flex flex-wrap items-center gap-2.5">
          <CardTitle className="text-base font-bold text-ink">
            Điểm giao #{index + 1}
          </CardTitle>
          <Badge variant="secondary" className="font-mono text-xs">
            {effectiveBoxes.toLocaleString("vi-VN")} hộp
          </Badge>
          {feeDetail ? (
            <Badge
              variant="outline"
              className="border-emerald-300 bg-emerald-50 font-mono text-xs font-semibold text-emerald-900"
            >
              <Truck className="mr-1 h-3.5 w-3.5" aria-hidden="true" />
              {feeDetail.khoangCachKm.toFixed(1)} km —{" "}
              {formatVnd(feeDetail.phiVanChuyen)}
              {shippingStale ? " (cần tính lại)" : ""}
            </Badge>
          ) : null}
        </div>

        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onOpenAddressBook}
            className="h-8 text-xs font-semibold"
          >
            <BookUser className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Chọn từ sổ địa chỉ</span>
          </Button>
          {totalShipments >= 2 && onRemove ? (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={onRemove}
              className="h-8 text-xs text-muted-foreground hover:bg-red-50 hover:text-red-700"
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Xóa điểm giao</span>
            </Button>
          ) : null}
        </div>
      </CardHeader>

      <CardContent className="space-y-4 pt-5">
        {/* Thông tin người nhận & địa chỉ */}
        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
          <div className="space-y-1">
            <Label htmlFor={`${idPrefix}-name`}>Tên người nhận *</Label>
            <Input
              id={`${idPrefix}-name`}
              maxLength={100}
              value={shipment.tenNguoiNhan}
              onChange={(e) =>
                onChange({ ...shipment, tenNguoiNhan: e.target.value })
              }
              placeholder="Nguyễn Văn A"
            />
          </div>

          <div className="space-y-1">
            <Label htmlFor={`${idPrefix}-phone`}>Số điện thoại *</Label>
            <Input
              id={`${idPrefix}-phone`}
              maxLength={20}
              value={shipment.sdtNguoiNhan}
              onChange={(e) =>
                onChange({ ...shipment, sdtNguoiNhan: e.target.value })
              }
              placeholder="0901234567"
            />
          </div>

          <div className="space-y-1">
            <Label htmlFor={`${idPrefix}-province`}>Tỉnh/Thành phố *</Label>
            <select
              id={`${idPrefix}-province`}
              value={shipment.maTinh}
              onChange={(e) => handleProvinceChange(e.target.value)}
              className="h-10 w-full rounded-xl border border-border bg-surface px-3 text-sm text-ink focus:border-primary focus:outline-none"
            >
              <option value="">-- Chọn tỉnh/thành phố --</option>
              {provinces.map((province) => (
                <option key={province.maTinh} value={province.maTinh}>
                  {province.tenTinh}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1">
            <Label htmlFor={`${idPrefix}-ward`}>Phường/Xã/Đặc khu</Label>
            <select
              id={`${idPrefix}-ward`}
              value={shipment.maPhuongXa}
              disabled={!shipment.maTinh || isLoadingWards}
              onChange={(e) => handleWardChange(e.target.value)}
              className="h-10 w-full rounded-xl border border-border bg-surface px-3 text-sm text-ink focus:border-primary focus:outline-none disabled:opacity-60"
            >
              <option value="">
                {isLoadingWards
                  ? "Đang tải phường/xã..."
                  : shipment.phuongXa && !shipment.maPhuongXa
                    ? shipment.phuongXa
                    : "-- Chọn phường/xã --"}
              </option>
              {wards.map((ward) => (
                <option key={ward.maPhuongXa} value={ward.maPhuongXa}>
                  {ward.tenPhuongXa}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1 sm:col-span-2">
            <Label htmlFor={`${idPrefix}-detail`}>Địa chỉ chi tiết *</Label>
            <Input
              id={`${idPrefix}-detail`}
              maxLength={255}
              value={shipment.diaChiChiTiet}
              onChange={(e) =>
                onChange({ ...shipment, diaChiChiTiet: e.target.value })
              }
              placeholder="Số nhà, đường, tòa nhà, phòng ban nhận hàng..."
            />
          </div>
        </div>

        {/* Vùng tọa độ gọn */}
        <div className="space-y-2.5 rounded-xl border border-border bg-page/60 p-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-semibold text-ink">
              Tọa độ tính phí vận chuyển
            </span>
            <div className="flex flex-wrap items-center gap-1.5">
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={isLocating}
                onClick={handleGeolocate}
                className="h-7 px-2.5 text-xs"
              >
                {isLocating ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Crosshair className="h-3.5 w-3.5" />
                )}
                <span>Định vị</span>
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={!canPreviewMap}
                onClick={() => setShowMap((prev) => !prev)}
                className="h-7 px-2.5 text-xs"
              >
                <MapIcon className="h-3.5 w-3.5" />
                <span>{showMap ? "Ẩn bản đồ" : "Xem bản đồ"}</span>
              </Button>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <Label htmlFor={`${idPrefix}-lat`} className="text-xs">
                Vĩ độ
              </Label>
              <Input
                id={`${idPrefix}-lat`}
                type="number"
                step="0.000001"
                value={Number.isFinite(shipment.viDo) ? shipment.viDo : ""}
                onChange={(e) =>
                  onChange({ ...shipment, viDo: Number(e.target.value) })
                }
                className="h-9 font-mono text-xs"
              />
            </div>
            <div className="space-y-1">
              <Label htmlFor={`${idPrefix}-lng`} className="text-xs">
                Kinh độ
              </Label>
              <Input
                id={`${idPrefix}-lng`}
                type="number"
                step="0.000001"
                value={Number.isFinite(shipment.kinhDo) ? shipment.kinhDo : ""}
                onChange={(e) =>
                  onChange({ ...shipment, kinhDo: Number(e.target.value) })
                }
                className="h-9 font-mono text-xs"
              />
            </div>
          </div>

          {geoError ? <p className="text-xs text-amber-800">{geoError}</p> : null}

          {showMap && canPreviewMap ? (
            <div className="overflow-hidden rounded-xl border border-border">
              <iframe
                title={`Bản đồ điểm giao #${index + 1}`}
                src={buildOpenStreetMapEmbedUrl(shipment.viDo, shipment.kinhDo)}
                className="h-44 w-full border-0"
                loading="lazy"
              />
            </div>
          ) : null}
        </div>

        {/* Phân bổ hộp quà */}
        <div className="space-y-3 rounded-xl border border-border bg-page/40 p-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold text-ink">
              <Package className="h-4 w-4 text-primary" aria-hidden="true" />
              Phân bổ hộp quà cho điểm giao này
            </span>

            {requiresLineAllocation ? (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleFillRemaining}
                className="h-7 px-2.5 text-xs font-semibold"
              >
                Điền toàn bộ phần còn lại
              </Button>
            ) : null}
          </div>

          {requiresLineAllocation ? (
            <div className="space-y-2">
              {cart.items.map((item) => {
                const currentHeld = shipment.phanBo[item.maMucGioHang] ?? 0;
                const remaining = Math.max(
                  0,
                  remainingByCartItem[item.maMucGioHang] ?? 0
                );
                const maxAllowed = currentHeld + remaining;
                const designLabel =
                  item.maThietKe !== null
                    ? item.tenThietKe?.trim() || `Thiết kế #${item.maThietKe}`
                    : null;

                return (
                  <div
                    key={item.maMucGioHang}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-surface px-3 py-2.5"
                  >
                    <div className="min-w-0 flex-1 space-y-0.5">
                      <p className="truncate text-xs font-semibold text-ink">
                        {item.tenHopQua}
                      </p>
                      <div className="flex flex-wrap items-center gap-2 text-[11px] text-muted-foreground">
                        {designLabel ? (
                          <span className="inline-flex items-center gap-1 text-primary">
                            <Palette className="h-3 w-3" />
                            {designLabel}
                          </span>
                        ) : null}
                        <span>
                          Chưa chia:{" "}
                          <strong className="font-mono text-ink">
                            {remaining}
                          </strong>{" "}
                          / {item.soLuong} hộp
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <Input
                        type="number"
                        min={0}
                        max={maxAllowed}
                        value={currentHeld}
                        onChange={(e) =>
                          handleLineAllocationChange(
                            item.maMucGioHang,
                            e.target.value,
                            maxAllowed
                          )
                        }
                        aria-label={`Số hộp ${item.tenHopQua} cho điểm giao ${index + 1}`}
                        className="h-9 w-20 text-center font-mono text-sm font-bold"
                      />
                      <span className="text-xs text-muted-foreground">hộp</span>
                    </div>
                  </div>
                );
              })}

              <div className="flex items-center justify-between pt-1 text-xs">
                <span className="text-muted-foreground">
                  Tổng hộp giao tại điểm #{index + 1}:
                </span>
                <span className="font-mono font-bold text-primary">
                  {effectiveBoxes.toLocaleString("vi-VN")} hộp
                </span>
              </div>
            </div>
          ) : totalShipments <= 1 ? (
            <div className="flex items-center justify-between text-sm">
              <span className="text-muted-foreground">
                Số hộp giao (toàn bộ giỏ hàng):
              </span>
              <span className="font-mono font-bold text-ink">
                {cart.tongSoLuong.toLocaleString("vi-VN")} hộp
              </span>
            </div>
          ) : (
            <div className="flex flex-wrap items-center justify-between gap-3">
              <Label htmlFor={`${idPrefix}-boxes`} className="text-xs">
                Số hộp giao tại điểm này (tối thiểu 1 hộp)
              </Label>
              <div className="flex items-center gap-2">
                <Input
                  id={`${idPrefix}-boxes`}
                  type="number"
                  min={1}
                  max={cart.tongSoLuong}
                  value={shipment.soHopGiao}
                  onChange={(e) => {
                    const nextVal = Math.max(
                      0,
                      Math.floor(Number(e.target.value) || 0)
                    );
                    onChange({ ...shipment, soHopGiao: nextVal });
                  }}
                  className="h-9 w-24 text-center font-mono text-sm font-bold"
                />
                <span className="text-xs text-muted-foreground">hộp</span>
              </div>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
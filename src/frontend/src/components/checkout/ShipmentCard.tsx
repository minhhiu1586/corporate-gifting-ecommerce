"use client";

import { useEffect, useRef, useState } from "react";
import {
  BookUser,
  ChevronDown,
  ChevronUp,
  Minus,
  Package,
  Palette,
  Plus,
  Trash2,
  Truck,
} from "lucide-react";
import {
  InteractiveMapPicker,
  type PickedMapLocation,
} from "@/components/checkout/InteractiveMapPicker";
import { formatVnd } from "@/lib/catalog-utils";
import {
  DEFAULT_COORDINATES,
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

function normalizeVietnamese(text: string): string {
  return text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D")
    .toLowerCase()
    .replace(/^(thanh pho|tp\.?|tinh|phuong|xa|thi tran|quan|huyen|dac khu)\s+/i, "")
    .trim();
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
  const [collapsed, setCollapsed] = useState(false);
  const pendingWardHint = useRef<string | null>(null);

  useEffect(() => {
    if (!pendingWardHint.current || wards.length === 0) return;
    const normalizedHint = normalizeVietnamese(pendingWardHint.current);
    const matchedWard = wards.find((w) => {
      const normalizedName = normalizeVietnamese(w.tenPhuongXa);
      return (
        normalizedName === normalizedHint ||
        normalizedHint.includes(normalizedName) ||
        normalizedName.includes(normalizedHint)
      );
    });
    if (matchedWard) {
      onChange({
        ...shipment,
        maPhuongXa: matchedWard.maPhuongXa,
        phuongXa: matchedWard.tenPhuongXa,
      });
    }
    pendingWardHint.current = null;
  }, [wards, shipment, onChange]);

  const requiresLineAllocation = cart.items.length > 1 && totalShipments > 1;
  const effectiveBoxes = getEffectiveShipmentBoxes(
    shipment,
    cart,
    totalShipments
  );

  const safeLat = isValidLatitude(shipment.viDo)
    ? shipment.viDo
    : DEFAULT_COORDINATES.viDo;
  const safeLng = isValidLongitude(shipment.kinhDo)
    ? shipment.kinhDo
    : DEFAULT_COORDINATES.kinhDo;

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

  const handleMapLocationPicked = (location: PickedMapLocation) => {
    let nextMaTinh = shipment.maTinh;
    let nextTinhThanh = shipment.tinhThanh;
    let nextMaPhuongXa = shipment.maPhuongXa;
    let nextPhuongXa = shipment.phuongXa;

    if (location.tinhGoiY) {
      const normalizedHint = normalizeVietnamese(location.tinhGoiY);
      const matchedProvince = provinces.find((p) => {
        const normalizedName = normalizeVietnamese(p.tenTinh);
        return (
          normalizedName === normalizedHint ||
          normalizedHint.includes(normalizedName) ||
          normalizedName.includes(normalizedHint)
        );
      });
      if (matchedProvince && matchedProvince.maTinh !== shipment.maTinh) {
        nextMaTinh = matchedProvince.maTinh;
        nextTinhThanh = matchedProvince.tenTinh;
        nextMaPhuongXa = "";
        nextPhuongXa = "";
        onProvinceSelected(matchedProvince.maTinh);
      }
    }

    if (location.phuongXaGoiY) {
      if (nextMaTinh === shipment.maTinh && wards.length > 0) {
        const normalizedWard = normalizeVietnamese(location.phuongXaGoiY);
        const matchedWard = wards.find((w) => {
          const normalizedName = normalizeVietnamese(w.tenPhuongXa);
          return (
            normalizedName === normalizedWard ||
            normalizedWard.includes(normalizedName) ||
            normalizedName.includes(normalizedWard)
          );
        });
        if (matchedWard) {
          nextMaPhuongXa = matchedWard.maPhuongXa;
          nextPhuongXa = matchedWard.tenPhuongXa;
        } else {
          pendingWardHint.current = location.phuongXaGoiY;
        }
      } else {
        pendingWardHint.current = location.phuongXaGoiY;
      }
    }

    onChange({
      ...shipment,
      maTinh: nextMaTinh,
      tinhThanh: nextTinhThanh,
      maPhuongXa: nextMaPhuongXa,
      phuongXa: nextPhuongXa,
      diaChiChiTiet: location.diaChiGoiY || shipment.diaChiChiTiet,
      viDo: location.viDo,
      kinhDo: location.kinhDo,
    });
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

  const idPrefix = `shipment-${shipment.clientId}`;
  const summarySubtitle = [
    shipment.tenNguoiNhan.trim(),
    shipment.diaChiChiTiet.trim(),
    shipment.tinhThanh.trim(),
  ]
    .filter(Boolean)
    .join(" · ");

  return (
    <div className="overflow-hidden rounded-[12px] border border-border bg-white shadow-[0_2px_12px_rgba(50,32,43,0.03)]">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border bg-[#faf6f3] px-4 py-3.5 sm:px-5">
        <div className="flex min-w-0 flex-wrap items-center gap-2">
          <h2 className="text-sm font-bold text-ink sm:text-base">
            {totalShipments > 1
              ? `Địa chỉ giao #${index + 1}`
              : "Thông tin nhận hàng"}
          </h2>

          <span className="rounded-[6px] bg-white px-2 py-0.5 font-mono text-xs font-semibold text-ink ring-1 ring-inset ring-border">
            {effectiveBoxes.toLocaleString("vi-VN")} hộp
          </span>

          {feeDetail ? (
            <span className="inline-flex items-center gap-1 rounded-[6px] bg-emerald-50 px-2 py-0.5 font-mono text-xs font-semibold text-emerald-800 ring-1 ring-inset ring-emerald-200">
              <Truck className="h-3.5 w-3.5" aria-hidden="true" />
              {feeDetail.khoangCachKm.toFixed(1)} km ·{" "}
              {formatVnd(feeDetail.phiVanChuyen)}
              {shippingStale ? " (đang cập nhật)" : ""}
            </span>
          ) : null}
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={onOpenAddressBook}
            className="inline-flex h-8 items-center gap-1.5 rounded-[7px] border border-border bg-white px-2.5 text-xs font-semibold text-ink transition hover:border-primary/40 hover:text-primary"
          >
            <BookUser className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
            <span>Sổ địa chỉ</span>
          </button>

          {totalShipments >= 2 && onRemove ? (
            <button
              type="button"
              onClick={onRemove}
              aria-label={`Xóa địa chỉ giao ${index + 1}`}
              className="inline-flex h-8 items-center gap-1 rounded-[7px] px-2 text-xs font-medium text-muted-foreground transition hover:bg-red-50 hover:text-red-700"
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">Xóa</span>
            </button>
          ) : null}

          {totalShipments > 1 ? (
            <button
              type="button"
              onClick={() => setCollapsed((prev) => !prev)}
              aria-label={collapsed ? "Mở rộng" : "Thu gọn"}
              className="inline-flex h-8 w-8 items-center justify-center rounded-[7px] text-muted-foreground transition hover:bg-white hover:text-ink"
            >
              {collapsed ? (
                <ChevronDown className="h-4 w-4" />
              ) : (
                <ChevronUp className="h-4 w-4" />
              )}
            </button>
          ) : null}
        </div>
      </div>

      {collapsed ? (
        <button
          type="button"
          onClick={() => setCollapsed(false)}
          className="flex w-full items-center justify-between px-4 py-3 text-left text-xs text-muted-foreground transition hover:bg-[#fffcfa] sm:px-5"
        >
          <span className="truncate">
            {summarySubtitle || "Chưa nhập địa chỉ nhận hàng — nhấn để điền"}
          </span>
          <span className="ml-3 shrink-0 font-semibold text-primary">
            Chỉnh sửa
          </span>
        </button>
      ) : (
        <div className="space-y-5 p-4 sm:p-5">
          <InteractiveMapPicker
            viDo={safeLat}
            kinhDo={safeLng}
            onPickLocation={handleMapLocationPicked}
          />

          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
            <div className="space-y-1">
              <label
                htmlFor={`${idPrefix}-name`}
                className="block text-xs font-semibold text-ink"
              >
                Người nhận <span className="text-primary">*</span>
              </label>
              <input
                id={`${idPrefix}-name`}
                type="text"
                maxLength={100}
                value={shipment.tenNguoiNhan}
                onChange={(e) =>
                  onChange({ ...shipment, tenNguoiNhan: e.target.value })
                }
                placeholder="Họ và tên người nhận"
                className="h-10 w-full rounded-[8px] border border-border bg-white px-3 text-sm text-ink placeholder:text-muted-foreground/70 focus:border-primary focus:outline-none"
              />
            </div>

            <div className="space-y-1">
              <label
                htmlFor={`${idPrefix}-phone`}
                className="block text-xs font-semibold text-ink"
              >
                Số điện thoại <span className="text-primary">*</span>
              </label>
              <input
                id={`${idPrefix}-phone`}
                type="tel"
                maxLength={20}
                value={shipment.sdtNguoiNhan}
                onChange={(e) =>
                  onChange({ ...shipment, sdtNguoiNhan: e.target.value })
                }
                placeholder="0901 234 567"
                className="h-10 w-full rounded-[8px] border border-border bg-white px-3 text-sm text-ink placeholder:text-muted-foreground/70 focus:border-primary focus:outline-none"
              />
            </div>

            {cart.items.some(item => item.maThietKe != null) && (
              <label className="space-y-1 sm:col-span-2">
                <span className="block text-xs font-semibold text-ink">Email nhận thiệp (không bắt buộc)</span>
                <input id={idPrefix + "-email"} type="email" maxLength={254} autoComplete="off"
                  className="h-10 w-full rounded-lg border border-border px-3 text-sm focus:border-primary"
                  value={shipment.emailNhanThiep ?? ""}
                  onChange={e => onChange({ ...shipment, emailNhanThiep: e.target.value })} />
                <span className="block text-xs text-muted-foreground">Sau khi thanh toán, người nhận sẽ nhận liên kết nếu quà có thiệp lời chúc.</span>
              </label>
            )}

            <div className="space-y-1">
              <label
                htmlFor={`${idPrefix}-province`}
                className="block text-xs font-semibold text-ink"
              >
                Tỉnh / Thành phố <span className="text-primary">*</span>
              </label>
              <select
                id={`${idPrefix}-province`}
                value={shipment.maTinh}
                onChange={(e) => handleProvinceChange(e.target.value)}
                className="h-10 w-full rounded-[8px] border border-border bg-white px-3 text-sm text-ink focus:border-primary focus:outline-none"
              >
                <option value="">Chọn tỉnh / thành phố</option>
                {provinces.map((province) => (
                  <option key={province.maTinh} value={province.maTinh}>
                    {province.tenTinh}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1">
              <label
                htmlFor={`${idPrefix}-ward`}
                className="block text-xs font-semibold text-ink"
              >
                Phường / Xã <span className="text-primary">*</span>
              </label>
              <select
                id={`${idPrefix}-ward`}
                value={shipment.maPhuongXa}
                disabled={!shipment.maTinh || isLoadingWards}
                onChange={(e) => handleWardChange(e.target.value)}
                className="h-10 w-full rounded-[8px] border border-border bg-white px-3 text-sm text-ink focus:border-primary focus:outline-none disabled:bg-[#faf6f3] disabled:opacity-60"
              >
                <option value="">
                  {isLoadingWards
                    ? "Đang tải..."
                    : shipment.phuongXa && !shipment.maPhuongXa
                      ? shipment.phuongXa
                      : "Chọn phường / xã"}
                </option>
                {wards.map((ward) => (
                  <option key={ward.maPhuongXa} value={ward.maPhuongXa}>
                    {ward.tenPhuongXa}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1 sm:col-span-2">
              <label
                htmlFor={`${idPrefix}-detail`}
                className="block text-xs font-semibold text-ink"
              >
                Địa chỉ cụ thể <span className="text-primary">*</span>
              </label>
              <input
                id={`${idPrefix}-detail`}
                type="text"
                maxLength={255}
                value={shipment.diaChiChiTiet}
                onChange={(e) =>
                  onChange({ ...shipment, diaChiChiTiet: e.target.value })
                }
                placeholder="Số nhà, tên đường, tòa nhà..."
                className="h-10 w-full rounded-[8px] border border-border bg-white px-3 text-sm text-ink placeholder:text-muted-foreground/70 focus:border-primary focus:outline-none"
              />
            </div>
          </div>

          {totalShipments > 1 ? (
            <div className="space-y-3 border-t border-border pt-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-ink">
                  <Package
                    className="h-3.5 w-3.5 text-primary"
                    aria-hidden="true"
                  />
                  Số hộp giao đến địa chỉ này
                </span>

                {requiresLineAllocation ? (
                  <button
                    type="button"
                    onClick={handleFillRemaining}
                    className="text-xs font-semibold text-primary hover:underline"
                  >
                    Điền phần còn lại
                  </button>
                ) : (
                  <div className="inline-flex items-center overflow-hidden rounded-[8px] border border-border bg-white">
                    <button
                      type="button"
                      disabled={shipment.soHopGiao <= 1}
                      onClick={() =>
                        onChange({
                          ...shipment,
                          soHopGiao: Math.max(1, shipment.soHopGiao - 1),
                        })
                      }
                      aria-label="Giảm số hộp giao"
                      className="flex h-8 w-8 items-center justify-center text-ink transition hover:bg-[#faf6f3] disabled:opacity-35"
                    >
                      <Minus className="h-3.5 w-3.5" />
                    </button>
                    <input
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
                      className="h-8 w-12 border-x border-border bg-white text-center font-mono text-sm font-semibold text-ink focus:outline-none"
                    />
                    <button
                      type="button"
                      disabled={shipment.soHopGiao >= cart.tongSoLuong}
                      onClick={() =>
                        onChange({
                          ...shipment,
                          soHopGiao: Math.min(
                            cart.tongSoLuong,
                            shipment.soHopGiao + 1
                          ),
                        })
                      }
                      aria-label="Tăng số hộp giao"
                      className="flex h-8 w-8 items-center justify-center text-ink transition hover:bg-[#faf6f3] disabled:opacity-35"
                    >
                      <Plus className="h-3.5 w-3.5" />
                    </button>
                  </div>
                )}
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
                        ? item.tenThietKe?.trim() || `Thiệp #${item.maThietKe}`
                        : null;

                    return (
                      <div
                        key={item.maMucGioHang}
                        className="flex items-center justify-between gap-3 rounded-[8px] border border-border bg-[#faf6f3]/60 px-3 py-2"
                      >
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-xs font-semibold text-ink">
                            {item.tenHopQua}
                          </p>
                          <div className="mt-0.5 flex flex-wrap items-center gap-2 text-[11px] text-muted-foreground">
                            {designLabel ? (
                              <span className="inline-flex items-center gap-1 text-primary">
                                <Palette className="h-3 w-3" />
                                {designLabel}
                              </span>
                            ) : null}
                            <span>
                              Còn lại:{" "}
                              <strong className="font-mono text-ink">
                                {remaining}
                              </strong>
                              /{item.soLuong}
                            </span>
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5">
                          <input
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
                            aria-label={`Số hộp ${item.tenHopQua} cho địa chỉ ${index + 1}`}
                            className="h-8 w-16 rounded-[6px] border border-border bg-white text-center font-mono text-sm font-semibold text-ink focus:border-primary focus:outline-none"
                          />
                          <span className="text-xs text-muted-foreground">
                            hộp
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : null}
            </div>
          ) : null}
        </div>
      )}
    </div>
  );
}

"use client";

import { useEffect, useState, type FormEvent } from "react";
import {
  AlertCircle,
  Check,
  Crosshair,
  Loader2,
  MapPin,
  Pencil,
  Plus,
  Star,
  Trash2,
  X,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ApiClientError, getFriendlyErrorMessage } from "@/lib/api-client";
import {
  buildOpenStreetMapEmbedUrl,
  DEFAULT_COORDINATES,
  getProvinceCoordinates,
  isValidLatitude,
  isValidLongitude,
} from "@/lib/checkout-utils";
import {
  createAddress,
  deleteAddress,
  getWardsByProvince,
  setDefaultAddress,
  updateAddress,
} from "@/services/address-service";
import type {
  AddressRequest,
  AddressResponse,
  ProvinceResponse,
  WardResponse,
} from "@/types/address";

interface AddressBookModalProps {
  open: boolean;
  onClose: () => void;
  provinces: ProvinceResponse[];
  addresses: AddressResponse[];
  onAddressesChange: (next: AddressResponse[]) => void;
  onPickAddress?: (address: AddressResponse) => void;
}

interface AddressFormState {
  tenDiaChi: string;
  tenNguoiNhan: string;
  sdtNguoiNhan: string;
  maTinh: string;
  maPhuongXa: string;
  diaChiChiTiet: string;
  viDo: string;
  kinhDo: string;
}

function createInitialForm(): AddressFormState {
  return {
    tenDiaChi: "",
    tenNguoiNhan: "",
    sdtNguoiNhan: "",
    maTinh: "",
    maPhuongXa: "",
    diaChiChiTiet: "",
    viDo: String(DEFAULT_COORDINATES.viDo),
    kinhDo: String(DEFAULT_COORDINATES.kinhDo),
  };
}

function sortAddresses(list: AddressResponse[]): AddressResponse[] {
  return [...list].sort((a, b) => {
    if (a.macDinh !== b.macDinh) {
      return a.macDinh ? -1 : 1;
    }
    return b.maDiaChi - a.maDiaChi;
  });
}

export function AddressBookModal({
  open,
  onClose,
  provinces,
  addresses,
  onAddressesChange,
  onPickAddress,
}: AddressBookModalProps) {
  const [mode, setMode] = useState<"list" | "form">("list");
  const [editingId, setEditingId] = useState<number | null>(null);
  const [form, setForm] = useState<AddressFormState>(createInitialForm);
  const [wards, setWards] = useState<WardResponse[]>([]);
  const [isLoadingWards, setIsLoadingWards] = useState<boolean>(false);

  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [listError, setListError] = useState<string | null>(null);
  const [geoError, setGeoError] = useState<string | null>(null);

  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [isLocating, setIsLocating] = useState<boolean>(false);
  const [busyAddressId, setBusyAddressId] = useState<number | null>(null);

  useEffect(() => {
    if (!open) {
      return;
    }
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onClose();
      }
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [open, onClose]);

  const [wasOpen, setWasOpen] = useState(open);
  if (wasOpen !== open) {
    setWasOpen(open);
    if (!open) {
      setMode("list");
      setEditingId(null);
      setFieldErrors({});
      setFormError(null);
      setListError(null);
      setGeoError(null);
    }
  }


  const loadWardsForProvince = async (maTinh: string) => {
    if (!maTinh) {
      setWards([]);
      return;
    }
    setIsLoadingWards(true);
    try {
      const data = await getWardsByProvince(maTinh);
      setWards(data);
    } catch {
      setWards([]);
    } finally {
      setIsLoadingWards(false);
    }
  };

  const openCreateForm = () => {
    setEditingId(null);
    setForm(createInitialForm());
    setWards([]);
    setFieldErrors({});
    setFormError(null);
    setGeoError(null);
    setMode("form");
  };

  const openEditForm = (address: AddressResponse) => {
    setEditingId(address.maDiaChi);
    setForm({
      tenDiaChi: address.tenDiaChi ?? "",
      tenNguoiNhan: address.tenNguoiNhan,
      sdtNguoiNhan: address.sdtNguoiNhan,
      maTinh: address.maTinh,
      maPhuongXa: address.maPhuongXa,
      diaChiChiTiet: address.diaChiChiTiet,
      viDo: String(address.viDo),
      kinhDo: String(address.kinhDo),
    });
    setFieldErrors({});
    setFormError(null);
    setGeoError(null);
    setMode("form");
    void loadWardsForProvince(address.maTinh);
  };

  const handleProvinceChange = (nextMaTinh: string) => {
    const coords = getProvinceCoordinates(nextMaTinh);
    setForm((prev) => {
      const currentLat = Number(prev.viDo);
      const currentLng = Number(prev.kinhDo);
      const shouldAutoFillCoords =
        editingId === null ||
        prev.viDo.trim().length === 0 ||
        prev.kinhDo.trim().length === 0 ||
        !isValidLatitude(currentLat) ||
        !isValidLongitude(currentLng);

      return {
        ...prev,
        maTinh: nextMaTinh,
        maPhuongXa: "",
        viDo: shouldAutoFillCoords ? String(coords.viDo) : prev.viDo,
        kinhDo: shouldAutoFillCoords ? String(coords.kinhDo) : prev.kinhDo,
      };
    });
    setFieldErrors((prev) => {
      const next = { ...prev };
      delete next.maTinh;
      delete next.maPhuongXa;
      return next;
    });
    void loadWardsForProvince(nextMaTinh);
  };

  const handleGeolocate = () => {
    setGeoError(null);
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      setGeoError("Trình duyệt không hỗ trợ lấy vị trí hiện tại.");
      return;
    }

    setIsLocating(true);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setForm((prev) => ({
          ...prev,
          viDo: position.coords.latitude.toFixed(6),
          kinhDo: position.coords.longitude.toFixed(6),
        }));
        setIsLocating(false);
      },
      () => {
        setGeoError(
          "Không thể lấy vị trí hiện tại. Vui lòng cấp quyền định vị hoặc nhập tọa độ thủ công."
        );
        setIsLocating(false);
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  const validateClientForm = (): AddressRequest | null => {
    const errors: Record<string, string> = {};
    const tenDiaChi = form.tenDiaChi.trim();
    const tenNguoiNhan = form.tenNguoiNhan.trim();
    const sdtNguoiNhan = form.sdtNguoiNhan.trim();
    const diaChiChiTiet = form.diaChiChiTiet.trim();
    const viDo = Number(form.viDo);
    const kinhDo = Number(form.kinhDo);

    if (tenDiaChi.length > 40) {
      errors.tenDiaChi = "Nhãn địa chỉ tối đa 40 ký tự.";
    }
    if (tenNguoiNhan.length < 2 || tenNguoiNhan.length > 100) {
      errors.tenNguoiNhan = "Tên người nhận phải từ 2 đến 100 ký tự.";
    }
    if (sdtNguoiNhan.length < 8 || sdtNguoiNhan.length > 20) {
      errors.sdtNguoiNhan = "Số điện thoại người nhận không hợp lệ.";
    }
    if (!form.maTinh) {
      errors.maTinh = "Vui lòng chọn tỉnh/thành phố.";
    }
    if (!form.maPhuongXa) {
      errors.maPhuongXa = "Vui lòng chọn phường/xã/đặc khu.";
    }
    if (diaChiChiTiet.length < 2 || diaChiChiTiet.length > 255) {
      errors.diaChiChiTiet = "Địa chỉ chi tiết phải từ 2 đến 255 ký tự.";
    }
    if (!isValidLatitude(viDo)) {
      errors.viDo = "Vĩ độ phải nằm trong khoảng -90 đến 90.";
    }
    if (!isValidLongitude(kinhDo)) {
      errors.kinhDo = "Kinh độ phải nằm trong khoảng -180 đến 180.";
    }

    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) {
      return null;
    }

    return {
      tenDiaChi: tenDiaChi.length > 0 ? tenDiaChi : null,
      tenNguoiNhan,
      sdtNguoiNhan,
      diaChiChiTiet,
      maTinh: form.maTinh,
      maPhuongXa: form.maPhuongXa,
      viDo,
      kinhDo,
    };
  };

  const handleSubmitForm = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFormError(null);
    const payload = validateClientForm();
    if (!payload) {
      return;
    }

    setIsSubmitting(true);
    try {
      if (editingId !== null) {
        const updated = await updateAddress(editingId, payload);
        const nextList = sortAddresses(
          addresses.map((item) =>
            item.maDiaChi === updated.maDiaChi ? updated : item
          )
        );
        onAddressesChange(nextList);
      } else {
        const created = await createAddress(payload);
        const nextList = sortAddresses([
          ...addresses.map((item) =>
            created.macDinh ? { ...item, macDinh: false } : item
          ),
          created,
        ]);
        onAddressesChange(nextList);
      }
      setMode("list");
      setEditingId(null);
    } catch (error: unknown) {
      if (error instanceof ApiClientError) {
        if (error.status === 400 && error.fields) {
          setFieldErrors(error.fields);
        }
        if (error.status === 409) {
          setFormError(
            error.message ||
              "Bạn đã đạt giới hạn số lượng địa chỉ trong sổ địa chỉ. Vui lòng xóa bớt địa chỉ cũ."
          );
        } else {
          setFormError(error.message);
        }
      } else {
        setFormError(getFriendlyErrorMessage(error));
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSetDefault = async (addressId: number) => {
    setBusyAddressId(addressId);
    setListError(null);
    try {
      const updated = await setDefaultAddress(addressId);
      const nextList = sortAddresses(
        addresses.map((item) =>
          item.maDiaChi === updated.maDiaChi
            ? updated
            : { ...item, macDinh: false }
        )
      );
      onAddressesChange(nextList);
    } catch (error: unknown) {
      setListError(getFriendlyErrorMessage(error));
    } finally {
      setBusyAddressId(null);
    }
  };

  const handleDelete = async (addressId: number) => {
    setBusyAddressId(addressId);
    setListError(null);
    try {
      await deleteAddress(addressId);
      const nextList = addresses.filter((item) => item.maDiaChi !== addressId);
      onAddressesChange(nextList);
    } catch (error: unknown) {
      setListError(getFriendlyErrorMessage(error));
    } finally {
      setBusyAddressId(null);
    }
  };

  if (!open) {
    return null;
  }

  const parsedLat = Number(form.viDo);
  const parsedLng = Number(form.kinhDo);
  const canShowMap = isValidLatitude(parsedLat) && isValidLongitude(parsedLng);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="address-book-modal-title"
    >
      <div
        className="fixed inset-0 bg-black/50 backdrop-blur-[1px]"
        onClick={onClose}
      />
      <div className="relative z-10 flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-border bg-surface shadow-xl">
        <div className="flex items-center justify-between border-b border-border px-5 py-4">
          <div className="flex items-center gap-2">
            <MapPin className="h-5 w-5 text-primary" aria-hidden="true" />
            <h2
              id="address-book-modal-title"
              className="text-lg font-bold text-ink"
            >
              {mode === "list"
                ? "Sổ địa chỉ giao hàng"
                : editingId !== null
                  ? "Chỉnh sửa địa chỉ"
                  : "Thêm địa chỉ mới"}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng sổ địa chỉ"
            className="rounded-lg p-1.5 text-muted-foreground transition hover:bg-page hover:text-ink"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5">
          {mode === "list" ? (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-sm text-muted-foreground">
                  Hiện có {addresses.length} địa chỉ đã lưu.
                </p>
                <Button
                  type="button"
                  size="sm"
                  onClick={openCreateForm}
                  className="bg-primary font-semibold text-white hover:opacity-95"
                >
                  <Plus className="h-4 w-4" aria-hidden="true" />
                  <span>Thêm địa chỉ mới</span>
                </Button>
              </div>

              {listError ? (
                <div
                  role="alert"
                  className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-800"
                >
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{listError}</span>
                </div>
              ) : null}

              {addresses.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-border bg-page/60 px-6 py-10 text-center">
                  <p className="text-sm font-semibold text-ink">
                    Bạn chưa lưu địa chỉ giao hàng nào
                  </p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    Thêm địa chỉ để tái sử dụng nhanh cho các lần đặt quà sau.
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  {addresses.map((address) => {
                    const isBusy = busyAddressId === address.maDiaChi;
                    return (
                      <div
                        key={address.maDiaChi}
                        className="rounded-xl border border-border bg-page/50 p-4"
                      >
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <div className="space-y-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="text-sm font-bold text-ink">
                                {address.tenNguoiNhan}
                              </span>
                              <span className="font-mono text-xs text-muted-foreground">
                                {address.sdtNguoiNhan}
                              </span>
                              {address.tenDiaChi ? (
                                <Badge variant="secondary" className="text-xs">
                                  {address.tenDiaChi}
                                </Badge>
                              ) : null}
                              {address.macDinh ? (
                                <Badge className="bg-primary text-xs text-white">
                                  Mặc định
                                </Badge>
                              ) : null}
                            </div>
                            <p className="text-xs text-ink">
                              {address.diaChiChiTiet}, {address.tenPhuongXa},{" "}
                              {address.tenTinh}
                            </p>
                            <p className="font-mono text-[11px] text-muted-foreground">
                              Tọa độ: {address.viDo.toFixed(5)},{" "}
                              {address.kinhDo.toFixed(5)}
                            </p>
                          </div>

                          {onPickAddress ? (
                            <Button
                              type="button"
                              size="sm"
                              disabled={isBusy}
                              onClick={() => {
                                onPickAddress(address);
                                onClose();
                              }}
                              className="bg-primary text-xs font-semibold text-white hover:opacity-95"
                            >
                              <Check className="h-3.5 w-3.5" />
                              <span>Chọn giao tới đây</span>
                            </Button>
                          ) : null}
                        </div>

                        <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-border/70 pt-2.5">
                          {!address.macDinh ? (
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              disabled={isBusy}
                              onClick={() =>
                                void handleSetDefault(address.maDiaChi)
                              }
                              className="h-8 text-xs"
                            >
                              <Star className="h-3.5 w-3.5" />
                              <span>Đặt mặc định</span>
                            </Button>
                          ) : null}
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            disabled={isBusy}
                            onClick={() => openEditForm(address)}
                            className="h-8 text-xs"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                            <span>Sửa</span>
                          </Button>
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            disabled={isBusy}
                            onClick={() => void handleDelete(address.maDiaChi)}
                            className="h-8 text-xs text-muted-foreground hover:bg-red-50 hover:text-red-700"
                          >
                            {isBusy ? (
                              <Loader2 className="h-3.5 w-3.5 animate-spin" />
                            ) : (
                              <Trash2 className="h-3.5 w-3.5" />
                            )}
                            <span>Xóa</span>
                          </Button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          ) : (
            <form onSubmit={(e) => void handleSubmitForm(e)} className="space-y-4">
              {formError ? (
                <div
                  role="alert"
                  className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-800"
                >
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{formError}</span>
                </div>
              ) : null}

              <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                <div className="space-y-1 sm:col-span-2">
                  <Label htmlFor="addr-label">Nhãn địa chỉ (tùy chọn)</Label>
                  <Input
                    id="addr-label"
                    maxLength={40}
                    value={form.tenDiaChi}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, tenDiaChi: e.target.value }))
                    }
                    placeholder="Ví dụ: Văn phòng Q1, Kho Bình Dương..."
                  />
                  {fieldErrors.tenDiaChi ? (
                    <p className="text-xs text-red-600">{fieldErrors.tenDiaChi}</p>
                  ) : null}
                </div>

                <div className="space-y-1">
                  <Label htmlFor="addr-name">Tên người nhận *</Label>
                  <Input
                    id="addr-name"
                    maxLength={100}
                    value={form.tenNguoiNhan}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        tenNguoiNhan: e.target.value,
                      }))
                    }
                    placeholder="Nguyễn Văn A"
                  />
                  {fieldErrors.tenNguoiNhan ? (
                    <p className="text-xs text-red-600">
                      {fieldErrors.tenNguoiNhan}
                    </p>
                  ) : null}
                </div>

                <div className="space-y-1">
                  <Label htmlFor="addr-phone">Số điện thoại *</Label>
                  <Input
                    id="addr-phone"
                    maxLength={20}
                    value={form.sdtNguoiNhan}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        sdtNguoiNhan: e.target.value,
                      }))
                    }
                    placeholder="0901234567"
                  />
                  {fieldErrors.sdtNguoiNhan ? (
                    <p className="text-xs text-red-600">
                      {fieldErrors.sdtNguoiNhan}
                    </p>
                  ) : null}
                </div>

                <div className="space-y-1">
                  <Label htmlFor="addr-province">Tỉnh/Thành phố *</Label>
                  <select
                    id="addr-province"
                    value={form.maTinh}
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
                  {fieldErrors.maTinh ? (
                    <p className="text-xs text-red-600">{fieldErrors.maTinh}</p>
                  ) : null}
                </div>

                <div className="space-y-1">
                  <Label htmlFor="addr-ward">Phường/Xã/Đặc khu *</Label>
                  <select
                    id="addr-ward"
                    value={form.maPhuongXa}
                    disabled={!form.maTinh || isLoadingWards}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        maPhuongXa: e.target.value,
                      }))
                    }
                    className="h-10 w-full rounded-xl border border-border bg-surface px-3 text-sm text-ink focus:border-primary focus:outline-none disabled:opacity-60"
                  >
                    <option value="">
                      {isLoadingWards
                        ? "Đang tải phường/xã..."
                        : "-- Chọn phường/xã --"}
                    </option>
                    {wards.map((ward) => (
                      <option key={ward.maPhuongXa} value={ward.maPhuongXa}>
                        {ward.tenPhuongXa}
                      </option>
                    ))}
                  </select>
                  {fieldErrors.maPhuongXa ? (
                    <p className="text-xs text-red-600">
                      {fieldErrors.maPhuongXa}
                    </p>
                  ) : null}
                </div>

                <div className="space-y-1 sm:col-span-2">
                  <Label htmlFor="addr-detail">Địa chỉ chi tiết *</Label>
                  <Input
                    id="addr-detail"
                    maxLength={255}
                    value={form.diaChiChiTiet}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        diaChiChiTiet: e.target.value,
                      }))
                    }
                    placeholder="Số nhà, tên đường, tòa nhà, tầng..."
                  />
                  {fieldErrors.diaChiChiTiet ? (
                    <p className="text-xs text-red-600">
                      {fieldErrors.diaChiChiTiet}
                    </p>
                  ) : null}
                </div>
              </div>

              <div className="space-y-3 rounded-xl border border-border bg-page/60 p-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-ink">
                    Tọa độ giao hàng (tính phí Haversine)
                  </span>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={isLocating}
                    onClick={handleGeolocate}
                    className="h-8 text-xs"
                  >
                    {isLocating ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Crosshair className="h-3.5 w-3.5" />
                    )}
                    <span>Lấy vị trí hiện tại</span>
                  </Button>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <Label htmlFor="addr-lat" className="text-xs">
                      Vĩ độ (-90..90)
                    </Label>
                    <Input
                      id="addr-lat"
                      type="number"
                      step="0.000001"
                      value={form.viDo}
                      onChange={(e) =>
                        setForm((prev) => ({ ...prev, viDo: e.target.value }))
                      }
                      className="font-mono text-xs"
                    />
                    {fieldErrors.viDo ? (
                      <p className="text-xs text-red-600">{fieldErrors.viDo}</p>
                    ) : null}
                  </div>
                  <div className="space-y-1">
                    <Label htmlFor="addr-lng" className="text-xs">
                      Kinh độ (-180..180)
                    </Label>
                    <Input
                      id="addr-lng"
                      type="number"
                      step="0.000001"
                      value={form.kinhDo}
                      onChange={(e) =>
                        setForm((prev) => ({ ...prev, kinhDo: e.target.value }))
                      }
                      className="font-mono text-xs"
                    />
                    {fieldErrors.kinhDo ? (
                      <p className="text-xs text-red-600">
                        {fieldErrors.kinhDo}
                      </p>
                    ) : null}
                  </div>
                </div>

                {geoError ? (
                  <p className="text-xs text-amber-800">{geoError}</p>
                ) : null}

                {canShowMap ? (
                  <div className="overflow-hidden rounded-xl border border-border">
                    <iframe
                      title="Xem trước vị trí giao hàng"
                      src={buildOpenStreetMapEmbedUrl(parsedLat, parsedLng)}
                      className="h-36 w-full border-0"
                      loading="lazy"
                    />
                  </div>
                ) : null}
              </div>

              <div className="flex flex-wrap items-center justify-end gap-2 pt-2">
                <Button
                  type="button"
                  variant="outline"
                  disabled={isSubmitting}
                  onClick={() => setMode("list")}
                >
                  Quay lại danh sách
                </Button>
                <Button
                  type="submit"
                  disabled={isSubmitting}
                  className="bg-primary font-semibold text-white hover:opacity-95"
                >
                  {isSubmitting ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : null}
                  <span>
                    {editingId !== null ? "Lưu thay đổi" : "Lưu địa chỉ"}
                  </span>
                </Button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
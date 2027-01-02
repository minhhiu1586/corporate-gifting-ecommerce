"use client";

import { Activity } from "@/components/store/Activity";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { StoreLink as Link } from "@/components/layout/StoreLink";
import {
  AlertCircle,
  AlertTriangle,
  ArrowLeft,
  BookUser,
  Download,
  FileSpreadsheet,
  Gift,
  LogIn,
  Plus,
  RefreshCw,
  ShoppingBag,
  Upload,
} from "lucide-react";
import { AddressBookModal } from "@/components/checkout/AddressBookModal";
import { CheckoutDraftBanner } from "@/components/checkout/CheckoutDraftBanner";
import { CheckoutSummaryPanel } from "@/components/checkout/CheckoutSummaryPanel";
import { ShipmentCard } from "@/components/checkout/ShipmentCard";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { useAuth } from "@/contexts/AuthContext";
import { ApiClientError, getFriendlyErrorMessage } from "@/lib/api-client";
import {
  clearPendingVoucher,
  dispatchCartUpdated,
  getPendingVoucher,
  savePendingVoucher,
} from "@/lib/cart-events";
import {
  buildCheckoutCsvTemplate,
  matchWardByName,
  parseCheckoutCsv,
} from "@/lib/checkout-csv";
import {
  buildDraftDataFromState,
  buildOrderShipmentsFromState,
  buildQuoteItems,
  computeAllocationSummary,
  createEmptyShipment,
  createShipmentFromAddress,
  formatIsoDateTimeVi,
  getEffectiveShipmentBoxes,
  getStoredUtmSource,
  isValidLatitude,
  isValidLongitude,
  isValidVietnameseTaxCode,
  mapDraftShipmentToForm,
  type CheckoutShipmentForm,
} from "@/lib/checkout-utils";
import { cn } from "@/lib/utils";
import { formatVnd } from "@/lib/catalog-utils";
import {
  getAddresses,
  getProvinces,
  getWardsByProvince,
} from "@/services/address-service";
import {
  getAvailableVouchers,
  getCart,
  validateVoucher,
} from "@/services/cart-service";
import {
  createOrder,
  discardCheckoutDraft,
  getCheckoutDraft,
  quoteShipping,
  saveCheckoutDraft,
} from "@/services/order-service";
import type {
  AddressResponse,
  ProvinceResponse,
  WardResponse,
} from "@/types/address";
import type {
  AvailableVoucherResponse,
  CartResponse,
  VoucherValidateResponse,
} from "@/types/cart";
import type { DraftResponse, ShippingQuoteResponse } from "@/types/order";

export function CheckoutWorkspace() {
  const router = useRouter();
  const { user, isAuthenticated, isLoading: isAuthLoading } = useAuth();

  const [cart, setCart] = useState<CartResponse | null>(null);
  const [provinces, setProvinces] = useState<ProvinceResponse[]>([]);
  const [addresses, setAddresses] = useState<AddressResponse[]>([]);
  const [wardsCache, setWardsCache] = useState<Record<string, WardResponse[]>>(
    {}
  );
  const [loadingWardProvinces, setLoadingWardProvinces] = useState<
    Record<string, boolean>
  >({});

  const [shipments, setShipments] = useState<CheckoutShipmentForm[]>([]);
  const [isInitializing, setIsInitializing] = useState<boolean>(false);
  const [initError, setInitError] = useState<string | null>(null);

  const [draft, setDraft] = useState<DraftResponse | null>(null);
  const [showDraftBanner, setShowDraftBanner] = useState<boolean>(false);
  const [draftVersion, setDraftVersion] = useState<string | null>(null);
  const [draftSavedText, setDraftSavedText] = useState<string | null>(null);
  const [draftConflictMessage, setDraftConflictMessage] = useState<
    string | null
  >(null);
  const [isSavingDraft, setIsSavingDraft] = useState<boolean>(false);
  const [isDiscardingDraft, setIsDiscardingDraft] = useState<boolean>(false);

  const [voucherCodeInput, setVoucherCodeInput] = useState<string>("");
  const [appliedVoucherCode, setAppliedVoucherCode] = useState<string | null>(
    null
  );
  const [voucherResult, setVoucherResult] =
    useState<VoucherValidateResponse | null>(null);
  const [voucherError, setVoucherError] = useState<string | null>(null);
  const [isValidatingVoucher, setIsValidatingVoucher] =
    useState<boolean>(false);
  const [availableVouchers, setAvailableVouchers] = useState<
    AvailableVoucherResponse[]
  >([]);

  const [invoiceEmail, setInvoiceEmail] = useState<string | null>(null);
  const emailHoaDon = invoiceEmail ?? user?.email ?? "";
  const [xuatHoaDonVat, setXuatHoaDonVat] = useState<boolean>(false);
  const [tenCongTyVat, setTenCongTyVat] = useState<string>("");
  const [maSoThueVat, setMaSoThueVat] = useState<string>("");

  const [shippingQuote, setShippingQuote] =
    useState<ShippingQuoteResponse | null>(null);
  const [quotedSignature, setQuotedSignature] = useState("");
  const [isQuotingShipping, setIsQuotingShipping] = useState<boolean>(false);
  const [shippingError, setShippingError] = useState<string | null>(null);

  const [isSubmittingOrder, setIsSubmittingOrder] = useState<boolean>(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [totalChangedBanner, setTotalChangedBanner] = useState<string | null>(
    null
  );

  const [addressModalOpen, setAddressModalOpen] = useState<boolean>(false);
  const [addressTargetShipmentId, setAddressTargetShipmentId] = useState<
    string | null
  >(null);
  const [isImportingCsv, setIsImportingCsv] = useState<boolean>(false);
  const [csvFeedback, setCsvFeedback] = useState<{
    variant: "success" | "error";
    message: string;
  } | null>(null);

  const shipmentCounterRef = useRef<number>(1);
  const quoteRequestIdRef = useRef<number>(0);
  const csvInputRef = useRef<HTMLInputElement | null>(null);

  const fetchedWardProvincesRef = useRef<Set<string>>(new Set());

  const nextShipmentId = () => {
    shipmentCounterRef.current += 1;
    return `s-${shipmentCounterRef.current}`;
  };

  const ensureWardsLoaded = useCallback(async (maTinh: string) => {
    const normalized = maTinh.trim();
    if (!normalized || fetchedWardProvincesRef.current.has(normalized)) {
      return;
    }

    fetchedWardProvincesRef.current.add(normalized);
    setLoadingWardProvinces((prev) => ({ ...prev, [normalized]: true }));
    try {
      const list = await getWardsByProvince(normalized);
      setWardsCache((prev) => ({ ...prev, [normalized]: list }));
    } catch {
      fetchedWardProvincesRef.current.delete(normalized);
    } finally {
      setLoadingWardProvinces((prev) => ({ ...prev, [normalized]: false }));
    }
  }, []);

  const runValidateVoucher = useCallback(
    async (rawCode: string, syncStorage = true) => {
      const normalized = rawCode.trim().toUpperCase().slice(0, 30);
      setVoucherCodeInput(normalized);
      if (normalized.length === 0) {
        setVoucherError("Vui lòng nhập mã giảm giá.");
        return;
      }

      setIsValidatingVoucher(true);
      setVoucherError(null);
      try {
        const res = await validateVoucher({ maCode: normalized });
        if (res.hopLe) {
          setAppliedVoucherCode(normalized);
          setVoucherResult(res);
          setVoucherError(null);
          if (syncStorage) savePendingVoucher(normalized);
        } else {
          setAppliedVoucherCode(null);
          setVoucherResult(null);
          if (syncStorage) clearPendingVoucher();
          setVoucherError(res.thongBao || "Mã giảm giá không hợp lệ.");
        }
      } catch (error: unknown) {
        setAppliedVoucherCode(null);
        setVoucherResult(null);
        if (syncStorage) clearPendingVoucher();
        if (error instanceof ApiClientError && error.fields?.maCode) {
          setVoucherError(error.fields.maCode);
        } else {
          setVoucherError(getFriendlyErrorMessage(error));
        }
      } finally {
        setIsValidatingVoucher(false);
      }
    },
    []
  );

  const initializeCheckout = useCallback(async () => {
    setIsInitializing(true);
    setInitError(null);
    setDraftConflictMessage(null);
    try {
      const [cartData, provinceList, addressList, draftData, voucherList] =
        await Promise.all([
          getCart(),
          getProvinces(),
          getAddresses(),
          getCheckoutDraft(),
          getAvailableVouchers().catch(() => [] as AvailableVoucherResponse[]),
        ]);

      setCart(cartData);
      setProvinces(provinceList);
      setAddresses(addressList);
      setDraft(draftData);
      setAvailableVouchers(voucherList);
      setDraftVersion(draftData.phienBan ?? null);
      setShowDraftBanner(Boolean(draftData.coBanNhap));

      if (cartData.items.length > 0) {
        const defaultAddress = addressList.find((item) => item.macDinh) ?? null;
        if (!draftData.coBanNhap && defaultAddress) {
          const prefilled = createShipmentFromAddress(
            nextShipmentId(),
            defaultAddress,
            cartData.tongSoLuong
          );
          setShipments([prefilled]);
          void ensureWardsLoaded(defaultAddress.maTinh);
        } else {
          setShipments([
            createEmptyShipment(nextShipmentId(), cartData.tongSoLuong),
          ]);
        }

        const pendingCode = getPendingVoucher();
        if (pendingCode) {
          void runValidateVoucher(pendingCode, true);
        }
      }
    } catch (error: unknown) {
      setInitError(getFriendlyErrorMessage(error));
    } finally {
      setIsInitializing(false);
    }
  }, [ensureWardsLoaded, runValidateVoucher]);

  useEffect(() => {
    if (isAuthLoading) return;
    if (!isAuthenticated || !user) return;
    const timer = window.setTimeout(() => void initializeCheckout(), 0);
    return () => window.clearTimeout(timer);
  }, [isAuthLoading, isAuthenticated, user, initializeCheckout]);

  const quoteItems = useMemo(
    () => (cart ? buildQuoteItems(shipments, cart) : null),
    [shipments, cart]
  );

  const quoteSignature = useMemo(
    () => (quoteItems ? JSON.stringify(quoteItems) : ""),
    [quoteItems]
  );

  const executeShippingQuote = useCallback(
    async (itemsToQuote = quoteItems, signature = quoteSignature) => {
      if (!itemsToQuote || itemsToQuote.length === 0) {
        setShippingError(
          "Chọn địa chỉ, vị trí và số hộp cần giao."
        );
        return null;
      }

      const reqId = ++quoteRequestIdRef.current;
      setIsQuotingShipping(true);
      setShippingError(null);
      try {
        const res = await quoteShipping({ shipments: itemsToQuote });
        if (reqId === quoteRequestIdRef.current) {
          setShippingQuote(res);
          setQuotedSignature(signature);
        }
        return res;
      } catch (error: unknown) {
        if (reqId === quoteRequestIdRef.current) {
          setShippingError(getFriendlyErrorMessage(error));
        }
        return null;
      } finally {
        if (reqId === quoteRequestIdRef.current) {
          setIsQuotingShipping(false);
        }
      }
    },
    [quoteItems, quoteSignature]
  );

  const shippingStale = !!shippingQuote && (!quoteSignature || quoteSignature !== quotedSignature);

  useEffect(() => {
    if (!quoteItems || !quoteSignature || (shippingQuote && !shippingStale)) return;
    const timer = setTimeout(() => {
      void executeShippingQuote(quoteItems, quoteSignature);
    }, 600);

    return () => clearTimeout(timer);
  }, [quoteItems, quoteSignature, shippingQuote, shippingStale, executeShippingQuote]);

  const allocation = useMemo(
    () =>
      cart
        ? computeAllocationSummary(shipments, cart)
        : {
            totalAllocated: 0,
            totalRequired: 0,
            isMatched: false,
            requiresLineAllocation: false,
            lineStatuses: [],
          },
    [shipments, cart]
  );

  const remainingByCartItem = useMemo<Record<number, number>>(() => {
    const map: Record<number, number> = {};
    if (!cart) return map;
    for (const item of cart.items) {
      const allocated = shipments.reduce(
        (sum, s) => sum + (s.phanBo[item.maMucGioHang] ?? 0),
        0
      );
      map[item.maMucGioHang] = Math.max(0, item.soLuong - allocated);
    }
    return map;
  }, [cart, shipments]);

  const handleDownloadCsvTemplate = () => {
    const blob = new Blob([buildCheckoutCsvTemplate()], {
      type: "text/csv;charset=utf-8;",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "mau-danh-sach-giao-hang.csv";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleImportCsvFile = async (file: File) => {
    if (!cart) return;
    setIsImportingCsv(true);
    setCsvFeedback(null);
    try {
      const text = await file.text();
      const { rows, errors } = parseCheckoutCsv(text, provinces);
      if (rows.length === 0) {
        setCsvFeedback({
          variant: "error",
          message: errors[0] ?? "Không đọc được địa chỉ hợp lệ từ tệp CSV.",
        });
        return;
      }

      const uniqueProvinceCodes = Array.from(
        new Set(rows.map((r) => r.maTinh).filter((code) => code.length > 0))
      );
      const loadedWardsMap: Record<string, WardResponse[]> = { ...wardsCache };

      await Promise.all(
        uniqueProvinceCodes.map(async (maTinh) => {
          if (loadedWardsMap[maTinh]) return;
          try {
            const list = await getWardsByProvince(maTinh);
            loadedWardsMap[maTinh] = list;
            fetchedWardProvincesRef.current.add(maTinh);
          } catch {
            loadedWardsMap[maTinh] = [];
          }
        })
      );
      setWardsCache(loadedWardsMap);

      const singleItemId =
        cart.items.length === 1 ? cart.items[0].maMucGioHang : null;

      const importedShipments: CheckoutShipmentForm[] = rows.map((row) => {
        const wards = row.maTinh ? loadedWardsMap[row.maTinh] ?? [] : [];
        const matchedWard = matchWardByName(row.phuongXaRaw, wards);
        return {
          clientId: nextShipmentId(),
          tenNguoiNhan: row.tenNguoiNhan,
          emailNhanThiep: row.emailNhanThiep || undefined,
          sdtNguoiNhan: row.sdtNguoiNhan,
          diaChiChiTiet: row.diaChiChiTiet,
          maTinh: row.maTinh,
          tinhThanh: row.tinhThanh,
          maPhuongXa: matchedWard?.maPhuongXa ?? "",
          phuongXa: matchedWard?.tenPhuongXa ?? "",
          quanHuyen: "",
          viDo: row.viDo,
          kinhDo: row.kinhDo,
          soHopGiao: row.soHopGiao,
          phanBo: singleItemId ? { [singleItemId]: row.soHopGiao } : {},
        };
      });

      setShipments(importedShipments);
      const totalImportedBoxes = importedShipments.reduce(
        (sum, item) => sum + item.soHopGiao,
        0
      );
      const summary = `Đã nhập ${importedShipments.length} địa chỉ (${totalImportedBoxes} hộp) từ CSV.`;
      setCsvFeedback({
        variant: errors.length > 0 ? "error" : "success",
        message:
          errors.length > 0
            ? `${summary} Bỏ qua ${errors.length} dòng lỗi (${errors[0]})`
            : summary,
      });
    } catch {
      setCsvFeedback({
        variant: "error",
        message: "Không thể đọc tệp CSV. Vui lòng thử lại.",
      });
    } finally {
      setIsImportingCsv(false);
    }
  };

  const handleAddShipment = () => {
    if (!cart) return;
    setShipments((prev) => {
      const next = prev.map((item) => ({ ...item, phanBo: { ...item.phanBo } }));
      if (next.length === 1 && cart.items.length > 1) {
        const seeded: Record<number, number> = {};
        for (const line of cart.items) {
          seeded[line.maMucGioHang] = line.soLuong;
        }
        next[0] = {
          ...next[0],
          phanBo: seeded,
          soHopGiao: cart.tongSoLuong,
        };
      } else if (next.length === 1 && cart.items.length === 1) {
        const firstBoxes = Math.max(1, cart.tongSoLuong - 1);
        next[0] = { ...next[0], soHopGiao: firstBoxes };
      }

      const secondBoxes =
        cart.items.length === 1 && cart.tongSoLuong > 1 ? 1 : 0;
      next.push(createEmptyShipment(nextShipmentId(), secondBoxes));
      return next;
    });
  };

  const handleRemoveShipment = (clientId: string) => {
    if (!cart) return;
    setShipments((prev) => {
      if (prev.length <= 1) return prev;
      const filtered = prev.filter((item) => item.clientId !== clientId);
      if (filtered.length === 1) {
        filtered[0] = {
          ...filtered[0],
          soHopGiao: cart.tongSoLuong,
          phanBo: {},
        };
      }
      return filtered;
    });
  };

  const handlePickAddressForShipment = (address: AddressResponse) => {
    if (!addressTargetShipmentId) return;
    void ensureWardsLoaded(address.maTinh);
    setShipments((prev) =>
      prev.map((item) =>
        item.clientId === addressTargetShipmentId
          ? {
              ...item,
              tenNguoiNhan: address.tenNguoiNhan,
              sdtNguoiNhan: address.sdtNguoiNhan,
              diaChiChiTiet: address.diaChiChiTiet,
              maTinh: address.maTinh,
              tinhThanh: address.tenTinh,
              maPhuongXa: address.maPhuongXa,
              phuongXa: address.tenPhuongXa,
              viDo: address.viDo,
              kinhDo: address.kinhDo,
            }
          : item
      )
    );
  };

  const handleRestoreDraft = () => {
    if (!draft?.duLieu || !cart) return;
    const data = draft.duLieu;
    const restoredShipments =
      data.shipments.length > 0
        ? data.shipments.map((s) =>
            mapDraftShipmentToForm(nextShipmentId(), s, provinces, cart)
          )
        : [createEmptyShipment(nextShipmentId(), cart.tongSoLuong)];

    for (const s of restoredShipments) {
      if (s.maTinh) {
        void ensureWardsLoaded(s.maTinh);
      }
    }

    setShipments(restoredShipments);
    setInvoiceEmail(data.emailHoaDon ?? null);
    setXuatHoaDonVat(Boolean(data.xuatHoaDonVat));
    setTenCongTyVat(data.tenCongTyVat ?? "");
    setMaSoThueVat(data.maSoThueVat ?? "");
    setDraftVersion(draft.phienBan ?? null);
    setShowDraftBanner(false);
    setDraftSavedText("Đã khôi phục bản nháp.");

    if (data.maVoucher && data.maVoucher.trim().length > 0) {
      void runValidateVoucher(data.maVoucher, true);
    } else {
      setAppliedVoucherCode(null);
      setVoucherResult(null);
      setVoucherCodeInput("");
      clearPendingVoucher();
    }
  };

  const reloadDraftFromServer = async () => {
    try {
      const freshDraft = await getCheckoutDraft();
      setDraft(freshDraft);
      setDraftVersion(freshDraft.phienBan ?? null);
      setShowDraftBanner(Boolean(freshDraft.coBanNhap));
      setDraftConflictMessage(null);
    } catch (error: unknown) {
      setDraftConflictMessage(getFriendlyErrorMessage(error));
    }
  };

  const handleDiscardDraft = async () => {
    if (!draft?.phienBan) {
      setShowDraftBanner(false);
      return;
    }

    setIsDiscardingDraft(true);
    setDraftConflictMessage(null);
    try {
      await discardCheckoutDraft(draft.phienBan);
      setDraft(null);
      setDraftVersion(null);
      setShowDraftBanner(false);
      setDraftSavedText("Đã xóa bản nháp cũ.");
    } catch (error: unknown) {
      if (error instanceof ApiClientError && error.status === 409) {
        await reloadDraftFromServer();
      } else {
        setDraftConflictMessage(getFriendlyErrorMessage(error));
      }
    } finally {
      setIsDiscardingDraft(false);
    }
  };

  const handleSaveDraft = async () => {
    if (!cart) return;
    setIsSavingDraft(true);
    setDraftConflictMessage(null);
    setDraftSavedText(null);
    try {
      const duLieu = buildDraftDataFromState(shipments, cart, {
        maVoucher: appliedVoucherCode,
        xuatHoaDonVat,
        tenCongTyVat,
        maSoThueVat,
      });
      const saved = await saveCheckoutDraft({
        phienBan: draftVersion,
        duLieu: { ...duLieu, emailHoaDon: invoiceEmail?.trim() || null },
      });
      setDraft(saved);
      setDraftVersion(saved.phienBan ?? null);
      const timeLabel = formatIsoDateTimeVi(saved.ngayCapNhat);
      setDraftSavedText(
        timeLabel ? `Đã lưu lúc ${timeLabel}` : "Đã lưu bản nháp."
      );
    } catch (error: unknown) {
      if (error instanceof ApiClientError && error.status === 409) {
        setDraftConflictMessage(
          "Bản nháp đã thay đổi hoặc hết hạn. Vui lòng tải lại."
        );
      } else {
        setDraftConflictMessage(getFriendlyErrorMessage(error));
      }
    } finally {
      setIsSavingDraft(false);
    }
  };

  const validateBeforeOrder = (): { message: string; focusId?: string } | null => {
    if (!cart || cart.items.length === 0) {
      return { message: "Giỏ hàng đang trống." };
    }
    if (cart.items.some((item) => item.soLuong > item.tonKho)) {
      return { message: "Có sản phẩm vượt quá số lượng còn lại." };
    }
    const validEmail = (value: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim());
    if (!validEmail(emailHoaDon)) {
      return { message: "Email nhận hóa đơn chưa đúng.", focusId: "invoice-email" };
    }
    if (shipments.length === 0) {
      return { message: "Vui lòng thêm địa chỉ nhận hàng." };
    }

    for (let i = 0; i < shipments.length; i += 1) {
      const s = shipments[i];
      const prefix = shipments.length > 1 ? `Địa chỉ #${i + 1}: ` : "";
      const idPrefix = `shipment-${s.clientId}`;
      if (s.emailNhanThiep?.trim() && !validEmail(s.emailNhanThiep)) {
        return { message: prefix + "Email nhận thiệp chưa đúng.", focusId: idPrefix + "-email" };
      }
      if (s.tenNguoiNhan.trim().length < 2) {
        return {
          message: `${prefix}Vui lòng nhập tên người nhận.`,
          focusId: `${idPrefix}-name`,
        };
      }
      if (s.sdtNguoiNhan.trim().length < 8) {
        return {
          message: `${prefix}Số điện thoại người nhận chưa đúng.`,
          focusId: `${idPrefix}-phone`,
        };
      }
      if (s.tinhThanh.trim().length === 0) {
        return {
          message: `${prefix}Vui lòng chọn Tỉnh/Thành phố.`,
          focusId: `${idPrefix}-province`,
        };
      }
      if (s.phuongXa.trim().length === 0) {
        return {
          message: `${prefix}Vui lòng chọn Phường/Xã.`,
          focusId: `${idPrefix}-ward`,
        };
      }
      if (s.diaChiChiTiet.trim().length < 2) {
        return {
          message: `${prefix}Vui lòng nhập địa chỉ nhận hàng.`,
          focusId: `${idPrefix}-detail`,
        };
      }
      if (!isValidLatitude(s.viDo) || !isValidLongitude(s.kinhDo)) {
        return { message: `${prefix}Vui lòng chọn vị trí trên bản đồ.` };
      }
      const boxes = getEffectiveShipmentBoxes(s, cart, shipments.length);
      if (boxes < 1) {
        return { message: `${prefix}Cần chọn ít nhất 1 hộp quà.` };
      }
    }

    if (!allocation.isMatched) {
      return { message: "Số hộp giao chưa khớp với giỏ hàng." };
    }

    if (xuatHoaDonVat) {
      const company = tenCongTyVat.trim();
      if (company.length === 0 || company.length > 150) {
        return {
          message: "Vui lòng nhập tên công ty nhận hóa đơn.",
          focusId: "vat-company",
        };
      }
      if (!isValidVietnameseTaxCode(maSoThueVat)) {
        return {
          message: "Mã số thuế chưa đúng định dạng.",
          focusId: "vat-tax-code",
        };
      }
    }

    if (!shippingQuote || shippingStale || isQuotingShipping) {
      return { message: "Vui lòng chọn địa chỉ để tính phí giao." };
    }

    return null;
  };

  const handleSubmitOrder = async () => {
    setSubmitError(null);
    setTotalChangedBanner(null);
    const clientError = validateBeforeOrder();
    if (clientError || !cart || !shippingQuote) {
      setSubmitError(clientError?.message ?? "Vui lòng điền đủ thông tin đặt hàng.");
      if (clientError?.focusId) {
        const targetEl = document.getElementById(clientError.focusId);
        targetEl?.scrollIntoView({ behavior: "smooth", block: "center" });
        targetEl?.focus();
      }
      return;
    }

    const voucherDiscount =
      appliedVoucherCode && voucherResult?.hopLe
        ? Math.max(0, voucherResult.soTienGiam)
        : 0;
    const tongThanhToanDaXem = Math.max(
      0,
      cart.tongTamTinhThanhToan - voucherDiscount + shippingQuote.tongPhiShip
    );

    setIsSubmittingOrder(true);
    try {
      const res = await createOrder({
        emailHoaDon: emailHoaDon.trim(),
        shipments: buildOrderShipmentsFromState(shipments, cart),
        maVoucher: appliedVoucherCode,
        xuatHoaDonVat,
        tenCongTyVat: xuatHoaDonVat ? tenCongTyVat.trim() : null,
        maSoThueVat: xuatHoaDonVat ? maSoThueVat.trim() : null,
        nguonUtm: getStoredUtmSource(),
        tongThanhToanDaXem,
      });

      clearPendingVoucher();
      dispatchCartUpdated(0);
      router.push(`/orders/${encodeURIComponent(res.soDonHang)}?pay=1`);
    } catch (error: unknown) {
      if (error instanceof ApiClientError && error.status === 409) {
        setTotalChangedBanner(
          error.code === "ORDER_TOTAL_CHANGED"
            ? "Tổng tiền đã thay đổi. Vui lòng kiểm tra lại."
            : `${error.message} Vui lòng kiểm tra lại giỏ hàng.`
        );
        try {
          const freshCart = await getCart();
          setCart(freshCart);
          dispatchCartUpdated(freshCart.tongSoLuong);
          if (appliedVoucherCode) {
            await runValidateVoucher(appliedVoucherCode, true);
          }
          const nextItems = buildQuoteItems(shipments, freshCart);
          if (nextItems) {
            await executeShippingQuote(nextItems, JSON.stringify(nextItems));
          }
        } catch {
          // Giữ thông báo 409 cho người dùng
        }
      } else {
        setSubmitError(getFriendlyErrorMessage(error));
      }
    } finally {
      setIsSubmittingOrder(false);
    }
  };

  if (isAuthLoading || (isAuthenticated && !cart && (isInitializing || !initError))) {
    return (
      <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="mb-6 h-8 w-64 animate-pulse rounded-xl bg-page" />
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-8">
            <div className="h-72 animate-pulse rounded-2xl bg-page" />
          </div>
          <div className="lg:col-span-4">
            <div className="h-96 animate-pulse rounded-2xl bg-page" />
          </div>
        </div>
      </section>
    );
  }

  if (!isAuthenticated || !user) {
    return (
      <section className="mx-auto max-w-3xl px-4 py-16 sm:px-6 lg:px-8">
        <Card className="rounded-2xl border-border bg-surface text-center">
          <CardContent className="flex flex-col items-center gap-4 px-6 py-12">
            <span className="flex h-16 w-16 items-center justify-center rounded-2xl bg-page text-primary">
              <ShoppingBag className="h-8 w-8" />
            </span>
            <h1 className="text-2xl font-bold text-ink">
              Đăng nhập để đặt hàng
            </h1>
            <p className="max-w-md text-sm text-muted-foreground">
              Dùng địa chỉ đã lưu hoặc nhập địa chỉ mới.
            </p>
            <div className="mt-2 flex flex-wrap justify-center gap-3">
              <Link
                href="/login?next=/checkout"
                className={cn(
                  buttonVariants({ size: "lg" }),
                  "bg-primary font-semibold text-white hover:opacity-95"
                )}
              >
                <LogIn className="h-4 w-4" />
                <span>Đăng nhập ngay</span>
              </Link>
              <Link
                href="/products"
                className={cn(
                  buttonVariants({ variant: "outline", size: "lg" }),
                  "font-semibold"
                )}
              >
                <Gift className="h-4 w-4" />
                <span>Xem hộp quà</span>
              </Link>
            </div>
          </CardContent>
        </Card>
      </section>
    );
  }

  if (initError && !cart) {
    return (
      <section className="mx-auto max-w-3xl px-4 py-16 sm:px-6 lg:px-8">
        <Card className="rounded-2xl border-red-200 bg-surface text-center">
          <CardContent className="flex flex-col items-center gap-4 px-6 py-12">
            <AlertCircle className="h-10 w-10 text-red-600" />
            <h1 className="text-xl font-bold text-ink">
              Không thể tải trang đặt hàng
            </h1>
            <p className="text-sm text-muted-foreground">{initError}</p>
            <Button
              type="button"
              onClick={() => void initializeCheckout()}
              className="bg-primary font-semibold text-white"
            >
              <RefreshCw className="h-4 w-4" />
              <span>Thử lại</span>
            </Button>
          </CardContent>
        </Card>
      </section>
    );
  }

  if (!cart || cart.items.length === 0) {
    return (
      <section className="mx-auto max-w-3xl px-4 py-16 sm:px-6 lg:px-8">
        <Card className="rounded-2xl border-border bg-surface text-center">
          <CardContent className="flex flex-col items-center gap-4 px-6 py-12">
            <ShoppingBag className="h-12 w-12 text-primary" />
            <h1 className="text-2xl font-bold text-ink">
              Giỏ hàng của bạn đang trống
            </h1>
            <p className="text-sm text-muted-foreground">
              Hãy thêm ít nhất 1 hộp quà trước khi tạo đơn đặt hàng.
            </p>
            <div className="mt-2 flex flex-wrap justify-center gap-3">
              <Link
                href="/cart"
                className={cn(
                  buttonVariants({ variant: "outline", size: "lg" }),
                  "font-semibold"
                )}
              >
                <ArrowLeft className="h-4 w-4" />
                <span>Về giỏ hàng</span>
              </Link>
              <Link
                href="/products"
                className={cn(
                  buttonVariants({ size: "lg" }),
                  "bg-primary font-semibold text-white hover:opacity-95"
                )}
              >
                <Gift className="h-4 w-4" />
                <span>Khám phá hộp quà</span>
              </Link>
            </div>
          </CardContent>
        </Card>
      </section>
    );
  }

  const mobileVoucherDiscount =
    appliedVoucherCode && voucherResult?.hopLe
      ? Math.max(0, voucherResult.soTienGiam)
      : 0;
  const mobileShippingFee =
    shippingQuote && !shippingStale && !isQuotingShipping
      ? shippingQuote.tongPhiShip
      : 0;
  const mobileTotalPayable = Math.max(
    0,
    cart.tongTamTinhThanhToan - mobileVoucherDiscount + mobileShippingFee
  );

  return (
    <section className="mx-auto max-w-7xl space-y-6 px-4 py-8 pb-28 sm:px-6 lg:px-8 lg:pb-8">
      <div className="flex flex-wrap items-baseline justify-between gap-3">
        <div className="flex flex-wrap items-baseline gap-2.5">
          <Activity action="begin_checkout" />
          <h1 className="shop-heading">Thanh toán</h1>
          <span className="text-sm font-medium text-muted-foreground">
            ({cart.tongSoLuong.toLocaleString("vi-VN")} hộp
            {shipments.length > 1 ? ` · ${shipments.length} địa chỉ` : ""})
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => {
              setAddressTargetShipmentId(null);
              setAddressModalOpen(true);
            }}
            className="inline-flex items-center gap-1.5 rounded-[8px] border border-border bg-white px-3 py-1.5 text-xs font-semibold text-ink transition hover:border-primary/40 hover:text-primary"
          >
            <BookUser className="h-3.5 w-3.5 text-primary" />
            <span>Sổ địa chỉ</span>
          </button>
          <Link
            href="/cart"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-ink transition hover:text-primary"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Giỏ hàng</span>
          </Link>
        </div>
      </div>

      {showDraftBanner && draft ? (
        <CheckoutDraftBanner
          draft={draft}
          isDiscarding={isDiscardingDraft}
          onRestore={handleRestoreDraft}
          onDiscard={handleDiscardDraft}
        />
      ) : null}

      {draftConflictMessage ? (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-[10px] border border-amber-300 bg-amber-50 px-4 py-3 text-xs text-amber-950"
        >
          <div className="flex items-center gap-2 font-medium">
            <AlertTriangle className="h-4 w-4 shrink-0 text-amber-700" />
            <span>{draftConflictMessage}</span>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => void reloadDraftFromServer()}
            className="h-8 border-amber-400 bg-white text-xs font-semibold"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            <span>Tải lại bản nháp</span>
          </Button>
        </div>
      ) : null}

      {totalChangedBanner ? (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-[10px] border border-amber-300 bg-amber-50 px-4 py-3 text-sm font-medium text-amber-950"
        >
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-700" />
          <span>{totalChangedBanner}</span>
        </div>
      ) : null}

      <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12">
        <div className="space-y-4 lg:col-span-8">
          <section className="space-y-3 rounded-xl border border-border bg-white p-5">
            <h2 className="font-semibold text-ink">Người đặt hàng</h2>
            <p className="text-sm">{[user?.hoTen, user?.soDienThoai].filter(Boolean).join(" · ")}</p>
            <label className="block text-sm font-medium" htmlFor="invoice-email">Email nhận hóa đơn</label>
            <input id="invoice-email" type="email" autoComplete="billing email" required maxLength={254}
              className="h-11 w-full rounded-lg border border-border px-3 text-sm focus:border-primary"
              value={emailHoaDon} onChange={e => setInvoiceEmail(e.target.value)} />
            {emailHoaDon.trim().toLowerCase().endsWith(".local") && (
              <p className="text-xs text-amber-800">Đổi sang email thật để nhận hóa đơn.</p>
            )}
          </section>
          {cart.tongSoLuong > 1 ? (
            <section className="rounded-xl border border-border bg-white p-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <FileSpreadsheet className="h-4 w-4 shrink-0 text-primary" />
                  <div>
                    <p className="text-sm font-semibold text-ink">
                      Nhập nhanh nhiều địa chỉ bằng tệp CSV
                    </p>
                    <p className="text-xs text-muted-foreground">
                      Tải mẫu, điền danh sách người nhận và tải lên để chia hộp tự động.
                    </p>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={handleDownloadCsvTemplate}
                    className="inline-flex items-center gap-1.5 rounded-[8px] border border-border bg-white px-3 py-1.5 text-xs font-semibold text-ink transition hover:border-primary/40 hover:text-primary"
                  >
                    <Download className="h-3.5 w-3.5" />
                    <span>Tải mẫu CSV</span>
                  </button>
                  <button
                    type="button"
                    disabled={isImportingCsv}
                    onClick={() => csvInputRef.current?.click()}
                    className="inline-flex items-center gap-1.5 rounded-[8px] bg-primary px-3 py-1.5 text-xs font-semibold text-white transition hover:brightness-95 disabled:opacity-60"
                  >
                    <Upload className="h-3.5 w-3.5" />
                    <span>{isImportingCsv ? "Đang đọc..." : "Tải lên CSV"}</span>
                  </button>
                  <input
                    ref={csvInputRef}
                    type="file"
                    accept=".csv,text/csv"
                    className="hidden"
                    onChange={(event) => {
                      const file = event.target.files?.[0];
                      event.target.value = "";
                      if (file) {
                        void handleImportCsvFile(file);
                      }
                    }}
                  />
                </div>
              </div>
              {csvFeedback ? (
                <p
                  role="status"
                  className={cn(
                    "mt-3 rounded-lg px-3 py-2 text-xs font-medium",
                    csvFeedback.variant === "success"
                      ? "bg-emerald-50 text-emerald-800"
                      : "bg-amber-50 text-amber-900"
                  )}
                >
                  {csvFeedback.message}
                </p>
              ) : null}
            </section>
          ) : null}
          {shipments.map((shipment, index) => (
            <ShipmentCard
              key={shipment.clientId}
              index={index}
              totalShipments={shipments.length}
              shipment={shipment}
              cart={cart}
              provinces={provinces}
              wards={wardsCache[shipment.maTinh] ?? []}
              isLoadingWards={Boolean(loadingWardProvinces[shipment.maTinh])}
              remainingByCartItem={remainingByCartItem}
              feeDetail={shippingStale ? null : shippingQuote?.chiTietPhi[index] ?? null}
              shippingStale={shippingStale}
              onChange={(nextShipment) =>
                setShipments((prev) =>
                  prev.map((item) =>
                    item.clientId === shipment.clientId ? nextShipment : item
                  )
                )
              }
              onProvinceSelected={(maTinh) => void ensureWardsLoaded(maTinh)}
              onOpenAddressBook={() => {
                setAddressTargetShipmentId(shipment.clientId);
                setAddressModalOpen(true);
              }}
              onRemove={() => handleRemoveShipment(shipment.clientId)}
            />
          ))}

          {cart.tongSoLuong > 1 ? (
            <button
              type="button"
              onClick={handleAddShipment}
              className="flex w-full items-center justify-center gap-2 rounded-[10px] border border-dashed border-primary/40 bg-white py-3.5 text-sm font-semibold text-primary transition hover:border-primary hover:bg-[#faf6f3]"
            >
              <Plus className="h-4 w-4" />
              <span>Giao thêm địa chỉ khác</span>
            </button>
          ) : (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-[10px] border border-dashed border-border bg-white/70 px-4 py-3 text-xs text-muted-foreground">
              <span>Cần từ 2 hộp quà trở lên để chia giao nhiều địa chỉ.</span>
              <Link href="/cart" className="font-semibold text-primary hover:underline">
                Tăng số lượng trong giỏ
              </Link>
            </div>
          )}
        </div>

        <aside className="lg:col-span-4">
          <CheckoutSummaryPanel
            cart={cart}
            allocation={allocation}
            voucherCodeInput={voucherCodeInput}
            onVoucherCodeInputChange={setVoucherCodeInput}
            appliedVoucherCode={appliedVoucherCode}
            voucherResult={voucherResult}
            voucherError={voucherError}
            isValidatingVoucher={isValidatingVoucher}
            availableVouchers={availableVouchers}
            onApplyVoucher={() => runValidateVoucher(voucherCodeInput, true)}
            onQuickApplyVoucher={async (code) => {
              setVoucherCodeInput(code);
              await runValidateVoucher(code, true);
            }}
            onRemoveVoucher={() => {
              setAppliedVoucherCode(null);
              setVoucherResult(null);
              setVoucherError(null);
              setVoucherCodeInput("");
              clearPendingVoucher();
            }}
            xuatHoaDonVat={xuatHoaDonVat}
            onXuatHoaDonVatChange={setXuatHoaDonVat}
            tenCongTyVat={tenCongTyVat}
            onTenCongTyVatChange={setTenCongTyVat}
            maSoThueVat={maSoThueVat}
            onMaSoThueVatChange={setMaSoThueVat}
            shippingQuote={shippingQuote}
            shippingStale={shippingStale}
            isQuotingShipping={isQuotingShipping}
            shippingError={shippingError}
            onRequoteShipping={async () => {
              await executeShippingQuote(quoteItems, quoteSignature);
            }}
            isSavingDraft={isSavingDraft}
            draftSavedText={draftSavedText}
            onSaveDraft={handleSaveDraft}
            isSubmittingOrder={isSubmittingOrder}
            submitError={submitError}
            onSubmitOrder={handleSubmitOrder}
          />
        </aside>
      </div>

      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-border bg-white/95 px-4 py-3 shadow-[0_-4px_16px_rgba(50,32,43,0.08)] backdrop-blur lg:hidden">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4">
          <div>
            <p className="text-[11px] font-medium text-muted-foreground">
              {shippingQuote && !shippingStale && !isQuotingShipping
                ? "Tổng thanh toán"
                : "Tổng tạm tính"}
            </p>
            <p className="font-mono text-lg font-bold text-primary">
              {formatVnd(mobileTotalPayable)}
            </p>
          </div>
          <button
            type="button"
            disabled={isSubmittingOrder || isQuotingShipping}
            onClick={() => void handleSubmitOrder()}
            className="h-10 shrink-0 rounded-[8px] bg-primary px-5 text-sm font-semibold text-white transition hover:opacity-95 disabled:opacity-50"
          >
            {isSubmittingOrder ? "Đang xử lý..." : "Xác nhận đặt hàng"}
          </button>
        </div>
      </div>

      <AddressBookModal
        open={addressModalOpen}
        onClose={() => setAddressModalOpen(false)}
        provinces={provinces}
        addresses={addresses}
        onAddressesChange={setAddresses}
        onPickAddress={
          addressTargetShipmentId ? handlePickAddressForShipment : undefined
        }
      />
    </section>
  );
}
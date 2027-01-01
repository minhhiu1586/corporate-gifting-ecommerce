"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { StoreLink as Link } from "@/components/layout/StoreLink";
import {
  AlertCircle,
  AlertTriangle,
  ArrowLeft,
  BookUser,
  Gift,
  LogIn,
  Plus,
  RefreshCw,
  ShoppingBag,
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
import {
  getAddresses,
  getProvinces,
  getWardsByProvince,
} from "@/services/address-service";
import { getCart, validateVoucher } from "@/services/cart-service";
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
import type { CartResponse, VoucherValidateResponse } from "@/types/cart";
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

  const [xuatHoaDonVat, setXuatHoaDonVat] = useState<boolean>(false);
  const [tenCongTyVat, setTenCongTyVat] = useState<string>("");
  const [maSoThueVat, setMaSoThueVat] = useState<string>("");

  const [shippingQuote, setShippingQuote] =
    useState<ShippingQuoteResponse | null>(null);
  const [shippingStale, setShippingStale] = useState<boolean>(false);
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

  const shipmentCounterRef = useRef<number>(1);
  const quoteRequestIdRef = useRef<number>(0);
  const lastQuotedSignatureRef = useRef<string>("");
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
      const [cartData, provinceList, addressList, draftData] =
        await Promise.all([
          getCart(),
          getProvinces(),
          getAddresses(),
          getCheckoutDraft(),
        ]);

      setCart(cartData);
      setProvinces(provinceList);
      setAddresses(addressList);
      setDraft(draftData);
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
    void initializeCheckout();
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
          "Vui lòng điền đủ Tỉnh/Thành phố, tọa độ và số hộp giao (>= 1) cho mọi điểm giao để tính phí."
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
          setShippingStale(false);
          lastQuotedSignatureRef.current = signature;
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

  useEffect(() => {
    if (!quoteItems || quoteSignature.length === 0) {
      if (shippingQuote) {
        setShippingStale(true);
      }
      return;
    }

    if (quoteSignature === lastQuotedSignatureRef.current && shippingQuote) {
      return;
    }

    if (shippingQuote) {
      setShippingStale(true);
    }

    const timer = setTimeout(() => {
      void executeShippingQuote(quoteItems, quoteSignature);
    }, 600);

    return () => clearTimeout(timer);
  }, [quoteItems, quoteSignature, shippingQuote, executeShippingQuote]);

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
    setXuatHoaDonVat(Boolean(data.xuatHoaDonVat));
    setTenCongTyVat(data.tenCongTyVat ?? "");
    setMaSoThueVat(data.maSoThueVat ?? "");
    setDraftVersion(draft.phienBan ?? null);
    setShowDraftBanner(false);
    setDraftSavedText("Đã khôi phục dữ liệu từ bản nháp 12 giờ.");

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
        duLieu,
      });
      setDraft(saved);
      setDraftVersion(saved.phienBan ?? null);
      const timeLabel = formatIsoDateTimeVi(saved.ngayCapNhat);
      setDraftSavedText(
        timeLabel ? `Đã lưu bản nháp lúc ${timeLabel}` : "Đã lưu bản nháp 12 giờ."
      );
    } catch (error: unknown) {
      if (error instanceof ApiClientError && error.status === 409) {
        setDraftConflictMessage(
          "Bản nháp đã thay đổi trên thiết bị/tab khác hoặc đã hết hạn. Vui lòng tải lại bản nháp mới nhất."
        );
      } else {
        setDraftConflictMessage(getFriendlyErrorMessage(error));
      }
    } finally {
      setIsSavingDraft(false);
    }
  };

  const validateBeforeOrder = (): string | null => {
    if (!cart || cart.items.length === 0) {
      return "Giỏ hàng đang trống.";
    }
    if (cart.items.some((item) => item.soLuong > item.tonKho)) {
      return "Có sản phẩm trong giỏ vượt quá tồn kho hiện tại. Vui lòng quay lại giỏ hàng để điều chỉnh.";
    }
    if (shipments.length === 0) {
      return "Cần tối thiểu 1 điểm giao hàng.";
    }

    for (let i = 0; i < shipments.length; i += 1) {
      const s = shipments[i];
      const idxLabel = `Điểm giao #${i + 1}`;
      if (s.tenNguoiNhan.trim().length < 2) {
        return `${idxLabel}: Vui lòng nhập tên người nhận (tối thiểu 2 ký tự).`;
      }
      if (s.sdtNguoiNhan.trim().length < 8) {
        return `${idxLabel}: Vui lòng nhập số điện thoại người nhận hợp lệ.`;
      }
      if (s.tinhThanh.trim().length === 0) {
        return `${idxLabel}: Vui lòng chọn Tỉnh/Thành phố.`;
      }
      if (s.diaChiChiTiet.trim().length < 2) {
        return `${idxLabel}: Vui lòng nhập địa chỉ chi tiết.`;
      }
      if (!isValidLatitude(s.viDo) || !isValidLongitude(s.kinhDo)) {
        return `${idxLabel}: Tọa độ giao hàng không hợp lệ.`;
      }
      const boxes = getEffectiveShipmentBoxes(s, cart, shipments.length);
      if (boxes < 1) {
        return `${idxLabel}: Phải có tối thiểu 1 hộp quà được giao.`;
      }
    }

    if (!allocation.isMatched) {
      return "Phân bổ hộp quà giữa các điểm giao chưa khớp 100% với số lượng trong giỏ hàng.";
    }

    if (xuatHoaDonVat) {
      const company = tenCongTyVat.trim();
      if (company.length === 0 || company.length > 150) {
        return "Vui lòng nhập tên công ty xuất hóa đơn VAT (tối đa 150 ký tự).";
      }
      if (!isValidVietnameseTaxCode(maSoThueVat)) {
        return "Mã số thuế doanh nghiệp không đúng định dạng Việt Nam (10 chữ số hoặc 10-3 chữ số).";
      }
    }

    if (!shippingQuote || shippingStale) {
      return "Vui lòng chờ hoặc bấm 'Tính lại phí giao hàng' để cập nhật phí vận chuyển mới nhất.";
    }

    return null;
  };

  const handleSubmitOrder = async () => {
    setSubmitError(null);
    setTotalChangedBanner(null);
    const clientError = validateBeforeOrder();
    if (clientError || !cart || !shippingQuote) {
      setSubmitError(clientError ?? "Chưa đủ thông tin đặt hàng.");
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
            ? "Tổng thanh toán đã thay đổi do cập nhật giá, khuyến mãi hoặc phí vận chuyển. Hệ thống đã tải lại số liệu mới nhất — vui lòng kiểm tra lại và xác nhận đặt hàng."
            : `${error.message} Hệ thống đã đồng bộ lại giỏ hàng và báo giá mới nhất để bạn kiểm tra.`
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

  if (isAuthLoading || (isInitializing && !cart)) {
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
              Đăng nhập để tiến hành đặt hàng
            </h1>
            <p className="max-w-md text-sm text-muted-foreground">
              Vui lòng đăng nhập để sử dụng sổ địa chỉ, lưu bản nháp đặt hàng 12
              giờ và theo dõi đơn hàng nhiều địa chỉ.
            </p>
            <div className="mt-2 flex flex-wrap justify-center gap-3">
              <Link
                href="/login"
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

  return (
    <section className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-ink sm:text-3xl">
            Đặt hàng nhiều địa chỉ
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Tổng {cart.tongSoLuong.toLocaleString("vi-VN")} hộp quà • Giao tới{" "}
            {shipments.length} địa chỉ
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => {
              setAddressTargetShipmentId(null);
              setAddressModalOpen(true);
            }}
            className="font-semibold"
          >
            <BookUser className="h-4 w-4" />
            <span>Quản lý sổ địa chỉ</span>
          </Button>
          <Link
            href="/cart"
            className={cn(
              buttonVariants({ variant: "outline", size: "sm" }),
              "font-semibold"
            )}
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Quay lại giỏ hàng</span>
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
          className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-300 bg-amber-50 px-4 py-3 text-xs text-amber-950"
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
          className="flex items-start gap-2.5 rounded-2xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm font-medium text-amber-950"
        >
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-700" />
          <span>{totalChangedBanner}</span>
        </div>
      ) : null}

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
        <div className="space-y-4 lg:col-span-8">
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
              feeDetail={shippingQuote?.chiTietPhi[index] ?? null}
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

          <Button
            type="button"
            variant="outline"
            onClick={handleAddShipment}
            className="w-full border-dashed border-primary/50 py-6 font-semibold text-primary hover:bg-page"
          >
            <Plus className="h-4 w-4" />
            <span>Thêm điểm giao hàng mới</span>
          </Button>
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
            onApplyVoucher={() => runValidateVoucher(voucherCodeInput, true)}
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
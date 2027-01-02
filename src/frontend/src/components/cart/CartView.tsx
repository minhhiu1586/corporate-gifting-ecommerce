"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { StoreLink as Link } from "@/components/layout/StoreLink";
import {
  AlertCircle,
  ArrowLeft,
  Gift,
  LogIn,
  RefreshCw,
  ShoppingBag,
} from "lucide-react";
import { CartItemRow } from "@/components/cart/CartItemRow";
import { CartSummaryPanel } from "@/components/cart/CartSummaryPanel";
import { Button, buttonVariants } from "@/components/ui/button";
import { useAuth } from "@/contexts/AuthContext";
import { ApiClientError, getFriendlyErrorMessage } from "@/lib/api-client";
import {
  clearPendingVoucher,
  dispatchCartUpdated,
  getPendingVoucher,
  savePendingVoucher,
} from "@/lib/cart-events";
import { cn } from "@/lib/utils";
import {
  deleteCartItem,
  getCart,
  updateCartItem,
  validateVoucher,
} from "@/services/cart-service";
import type { CartResponse, VoucherValidateResponse } from "@/types/cart";

const VOLUME_DISCOUNT_TIERS = [
  { min: 10, max: 29, label: "10 – 29 hộp", rate: "Giảm 5%" },
  { min: 30, max: 99, label: "30 – 99 hộp", rate: "Giảm 10%" },
  { min: 100, max: Number.POSITIVE_INFINITY, label: "Từ 100 hộp", rate: "Giảm 15%" },
] as const;

function extractVoucherErrorMessage(error: unknown): string {
  if (error instanceof ApiClientError) {
    const fieldMessage = error.fields?.maCode;
    if (fieldMessage && fieldMessage.trim().length > 0) {
      return fieldMessage.trim();
    }
    return error.message;
  }
  return getFriendlyErrorMessage(error);
}

export function CartView() {
  const { user, isAuthenticated, isLoading: isAuthLoading } = useAuth();

  const [cart, setCart] = useState<CartResponse | null>(null);
  const [isLoadingCart, setIsLoadingCart] = useState<boolean>(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [updatingIds, setUpdatingIds] = useState<Record<number, boolean>>({});
  const [deletingIds, setDeletingIds] = useState<Record<number, boolean>>({});
  const [rowErrors, setRowErrors] = useState<Record<number, string>>({});

  const [voucherCodeInput, setVoucherCodeInput] = useState<string>("");
  const [appliedVoucherCode, setAppliedVoucherCode] = useState<string | null>(
    null
  );
  const [voucherResult, setVoucherResult] =
    useState<VoucherValidateResponse | null>(null);
  const [voucherError, setVoucherError] = useState<string | null>(null);
  const [isValidatingVoucher, setIsValidatingVoucher] =
    useState<boolean>(false);

  const appliedVoucherRef = useRef<string | null>(null);
  appliedVoucherRef.current = appliedVoucherCode;

  const revalidateVoucherForCart = useCallback(
    async (code: string, targetCart: CartResponse) => {
      const normalized = code.trim().toUpperCase().slice(0, 30);
      if (!normalized || targetCart.items.length === 0) {
        setAppliedVoucherCode(null);
        setVoucherResult(null);
        setVoucherError(null);
        clearPendingVoucher();
        return;
      }

      setIsValidatingVoucher(true);
      try {
        const result = await validateVoucher({ maCode: normalized });
        if (result.hopLe) {
          setAppliedVoucherCode(normalized);
          setVoucherResult(result);
          setVoucherError(null);
          savePendingVoucher(normalized);
        } else {
          setAppliedVoucherCode(null);
          setVoucherResult(null);
          clearPendingVoucher();
          setVoucherError(
            result.thongBao || "Mã giảm giá chưa đủ điều kiện áp dụng."
          );
        }
      } catch (error: unknown) {
        setAppliedVoucherCode(null);
        setVoucherResult(null);
        clearPendingVoucher();
        setVoucherError(extractVoucherErrorMessage(error));
      } finally {
        setIsValidatingVoucher(false);
      }
    },
    []
  );

  const loadCart = useCallback(async () => {
    setIsLoadingCart(true);
    setLoadError(null);
    try {
      const freshCart = await getCart();
      setCart(freshCart);
      dispatchCartUpdated(freshCart.tongSoLuong);

      const savedVoucher = appliedVoucherRef.current ?? getPendingVoucher();
      if (freshCart.items.length === 0) {
        setAppliedVoucherCode(null);
        setVoucherResult(null);
        setVoucherError(null);
        clearPendingVoucher();
      } else if (savedVoucher) {
        setVoucherCodeInput(savedVoucher);
        await revalidateVoucherForCart(savedVoucher, freshCart);
      }
    } catch (error: unknown) {
      setLoadError(getFriendlyErrorMessage(error));
    } finally {
      setIsLoadingCart(false);
    }
  }, [revalidateVoucherForCart]);

  useEffect(() => {
    if (isAuthLoading) {
      return;
    }

    if (!isAuthenticated || !user) {
      setCart(null);
      setLoadError(null);
      setAppliedVoucherCode(null);
      setVoucherResult(null);
      setVoucherError(null);
      return;
    }

    void loadCart();
  }, [isAuthenticated, isAuthLoading, user, loadCart]);

  const handleQuantityChange = async (
    itemId: number,
    nextQuantity: number
  ): Promise<boolean> => {
    setUpdatingIds((prev) => ({ ...prev, [itemId]: true }));
    setRowErrors((prev) => {
      const next = { ...prev };
      delete next[itemId];
      return next;
    });

    try {
      await updateCartItem(itemId, { soLuong: nextQuantity });
      const freshCart = await getCart();
      setCart(freshCart);
      dispatchCartUpdated(freshCart.tongSoLuong);

      if (appliedVoucherRef.current) {
        await revalidateVoucherForCart(appliedVoucherRef.current, freshCart);
      }
      return true;
    } catch (error: unknown) {
      setRowErrors((prev) => ({
        ...prev,
        [itemId]: getFriendlyErrorMessage(error),
      }));
      return false;
    } finally {
      setUpdatingIds((prev) => {
        const next = { ...prev };
        delete next[itemId];
        return next;
      });
    }
  };

  const handleDeleteItem = async (itemId: number): Promise<void> => {
    setDeletingIds((prev) => ({ ...prev, [itemId]: true }));
    setRowErrors((prev) => {
      const next = { ...prev };
      delete next[itemId];
      return next;
    });

    try {
      await deleteCartItem(itemId);
      const freshCart = await getCart();
      setCart(freshCart);
      dispatchCartUpdated(freshCart.tongSoLuong);

      if (appliedVoucherRef.current) {
        await revalidateVoucherForCart(appliedVoucherRef.current, freshCart);
      }
    } catch (error: unknown) {
      setRowErrors((prev) => ({
        ...prev,
        [itemId]: getFriendlyErrorMessage(error),
      }));
    } finally {
      setDeletingIds((prev) => {
        const next = { ...prev };
        delete next[itemId];
        return next;
      });
    }
  };

  const handleApplyVoucher = async (): Promise<void> => {
    const normalized = voucherCodeInput.trim().toUpperCase().slice(0, 30);
    setVoucherCodeInput(normalized);

    if (normalized.length === 0) {
      setVoucherError("Vui lòng nhập mã giảm giá.");
      return;
    }

    setIsValidatingVoucher(true);
    setVoucherError(null);

    try {
      const result = await validateVoucher({ maCode: normalized });
      if (result.hopLe) {
        setAppliedVoucherCode(normalized);
        setVoucherResult(result);
        setVoucherError(null);
        savePendingVoucher(normalized);
      } else {
        setAppliedVoucherCode(null);
        setVoucherResult(null);
        clearPendingVoucher();
        setVoucherError(result.thongBao || "Mã giảm giá không hợp lệ.");
      }
    } catch (error: unknown) {
      setAppliedVoucherCode(null);
      setVoucherResult(null);
      clearPendingVoucher();
      setVoucherError(extractVoucherErrorMessage(error));
    } finally {
      setIsValidatingVoucher(false);
    }
  };

  const handleRemoveVoucher = () => {
    setAppliedVoucherCode(null);
    setVoucherResult(null);
    setVoucherError(null);
    setVoucherCodeInput("");
    clearPendingVoucher();
  };

  const hasStockIssue = useMemo<boolean>(() => {
    if (!cart) {
      return false;
    }
    return cart.items.some((item) => item.soLuong > item.tonKho);
  }, [cart]);

  const isMutatingCart =
    Object.keys(updatingIds).length > 0 || Object.keys(deletingIds).length > 0;

  if (isAuthLoading) {
    return (
      <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="mb-6 h-8 w-44 animate-pulse rounded-[8px] bg-border/40" />
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          <div className="h-56 animate-pulse rounded-[12px] bg-border/30 lg:col-span-8" />
          <div className="h-80 animate-pulse rounded-[12px] bg-border/30 lg:col-span-4" />
        </div>
      </section>
    );
  }

  if (!isAuthenticated || !user) {
    return (
      <section className="mx-auto max-w-2xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="rounded-[12px] border border-border bg-white px-6 py-12 text-center shadow-[0_2px_12px_rgba(50,32,43,0.04)]">
          <span className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-[12px] bg-[#faf4f0] text-primary">
            <ShoppingBag className="h-7 w-7" aria-hidden="true" />
          </span>
          <h1 className="text-xl font-bold text-ink">
            Đăng nhập để xem giỏ hàng
          </h1>
          <p className="mx-auto mt-1.5 max-w-md text-sm text-muted-foreground">
            Đăng nhập để xem lại các hộp quà và mẫu thiệp bạn đã chọn.
          </p>

          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <Link
              href="/login?next=/cart"
              className={cn(
                buttonVariants({ size: "lg" }),
                "rounded-[8px] bg-primary font-semibold text-white hover:opacity-95"
              )}
            >
              <LogIn className="h-4 w-4" aria-hidden="true" />
              <span>Đăng nhập</span>
            </Link>
            <Link
              href="/products"
              className={cn(
                buttonVariants({ variant: "outline", size: "lg" }),
                "rounded-[8px] font-semibold"
              )}
            >
              <Gift className="h-4 w-4" aria-hidden="true" />
              <span>Xem hộp quà</span>
            </Link>
          </div>
        </div>
      </section>
    );
  }

  if (isLoadingCart && !cart) {
    return (
      <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="mb-6 h-8 w-44 animate-pulse rounded-[8px] bg-border/40" />
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          <div className="h-56 animate-pulse rounded-[12px] bg-border/30 lg:col-span-8" />
          <div className="h-80 animate-pulse rounded-[12px] bg-border/30 lg:col-span-4" />
        </div>
      </section>
    );
  }

  if (loadError && !cart) {
    return (
      <section className="mx-auto max-w-2xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="rounded-[12px] border border-red-200 bg-white px-6 py-12 text-center">
          <AlertCircle
            className="mx-auto mb-3 h-10 w-10 text-red-600"
            aria-hidden="true"
          />
          <h1 className="text-lg font-bold text-ink">
            Không thể tải giỏ hàng
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">{loadError}</p>
          <Button
            type="button"
            onClick={() => void loadCart()}
            className="mt-5 rounded-[8px] bg-primary font-semibold text-white"
          >
            <RefreshCw className="h-4 w-4" aria-hidden="true" />
            <span>Thử lại</span>
          </Button>
        </div>
      </section>
    );
  }

  if (!cart || cart.items.length === 0) {
    return (
      <section className="mx-auto max-w-2xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="rounded-[12px] border border-border bg-white px-6 py-12 text-center shadow-[0_2px_12px_rgba(50,32,43,0.04)]">
          <span className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-[12px] bg-[#faf4f0] text-primary">
            <ShoppingBag className="h-7 w-7" aria-hidden="true" />
          </span>
          <h1 className="text-xl font-bold text-ink">
            Giỏ hàng đang trống
          </h1>
          <p className="mx-auto mt-1.5 max-w-md text-sm text-muted-foreground">
            Chọn một hộp quà phù hợp để bắt đầu đặt hàng.
          </p>

          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <Link
              href="/products"
              className={cn(
                buttonVariants({ size: "lg" }),
                "rounded-[8px] bg-primary font-semibold text-white hover:opacity-95"
              )}
            >
              <Gift className="h-4 w-4" aria-hidden="true" />
              <span>Xem hộp quà</span>
            </Link>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-6 flex flex-wrap items-baseline justify-between gap-3">
        <div className="flex items-baseline gap-3">
          <h1 className="shop-heading">Giỏ hàng</h1>
          <span className="text-sm font-medium text-muted-foreground">
            ({cart.tongSoLuong.toLocaleString("vi-VN")} hộp)
          </span>
        </div>

        <Link
          href="/products"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-ink transition hover:text-primary"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>Tiếp tục mua sắm</span>
        </Link>
      </div>

      <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12">
        <div className="space-y-4 lg:col-span-8">
          <div className="overflow-hidden rounded-[12px] border border-border bg-white shadow-[0_2px_12px_rgba(50,32,43,0.03)]">
            <div className="hidden grid-cols-12 gap-4 border-b border-border bg-[#faf6f3] px-5 py-3 text-xs font-semibold uppercase tracking-wider text-muted-foreground sm:grid">
              <div className="col-span-6">Sản phẩm</div>
              <div className="col-span-3 text-center">Số lượng</div>
              <div className="col-span-3 text-right">Thành tiền</div>
            </div>

            <div className="divide-y divide-border/80">
              {cart.items.map((item) => (
                <CartItemRow
                  key={item.maMucGioHang}
                  item={item}
                  mienPhiPremium={cart.mienPhiPremium}
                  isUpdating={Boolean(updatingIds[item.maMucGioHang])}
                  isDeleting={Boolean(deletingIds[item.maMucGioHang])}
                  rowError={rowErrors[item.maMucGioHang] ?? null}
                  onQuantityChange={handleQuantityChange}
                  onDelete={handleDeleteItem}
                />
              ))}
            </div>
          </div>

          <div className="rounded-[12px] border border-border bg-white px-5 py-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Chiết khấu theo số lượng mỗi hộp
              </span>
              <div className="flex flex-wrap items-center gap-2">
                {VOLUME_DISCOUNT_TIERS.map((tier) => (
                  <span
                    key={tier.min}
                    className="inline-flex items-center gap-1.5 rounded-[6px] border border-border/80 bg-[#faf6f3] px-2.5 py-1 text-xs text-ink"
                  >
                    <span className="text-muted-foreground">{tier.label}:</span>
                    <strong className="font-semibold text-primary">
                      {tier.rate}
                    </strong>
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>

        <aside className="lg:col-span-4">
          <CartSummaryPanel
            cart={cart}
            voucherCodeInput={voucherCodeInput}
            onVoucherCodeInputChange={setVoucherCodeInput}
            appliedVoucherCode={appliedVoucherCode}
            voucherResult={voucherResult}
            voucherError={voucherError}
            isValidatingVoucher={isValidatingVoucher}
            onApplyVoucher={handleApplyVoucher}
            onRemoveVoucher={handleRemoveVoucher}
            hasStockIssue={hasStockIssue}
            isMutatingCart={isMutatingCart}
          />
        </aside>
      </div>
    </section>
  );
}

"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { StoreLink as Link } from "@/components/layout/StoreLink";
import {
  AlertCircle,
  ArrowLeft,
  Gift,
  LogIn,
  Palette,
  RefreshCw,
  ShoppingBag,
} from "lucide-react";
import { CartItemRow } from "@/components/cart/CartItemRow";
import { CartSummaryPanel } from "@/components/cart/CartSummaryPanel";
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
import { cn } from "@/lib/utils";
import {
  deleteCartItem,
  getCart,
  updateCartItem,
  validateVoucher,
} from "@/services/cart-service";
import type { CartResponse, VoucherValidateResponse } from "@/types/cart";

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
  const [isLoadingCart, setIsLoadingCart] = useState<boolean>(false);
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
            result.thongBao ||
              "Mã giảm giá không còn đủ điều kiện áp dụng cho giỏ hàng hiện tại."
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

  // 1. Đang kiểm tra phiên đăng nhập
  if (isAuthLoading) {
    return (
      <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="mb-6 h-8 w-48 animate-pulse rounded-xl bg-page" />
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-8">
            <div className="h-36 animate-pulse rounded-2xl bg-page" />
            <div className="h-36 animate-pulse rounded-2xl bg-page" />
          </div>
          <div className="lg:col-span-4">
            <div className="h-80 animate-pulse rounded-2xl bg-page" />
          </div>
        </div>
      </section>
    );
  }

  // 2. Chưa đăng nhập
  if (!isAuthenticated || !user) {
    return (
      <section className="mx-auto max-w-3xl px-4 py-16 sm:px-6 lg:px-8">
        <Card className="rounded-2xl border-border bg-surface text-center shadow-xs">
          <CardContent className="flex flex-col items-center gap-4 px-6 py-12">
            <span className="flex h-16 w-16 items-center justify-center rounded-2xl bg-page text-primary">
              <ShoppingBag className="h-8 w-8" aria-hidden="true" />
            </span>
            <div className="space-y-1.5">
              <h1 className="text-2xl font-bold text-ink">
                Đăng nhập để xem giỏ hàng của bạn
              </h1>
              <p className="mx-auto max-w-md text-sm text-muted-foreground">
                Giỏ hàng, thiết kế thiệp cá nhân hóa và chiết khấu B2B được đồng
                bộ theo tài khoản của bạn trên mọi thiết bị.
              </p>
            </div>

            <div className="mt-2 flex flex-wrap items-center justify-center gap-3">
              <Link
                href="/login"
                className={cn(
                  buttonVariants({ size: "lg" }),
                  "bg-primary font-semibold text-white hover:opacity-95"
                )}
              >
                <LogIn className="h-4 w-4" aria-hidden="true" />
                <span>Đăng nhập ngay</span>
              </Link>
              <Link
                href="/products"
                className={cn(
                  buttonVariants({ variant: "outline", size: "lg" }),
                  "font-semibold"
                )}
              >
                <Gift className="h-4 w-4" aria-hidden="true" />
                <span>Khám phá hộp quà</span>
              </Link>
            </div>
          </CardContent>
        </Card>
      </section>
    );
  }

  // 3. Đang tải giỏ hàng lần đầu
  if (isLoadingCart && !cart) {
    return (
      <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="mb-6 h-8 w-56 animate-pulse rounded-xl bg-page" />
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-8">
            <div className="h-36 animate-pulse rounded-2xl bg-page" />
            <div className="h-36 animate-pulse rounded-2xl bg-page" />
          </div>
          <div className="lg:col-span-4">
            <div className="h-80 animate-pulse rounded-2xl bg-page" />
          </div>
        </div>
      </section>
    );
  }

  // 4. Lỗi tải giỏ hàng
  if (loadError && !cart) {
    return (
      <section className="mx-auto max-w-3xl px-4 py-16 sm:px-6 lg:px-8">
        <Card className="rounded-2xl border-red-200 bg-surface text-center">
          <CardContent className="flex flex-col items-center gap-4 px-6 py-12">
            <AlertCircle
              className="h-10 w-10 text-red-600"
              aria-hidden="true"
            />
            <div className="space-y-1">
              <h1 className="text-xl font-bold text-ink">
                Không thể tải giỏ hàng
              </h1>
              <p className="text-sm text-muted-foreground">{loadError}</p>
            </div>
            <Button
              type="button"
              onClick={() => void loadCart()}
              className="bg-primary font-semibold text-white"
            >
              <RefreshCw className="h-4 w-4" aria-hidden="true" />
              <span>Thử lại</span>
            </Button>
          </CardContent>
        </Card>
      </section>
    );
  }

  // 5. Giỏ hàng trống
  if (!cart || cart.items.length === 0) {
    return (
      <section className="mx-auto max-w-3xl px-4 py-16 sm:px-6 lg:px-8">
        <Card className="rounded-2xl border-border bg-surface text-center shadow-xs">
          <CardContent className="flex flex-col items-center gap-4 px-6 py-12">
            <span className="flex h-16 w-16 items-center justify-center rounded-2xl bg-page text-primary">
              <ShoppingBag className="h-8 w-8" aria-hidden="true" />
            </span>
            <div className="space-y-1.5">
              <h1 className="text-2xl font-bold text-ink">
                Giỏ hàng của bạn đang trống
              </h1>
              <p className="mx-auto max-w-md text-sm text-muted-foreground">
                Hãy chọn bộ hộp quà phù hợp hoặc thiết kế mẫu thiệp &amp; hộp
                quà mang dấu ấn riêng trên Canvas Studio.
              </p>
            </div>

            <div className="mt-2 flex flex-wrap items-center justify-center gap-3">
              <Link
                href="/products"
                className={cn(
                  buttonVariants({ size: "lg" }),
                  "bg-primary font-semibold text-white hover:opacity-95"
                )}
              >
                <Gift className="h-4 w-4" aria-hidden="true" />
                <span>Khám phá hộp quà</span>
              </Link>
              <Link
                href="/studio"
                className={cn(
                  buttonVariants({ variant: "outline", size: "lg" }),
                  "font-semibold"
                )}
              >
                <Palette className="h-4 w-4" aria-hidden="true" />
                <span>Mở Canvas Studio</span>
              </Link>
            </div>
          </CardContent>
        </Card>
      </section>
    );
  }

  // 6. Giỏ hàng có sản phẩm
  return (
    <section className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-ink sm:text-3xl">
            Giỏ hàng của bạn
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {cart.items.length.toLocaleString("vi-VN")} dòng sản phẩm • Tổng{" "}
            {cart.tongSoLuong.toLocaleString("vi-VN")} hộp quà
          </p>
        </div>

        <Link
          href="/products"
          className={cn(
            buttonVariants({ variant: "outline", size: "sm" }),
            "font-semibold"
          )}
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>Tiếp tục chọn hộp quà</span>
        </Link>
      </div>

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
        <div className="space-y-4 lg:col-span-8">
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
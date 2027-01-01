export const CART_UPDATED_EVENT = "qtv:cart-updated";
export const PENDING_VOUCHER_STORAGE_KEY = "qtv_pending_voucher";

export interface CartUpdatedEventDetail {
  count?: number;
}

export function dispatchCartUpdated(count?: number): void {
  if (typeof window === "undefined") {
    return;
  }

  const detail: CartUpdatedEventDetail =
    typeof count === "number" && Number.isFinite(count)
      ? { count: Math.max(0, Math.floor(count)) }
      : {};

  window.dispatchEvent(
    new CustomEvent<CartUpdatedEventDetail>(CART_UPDATED_EVENT, { detail })
  );
}

export function savePendingVoucher(code: string): void {
  if (typeof window === "undefined") {
    return;
  }

  const normalized = code.trim().toUpperCase().slice(0, 30);
  try {
    if (normalized.length === 0) {
      window.sessionStorage.removeItem(PENDING_VOUCHER_STORAGE_KEY);
      return;
    }
    window.sessionStorage.setItem(PENDING_VOUCHER_STORAGE_KEY, normalized);
  } catch {
    // Bỏ qua nếu trình duyệt chặn truy cập sessionStorage
  }
}

export function getPendingVoucher(): string | null {
  if (typeof window === "undefined") {
    return null;
  }

  try {
    const raw = window.sessionStorage.getItem(PENDING_VOUCHER_STORAGE_KEY);
    if (!raw) {
      return null;
    }
    const normalized = raw.trim().toUpperCase().slice(0, 30);
    return normalized.length > 0 ? normalized : null;
  } catch {
    return null;
  }
}

export function clearPendingVoucher(): void {
  if (typeof window === "undefined") {
    return;
  }

  try {
    window.sessionStorage.removeItem(PENDING_VOUCHER_STORAGE_KEY);
  } catch {
    // Bỏ qua nếu trình duyệt chặn truy cập sessionStorage
  }
}
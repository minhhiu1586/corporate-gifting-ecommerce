export type OrderStatusKey =
  | "pending"
  | "paid"
  | "preparing"
  | "shipping"
  | "delivered"
  | "cancelled"
  | "refund_pending";

export interface StatusBadgeMeta {
  key: string;
  label: string;
  badgeClassName: string;
}

export interface OrderStatusFilterOption {
  value: "all" | OrderStatusKey;
  label: string;
}

export const PAYOS_EXPIRY_MINUTES = 15;

export const ORDER_STATUS_FILTERS: ReadonlyArray<OrderStatusFilterOption> = [
  { value: "all", label: "Tất cả" },
  { value: "pending", label: "Chờ thanh toán" },
  { value: "paid", label: "Đã thanh toán" },
  { value: "preparing", label: "Đang chuẩn bị" },
  { value: "shipping", label: "Đang giao hàng" },
  { value: "delivered", label: "Đã giao hàng" },
  { value: "cancelled", label: "Đã hủy" },
  { value: "refund_pending", label: "Chờ hoàn tiền" },
];

export function normalizeStatus(status?: string | null): string {
  return status ? status.trim().toLowerCase() : "";
}

const ORDER_STATUS_MAP: Record<OrderStatusKey, StatusBadgeMeta> = {
  pending: {
    key: "pending",
    label: "Chờ thanh toán",
    badgeClassName: "border-amber-300 bg-amber-50 text-amber-900",
  },
  paid: {
    key: "paid",
    label: "Đã thanh toán",
    badgeClassName: "border-emerald-300 bg-emerald-50 text-emerald-900",
  },
  preparing: {
    key: "preparing",
    label: "Đang chuẩn bị",
    badgeClassName: "border-sky-300 bg-sky-50 text-sky-900",
  },
  shipping: {
    key: "shipping",
    label: "Đang giao hàng",
    badgeClassName: "border-indigo-300 bg-indigo-50 text-indigo-900",
  },
  delivered: {
    key: "delivered",
    label: "Đã giao hàng",
    badgeClassName: "border-green-300 bg-green-50 text-green-900",
  },
  cancelled: {
    key: "cancelled",
    label: "Đã hủy",
    badgeClassName: "border-red-200 bg-red-50 text-red-800",
  },
  refund_pending: {
    key: "refund_pending",
    label: "Chờ hoàn tiền",
    badgeClassName: "border-orange-300 bg-orange-50 text-orange-900",
  },
};

export function getOrderStatusMeta(trangThai: string): StatusBadgeMeta {
  const normalized = normalizeStatus(trangThai);
  if (normalized in ORDER_STATUS_MAP) {
    return ORDER_STATUS_MAP[normalized as OrderStatusKey];
  }

  return {
    key: normalized || "unknown",
    label: trangThai.trim() || "Không xác định",
    badgeClassName: "border-border bg-page text-ink",
  };
}

const SHIPMENT_STATUS_MAP: Record<string, StatusBadgeMeta> = {
  pending: {
    key: "pending",
    label: "Chờ xử lý",
    badgeClassName: "border-amber-300 bg-amber-50 text-amber-900",
  },
  preparing: {
    key: "preparing",
    label: "Đang đóng gói",
    badgeClassName: "border-sky-300 bg-sky-50 text-sky-900",
  },
  packing: {
    key: "packing",
    label: "Đang đóng gói",
    badgeClassName: "border-sky-300 bg-sky-50 text-sky-900",
  },
  ready_to_ship: {
    key: "ready_to_ship",
    label: "Sẵn sàng giao",
    badgeClassName: "border-cyan-300 bg-cyan-50 text-cyan-900",
  },
  shipping: {
    key: "shipping",
    label: "Đang vận chuyển",
    badgeClassName: "border-indigo-300 bg-indigo-50 text-indigo-900",
  },
  in_transit: {
    key: "in_transit",
    label: "Đang vận chuyển",
    badgeClassName: "border-indigo-300 bg-indigo-50 text-indigo-900",
  },
  delivered: {
    key: "delivered",
    label: "Giao thành công",
    badgeClassName: "border-green-300 bg-green-50 text-green-900",
  },
  failed: {
    key: "failed",
    label: "Giao thất bại",
    badgeClassName: "border-red-200 bg-red-50 text-red-800",
  },
  returned: {
    key: "returned",
    label: "Hoàn hàng",
    badgeClassName: "border-orange-300 bg-orange-50 text-orange-900",
  },
  cancelled: {
    key: "cancelled",
    label: "Đã hủy giao",
    badgeClassName: "border-red-200 bg-red-50 text-red-800",
  },
};

export function getShipmentStatusMeta(trangThaiGiao: string): StatusBadgeMeta {
  const normalized = normalizeStatus(trangThaiGiao);
  const matched = SHIPMENT_STATUS_MAP[normalized];
  if (matched) {
    return matched;
  }

  return {
    key: normalized || "unknown",
    label: trangThaiGiao.trim() || "Đang cập nhật",
    badgeClassName: "border-border bg-page text-ink",
  };
}

const PAYMENT_STATUS_MAP: Record<string, StatusBadgeMeta> = {
  pending: {
    key: "pending",
    label: "Chờ thanh toán",
    badgeClassName: "border-amber-300 bg-amber-50 text-amber-900",
  },
  paid: {
    key: "paid",
    label: "Thành công",
    badgeClassName: "border-emerald-300 bg-emerald-50 text-emerald-900",
  },
  succeeded: {
    key: "succeeded",
    label: "Thành công",
    badgeClassName: "border-emerald-300 bg-emerald-50 text-emerald-900",
  },
  completed: {
    key: "completed",
    label: "Thành công",
    badgeClassName: "border-emerald-300 bg-emerald-50 text-emerald-900",
  },
  failed: {
    key: "failed",
    label: "Thất bại",
    badgeClassName: "border-red-200 bg-red-50 text-red-800",
  },
  expired: {
    key: "expired",
    label: "Hết hạn",
    badgeClassName: "border-red-200 bg-red-50 text-red-800",
  },
  cancelled: {
    key: "cancelled",
    label: "Đã hủy",
    badgeClassName: "border-red-200 bg-red-50 text-red-800",
  },
  refund_pending: {
    key: "refund_pending",
    label: "Chờ hoàn tiền",
    badgeClassName: "border-orange-300 bg-orange-50 text-orange-900",
  },
  refunded: {
    key: "refunded",
    label: "Đã hoàn tiền",
    badgeClassName: "border-sky-300 bg-sky-50 text-sky-900",
  },
};

export function getPaymentStatusMeta(
  trangThaiThanhToan: string
): StatusBadgeMeta {
  const normalized = normalizeStatus(trangThaiThanhToan);
  const matched = PAYMENT_STATUS_MAP[normalized];
  if (matched) {
    return matched;
  }

  return {
    key: normalized || "unknown",
    label: trangThaiThanhToan.trim() || "Đang cập nhật",
    badgeClassName: "border-border bg-page text-ink",
  };
}

export function canDownloadInvoice(trangThai: string): boolean {
  const normalized = normalizeStatus(trangThai);
  return (
    normalized.length > 0 &&
    normalized !== "pending" &&
    normalized !== "cancelled"
  );
}

/**
 * Chuyển chuỗi ISO LocalDateTime (YYYY-MM-DDTHH:mm:ss...) thành mốc ngayTao + 15 phút (ms).
 * Chỉ gọi trong Client Component (ví dụ trong useEffect).
 */
export function parsePayOsDeadlineMs(ngayTao: string): number | null {
  const trimmed = ngayTao.trim();
  if (trimmed.length === 0) {
    return null;
  }

  const expiryMs = PAYOS_EXPIRY_MINUTES * 60 * 1000;

  if (/(Z|[+-]\d{2}:?\d{2})$/i.test(trimmed)) {
    const parsed = Date.parse(trimmed);
    return Number.isFinite(parsed) ? parsed + expiryMs : null;
  }

  const localMatch =
    /^(\d{4})-(\d{2})-(\d{2})[T\s](\d{2}):(\d{2})(?::(\d{2})(?:\.(\d{1,9}))?)?$/.exec(
      trimmed
    );
  if (!localMatch) {
    const fallback = Date.parse(trimmed);
    return Number.isFinite(fallback) ? fallback + expiryMs : null;
  }

  const year = Number(localMatch[1]);
  const month = Number(localMatch[2]);
  const day = Number(localMatch[3]);
  const hour = Number(localMatch[4]);
  const minute = Number(localMatch[5]);
  const second = localMatch[6] ? Number(localMatch[6]) : 0;
  const fractionRaw = localMatch[7] ?? "";
  const millisecond =
    fractionRaw.length > 0
      ? Number(fractionRaw.slice(0, 3).padEnd(3, "0"))
      : 0;

  const createdMs = new Date(
    year,
    month - 1,
    day,
    hour,
    minute,
    second,
    millisecond
  ).getTime();

  return Number.isFinite(createdMs) ? createdMs + expiryMs : null;
}

export function formatCountdownMmSs(remainingMs: number): string {
  const totalSeconds = Math.max(0, Math.ceil(remainingMs / 1000));
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}

export function normalizeQrImageSrc(raw: string): string {
  const trimmed = raw.trim();
  if (/^(data:image\/|https?:\/\/)/i.test(trimmed)) {
    return trimmed;
  }
  return `data:image/png;base64,${trimmed}`;
}
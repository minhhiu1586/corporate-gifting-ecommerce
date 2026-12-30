import type { QuantityDiscountDto } from "@/types/catalog";

export const FREE_PREMIUM_THRESHOLD_VND = 10_000_000;

export interface TierPricingResult {
  activeTier: QuantityDiscountDto | null;
  discountPercent: number;
  unitPrice: number;
  subtotal: number;
  totalSaved: number;
  qualifiesFreePremium: boolean;
}

export interface ComboItem {
  name: string;
  detail?: string;
}

const VND_FORMATTER = new Intl.NumberFormat("vi-VN");

export function formatVnd(amount: number): string {
  const safeAmount = Number.isFinite(amount) ? Math.round(amount) : 0;
  return `${VND_FORMATTER.format(safeAmount)}₫`;
}

export function calculateTierPricing(
  basePrice: number,
  quantity: number,
  tiers: ReadonlyArray<QuantityDiscountDto>
): TierPricingResult {
  const safeBasePrice =
    Number.isSafeInteger(basePrice) && basePrice > 0 ? basePrice : 0;
  const safeQty =
    Number.isFinite(quantity) && quantity >= 1 ? Math.floor(quantity) : 1;

  const validTiers = tiers
    .filter(
      (tier) =>
        Number.isFinite(tier.minQty) &&
        tier.minQty > 0 &&
        Number.isFinite(tier.percent) &&
        tier.percent >= 0 && tier.percent <= 90
    )
    .slice()
    .sort((a, b) => b.minQty - a.minQty);

  const activeTier =
    validTiers.find((tier) => safeQty >= tier.minQty) ?? null;

  const discountPercent = activeTier ? activeTier.percent : 0;
  const originalTotal = safeBasePrice * safeQty;
  const basisPoints = Math.round(discountPercent * 100);
  const discount = Number(
    (BigInt(originalTotal) * BigInt(basisPoints) + BigInt(5000)) / BigInt(10000)
  );
  const totalSaved = Math.min(discount, Math.max(0, originalTotal - safeQty));
  const subtotal = originalTotal - totalSaved;
  const unitPrice = Math.round(subtotal / safeQty);
  const qualifiesFreePremium = subtotal >= FREE_PREMIUM_THRESHOLD_VND;

  return {
    activeTier,
    discountPercent,
    unitPrice,
    subtotal,
    totalSaved,
    qualifiesFreePremium,
  };
}

function isPlainRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function pickFirstString(
  obj: Record<string, unknown>,
  keys: ReadonlyArray<string>
): string | null {
  for (const key of keys) {
    const val = obj[key];
    if (typeof val === "string" && val.trim().length > 0) {
      return val.trim();
    }
  }
  return null;
}

function pickQuantityText(obj: Record<string, unknown>): string | null {
  const keys = ["soLuong", "so_luong", "quantity", "qty", "count"];
  for (const key of keys) {
    const val = obj[key];
    if (typeof val === "number" && Number.isFinite(val) && val > 0) {
      return `SL: ${val}`;
    }
    if (typeof val === "string" && val.trim().length > 0) {
      return val.trim();
    }
  }
  return null;
}

function parseComboObjectItem(obj: Record<string, unknown>): ComboItem | null {
  const name = pickFirstString(obj, [
    "ten",
    "tenSanPham",
    "tenMon",
    "name",
    "title",
    "label",
    "item",
  ]);

  if (!name) {
    return null;
  }

  const quantityText = pickQuantityText(obj);
  const noteText = pickFirstString(obj, [
    "moTa",
    "mo_ta",
    "note",
    "weight",
    "trongLuong",
    "quyCach",
    "detail",
    "description",
    "donVi",
    "unit",
  ]);

  const detailParts: string[] = [];
  if (quantityText) {
    detailParts.push(quantityText);
  }
  if (noteText) {
    detailParts.push(noteText);
  }

  return {
    name,
    detail: detailParts.length > 0 ? detailParts.join(" · ") : undefined,
  };
}

export function parseComboItems(raw: unknown): ComboItem[] {
  if (raw === null || raw === undefined) {
    return [];
  }

  if (typeof raw === "string") {
    const trimmed = raw.trim();
    if (!trimmed) {
      return [];
    }
    if (trimmed.startsWith("[") || trimmed.startsWith("{")) {
      try {
        const parsed: unknown = JSON.parse(trimmed);
        return parseComboItems(parsed);
      } catch {
        // Fallback tách dòng nếu chuỗi không phải JSON hợp lệ
      }
    }
    return trimmed
      .split(/[\n;]+/)
      .map((part) => part.trim())
      .filter((part) => part.length > 0)
      .map((name) => ({ name }));
  }

  if (Array.isArray(raw)) {
    const items: ComboItem[] = [];
    for (const entry of raw) {
      if (typeof entry === "string" && entry.trim().length > 0) {
        items.push({ name: entry.trim() });
      } else if (isPlainRecord(entry)) {
        const parsedItem = parseComboObjectItem(entry);
        if (parsedItem) {
          items.push(parsedItem);
        }
      }
    }
    return items;
  }

  if (isPlainRecord(raw)) {
    const nestedArrayKeys = [
      "items",
      "thanhPhan",
      "thanh_phan",
      "components",
      "list",
    ];
    for (const key of nestedArrayKeys) {
      if (Array.isArray(raw[key])) {
        return parseComboItems(raw[key]);
      }
    }

    const singleItem = parseComboObjectItem(raw);
    if (singleItem) {
      return [singleItem];
    }

    const entries: ComboItem[] = [];
    for (const [key, value] of Object.entries(raw)) {
      if (key.trim().length === 0) {
        continue;
      }
      if (typeof value === "string" || typeof value === "number") {
        entries.push({ name: key.trim(), detail: String(value) });
      }
    }
    return entries;
  }

  return [];
}

const OCCASION_LABELS: Record<string, string> = {
  tet: "Tết Nguyên Đán",
  tet_nguyen_dan: "Tết Nguyên Đán",
  lunar_new_year: "Tết Nguyên Đán",
  noel: "Giáng sinh (Noel)",
  christmas: "Giáng sinh (Noel)",
  giang_sinh: "Giáng sinh (Noel)",
  womens_day: "Quốc tế Phụ nữ 8/3",
  "8_3": "Quốc tế Phụ nữ 8/3",
  "8/3": "Quốc tế Phụ nữ 8/3",
  phu_nu: "Quốc tế Phụ nữ 8/3",
  mid_autumn: "Tết Trung thu",
  trung_thu: "Tết Trung thu",
  teachers_day: "Ngày Nhà giáo 20/11",
  "20_11": "Ngày Nhà giáo 20/11",
  "20/11": "Ngày Nhà giáo 20/11",
  nha_giao: "Ngày Nhà giáo 20/11",
  corporate: "Quà Doanh nghiệp",
  doanh_nghiep: "Quà Doanh nghiệp",
  b2b: "Quà Doanh nghiệp",
  default: "Quà Doanh nghiệp",
  general: "Quà tặng quanh năm",
  all: "Tất cả dịp lễ",
};

export function formatOccasionLabel(dipLe: string | null): string {
  if (!dipLe || dipLe.trim().length === 0) {
    return "Quà Doanh nghiệp";
  }

  const normalizedKey = dipLe
    .trim()
    .toLowerCase()
    .replace(/[\s-]+/g, "_");

  return OCCASION_LABELS[normalizedKey] ?? dipLe.trim();
}
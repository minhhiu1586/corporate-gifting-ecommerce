import { apiRequest } from "@/lib/api-client";
import {
  isEffectType,
  isThemeKey,
  SEASONAL_PRESETS,
  type ActiveCampaignResponse,
  type CampaignDetailResponse,
  type CampaignVoucherSummary,
} from "@/types/campaign";
import type { ProductSummaryResponse } from "@/types/catalog";

const RAW_SERVER_API_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:8080/api/v1";
const SERVER_API_BASE_URL = RAW_SERVER_API_URL.replace(/\/+$/, "");

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function readStringField(
  record: Record<string, unknown>,
  keys: ReadonlyArray<string>
): string | null {
  for (const key of keys) {
    const candidate = record[key];
    if (typeof candidate === "string" && candidate.trim().length > 0) {
      return candidate.trim();
    }
  }
  return null;
}

function readNumberField(
  record: Record<string, unknown>,
  keys: ReadonlyArray<string>
): number {
  for (const key of keys) {
    const candidate = record[key];
    if (typeof candidate === "number" && Number.isFinite(candidate)) {
      return candidate;
    }
    if (typeof candidate === "string" && candidate.trim().length > 0) {
      const parsed = Number(candidate);
      if (Number.isFinite(parsed)) {
        return parsed;
      }
    }
  }
  return 0;
}

function readNullableNumberField(
  record: Record<string, unknown>,
  keys: ReadonlyArray<string>
): number | null {
  for (const key of keys) {
    const candidate = record[key];
    if (candidate === null || candidate === undefined) {
      continue;
    }
    if (typeof candidate === "number" && Number.isFinite(candidate)) {
      return candidate;
    }
    if (typeof candidate === "string" && candidate.trim().length > 0) {
      const parsed = Number(candidate);
      if (Number.isFinite(parsed)) {
        return parsed;
      }
    }
  }
  return null;
}

function toDefaultCampaign(): ActiveCampaignResponse {
  const preset = SEASONAL_PRESETS.default;
  return {
    maChienDich: preset.maChienDich,
    tenChienDich: preset.tenChienDich,
    duongDanSlug: preset.duongDanSlug,
    dipLe: preset.dipLe,
    khoaGiaoDien: preset.khoaGiaoDien,
    hieuUngDong: preset.hieuUngDong,
    mauChuDao: preset.mauChuDao,
    bannerUrl: preset.bannerUrl,
    bannerDesktopUrl: preset.bannerDesktopUrl,
    bannerMobileUrl: preset.bannerMobileUrl,
    ngayBatDau: preset.ngayBatDau,
    ngayKetThuc: preset.ngayKetThuc,
  };
}

export function normalizeActiveCampaign(raw: unknown): ActiveCampaignResponse {
  if (!isRecord(raw)) {
    return toDefaultCampaign();
  }

  const rawThemeKey = readStringField(raw, [
    "khoaGiaoDien",
    "khoa_giao_dien",
    "themeKey",
    "theme_key",
  ]);
  const khoaGiaoDien = isThemeKey(rawThemeKey) ? rawThemeKey : "default";
  const matchedPreset = SEASONAL_PRESETS[khoaGiaoDien];

  const rawEffect = readStringField(raw, [
    "hieuUngDong",
    "hieu_ung_dong",
    "effectType",
    "effect_type",
  ]);
  const hieuUngDong = isEffectType(rawEffect)
    ? rawEffect
    : matchedPreset.hieuUngDong;

  const maChienDich = readNumberField(raw, [
    "maChienDich",
    "ma_chien_dich",
    "id",
  ]);

  const tenChienDich =
    readStringField(raw, ["tenChienDich", "ten_chien_dich", "name", "title"]) ??
    matchedPreset.tenChienDich;

  const duongDanSlug =
    readStringField(raw, ["duongDanSlug", "duong_dan_slug", "slug"]) ??
    matchedPreset.duongDanSlug;

  const dipLe =
    readStringField(raw, ["dipLe", "dip_le", "occasion"]) ?? matchedPreset.dipLe;

  const mauChuDao =
    readStringField(raw, [
      "mauChuDao",
      "mau_chu_dao",
      "primaryColor",
      "primary_color",
    ]) ?? matchedPreset.mauChuDao;

  const bannerUrl = readStringField(raw, ["bannerUrl", "banner_url"]);
  const bannerDesktopUrl = readStringField(raw, [
    "bannerDesktopUrl",
    "banner_desktop_url",
  ]);
  const bannerMobileUrl = readStringField(raw, [
    "bannerMobileUrl",
    "banner_mobile_url",
  ]);
  const ngayBatDau = readStringField(raw, [
    "ngayBatDau",
    "ngay_bat_dau",
    "startDate",
  ]);
  const ngayKetThuc = readStringField(raw, [
    "ngayKetThuc",
    "ngay_ket_thuc",
    "endDate",
  ]);

  return {
    maChienDich,
    tenChienDich,
    duongDanSlug,
    dipLe,
    khoaGiaoDien,
    hieuUngDong,
    mauChuDao,
    bannerUrl,
    bannerDesktopUrl,
    bannerMobileUrl,
    ngayBatDau,
    ngayKetThuc,
  };
}

function normalizeCampaignVoucher(raw: unknown): CampaignVoucherSummary | null {
  if (!isRecord(raw)) {
    return null;
  }

  const maCode = readStringField(raw, ["maCode", "ma_code", "code"]);
  if (!maCode) {
    return null;
  }

  return {
    maVoucher: readNumberField(raw, ["maVoucher", "ma_voucher", "id"]),
    maCode,
    moTa: readStringField(raw, ["moTa", "mo_ta", "description"]),
    loaiGiam:
      readStringField(raw, ["loaiGiam", "loai_giam", "discountType"]) ??
      "FIXED",
    giaTriGiam: readNumberField(raw, [
      "giaTriGiam",
      "gia_tri_giam",
      "discountValue",
    ]),
    giamToiDa: readNullableNumberField(raw, [
      "giamToiDa",
      "giam_toi_da",
      "maxDiscount",
    ]),
    donToiThieu: readNullableNumberField(raw, [
      "donToiThieu",
      "don_toi_thieu",
      "minOrderAmount",
    ]),
    ngayBatDau: readStringField(raw, ["ngayBatDau", "ngay_bat_dau"]),
    ngayHetHan: readStringField(raw, ["ngayHetHan", "ngay_het_han"]),
  };
}

/**
 * Helper fetch an toàn trên Server (Server Component, generateMetadata, sitemap.ts):
 * - Có timeout 4s chống treo build
 * - Bắt mọi lỗi (404, 5xx, ECONNREFUSED khi Backend chưa bật) và trả về null
 */
export async function fetchApiServerSafe<T>(
  endpoint: string,
  revalidateSeconds = 60
): Promise<T | null> {
  const prefixed = endpoint.startsWith("/") ? endpoint : `/${endpoint}`;
  const url = `${SERVER_API_BASE_URL}${prefixed}`;

  try {
    const response = await fetch(url, {
      method: "GET",
      signal: AbortSignal.timeout(4000),
      next: { revalidate: revalidateSeconds },
    });

    if (!response.ok) {
      return null;
    }

    const payload: unknown = await response.json();
    if (isRecord(payload) && payload.success === true && "data" in payload) {
      return payload.data as T;
    }

    return null;
  } catch {
    return null;
  }
}

export async function getActiveCampaign(): Promise<ActiveCampaignResponse> {
  try {
    const response = await apiRequest<unknown>("/campaigns/active", {
      method: "GET",
      includeAuth: false,
    });
    return normalizeActiveCampaign(response.data);
  } catch {
    // Fallback an toàn khi Backend chưa mở API-06 (404) hoặc mất mạng
    return toDefaultCampaign();
  }
}

export async function getActiveCampaignServer(): Promise<ActiveCampaignResponse | null> {
  const raw = await fetchApiServerSafe<unknown>("/campaigns/active");
  if (!raw || !isRecord(raw)) {
    return null;
  }
  const normalized = normalizeActiveCampaign(raw);
  if (!normalized.duongDanSlug) {
    return null;
  }
  return normalized;
}

export async function getCampaignBySlug(
  slug: string
): Promise<CampaignDetailResponse | null> {
  const trimmedSlug = slug.trim();
  if (!trimmedSlug) {
    return null;
  }

  const raw = await fetchApiServerSafe<unknown>(
    `/campaigns/${encodeURIComponent(trimmedSlug)}`
  );

  if (!raw || !isRecord(raw) || !isRecord(raw.chiTietChienDich)) {
    return null;
  }

  const chiTietChienDich = normalizeActiveCampaign(raw.chiTietChienDich);

  const danhSachHopQua = Array.isArray(raw.danhSachHopQua)
    ? (raw.danhSachHopQua as ProductSummaryResponse[])
    : [];

  const rawVouchers = Array.isArray(raw.danhSachVoucher)
    ? raw.danhSachVoucher
    : [];
  const danhSachVoucher: CampaignVoucherSummary[] = [];
  for (const item of rawVouchers) {
    const parsed = normalizeCampaignVoucher(item);
    if (parsed) {
      danhSachVoucher.push(parsed);
    }
  }

  return {
    chiTietChienDich,
    danhSachHopQua,
    danhSachVoucher,
  };
}
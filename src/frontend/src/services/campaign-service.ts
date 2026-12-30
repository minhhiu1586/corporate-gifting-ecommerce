import { apiRequest } from "@/lib/api-client";
import {
  isEffectType,
  isThemeKey,
  SEASONAL_PRESETS,
  type ActiveCampaignResponse,
} from "@/types/campaign";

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

  const maChienDich = readNumberField(raw, ["maChienDich", "ma_chien_dich", "id"]);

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
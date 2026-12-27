import { apiRequest } from "@/lib/api-client";
import {
  isEffectType,
  isThemeKey,
  SEASONAL_PRESETS,
  type ActiveCampaign,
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

function toDefaultCampaign(): ActiveCampaign {
  const preset = SEASONAL_PRESETS.default;
  return {
    tenChienDich: preset.tenChienDich,
    khoaGiaoDien: preset.khoaGiaoDien,
    hieuUngDong: preset.hieuUngDong,
    mauChuDao: preset.mauChuDao,
    bannerUrl: preset.bannerUrl,
  };
}

export function normalizeActiveCampaign(raw: unknown): ActiveCampaign {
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

  const tenChienDich =
    readStringField(raw, ["tenChienDich", "ten_chien_dich", "name", "title"]) ??
    matchedPreset.tenChienDich;

  const mauChuDao =
    readStringField(raw, [
      "mauChuDao",
      "mau_chu_dao",
      "primaryColor",
      "primary_color",
    ]) ?? matchedPreset.mauChuDao;

  const bannerUrl = readStringField(raw, ["bannerUrl", "banner_url"]);

  return {
    tenChienDich,
    khoaGiaoDien,
    hieuUngDong,
    mauChuDao,
    bannerUrl,
  };
}

export async function getActiveCampaign(): Promise<ActiveCampaign> {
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
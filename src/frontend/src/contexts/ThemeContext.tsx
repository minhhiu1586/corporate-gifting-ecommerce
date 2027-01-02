"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { getActiveCampaign } from "@/services/campaign-service";
import {
  SEASONAL_PRESETS,
  type ActiveCampaign,
  type EffectType,
  type ThemeKey,
} from "@/types/campaign";

const EFFECT_STORAGE_KEY = "qtv_effect_enabled";

export interface ThemeContextValue {
  campaign: ActiveCampaign;
  themeKey: ThemeKey;
  effectType: EffectType;
  effectEnabled: boolean;
  prefersReducedMotion: boolean;
  isLoadingCampaign: boolean;
  isPreviewMode: boolean;
  toggleEffect: () => void;
  setPreviewTheme: (key: ThemeKey) => void;
  resetPreviewTheme: () => void;
}

const DEFAULT_ACTIVE_CAMPAIGN: ActiveCampaign = {
  maChienDich: SEASONAL_PRESETS.default.maChienDich,
  tenChienDich: SEASONAL_PRESETS.default.tenChienDich,
  duongDanSlug: SEASONAL_PRESETS.default.duongDanSlug,
  dipLe: SEASONAL_PRESETS.default.dipLe,
  khoaGiaoDien: SEASONAL_PRESETS.default.khoaGiaoDien,
  hieuUngDong: SEASONAL_PRESETS.default.hieuUngDong,
  mauChuDao: SEASONAL_PRESETS.default.mauChuDao,
  bannerUrl: SEASONAL_PRESETS.default.bannerUrl,
  bannerDesktopUrl: SEASONAL_PRESETS.default.bannerDesktopUrl,
  bannerMobileUrl: SEASONAL_PRESETS.default.bannerMobileUrl,
  ngayBatDau: SEASONAL_PRESETS.default.ngayBatDau,
  ngayKetThuc: SEASONAL_PRESETS.default.ngayKetThuc,
};

const ThemeContext = createContext<ThemeContextValue | undefined>(undefined);

interface ThemeProviderProps {
  children: ReactNode;
}

function readStoredEffectPreference(): boolean | null {
  if (typeof window === "undefined") {
    return null;
  }
  try {
    const stored = window.sessionStorage.getItem(EFFECT_STORAGE_KEY);
    if (stored === "true") {
      return true;
    }
    if (stored === "false") {
      return false;
    }
    return null;
  } catch {
    return null;
  }
}

function writeStoredEffectPreference(enabled: boolean): void {
  if (typeof window === "undefined") {
    return;
  }
  try {
    window.sessionStorage.setItem(
      EFFECT_STORAGE_KEY,
      enabled ? "true" : "false"
    );
  } catch {
    // Bỏ qua khi trình duyệt ở chế độ hạn chế sessionStorage
  }
}

export function ThemeProvider({ children }: ThemeProviderProps) {
  const [backendCampaign, setBackendCampaign] = useState<ActiveCampaign>(
    DEFAULT_ACTIVE_CAMPAIGN
  );
  const [previewThemeKey, setPreviewThemeKey] = useState<ThemeKey | null>(null);
  const [isLoadingCampaign, setIsLoadingCampaign] = useState<boolean>(true);
  const [prefersReducedMotion, setPrefersReducedMotion] =
    useState<boolean>(false);
  const [effectEnabled, setEffectEnabled] = useState<boolean>(false);

  const isPreviewMode = previewThemeKey !== null;
  const themeKey: ThemeKey = previewThemeKey ?? backendCampaign.khoaGiaoDien;
  const effectType: EffectType = previewThemeKey
    ? SEASONAL_PRESETS[previewThemeKey].hieuUngDong
    : backendCampaign.hieuUngDong;

  // Giữ nguyên thông tin chiến dịch gốc từ Backend (maChienDich, duongDanSlug, ...)
  // và chỉ ghi đè thuộc tính hiển thị khi đang bật preview theme
  const campaign = useMemo<ActiveCampaign>(() => {
    if (!previewThemeKey) {
      return backendCampaign;
    }
    const preset = SEASONAL_PRESETS[previewThemeKey];
    return {
      ...backendCampaign,
      khoaGiaoDien: preset.khoaGiaoDien,
      hieuUngDong: preset.hieuUngDong,
      mauChuDao: preset.mauChuDao,
    };
  }, [backendCampaign, previewThemeKey]);

  // Đồng bộ thuộc tính data-theme lên thẻ <html>
  useEffect(() => {
    document.documentElement.setAttribute("data-theme", themeKey);
  }, [themeKey]);

  // Đọc prefers-reduced-motion và sessionStorage("qtv_effect_enabled") sau khi mount
  useEffect(() => {
    const mediaQuery = window.matchMedia("(prefers-reduced-motion: reduce)");

    const applyMotionPreference = (reduced: boolean) => {
      setPrefersReducedMotion(reduced);
      if (reduced) {
        setEffectEnabled(false);
        return;
      }
      const storedPreference = readStoredEffectPreference();
      setEffectEnabled(storedPreference ?? true);
    };

    applyMotionPreference(mediaQuery.matches);

    const handleChange = (event: MediaQueryListEvent) => {
      applyMotionPreference(event.matches);
    };

    mediaQuery.addEventListener("change", handleChange);
    return () => {
      mediaQuery.removeEventListener("change", handleChange);
    };
  }, []);

  // Tự động nạp chiến dịch đang hoạt động từ GET /api/v1/campaigns/active
  useEffect(() => {
    let isMounted = true;

    async function loadActiveCampaign(): Promise<void> {
      const active = await getActiveCampaign();
      if (isMounted) {
        setBackendCampaign(active);
        setIsLoadingCampaign(false);
      }
    }

    void loadActiveCampaign();
    const reload = () => { setPreviewThemeKey(null); void loadActiveCampaign(); };
    window.addEventListener("qtv:campaign", reload);
    return () => {
      window.removeEventListener("qtv:campaign",reload);
      isMounted = false;
    };
  }, []);

  const toggleEffect = useCallback(() => {
    if (prefersReducedMotion) {
      setEffectEnabled(false);
      writeStoredEffectPreference(false);
      return;
    }

    setEffectEnabled((prev) => {
      const next = !prev;
      writeStoredEffectPreference(next);
      return next;
    });
  }, [prefersReducedMotion]);

  const setPreviewTheme = useCallback((key: ThemeKey) => {
    setPreviewThemeKey(key);
  }, []);

  const resetPreviewTheme = useCallback(() => {
    setPreviewThemeKey(null);
  }, []);

  const value = useMemo<ThemeContextValue>(
    () => ({
      campaign,
      themeKey,
      effectType,
      effectEnabled: prefersReducedMotion ? false : effectEnabled,
      prefersReducedMotion,
      isLoadingCampaign,
      isPreviewMode,
      toggleEffect,
      setPreviewTheme,
      resetPreviewTheme,
    }),
    [
      campaign,
      themeKey,
      effectType,
      effectEnabled,
      prefersReducedMotion,
      isLoadingCampaign,
      isPreviewMode,
      toggleEffect,
      setPreviewTheme,
      resetPreviewTheme,
    ]
  );

  return (
    <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
  );
}

export function useTheme(): ThemeContextValue {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error("useTheme phải được sử dụng bên trong ThemeProvider.");
  }
  return context;
}
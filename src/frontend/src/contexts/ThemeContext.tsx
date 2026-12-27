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
}

const DEFAULT_ACTIVE_CAMPAIGN: ActiveCampaign = {
  tenChienDich: SEASONAL_PRESETS.default.tenChienDich,
  khoaGiaoDien: SEASONAL_PRESETS.default.khoaGiaoDien,
  hieuUngDong: SEASONAL_PRESETS.default.hieuUngDong,
  mauChuDao: SEASONAL_PRESETS.default.mauChuDao,
  bannerUrl: SEASONAL_PRESETS.default.bannerUrl,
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
  const [campaign, setCampaign] = useState<ActiveCampaign>(
    DEFAULT_ACTIVE_CAMPAIGN
  );
  const [isLoadingCampaign, setIsLoadingCampaign] = useState<boolean>(true);
  const [isPreviewMode, setIsPreviewMode] = useState<boolean>(false);
  const [prefersReducedMotion, setPrefersReducedMotion] =
    useState<boolean>(false);
  const [effectEnabled, setEffectEnabled] = useState<boolean>(false);

  const themeKey = campaign.khoaGiaoDien;
  const effectType = campaign.hieuUngDong;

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
        setCampaign(active);
        setIsPreviewMode(false);
        setIsLoadingCampaign(false);
      }
    }

    void loadActiveCampaign();

    return () => {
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
    const preset = SEASONAL_PRESETS[key];
    setCampaign({
      tenChienDich: preset.tenChienDich,
      khoaGiaoDien: preset.khoaGiaoDien,
      hieuUngDong: preset.hieuUngDong,
      mauChuDao: preset.mauChuDao,
      bannerUrl: preset.bannerUrl,
    });
    setIsPreviewMode(true);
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
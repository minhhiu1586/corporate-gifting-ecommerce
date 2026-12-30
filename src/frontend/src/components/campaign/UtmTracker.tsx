"use client";

import { useEffect } from "react";
import { usePathname, useSearchParams } from "next/navigation";

const UTM_STORAGE_KEY = "qtv_utm_attribution";

const UTM_KEYS = [
  "utm_source",
  "utm_medium",
  "utm_campaign",
  "utm_content",
  "utm_term",
] as const;

type UtmKey = (typeof UTM_KEYS)[number];

interface UtmAttributionPayload {
  utm_source?: string;
  utm_medium?: string;
  utm_campaign?: string;
  utm_content?: string;
  utm_term?: string;
  campaignSlug: string;
  landingPath: string;
}

interface UtmTrackerProps {
  campaignSlug: string;
}

export function UtmTracker({ campaignSlug }: UtmTrackerProps) {
  const searchParams = useSearchParams();
  const pathname = usePathname();

  useEffect(() => {
    const utms: Partial<Record<UtmKey, string>> = {};
    let hasAtLeastOneUtm = false;

    for (const key of UTM_KEYS) {
      const value = searchParams.get(key)?.trim();
      if (value && value.length > 0) {
        utms[key] = value;
        hasAtLeastOneUtm = true;
      }
    }

    if (!hasAtLeastOneUtm) {
      return;
    }

    const payload: UtmAttributionPayload = {
      ...utms,
      campaignSlug,
      landingPath: pathname,
    };

    try {
      window.sessionStorage.setItem(UTM_STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Bỏ qua an toàn khi trình duyệt ẩn danh chặn sessionStorage
    }
  }, [searchParams, pathname, campaignSlug]);

  return null;
}
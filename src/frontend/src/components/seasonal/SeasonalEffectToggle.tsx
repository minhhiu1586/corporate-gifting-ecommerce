"use client";

import { Sparkles } from "lucide-react";
import { useTheme } from "@/contexts/ThemeContext";

interface SeasonalEffectToggleProps {
  showDefaultNote?: boolean;
  className?: string;
}

export function SeasonalEffectToggle({
  showDefaultNote = false,
  className = "",
}: SeasonalEffectToggleProps) {
  const {
    themeKey,
    effectType,
    effectEnabled,
    prefersReducedMotion,
    toggleEffect,
  } = useTheme();

  if (themeKey === "default" || effectType === "none") {
    if (!showDefaultNote) {
      return null;
    }
    return (
      <span
        className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border border-border bg-page px-3 py-1.5 text-xs font-medium text-muted-foreground ${className}`}
      >
        <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
        <span>Hiệu ứng: Không áp dụng</span>
      </span>
    );
  }

  const isDisabledByOS = prefersReducedMotion;

  return (
    <button
      type="button"
      onClick={toggleEffect}
      disabled={isDisabledByOS}
      aria-pressed={effectEnabled}
      title={
        isDisabledByOS
          ? "Hệ thống đang bật chế độ Giảm chuyển động (prefers-reduced-motion)"
          : "Bật hoặc tắt hiệu ứng mùa vụ trong phiên này"
      }
      className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border px-3 py-1.5 text-xs font-semibold transition ${
        effectEnabled
          ? "border-primary bg-primary text-white hover:opacity-95"
          : "border-border bg-surface text-ink hover:bg-page"
      } disabled:cursor-not-allowed disabled:opacity-60 ${className}`}
    >
      <Sparkles className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      <span>
        {isDisabledByOS
          ? "Hiệu ứng: Tắt (OS)"
          : effectEnabled
            ? "Hiệu ứng: Bật"
            : "Hiệu ứng: Tắt"}
      </span>
    </button>
  );
}
"use client";

import { useState } from "react";
import { Palette, X } from "lucide-react";
import { useTheme } from "@/contexts/ThemeContext";
import {
  SEASONAL_PRESETS,
  THEME_KEYS,
  type ThemeKey,
} from "@/types/campaign";

export function DevThemeSwitcher() {
  const { themeKey, setPreviewTheme, isPreviewMode } = useTheme();
  const [isOpen, setIsOpen] = useState<boolean>(false);

  if (process.env.NODE_ENV !== "development") {
    return null;
  }

  const handleSelect = (key: ThemeKey) => {
    setPreviewTheme(key);
  };

  return (
    <aside
      aria-label="Công cụ chuyển nhanh Seasonal Theme (Development)"
      className="fixed right-4 bottom-4 z-50 flex flex-col items-end gap-2"
    >
      {isOpen ? (
        <div className="w-64 rounded-2xl border border-border bg-surface p-3 shadow-lg">
          <div className="mb-2.5 flex items-center justify-between border-b border-border pb-2">
            <div>
              <p className="text-xs font-bold text-ink">
                DEV Theme Switcher
              </p>
              <p className="text-[11px] text-muted-foreground">
                {isPreviewMode ? "Đang xem trước client" : "Theo API / Mặc định"}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setIsOpen(false)}
              aria-label="Đóng bảng chuyển theme"
              className="rounded-lg p-1 text-muted-foreground transition hover:bg-page hover:text-ink"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 gap-1.5">
            {THEME_KEYS.map((key) => {
              const preset = SEASONAL_PRESETS[key];
              const isActive = themeKey === key;

              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => handleSelect(key)}
                  className={`flex items-center justify-between rounded-xl border px-3 py-2 text-left text-xs font-medium transition ${
                    isActive
                      ? "border-primary bg-primary text-white"
                      : "border-border bg-page text-ink hover:bg-surface"
                  }`}
                >
                  <span className="flex items-center gap-2">
                    <span
                      className="h-3 w-3 shrink-0 rounded-full border border-white/60"
                      style={{ backgroundColor: preset.mauChuDao }}
                      aria-hidden="true"
                    />
                    <span>{preset.nhanDipLe}</span>
                  </span>
                  <span
                    className={`font-mono text-[10px] ${
                      isActive ? "text-white/85" : "text-muted-foreground"
                    }`}
                  >
                    {key}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      ) : null}

      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        className="inline-flex items-center gap-2 rounded-full border border-border bg-primary px-3.5 py-2 text-xs font-semibold text-white shadow-md transition hover:opacity-95"
      >
        <Palette className="h-4 w-4" aria-hidden="true" />
        <span>Theme: {SEASONAL_PRESETS[themeKey].nhanDipLe}</span>
      </button>
    </aside>
  );
}
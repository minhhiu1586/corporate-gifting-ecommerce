"use client";

import Link from "next/link";
import { ArrowUpRight, ChevronDown, Eye, RotateCcw } from "lucide-react";
import { useEffect } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { useTheme } from "@/contexts/ThemeContext";
import { seasons } from "@/config/shop";
import { THEME_KEYS, isThemeKey } from "@/types/campaign";

const previewKey = "qtv_admin_preview";

export function DevThemeSwitcher() {
  const {themeKey, isPreviewMode, setPreviewTheme, resetPreviewTheme} = useTheme();
  const { user, isLoading } = useAuth();
  const canPreview = process.env.NODE_ENV === "development" && !isLoading && user?.vaiTro === "ADMIN";

  useEffect(() => {
    if (isLoading) return;
    const clear = () => {
      resetPreviewTheme();
      sessionStorage.removeItem(previewKey);
    };
    if (!canPreview) {
      clear();
      return;
    }
    const saved = sessionStorage.getItem(previewKey);
    if (saved && isThemeKey(saved)) setPreviewTheme(saved);
    window.addEventListener("qtv:campaign", clear);
    return () => window.removeEventListener("qtv:campaign", clear);
  }, [canPreview, isLoading, resetPreviewTheme, setPreviewTheme]);

  if (!canPreview) return null;

  function reset() {
    resetPreviewTheme();
    sessionStorage.removeItem(previewKey);
  }

  return <aside aria-label="Giao diện quản trị" className="bg-[#261c2b] text-sm text-white">
    <div className="mx-auto flex max-w-[1440px] flex-wrap items-center gap-x-4 gap-y-2 px-4 py-2 lg:px-8">
      <label htmlFor="admin-preview" className="flex items-center gap-2 font-semibold">
        <Eye size={18} aria-hidden="true"/>Xem thử
      </label>
      <div className="relative order-3 w-full sm:order-none sm:w-52">
      <select id="admin-preview" aria-describedby="preview-scope"
        className="min-h-11 w-full cursor-pointer appearance-none rounded-lg border border-white/25 bg-[#403345] pl-3 pr-9 text-base text-white focus-visible:outline-2 focus-visible:outline-white sm:text-sm"
        value={isPreviewMode ? themeKey : "auto"}
      onChange={event => {
        const key = event.target.value;
        if (isThemeKey(key)) {
          setPreviewTheme(key);
          sessionStorage.setItem(previewKey, key);
        } else {
          reset();
        }
      }}>
      <option value="auto">Giao diện đang dùng</option>
      {THEME_KEYS.map(key => <option key={key} value={key}>{key === "default" ? "Ngày thường" : seasons[key].label}</option>)}
      </select>
      <ChevronDown aria-hidden="true" size={16} className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2"/>
      </div>
      <div className="order-4 flex items-center gap-3 sm:order-none">
        <span id="preview-scope" role="status" className={isPreviewMode ? "text-amber-200" : "sr-only"}>
          Chỉ hiển thị trong tab này
        </span>
        {isPreviewMode && <button type="button" onClick={reset} className="flex min-h-11 items-center gap-1.5 font-medium hover:underline">
          <RotateCcw size={15} aria-hidden="true"/>Thoát xem thử
        </button>}
      </div>
      <Link href="/admin/store?tab=campaigns" className="ml-auto inline-flex min-h-11 items-center gap-1.5 rounded-lg bg-white px-3 font-semibold text-[#442035] hover:bg-rose-100">
        Quản lý chiến dịch <ArrowUpRight size={16} aria-hidden="true"/>
      </Link>
    </div>
  </aside>;
}

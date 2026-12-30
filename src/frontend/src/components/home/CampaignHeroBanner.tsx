"use client";

import { useState } from "react";
import { StoreLink as Link } from "@/components/layout/StoreLink";
import {
  ArrowRight,
  BadgePercent,
  FileSpreadsheet,
  Gift,
  Palette,
  QrCode,
  Sparkles,
} from "lucide-react";
import { CampaignCountdown } from "@/components/home/CampaignCountdown";
import { buttonVariants } from "@/components/ui/button";
import { useTheme } from "@/contexts/ThemeContext";
import { cn } from "@/lib/utils";
import { SEASONAL_PRESETS } from "@/types/campaign";

function isValidBannerUrl(url: string | null | undefined): url is string {
  if (!url) {
    return false;
  }
  const trimmed = url.trim();
  return (
    trimmed.startsWith("http://") ||
    trimmed.startsWith("https://") ||
    trimmed.startsWith("/assets/")
  );
}

export function CampaignHeroBanner() {
  const { campaign, themeKey, isLoadingCampaign } = useTheme();
  const [failedUrls, setFailedUrls] = useState<Record<string, boolean>>({});

  const preset = SEASONAL_PRESETS[themeKey];
  const desktopBannerSrc =
    campaign.bannerDesktopUrl ?? campaign.bannerUrl ?? null;
  const mobileBannerSrc =
    campaign.bannerMobileUrl ?? campaign.bannerUrl ?? desktopBannerSrc;

  const canShowDesktopBanner =
    isValidBannerUrl(desktopBannerSrc) && !failedUrls[desktopBannerSrc];
  const canShowMobileBanner =
    isValidBannerUrl(mobileBannerSrc) && !failedUrls[mobileBannerSrc];

  const markUrlFailed = (url: string) => {
    setFailedUrls((prev) => (prev[url] ? prev : { ...prev, [url]: true }));
  };

  // Đảm bảo độ tương phản WCAG AA trên nút phụ màu --accent (riêng noel #DC2626 dùng chữ trắng)
  const accentButtonTextClass =
    themeKey === "noel" ? "text-white" : "text-ink";

  const collectionHref = campaign.dipLe
    ? `/products?dipLe=${encodeURIComponent(campaign.dipLe)}`
    : "/products";

  return (
    <section
      aria-label="Chiến dịch quà tặng nổi bật"
      className="relative overflow-hidden rounded-3xl border border-border bg-primary text-white shadow-sm"
      style={{
        backgroundImage:
          "linear-gradient(135deg, var(--primary) 0%, color-mix(in srgb, var(--primary) 78%, #000000) 68%, color-mix(in srgb, var(--primary) 62%, var(--accent)) 100%)",
      }}
    >
      {/* Ảnh banner Desktop */}
      {canShowDesktopBanner ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={desktopBannerSrc}
          alt={campaign.tenChienDich}
          onError={() => markUrlFailed(desktopBannerSrc)}
          className="pointer-events-none absolute inset-0 hidden h-full w-full object-cover md:block"
        />
      ) : null}

      {/* Ảnh banner Mobile */}
      {canShowMobileBanner ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={mobileBannerSrc}
          alt={campaign.tenChienDich}
          onError={() => markUrlFailed(mobileBannerSrc)}
          className="pointer-events-none absolute inset-0 block h-full w-full object-cover md:hidden"
        />
      ) : null}

      {/* Lớp phủ tăng độ tương phản chữ trên ảnh nền */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-gradient-to-r from-black/70 via-black/45 to-black/25"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 -right-24 h-72 w-72 rounded-full bg-accent/25 blur-3xl"
      />

      <div className="relative z-10 px-6 py-10 sm:px-10 sm:py-14 lg:px-12 lg:py-16">
        <div className="max-w-3xl space-y-5">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-accent bg-black/30 px-3.5 py-1 text-xs font-semibold text-white backdrop-blur-xs">
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              <span>
                {isLoadingCampaign
                  ? "Đang đồng bộ chiến dịch..."
                  : `Chiến dịch: ${preset.nhanDipLe}`}
              </span>
            </span>
          </div>

          <h1 className="font-serif text-3xl leading-tight font-bold text-white sm:text-4xl lg:text-5xl">
            {campaign.tenChienDich}
          </h1>

          <p className="max-w-2xl text-sm leading-relaxed text-white/90 sm:text-base">
            {preset.moTaNgan}
          </p>

          {/* 3 thông điệp giá trị B2B */}
          <ul className="grid grid-cols-1 gap-2.5 pt-1 text-xs font-medium text-white/95 sm:grid-cols-3 sm:text-sm">
            <li className="flex items-center gap-2 rounded-xl border border-white/15 bg-black/25 px-3 py-2 backdrop-blur-xs">
              <BadgePercent
                className="h-4 w-4 shrink-0 text-amber-200"
                aria-hidden="true"
              />
              <span>Chiết khấu theo số lượng</span>
            </li>
            <li className="flex items-center gap-2 rounded-xl border border-white/15 bg-black/25 px-3 py-2 backdrop-blur-xs">
              <QrCode
                className="h-4 w-4 shrink-0 text-amber-200"
                aria-hidden="true"
              />
              <span>In logo &amp; Thiệp QR</span>
            </li>
            <li className="flex items-center gap-2 rounded-xl border border-white/15 bg-black/25 px-3 py-2 backdrop-blur-xs">
              <FileSpreadsheet
                className="h-4 w-4 shrink-0 text-amber-200"
                aria-hidden="true"
              />
              <span>Giao nhiều địa chỉ CSV</span>
            </li>
          </ul>

          {/* Đồng hồ đếm ngược Client-side (chỉ hiện khi có ngayKetThuc hợp lệ) */}
          <div>
            <CampaignCountdown endDateIso={campaign.ngayKetThuc} />
          </div>

          {/* 2 nút CTA chính */}
          <div className="flex flex-wrap gap-3 pt-2">
            <Link
              href={collectionHref}
              className={cn(
                buttonVariants({ size: "lg" }),
                "bg-accent font-bold shadow-sm hover:opacity-95",
                accentButtonTextClass
              )}
            >
              <Gift className="h-4 w-4" aria-hidden="true" />
              <span>Khám phá bộ sưu tập</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>

            <Link
              href="/studio"
              className={cn(
                buttonVariants({ variant: "outline", size: "lg" }),
                "border-white/40 bg-white/10 font-semibold text-white hover:bg-white/20 hover:text-white"
              )}
            >
              <Palette className="h-4 w-4" aria-hidden="true" />
              <span>Thiết kế thiệp ngay</span>
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
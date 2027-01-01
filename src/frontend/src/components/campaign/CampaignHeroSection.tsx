"use client";

import { seasons } from "@/config/shop";
import { useState } from "react";
import { StoreLink as Link } from "@/components/layout/StoreLink";
import {
  ArrowDown,
  CalendarRange,
  Gift,
  Palette,
  Sparkles,
} from "lucide-react";
import { CampaignCountdown } from "@/components/home/CampaignCountdown";
import { buttonVariants } from "@/components/ui/button";
import { formatOccasionLabel } from "@/lib/catalog-utils";
import { formatIsoDateRange } from "@/lib/date-utils";
import { cn } from "@/lib/utils";
import {
  type ActiveCampaignResponse,
} from "@/types/campaign";

interface CampaignHeroSectionProps {
  campaign: ActiveCampaignResponse;
}

function isDisplayableUrl(url: string | null | undefined): url is string {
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

export function CampaignHeroSection({ campaign }: CampaignHeroSectionProps) {
  const [failedUrls, setFailedUrls] = useState<Record<string, boolean>>({});

  const photo = seasons[campaign.khoaGiaoDien].photo;
  const desktopSrc = campaign.bannerDesktopUrl ?? campaign.bannerUrl ?? null;
  const mobileSrc = campaign.bannerMobileUrl ?? campaign.bannerUrl ?? desktopSrc;

  const canShowDesktop = isDisplayableUrl(desktopSrc) && !failedUrls[desktopSrc];
  const canShowMobile = isDisplayableUrl(mobileSrc) && !failedUrls[mobileSrc];

  const markFailed = (url: string) => {
    setFailedUrls((prev) => (prev[url] ? prev : { ...prev, [url]: true }));
  };

  const occasionLabel = formatOccasionLabel(campaign.dipLe);
  const dateRangeLabel = formatIsoDateRange(
    campaign.ngayBatDau,
    campaign.ngayKetThuc
  );
  return (
    <section
      aria-label={`Banner chiến dịch ${campaign.tenChienDich}`}
      className="relative overflow-hidden rounded-3xl border border-border bg-primary text-white shadow-sm"
      style={{
        backgroundImage:
           "url(/assets/shop/" + photo + ".webp)", backgroundSize:"cover", backgroundPosition:"center",
      }}
    >
      {canShowDesktop ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={desktopSrc}
          alt={campaign.tenChienDich}
          onError={() => markFailed(desktopSrc)}
          className="pointer-events-none absolute inset-0 hidden h-full w-full object-cover md:block"
        />
      ) : null}

      {canShowMobile ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={mobileSrc}
          alt={campaign.tenChienDich}
          onError={() => markFailed(mobileSrc)}
          className="pointer-events-none absolute inset-0 block h-full w-full object-cover md:hidden"
        />
      ) : null}

      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-gradient-to-r from-black/80 via-black/55 to-transparent"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 -right-24 h-72 w-72 rounded-full bg-accent/25 blur-3xl"
      />

      <div className="relative z-10 px-6 py-10 sm:px-10 sm:py-14 lg:px-12 lg:py-16">
        <div className="max-w-3xl space-y-5">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-accent bg-black/35 px-3.5 py-1 text-xs font-semibold text-white backdrop-blur-xs">
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{occasionLabel}</span>
            </span>

            {dateRangeLabel ? (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-black/30 px-3 py-1 text-xs font-medium text-white/95 backdrop-blur-xs">
                <CalendarRange className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{dateRangeLabel}</span>
              </span>
            ) : null}
          </div>

          <h1 className="font-serif text-3xl leading-tight font-bold text-white sm:text-4xl lg:text-5xl">
            {campaign.tenChienDich}
          </h1>

          <div>
            <CampaignCountdown endDateIso={campaign.ngayKetThuc} />
          </div>

          <div className="flex flex-wrap gap-3 pt-2">
            <a
              href="#campaign-products"
              className={cn(
                buttonVariants({ size: "lg" }),
                "bg-accent font-bold shadow-sm hover:opacity-95",
                "text-ink"
              )}
            >
              <Gift className="h-4 w-4" aria-hidden="true" />
              <span>Chọn quà</span>
              <ArrowDown className="h-4 w-4" aria-hidden="true" />
            </a>

            <Link
              href="/studio"
              className={cn(
                buttonVariants({ variant: "outline", size: "lg" }),
                "border-white/40 bg-white/10 font-semibold text-white hover:bg-white/20 hover:text-white"
              )}
            >
              <Palette className="h-4 w-4" aria-hidden="true" />
              <span>Làm thiệp</span>
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
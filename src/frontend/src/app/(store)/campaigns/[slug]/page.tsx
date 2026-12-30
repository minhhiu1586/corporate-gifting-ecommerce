import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ArrowRight, ChevronRight, PackageOpen } from "lucide-react";
import { CampaignHeroSection } from "@/components/campaign/CampaignHeroSection";
import { CampaignVoucherGrid } from "@/components/campaign/CampaignVoucherGrid";
import { UtmTracker } from "@/components/campaign/UtmTracker";
import { ProductCard } from "@/components/catalog/ProductCard";
import { JsonLd } from "@/components/seo/JsonLd";
import { buttonVariants } from "@/components/ui/button";
import { formatOccasionLabel } from "@/lib/catalog-utils";
import {
  absoluteUrl,
  buildCanonical,
  resolveOgImageUrl,
  SITE_NAME,
} from "@/lib/seo";
import { cn } from "@/lib/utils";
import { getCampaignBySlug } from "@/services/campaign-service";
import { SEASONAL_PRESETS } from "@/types/campaign";

interface CampaignDetailPageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({
  params,
}: CampaignDetailPageProps): Promise<Metadata> {
  const { slug } = await params;
  const detail = await getCampaignBySlug(slug);

  if (!detail) {
    return {
      title: "Chiến dịch mùa vụ",
      description: `Khám phá các chiến dịch quà tặng doanh nghiệp mùa lễ tại ${SITE_NAME}.`,
    };
  }

  const { chiTietChienDich } = detail;
  const preset = SEASONAL_PRESETS[chiTietChienDich.khoaGiaoDien];
  const occasionLabel = formatOccasionLabel(chiTietChienDich.dipLe);
  const description = `${chiTietChienDich.tenChienDich} (${occasionLabel}) — ${preset.moTaNgan}`;
  const ogImage = resolveOgImageUrl(
    chiTietChienDich.bannerDesktopUrl || chiTietChienDich.bannerUrl
  );
  const canonicalUrl = buildCanonical(
    `/campaigns/${encodeURIComponent(chiTietChienDich.duongDanSlug || slug)}`
  );

  return {
    title: chiTietChienDich.tenChienDich,
    description,
    alternates: {
      canonical: canonicalUrl,
    },
    openGraph: {
      type: "website",
      locale: "vi_VN",
      siteName: SITE_NAME,
      title: chiTietChienDich.tenChienDich,
      description,
      url: canonicalUrl,
      ...(ogImage
        ? {
            images: [
              {
                url: ogImage,
                alt: chiTietChienDich.tenChienDich,
              },
            ],
          }
        : {}),
    },
  };
}

export default async function CampaignDetailPage({
  params,
}: CampaignDetailPageProps) {
  const { slug } = await params;
  const detail = await getCampaignBySlug(slug);

  if (!detail) {
    notFound();
  }

  const { chiTietChienDich, danhSachHopQua, danhSachVoucher } = detail;
  const effectiveSlug = chiTietChienDich.duongDanSlug || slug;
  const campaignUrl = absoluteUrl(
    `/campaigns/${encodeURIComponent(effectiveSlug)}`
  );
  const preset = SEASONAL_PRESETS[chiTietChienDich.khoaGiaoDien];
  const bannerImageUrl = resolveOgImageUrl(
    chiTietChienDich.bannerDesktopUrl || chiTietChienDich.bannerUrl
  );

  const collectionPageJsonLd: Record<string, unknown> = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: chiTietChienDich.tenChienDich,
    description: preset.moTaNgan,
    url: campaignUrl,
    ...(bannerImageUrl ? { image: bannerImageUrl } : {}),
    isPartOf: {
      "@type": "WebSite",
      name: SITE_NAME,
      url: absoluteUrl("/"),
    },
  };

  const breadcrumbJsonLd: Record<string, unknown> = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      {
        "@type": "ListItem",
        position: 1,
        name: "Trang chủ",
        item: absoluteUrl("/"),
      },
      {
        "@type": "ListItem",
        position: 2,
        name: "Chiến dịch",
        item: absoluteUrl("/products"),
      },
      {
        "@type": "ListItem",
        position: 3,
        name: chiTietChienDich.tenChienDich,
        item: campaignUrl,
      },
    ],
  };

  return (
    <div
      data-theme={chiTietChienDich.khoaGiaoDien}
      className="bg-page text-ink"
    >
      <JsonLd data={collectionPageJsonLd} />
      <JsonLd data={breadcrumbJsonLd} />

      <Suspense fallback={null}>
        <UtmTracker campaignSlug={effectiveSlug} />
      </Suspense>

      <div className="mx-auto max-w-7xl space-y-12 px-4 py-8 sm:px-6 lg:px-8">
        {/* Breadcrumb */}
        <nav
          aria-label="Đường dẫn chiến dịch"
          className="flex flex-wrap items-center gap-1.5 text-xs font-medium text-muted-foreground sm:text-sm"
        >
          <Link href="/" className="transition hover:text-primary">
            Trang chủ
          </Link>
          <ChevronRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <Link href="/products" className="transition hover:text-primary">
            Chiến dịch
          </Link>
          <ChevronRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span className="font-semibold text-ink">
            {chiTietChienDich.tenChienDich}
          </span>
        </nav>

        {/* 1. Campaign Hero */}
        <CampaignHeroSection campaign={chiTietChienDich} />

        {/* 2. Khu vực Mã giảm giá */}
        <CampaignVoucherGrid vouchers={danhSachVoucher} />

        {/* 3. Danh sách hộp quà thuộc chiến dịch */}
        <section
          id="campaign-products"
          aria-label="Danh sách hộp quà thuộc chiến dịch"
          className="scroll-mt-24 space-y-5"
        >
          <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="text-xs font-bold tracking-wider text-primary uppercase">
                Bộ sưu tập chiến dịch
              </p>
              <h2 className="mt-0.5 text-2xl font-bold text-ink">
                Hộp quà nổi bật ({danhSachHopQua.length} sản phẩm)
              </h2>
            </div>

            <Link
              href={
                chiTietChienDich.dipLe
                  ? `/products?dipLe=${encodeURIComponent(chiTietChienDich.dipLe)}`
                  : "/products"
              }
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary underline-offset-4 transition hover:underline"
            >
              <span>Xem tất cả sản phẩm</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>

          {danhSachHopQua.length === 0 ? (
            <div className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-border bg-surface p-12 text-center">
              <PackageOpen
                className="h-10 w-10 text-muted-foreground"
                aria-hidden="true"
              />
              <div className="space-y-1">
                <h3 className="text-base font-bold text-ink">
                  Danh sách hộp quà của chiến dịch đang được cập nhật
                </h3>
                <p className="text-sm text-muted-foreground">
                  Mời bạn khám phá toàn bộ các bộ combo quà tặng doanh nghiệp
                  hiện có.
                </p>
              </div>
              <Link
                href="/products"
                className={cn(
                  buttonVariants({ size: "default" }),
                  "mt-1 bg-primary font-semibold text-white hover:opacity-95"
                )}
              >
                Xem toàn bộ hộp quà
              </Link>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {danhSachHopQua.map((product) => (
                <ProductCard key={product.maHopQua} product={product} />
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
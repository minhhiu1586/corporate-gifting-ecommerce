import { Discovery } from "@/components/home/Discovery";
import { GiftFinder } from "@/components/home/GiftFinder";
import { HotDealsShelf } from "@/components/home/HotDealsShelf";
import type { Metadata } from "next";
import { CampaignHeroBanner } from "@/components/home/CampaignHeroBanner";
import { CorporateOrderProcess } from "@/components/home/CorporateOrderProcess";
import { CustomerReviewsSection } from "@/components/home/CustomerReviewsSection";
import { HomeCatalogSection } from "@/components/home/HomeCatalogSection";
import { ShoppingHelp } from "@/components/home/ShoppingHelp";
import { StoreTrustAndBudgetBar } from "@/components/home/StoreTrustAndBudgetBar";
import { StudioShowcaseSection } from "@/components/home/StudioShowcaseSection";
import { JsonLd } from "@/components/seo/JsonLd";
import {
  DEFAULT_SITE_DESCRIPTION,
  SITE_NAME,
  SITE_URL,
  absoluteUrl,
} from "@/lib/seo";

const HOME_TITLE =
  "Quà Tặng Việt - Quà tặng doanh nghiệp";

export const metadata: Metadata = {
  title: {
    absolute: HOME_TITLE,
  },
  description: DEFAULT_SITE_DESCRIPTION,
  alternates: {
    canonical: "/",
  },
  openGraph: {
    type: "website",
    locale: "vi_VN",
    siteName: SITE_NAME,
    title: HOME_TITLE,
    description: DEFAULT_SITE_DESCRIPTION,
    url: absoluteUrl("/"),
  },
};

export default function StoreHomePage() {
  const organizationJsonLd: Record<string, unknown> = {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: SITE_NAME,
    url: SITE_URL,
  };

  const websiteJsonLd: Record<string, unknown> = {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: SITE_NAME,
    url: SITE_URL,
    potentialAction: {
      "@type": "SearchAction",
      target: `${SITE_URL}/products?q={search_term_string}`,
      "query-input": "required name=search_term_string",
    },
  };

  return (
    <div className="mx-auto max-w-7xl shop-home px-4 py-5 sm:px-6 lg:px-8">
      <JsonLd data={organizationJsonLd} />
      <JsonLd data={websiteJsonLd} />
      <CampaignHeroBanner />
      <Discovery />
      <HotDealsShelf />
      <GiftFinder />
      <StoreTrustAndBudgetBar />
      <HomeCatalogSection />
      <StudioShowcaseSection />
      <CustomerReviewsSection />
      <CorporateOrderProcess />
      <ShoppingHelp />
    </div>
  );
}
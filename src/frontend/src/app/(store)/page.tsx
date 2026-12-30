import type { Metadata } from "next";
import { CampaignHeroBanner } from "@/components/home/CampaignHeroBanner";
import { HomeCatalogSection } from "@/components/home/HomeCatalogSection";
import { StudioShowcaseSection } from "@/components/home/StudioShowcaseSection";
import { JsonLd } from "@/components/seo/JsonLd";
import {
  DEFAULT_SITE_DESCRIPTION,
  SITE_NAME,
  SITE_URL,
  absoluteUrl,
} from "@/lib/seo";

const HOME_TITLE =
  "Quà Tặng Việt — Quà Tặng Doanh Nghiệp B2B & Cá Nhân Hóa Thiệp";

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
    email: "b2b@quatangviet.vn",
    telephone: "+84-1900-6868",
    address: {
      "@type": "PostalAddress",
      streetAddress: "Số 01 Võ Văn Ngân, TP. Thủ Đức",
      addressLocality: "TP. Hồ Chí Minh",
      addressCountry: "VN",
    },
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
    <div className="mx-auto max-w-7xl space-y-12 px-4 py-8 sm:px-6 lg:px-8">
      <JsonLd data={organizationJsonLd} />
      <JsonLd data={websiteJsonLd} />
      <CampaignHeroBanner />
      <HomeCatalogSection />
      <StudioShowcaseSection />
    </div>
  );
}
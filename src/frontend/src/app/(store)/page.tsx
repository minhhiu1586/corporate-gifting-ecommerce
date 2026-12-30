import type { Metadata } from "next";
import { CampaignHeroBanner } from "@/components/home/CampaignHeroBanner";
import { HomeCatalogSection } from "@/components/home/HomeCatalogSection";
import { StudioShowcaseSection } from "@/components/home/StudioShowcaseSection";

export const metadata: Metadata = {
  title: "Quà Tặng Việt — Quà Tặng Doanh Nghiệp B2B & Cá Nhân Hóa Thiệp",
  description:
    "Đặt hộp quà doanh nghiệp chiết khấu bậc 10/30/100 hộp, thiết kế thiệp in logo & QR video trên Canvas Studio, giao nhiều địa chỉ qua CSV.",
};

export default function StoreHomePage() {
  return (
    <div className="mx-auto max-w-7xl space-y-12 px-4 py-8 sm:px-6 lg:px-8">
      <CampaignHeroBanner />
      <HomeCatalogSection />
      <StudioShowcaseSection />
    </div>
  );
}
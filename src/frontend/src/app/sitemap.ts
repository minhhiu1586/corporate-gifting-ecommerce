import type { MetadataRoute } from "next";
import { extractValidIsoDate } from "@/lib/date-utils";
import { absoluteUrl } from "@/lib/seo";
import {
  fetchApiServerSafe,
  getActiveCampaignServer,
} from "@/services/campaign-service";
import type { ProductListResponse } from "@/types/catalog";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const staticEntries: MetadataRoute.Sitemap = [
    {
      url: absoluteUrl("/"),
      changeFrequency: "daily",
      priority: 1,
    },
    {
      url: absoluteUrl("/products"),
      changeFrequency: "daily",
      priority: 0.9,
    },
  ];

  const dynamicEntries: MetadataRoute.Sitemap = [];

  try {
    const [productList, activeCampaign] = await Promise.all([
      fetchApiServerSafe<ProductListResponse>("/products?limit=100&page=1", 300),
      getActiveCampaignServer(),
    ]);

    if (activeCampaign?.duongDanSlug) {
      const campaignLastMod = extractValidIsoDate(activeCampaign.ngayBatDau);
      dynamicEntries.push({
        url: absoluteUrl(
          `/campaigns/${encodeURIComponent(activeCampaign.duongDanSlug)}`
        ),
        ...(campaignLastMod ? { lastModified: campaignLastMod } : {}),
        changeFrequency: "weekly",
        priority: 0.85,
      });
    }

    if (productList && Array.isArray(productList.items)) {
      for (const product of productList.items) {
        if (product.duongDanSlug && product.duongDanSlug.trim().length > 0) {
          dynamicEntries.push({
            url: absoluteUrl(
              `/products/${encodeURIComponent(product.duongDanSlug.trim())}`
            ),
            changeFrequency: "weekly",
            priority: 0.8,
          });
        }
      }
    }
  } catch {
    // Fallback an toàn: luôn trả về tối thiểu các route tĩnh kể cả khi Backend tắt
  }

  return [...staticEntries, ...dynamicEntries];
}
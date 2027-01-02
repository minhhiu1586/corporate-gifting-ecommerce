import type { MetadataRoute } from "next";
import { extractValidIsoDate } from "@/lib/date-utils";
import { absoluteUrl } from "@/lib/seo";
import {
  fetchApiServerSafe,
  getActiveCampaignServer,
} from "@/services/campaign-service";
import type { ProductListResponse } from "@/types/catalog";

async function listProducts() {
  const products = new Map<string, ProductListResponse["items"][number]>();
  const limit = 50;
  for (let page = 1; ; page++) {
    const result = await fetchApiServerSafe<ProductListResponse>(
      `/products?limit=${limit}&page=${page}`, 300
    );
    if (!Array.isArray(result?.items)) break;
    const previousSize = products.size;
    for (const item of result.items) {
      const slug = item.duongDanSlug?.trim();
      if (slug) products.set(slug, item);
    }
    if (result.items.length < limit || products.size === previousSize) break;
  }
  return [...products.keys()];
}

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
      listProducts(),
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

    for (const slug of productList) {
      dynamicEntries.push({
        url: absoluteUrl(`/products/${encodeURIComponent(slug)}`),
        changeFrequency: "weekly",
        priority: 0.8,
      });
    }
  } catch {
    // Fallback an toàn: luôn trả về tối thiểu các route tĩnh kể cả khi Backend tắt
  }

  return [...staticEntries, ...dynamicEntries];
}
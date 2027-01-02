import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/seo";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: ["/", "/products", "/campaigns"],
        disallow: [
          "/admin",
          "/account",
          "/cart",
          "/checkout",
          "/orders",
          "/greeting",
          "/login",
          "/register",
          "/api",
        ],
      },
    ],
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
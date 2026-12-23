import type { MetadataRoute } from "next";
import { SITE_URL } from "./lib/seo";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      // Kişisel / oturuma bağlı sayfaların indekslenmesi anlamsız.
      disallow: [
        "/tr/profile",
        "/en/profile",
        "/tr/cart",
        "/en/cart",
        "/tr/admin",
        "/en/admin",
      ],
    },
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}

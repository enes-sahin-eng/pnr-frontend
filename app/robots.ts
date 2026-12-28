import type { MetadataRoute } from "next";
import { SITE_URL } from "./lib/seo";

/**
 * Sepet, giriş, profil, yönetim ve katalog sayfaları burada ENGELLENMEZ: hepsi noindex taşır
 * ve arama motoru bunu ancak sayfayı okuyabilirse görür. Yapay zeka aramaları da açıktır.
 */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      { userAgent: "*", allow: "/" },
      {
        userAgent: [
          "OAI-SearchBot", "ChatGPT-User", "GPTBot",
          "Claude-SearchBot", "Claude-User", "ClaudeBot",
          "PerplexityBot", "Perplexity-User",
          "Google-Extended", "Applebot-Extended",
        ],
        allow: "/",
      },
    ],
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}

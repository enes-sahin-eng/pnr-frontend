import type { MetadataRoute } from "next";
import { languagesOf, SITE_URL } from "./lib/seo";

const locales = ["tr", "en"] as const;

// Her iki dil için de aynı yolu, karşılıklı hreflang alternatifleriyle üretir.
function localizedEntries(
  path: string,
  options: Pick<
    MetadataRoute.Sitemap[number],
    "changeFrequency" | "priority" | "lastModified"
  > = {},
): MetadataRoute.Sitemap {
  return locales.map((locale) => ({
    url: `${SITE_URL}/${locale}${path}`,
    alternates: { languages: languagesOf(path, SITE_URL) },
    ...options,
  }));
}

/**
 * Bu site bir tasarım atölyesi; ürün kataloğu IdeaSoft mağazasında zaten
 * indeksli. Kopya içerik olmaması için ürün ve kategori sayfaları noindex
 * ve site haritasında yer almaz. Sadece ana sayfa ve atölye listelenir.
 */
export default function sitemap(): MetadataRoute.Sitemap {
  return [
    ...localizedEntries("", { changeFrequency: "weekly", priority: 1 }),
    ...localizedEntries("/customizer", {
      changeFrequency: "monthly",
      priority: 0.9,
    }),
  ];
}

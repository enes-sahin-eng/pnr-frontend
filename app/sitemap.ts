import type { MetadataRoute } from "next";
import { POSTS } from "./lib/blog";
import { languagesOf, SITE_URL } from "./lib/seo";

/**
 * Bu site bir tasarım atölyesi; ürün kataloğu ana mağazada (pnrcantaksesuar.com)
 * zaten indeksli. İki site aynı ürünle yarışmasın diye ürün ve kategori sayfaları
 * noindex ve burada yer almaz.
 *
 * changed: sayfanın içeriğinin gerçekten değiştiği gün. Her yayında değil, metin değişince güncelle.
 */
const PAGES = [
  { path: "", priority: 1, changed: "2026-12-28" },
  { path: "/customizer", priority: 0.8, changed: "2026-12-28" },
  { path: "/nasil-calisir", priority: 0.8, changed: "2026-12-28" },
  { path: "/hakkimizda", priority: 0.8, changed: "2026-12-28" },
  { path: "/blog", priority: 0.8, changed: POSTS.map((p) => p.updated).sort().at(-1)! },
  ...POSTS.map((p) => ({ path: `/blog/${p.slug}`, priority: 0.7, changed: p.updated })),
];

export default function sitemap(): MetadataRoute.Sitemap {
  return PAGES.flatMap(({ path, priority, changed }) =>
    ["tr", "en"].map((lang) => ({
      url: `${SITE_URL}/${lang}${path}`,
      lastModified: changed,
      priority,
      alternates: { languages: languagesOf(path, SITE_URL) },
    })),
  );
}

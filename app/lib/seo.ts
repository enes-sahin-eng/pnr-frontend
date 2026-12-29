import type { Metadata } from "next";
import { BUSINESS } from "./legal";

/** Sitenin asıl adresi; site haritası, paylaşım görseli ve arama ayarları bunu kullanır. */
export const SITE_URL = "https://www.pnrcantatolye.com";

/**
 * Bu sitenin adı. Ana mağazadan (pnrcantaksesuar.com, "PNR Çanta & Aksesuar") bilerek ayrı:
 * Google iki siteye aynı adı vermez. Bu site çanta TASARIMI aramalarını hedefler; "çanta
 * aksesuarları" ana mağazanın kelimesidir, buradaki başlıklara yazılmaz (28.12.2026).
 */
export const SITE_NAME = "PNR Çanta Atölyesi";

/** Google taramasına açıklık. Önizleme yayınında betik kapatır. */
export const SEARCHABLE: Metadata["robots"] = {
  index: true,
  follow: true,
  googleBot: { index: true, follow: true, "max-image-preview": "large", "max-snippet": -1 },
};

/** Bir yolun iki dildeki karşılığı (path: "" ya da "/customizer"). */
export const languagesOf = (path: string, base = "") => ({
  tr: `${base}/tr${path}`,
  en: `${base}/en${path}`,
  "x-default": `${base}/tr${path}`,
});

export const addressOf = (lang: string, path: string): Metadata["alternates"] => ({
  canonical: `/${lang}${path}`,
  languages: languagesOf(path),
});

const SHARE_IMAGE = { url: "/og-image.jpg", width: 1200, height: 630 };

/** Paylaşım kartı. Sayfa kendi openGraph'ını verince üsttekinin tamamı düşer; o yüzden hep eksiksiz kurulur. */
export function shareCard(
  lang: string,
  /** Sayfanın kendi adresi; null: adres yazılmaz (genel kart, alt sayfalar devralır). */
  path: string | null,
  title: string,
  description: string,
  images: { url: string; width?: number; height?: number; alt?: string }[] = [
    { ...SHARE_IMAGE, alt: lang === "en" ? "Bags built in the Design Workshop" : "Tasarım Atölyesi'nde kurulmuş çantalar" },
  ],
): Pick<Metadata, "openGraph" | "twitter"> {
  return {
    openGraph: {
      type: "website",
      locale: lang === "en" ? "en_US" : "tr_TR",
      siteName: SITE_NAME,
      ...(path !== null && { url: `/${lang}${path}` }),
      title,
      description,
      images,
    },
    twitter: { card: "summary_large_image", title, description, images: images.map((i) => i.url) },
  };
}

/** Aramaya açık bir sayfanın başlık, açıklama, adres ve paylaşım bilgisi. */
export const pageMeta = (lang: string, path: string, title: string, description: string): Metadata => ({
  // Ana sayfa şablonla aynı katmanda: marka eki orada kendiliğinden gelmez.
  title: path ? title : { absolute: `${title} | ${SITE_NAME}` },
  description,
  alternates: addressOf(lang, path),
  ...shareCard(lang, path, title, description),
});

export const STORE_ID = `${BUSINESS.storeUrl}/#store`;

/**
 * Google için kimlik kartı. İşletme tek: kaydın kimliği ana mağazanın sitesindekiyle aynıdır
 * (#store), bu site o işletmenin yayınladığı ikinci site olarak tanıtılır. Bilgiler ana
 * mağazanın sitesinden (28.12.2026); telefon, adres ve saat iki yerde aynı kalmalı.
 */
export const SITE_JSON_LD = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Store",
      "@id": STORE_ID,
      name: BUSINESS.tradeName,
      url: `${BUSINESS.storeUrl}/`,
      logo: { "@type": "ImageObject", url: `${SITE_URL}/logo-kare.png`, width: 512, height: 512 },
      image: `${SITE_URL}/og-image.jpg`,
      priceRange: "₺₺",
      telephone: BUSINESS.phoneHref.replace("tel:", ""),
      address: {
        "@type": "PostalAddress",
        streetAddress: "Kavaklı Mah. Bilgi Sok. No: 1/A",
        addressLocality: "Beylikdüzü",
        addressRegion: "İstanbul",
        postalCode: "34520",
        addressCountry: "TR",
      },
      geo: { "@type": "GeoCoordinates", latitude: 40.9796269, longitude: 28.6384155 },
      openingHoursSpecification: {
        "@type": "OpeningHoursSpecification",
        dayOfWeek: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"],
        opens: "09:00",
        closes: "19:00",
      },
      sameAs: ["https://www.instagram.com/pnrcantaksesuar", SITE_URL],
    },
    {
      "@type": "WebSite",
      "@id": `${SITE_URL}/#website`,
      url: `${SITE_URL}/`,
      name: SITE_NAME,
      alternateName: ["PNR Çanta Tasarım Atölyesi", "pnrcantatolye.com"],
      inLanguage: ["tr", "en"],
      publisher: { "@id": STORE_ID },
    },
  ],
};

/** Sayfa yolu; son öğe bulunulan sayfadır ve adres almaz. */
export const breadcrumbJsonLd = (items: [href: string, label: string][], here: string) => ({
  "@context": "https://schema.org",
  "@type": "BreadcrumbList",
  itemListElement: [
    ...items.map(([href, name], i) => ({ "@type": "ListItem", position: i + 1, name, item: `${SITE_URL}${href}` })),
    { "@type": "ListItem", position: items.length + 1, name: here },
  ],
});

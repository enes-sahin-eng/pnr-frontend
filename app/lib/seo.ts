import type { Metadata } from "next";
import { BUSINESS } from "./legal";

/** Sitenin asıl adresi; site haritası, paylaşım görseli ve arama ayarları bunu kullanır. */
export const SITE_URL = process.env.VERCEL_PROJECT_PRODUCTION_URL
  ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` // Vercel'e bağlı domain; yoksa …vercel.app
  : "https://www.cantaveaksesuar.com";

/** Google taramasına açıklık. Önizleme yayınında betik, domain bağlanana kadar da vercel.app adresi kapatır. */
export const SEARCHABLE: Metadata["robots"] = SITE_URL.endsWith(".vercel.app")
  ? { index: false, follow: true }
  : {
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

/** Google için mağaza kartı; bilgiler mağazanın kendi sitesinden (24.12.2026). */
export const STORE_JSON_LD = {
  "@context": "https://schema.org",
  "@type": "Store",
  "@id": `${SITE_URL}/#magaza`,
  name: BUSINESS.tradeName,
  url: SITE_URL,
  image: `${SITE_URL}/og-image.jpg`,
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
  sameAs: [BUSINESS.storeUrl, "https://www.instagram.com/pnrcantaksesuar"],
};

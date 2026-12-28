import type { Metadata } from "next";
import { Instrument_Sans, Libre_Caslon_Display } from "next/font/google";
import "../globals.css";
import Navbar from "../components/Navbar";
import Footer from "../components/Footer";
import JsonLd from "../components/JsonLd";
import { getDictionary } from "../dictionaries/getDictionary";
import { inLang } from "../lib/names";
import { getFilledCategories } from "../lib/queries";
import { BUSINESS } from "../lib/legal";
import { SEARCHABLE, shareCard, SITE_JSON_LD, SITE_NAME, SITE_URL } from "../lib/seo";

// Türkçe harfler (ğ, ş, İ, ı) latin-ext dilimindedir.
const metin = Instrument_Sans({ variable: "--font-instrument", subsets: ["latin", "latin-ext"] });
const baslik = Libre_Caslon_Display({ variable: "--font-caslon", subsets: ["latin", "latin-ext"], weight: "400" });

const SEO = {
  tr: "Çantanı atölyede kendin kur: kulp, askı, kilit, burs, taban ve süsleri çantanın üstünde dene, beğendiğin parçaları seç.",
  en: "Build your own bag in the workshop: try handles, straps, locks, frames, bases and charms on the bag and pick the parts you like.",
};

// Asıl adres (canonical) burada verilmez: alt sayfalar devralır ve Google hepsini
// ana sayfa sanır. Her sayfa kendi adresini lib/seo.ts ile söyler.
export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
  const { lang } = await params;
  const description = lang === "en" ? SEO.en : SEO.tr;
  return {
    title: { default: SITE_NAME, template: `%s | ${SITE_NAME}` },
    description,
    applicationName: SITE_NAME,
    authors: [{ name: BUSINESS.tradeName, url: BUSINESS.storeUrl }],
    creator: BUSINESS.tradeName,
    publisher: BUSINESS.tradeName,
    metadataBase: new URL(SITE_URL),
    ...shareCard(lang, null, SITE_NAME, description),
    robots: SEARCHABLE,
  };
}

// Sayfalar derlemede hazırlanır; ziyaretçi sunucuyu beklemez.
export const generateStaticParams = () => [{ lang: "tr" }, { lang: "en" }];

export default async function RootLayout({
  children,
  params,
}: Readonly<{
  children: React.ReactNode;
  params: Promise<{ lang: string }>;
}>) {
  const { lang } = await params;
  const dict = await getDictionary(lang as "tr" | "en");
  
  // fetchList hata durumunda boş dizi döner; navbar backend uykudayken de çizilir.
  const categories = (await getFilledCategories()).map((c) => inLang(c, lang as "tr" | "en"));

  // Oturum durumu burada çerezden okunmuyor: cookies() tüm sayfaları dinamik
  // yapıp önbelleği devre dışı bırakıyordu. Navbar oturumu istemcide doğrular.
  return (
    <html
      lang={lang}
      className={`${metin.variable} ${baslik.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <JsonLd data={SITE_JSON_LD} />
        <Navbar lang={lang} dict={dict.navbar} categories={categories} />
        {children}
        <Footer lang={lang} categories={categories} />
      </body>
    </html>
  );
}

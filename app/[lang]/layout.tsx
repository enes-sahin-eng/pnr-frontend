import type { Metadata } from "next";
import { Instrument_Sans, Libre_Caslon_Display } from "next/font/google";
import "../globals.css";
import Navbar from "../components/Navbar";
import Footer from "../components/Footer";
import { getDictionary } from "../dictionaries/getDictionary";
import { inLang } from "../lib/names";
import { getFilledCategories } from "../lib/queries";
import { SEARCHABLE, SITE_URL } from "../lib/seo";

// Türkçe harfler (ğ, ş, İ, ı) latin-ext dilimindedir.
const metin = Instrument_Sans({ variable: "--font-instrument", subsets: ["latin", "latin-ext"] });
const baslik = Libre_Caslon_Display({ variable: "--font-caslon", subsets: ["latin", "latin-ext"], weight: "400" });

const SEO = {
  tr: {
    locale: "tr_TR",
    title: "PNR Çanta & Aksesuar | Çanta Aksesuarları ve Tasarım Atölyesi",
    description:
      "Çantanı atölyede kendin kur: kulp, askı, kilit, burs, taban ve süsleri çantanın üstünde dene, beğendiğin parçaları seç.",
    share: "PNR Çanta | Kendi Tasarımını Hayata Geçir",
    shareText: "Kulp, askı, kilit, burs, taban ve süsleri çantanın üstünde dene.",
    imageAlt: "Tasarım Atölyesi'nde kurulmuş çantalar",
  },
  en: {
    locale: "en_US",
    title: "PNR Çanta & Aksesuar | Bag Accessories and Design Workshop",
    description:
      "Build your own bag in the workshop: try handles, straps, locks, frames, bases and charms on the bag and pick the parts you like.",
    share: "PNR Çanta | Build Your Own Bag",
    shareText: "Try handles, straps, locks, frames, bases and charms on the bag.",
    imageAlt: "Bags built in the Design Workshop",
  },
};

// Asıl adres (canonical) burada verilmez: alt sayfalar devralır ve Google hepsini
// ana sayfa sanır. Her sayfa kendi adresini lib/seo.ts ile söyler.
export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
  const { lang } = await params;
  const t = lang === "en" ? SEO.en : SEO.tr;
  return {
    title: { default: t.title, template: "%s | PNR Çanta & Aksesuar" },
    description: t.description,
    authors: [{ name: "PNR Çanta & Aksesuar", url: SITE_URL }],
    creator: "PNR Çanta & Aksesuar",
    publisher: "PNR Çanta & Aksesuar",
    metadataBase: new URL(SITE_URL),
    openGraph: {
      type: "website",
      locale: t.locale,
      siteName: "PNR Çanta & Aksesuar",
      title: t.share,
      description: t.shareText,
      images: [{ url: "/og-image.jpg", width: 1200, height: 630, alt: t.imageAlt }],
    },
    twitter: { card: "summary_large_image", title: t.share, description: t.shareText, images: ["/og-image.jpg"] },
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
        <Navbar lang={lang} dict={dict.navbar} categories={categories} />
        {children}
        <Footer lang={lang} categories={categories} />
      </body>
    </html>
  );
}

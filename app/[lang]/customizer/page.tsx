import PhotoStudio from '../../components/Workshop/PhotoStudio';
import { Metadata } from 'next';
import { getDictionary } from '../../dictionaries/getDictionary';
import { breadcrumbJsonLd, pageMeta } from '../../lib/seo';
import JsonLd from '../../components/JsonLd';

type Lang = "tr" | "en";

interface PageProps {
  params: Promise<{
    lang: Lang;
  }>;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { lang } = await params;
  // Gönderilen tasarım linkleri (?canta=…) ayrı sayfa sayılmaz: asıl adres parametresizdir.
  return lang === "en"
    ? pageMeta(lang, "/customizer", "Bag Design Workshop: Build Your Own Bag Online",
        "In the bag design workshop, choose the body, handle, lock, yarn and colour and see the finished bag on real product photos. Start now, no sign-up needed.")
    : pageMeta(lang, "/customizer", "Çanta Tasarım Atölyesi: Kendi Çantanı Online Tasarla",
        "Çanta tasarım atölyesinde gövdeyi, kulpu, kilidi, ipi ve rengi seç, çantanın son halini gerçek ürün fotoğraflarıyla gör. Üye olmadan hemen denemeye başla.");
}

export default async function CustomizerPage({ params }: PageProps) {
  const { lang } = await params;
  const dict = await getDictionary(lang);
  const t = dict.customizer || {};
  return (
    <main className="sayfa max-lg:!pt-0 lg:!pt-6">
      <h1 className="sayfa-baslik max-lg:sr-only lg:mb-5 lg:!text-[2.6rem]">{t.page_title || "Tasarım Atölyesi"}</h1>
      {/* Hazırlanmış ürün fotoğrafları tarayıcıda birleştirilir. */}
      <PhotoStudio lang={lang} />
      <JsonLd data={breadcrumbJsonLd([[`/${lang}`, dict.navbar.home]], t.page_title || "Tasarım Atölyesi")} />
    </main>
  );
}

import PhotoStudio from '../../components/Workshop/PhotoStudio';
import { Metadata } from 'next';
import { getDictionary } from '../../dictionaries/getDictionary';
import { addressOf } from '../../lib/seo';

type Lang = "tr" | "en";

interface PageProps {
  params: Promise<{
    lang: Lang;
  }>;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { lang } = await params;
  const tr = lang === "tr";
  return {
    title: tr ? "Tasarım Atölyesi" : "Design Workshop",
    description: tr
      ? "Çantanın gövdesini, kulpunu, kilidini, ipini ve rengini seç; son halini gerçek fotoğraflar üzerinde gör."
      : "Choose the body, handle, lock, yarn and colour of your bag and see the result on real photos.",
    // Gönderilen tasarım linkleri (?canta=…) ayrı sayfa sayılmaz.
    alternates: addressOf(lang, "/customizer"),
  };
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
    </main>
  );
}

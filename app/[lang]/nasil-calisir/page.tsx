import type { Metadata } from "next";
import Link from "next/link";
import Breadcrumb from "@/app/components/Breadcrumb";
import JsonLd from "@/app/components/JsonLd";
import { BUSINESS } from "@/app/lib/legal";
import { pageMeta } from "@/app/lib/seo";
import type { Lang } from "@/app/lib/types";
import { workshopStats } from "@/app/lib/workshopStats";

interface PageProps {
  params: Promise<{ lang: Lang }>;
}

/** Yalnız sitede gerçekten olan şeyler yazılır; teslim süresi, kargo ücreti, garanti gibi söz verilmez. */
const copy = (lang: Lang, bags: string) =>
  lang === "en"
    ? {
        title: "How to design your own bag",
        intro:
          "PNR Çanta Atölyesi is the online bag design site of PNR Çanta & Aksesuar in Beylikdüzü, Istanbul. You pick the parts on screen, see the finished bag and send the design to the shop. Trying it is free and needs no account.",
        stepsTitle: "Step by step",
        steps: [
          ["Pick the body.", "Start with a shape such as a tote, bucket, baguette or frame bag."],
          ["Pick the material and colour.", "Choose a yarn or a fabric; the whole bag changes on screen."],
          ["Add the parts.", "Put the handle, strap, lock, frame, base, flap and charms on the bag. Tap a part again to take it off."],
          ["Send it.", "Add the design to the cart and send it on WhatsApp. We settle stock, price and delivery together."],
        ],
        enter: "Enter the workshop",
        faqTitle: "Common questions",
        faq: [
          ["Do I need an account to design a bag?", "No. You can use the workshop and send your design on WhatsApp without signing up."],
          ["Do I pay online?", "No. No online payment is taken on this site. The shop confirms stock, price and delivery with you after you send your request."],
          ["Which bag bodies are there?", "Nine bodies: half moon, crochet tote, shoulder bag, bucket, baguette, beach basket, mini square, frame bag and clutch."],
          ["Which materials can I choose?", "Yarns: paper cord, raffia, velvet, T-shirt yarn, bouclé, fur yarn, macramé, metallic and ribbon. Fabrics: leather, suede, canvas, denim, puffer, nylon, clear and straw. The choices change with the body."],
          ["Can I buy only the handle or the lock?", "Yes. Every variety of bag accessory is sold one by one at our main store, pnrcantaksesuar.com."],
          ["Where is the shop?", "Kavaklı Mah. Bilgi Sok. No: 1/A, 34520 Beylikdüzü, Istanbul. It is open Monday to Saturday, 09:00 to 19:00."],
        ],
        storeLead: "Looking for the parts themselves?",
        store: "Go to our main store",
      }
    : {
        title: "Kendi çantanı nasıl tasarlarsın?",
        intro:
          "PNR Çanta Atölyesi, Beylikdüzü'ndeki PNR Çanta & Aksesuar'ın online çanta tasarım sitesidir. Parçaları ekranda seçer, çantanın bitmiş halini görür, tasarımını mağazaya gönderirsin. Denemek ücretsizdir ve üyelik istemez.",
        stepsTitle: "Adım adım",
        steps: [
          ["Gövdeyi seç.", "Örgü tote, kova, baget ya da burslu gibi bir şekille başla."],
          ["Malzemeyi ve rengi seç.", "İp ya da kumaş seç; çantanın tamamı ekranda değişir."],
          ["Parçaları tak.", "Kulpu, askıyı, kilidi, bursu, tabanı, kapağı ve süsleri çantanın üstüne koy. Aynı parçaya bir daha basınca çıkar."],
          ["Gönder.", "Tasarımı sepete ekle, WhatsApp'tan gönder. Stok, fiyat ve teslimatı birlikte netleştiririz."],
        ],
        enter: "Atölyeye gir",
        faqTitle: "Sık sorulanlar",
        faq: [
          ["Çanta tasarlamak için üye olmam gerekiyor mu?", "Hayır. Atölyeyi üye olmadan kullanabilir, tasarımını WhatsApp'tan gönderebilirsin."],
          ["Online ödeme yapıyor muyum?", "Hayır. Bu sitede online ödeme alınmaz. Talebini gönderdikten sonra mağaza stok, fiyat ve teslimatı seninle netleştirir."],
          ["Hangi çanta gövdeleri var?", `Seçebileceğin gövdeler: ${bags}.`],
          ["Hangi malzemeleri seçebilirim?", "İpler: kâğıt ip, rafya, kadife, penye, kuzu (bukle), kürk, makrome, metalik ve ribbon. Kumaşlar: deri, süet, kanvas, kot, puf, naylon, şeffaf ve hasır. Seçenekler gövdeye göre değişir."],
          ["Yalnız kulp ya da kilit alabilir miyim?", "Evet. Çanta aksesuarlarının bütün çeşitleri ana mağazamız pnrcantaksesuar.com'da tek tek satılır."],
          ["Mağaza nerede, ne zaman açık?", "Kavaklı Mah. Bilgi Sok. No: 1/A, 34520 Beylikdüzü/İstanbul. Pazartesiden cumartesiye 09.00-19.00 arası açık."],
        ],
        storeLead: "Parçaların kendisini mi arıyorsun?",
        store: "Ana mağazamıza git",
      };

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { lang } = await params;
  return lang === "en"
    ? pageMeta(lang, "/nasil-calisir", "How to Design Your Own Bag, Step by Step",
        "How to design your own bag online: pick the body, yarn, handle and lock, then send it on WhatsApp. Read the steps and common questions, then start designing.")
    : pageMeta(lang, "/nasil-calisir", "Kendi Çantanı Nasıl Tasarlarsın? Adım Adım Anlatım",
        "Kendi çantanı online tasarla: gövdeyi, ipi, kulpu ve kilidi seç, WhatsApp'tan gönder. Adımları ve sık sorulan soruları oku, hemen tasarlamaya başla.");
}

export default async function HowItWorksPage({ params }: PageProps) {
  const { lang } = await params;
  const { bags } = await workshopStats();
  const t = copy(lang, bags.map((b) => b.name.toLocaleLowerCase("tr")).join(", "));
  return (
    <main className="sayfa">
      <Breadcrumb lang={lang} items={[[`/${lang}`, lang === "en" ? "Home" : "Ana Sayfa"]]} here={lang === "en" ? "How it works" : "Nasıl çalışır?"} />
      <article className="max-w-[72ch]">
        <h1 className="sayfa-baslik mb-6">{t.title}</h1>
        <p className="mb-12 text-lg leading-relaxed">{t.intro}</p>

        <h2 className="ara-baslik mb-4 !text-4xl text-nar">{t.stepsTitle}</h2>
        <ol className="mb-8 list-decimal space-y-3 pl-6 leading-relaxed">
          {t.steps.map(([name, text]) => (
            <li key={name}>
              <strong className="font-semibold">{name}</strong> {text}
            </li>
          ))}
        </ol>
        <p className="mb-16">
          <Link href={`/${lang}/customizer`} className="dugme dugme-nar">{t.enter}</Link>
        </p>

        <h2 className="ara-baslik mb-6 !text-4xl text-nar">{t.faqTitle}</h2>
        {t.faq.map(([q, a]) => (
          <section key={q} className="mb-8">
            <h3 className="ara-baslik mb-2">{q}</h3>
            <p className="leading-relaxed">{a}</p>
          </section>
        ))}

        <p className="mt-12 border-t border-cizgi pt-6">
          {t.storeLead}{" "}
          <a href={BUSINESS.storeUrl} target="_blank" rel="noopener" className="alt-cizgi text-nar">{t.store}</a>
        </p>
      </article>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "FAQPage",
          inLanguage: lang,
          mainEntity: t.faq.map(([name, text]) => ({ "@type": "Question", name, acceptedAnswer: { "@type": "Answer", text } })),
        }}
      />
    </main>
  );
}

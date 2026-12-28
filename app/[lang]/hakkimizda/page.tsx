import type { Metadata } from "next";
import Link from "next/link";
import Breadcrumb from "@/app/components/Breadcrumb";
import JsonLd from "@/app/components/JsonLd";
import WhatsappLink from "@/app/components/WhatsappLink";
import { BUSINESS } from "@/app/lib/legal";
import { pageMeta, SITE_URL, STORE_ID } from "@/app/lib/seo";
import type { Lang } from "@/app/lib/types";

interface PageProps {
  params: Promise<{ lang: Lang }>;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { lang } = await params;
  return lang === "en"
    ? pageMeta(lang, "/hakkimizda", "About Us: The Design Site of PNR Çanta & Aksesuar",
        "PNR Çanta Atölyesi was set up for designing bags. It belongs to PNR Çanta & Aksesuar in Beylikdüzü, Istanbul. See how the two sites differ and how to reach us.")
    : pageMeta(lang, "/hakkimizda", "Hakkımızda: Çanta Tasarımı İçin Kurulan Atölye",
        "PNR Çanta Atölyesi çanta tasarlamak için kuruldu; Beylikdüzü'ndeki PNR Çanta & Aksesuar'ın tasarım sitesidir. İki sitenin farkını oku, bize nasıl ulaşacağını gör.");
}

export default async function AboutPage({ params }: PageProps) {
  const { lang } = await params;
  const tr = lang !== "en";
  const store = <a href={BUSINESS.storeUrl} target="_blank" rel="noopener" className="alt-cizgi text-nar">pnrcantaksesuar.com</a>;
  return (
    <main className="sayfa">
      <Breadcrumb lang={lang} items={[[`/${lang}`, tr ? "Ana Sayfa" : "Home"]]} here={tr ? "Hakkımızda" : "About us"} />
      <article className="yazi">
        <h1 className="sayfa-baslik">{tr ? "Bu site çanta tasarlamak için kuruldu." : "This site was set up for designing bags."}</h1>
        <p className="yazi-giris">
          {tr
            ? "PNR Çanta Atölyesi, Beylikdüzü'ndeki PNR Çanta & Aksesuar'ın tasarım sitesidir. Amacı tek: aklındaki çantayı örmeye, diktirmeye ya da sipariş etmeye başlamadan önce ekranda görmen."
            : "PNR Çanta Atölyesi is the design site of PNR Çanta & Aksesuar in Beylikdüzü, Istanbul. It has one purpose: to show you the bag you have in mind before you crochet it, sew it or order it."}
        </p>

        <h2 className="ara-baslik !text-4xl text-nar">{tr ? "İki sitemiz var, işleri ayrı" : "We have two sites with separate jobs"}</h2>
        <div className="yazi-tablo" tabIndex={0} role="region" aria-label={tr ? "İki sitenin farkı" : "How the two sites differ"}>
          <table>
            <thead>
              <tr>
                <th scope="col">{tr ? "Site" : "Site"}</th>
                <th scope="col">{tr ? "Ne için" : "What it is for"}</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <th scope="row">pnrcantatolye.com</th>
                <td>{tr ? "Çanta tasarlamak, parçaları üstünde denemek, tasarımı bize göndermek" : "Designing a bag, trying parts on it and sending the design to us"}</td>
              </tr>
              <tr>
                <th scope="row">{store}</th>
                <td>{tr ? "Ana mağazamız: çanta aksesuarlarının ve malzemelerin bütün çeşitleri, satışı" : "Our main store: the full range of bag accessories and materials for sale"}</td>
              </tr>
            </tbody>
          </table>
        </div>
        <p>
          {tr
            ? "Bu sitedeki ürünler, tasarımında kullanacağın parçaları tanıman için burada duruyor. Hepsini görmek ya da parça satın almak istersen adresin ana mağazamız."
            : "Products appear here so that you know the parts you use in your design. To see everything or to buy parts, please go to our main store."}
        </p>

        <h2 className="ara-baslik !text-4xl text-nar">{tr ? "Atölyede ne yapabilirsin?" : "What can you do in the workshop?"}</h2>
        <ul>
          <li>{tr ? "Bir gövde seçer, ipini ya da kumaşını ve rengini değiştirirsin." : "Pick a body and change its yarn or fabric and colour."}</li>
          <li>{tr ? "Kulpu, askıyı, kilidi, kapağı, bursu, tabanı ve süsleri çantanın üstünde denersin." : "Try the handle, strap, lock, flap, frame, base and charms on the bag."}</li>
          <li>{tr ? "Beğendiğin tasarımı WhatsApp'tan gönderirsin; stok, fiyat ve teslimatı birlikte konuşuruz." : "Send the design you like on WhatsApp; we settle stock, price and delivery together."}</li>
        </ul>
        <p>
          <Link href={`/${lang}/customizer`} className="alt-cizgi text-nar">{tr ? "Tasarım atölyesine gir" : "Enter the design workshop"}</Link>
          {tr ? ", " : ", "}
          <Link href={`/${lang}/nasil-calisir`} className="alt-cizgi text-nar">{tr ? "nasıl çalıştığını oku" : "read how it works"}</Link>
          {tr ? " ya da " : " or "}
          <Link href={`/${lang}/blog`} className="alt-cizgi text-nar">{tr ? "çanta tasarım fikirlerine bak" : "browse bag design ideas"}</Link>.
        </p>

        <h2 className="ara-baslik !text-4xl text-nar">{tr ? "Mağazamız" : "Our shop"}</h2>
        <p>
          {BUSINESS.tradeName}
          <br />
          {BUSINESS.address}
          <br />
          {tr ? "Pazartesiden cumartesiye 09.00-19.00 arası açığız." : "Open Monday to Saturday, 09:00 to 19:00."}
        </p>
        <p>
          {tr ? "Tasarımını ekranda beğendin ama deriyi, ipi eline almak istiyorsan uğra; parçalara mağazada birlikte bakalım." : "If you like the design on screen but want to feel the leather and yarn, drop by and we will look at the parts together."}
        </p>
        <p className="flex flex-wrap gap-3 !mt-8">
          <a href={BUSINESS.phoneHref} className="dugme dugme-nar">{tr ? "Bizi ara" : "Call us"}</a>
          <WhatsappLink text={tr ? "Merhaba, siteden yazıyorum." : "Hello, I am writing from your website."} className="dugme dugme-cizgi text-nar">
            {tr ? "WhatsApp'tan yaz" : "Message on WhatsApp"}
          </WhatsappLink>
        </p>
      </article>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "AboutPage",
          url: `${SITE_URL}/${lang}/hakkimizda`,
          inLanguage: lang,
          isPartOf: { "@id": `${SITE_URL}/#website` },
          mainEntity: { "@id": STORE_ID },
        }}
      />
    </main>
  );
}

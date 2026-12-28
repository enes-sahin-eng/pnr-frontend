import Image from "next/image";
import Link from "next/link";
import { preload } from "react-dom";
import Film from "../components/Home/Film";
import PartsIndex from "../components/Home/PartsIndex";
import Rail from "../components/Home/Rail";
import { homeCopy } from "../components/Home/copy";
import { productImage } from "../lib/image";
import { formatPrice } from "../lib/price";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { inLang } from "../lib/names";
import { BUSINESS } from "../lib/legal";
import { pageMeta } from "../lib/seo";
import { getProducts } from "../lib/queries";
import type { Lang } from "../lib/types";
import { workshopStats } from "../lib/workshopStats";

interface PageProps {
  params: Promise<{ lang: Lang }>;
}

/** Vitrindeki çantalar: görsel boyu ve gövdenin görseldeki eni (public/home/canta). */
const BAGS: Record<string, { w: number; h: number; bw: number; en: string }> = {
  hobo: { w: 582, h: 708, bw: 581, en: "Half moon" },
  tote: { w: 521, h: 597, bw: 519, en: "Crochet tote" },
  omuz: { w: 520, h: 791, bw: 519, en: "Shoulder bag" },
  kova: { w: 397, h: 781, bw: 396, en: "Bucket" },
  baget: { w: 513, h: 606, bw: 513, en: "Baguette" },
  sepet: { w: 519, h: 627, bw: 518, en: "Beach basket" },
  kare: { w: 392, h: 676, bw: 391, en: "Mini square" },
  burslu: { w: 510, h: 438, bw: 510, en: "Frame bag" },
  clutch: { w: 433, h: 248, bw: 432, en: "Clutch" },
};
/**
 * "Tezgâhtakiler" vitrini: elle seçilmiş, fotoğrafı temiz ve büyük ürünler.
 * Görseller public/home/vitrin/<ürün kimliği>.webp; ad ve fiyat mağazadan gelir.
 */
const SHOWCASE = [
  "32ec698d-f274-50a9-93f8-a24e4ac830ea",
  "45c825ba-9e1f-5706-af31-3a53ca1bdd54",
  "ce997846-79be-5109-bd7d-d148f545a2f7",
  "64dae2f1-b479-5ef7-9717-ddb2519e50a0",
  "ac40732a-5ca2-5bed-8dcd-baa9acf84808",
  "e099e13e-f4ba-5bb4-a689-4b670a13dde1",
  "cf4e25a9-506d-542c-92ed-3e403c5c4694",
  "a0d72973-096a-53bd-bd35-3541c02ec17e",
];
const KINDS: { kind: string; tr: string; en: string }[] = [
  { kind: "HANDLE", tr: "Kulp", en: "Handles" },
  { kind: "STRAP", tr: "Askı", en: "Straps" },
  { kind: "LOCK", tr: "Kilit", en: "Locks" },
  { kind: "FRAME", tr: "Burs", en: "Frames" },
  { kind: "BASE", tr: "Taban", en: "Bases" },
  { kind: "FLAP", tr: "Kapak", en: "Flaps" },
  { kind: "CHARM", tr: "Süs", en: "Charms" },
];

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { lang } = await params;
  return lang === "en"
    ? pageMeta(lang, "", "Custom Bag Design: Handles, Straps, Locks and Colours",
        "Design your own bag at PNR Çanta Atölyesi: choose the body, yarn, handle, strap and lock and see it on screen. Enter the workshop and send us your design.")
    : pageMeta(lang, "", "Kişiye Özel Çanta Tasarımı: Kulp, Askı, Kilit, Renk",
        "PNR Çanta Atölyesi'nde kendi çantanı tasarla: gövdeyi, ipi, kulpu, askıyı ve kilidi seç, sonucu ekranda gör. Hemen atölyeye gir, tasarımını bize gönder.");
}

export default async function Home({ params }: PageProps) {
  const { lang } = await params;
  // "/olmayan.txt" gibi noktalı adresler dil yönlendirmesine girmez; ana sayfa sanılmasın.
  if (!["tr", "en"].includes(lang)) notFound();
  const [stats, items] = await Promise.all([workshopStats(), getProducts()]);
  const products = items.map((p) => inLang(p, lang));
  const t = homeCopy(lang, {
    ip: stats.yarns,
    kulp: stats.kinds.HANDLE ?? 0,
    canta: stats.bags.length,
    malzeme: stats.materials,
    toplam: stats.parts,
  });
  // Filmin ilk karesi yazıyla birlikte gelsin (küçük ekran küçük dosyayı alır).
  for (const n of ["govde", "kulp", "yumak"]) {
    preload(`/home/${n}.webp`, { as: "image", media: "(min-width: 701px)" } as Parameters<typeof preload>[1]);
    preload(`/home/m/${n}.webp`, { as: "image", media: "(max-width: 700px)" } as Parameters<typeof preload>[1]);
  }

  const picked = SHOWCASE.flatMap((id) => products.find((p) => p.id === id && p.price > 0) ?? []);
  // Seçilenler mağazadan kalkarsa yerini en yeni ürünler alır; sıra hep tam dolar.
  const counter = [
    ...picked.map((p) => ({ p, src: `/home/vitrin/${p.id}.webp` })),
    ...products
      .filter((p) => p.imageUrl && p.price > 0 && !picked.includes(p))
      .slice(0, SHOWCASE.length - picked.length)
      .map((p) => ({ p, src: productImage(p.imageUrl, p.name, 600) })),
  ];
  const bags = Object.keys(BAGS).flatMap((id) => stats.bags.find((b) => b.id === id) ?? []);

  return (
    <main className="flex-1 w-full">
      <Film lang={lang} t={t.film} />

      <section className="govdeler" aria-labelledby="govdeler">
        <Rail
          head={
            <header className="bolum-bas">
              <h2 id="govdeler" className="iri">{t.bags.title}</h2>
              <p>{t.bags.body}</p>
            </header>
          }
        >
          {bags.map((b) => {
            const im = BAGS[b.id];
            return (
              <li key={b.id} style={{ "--cm": b.widthCm, "--oran": im.w / im.bw } as React.CSSProperties}>
                <Link href={`/${lang}/customizer?canta=${b.id}`} className="govde">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={`/home/canta/${b.id}.webp`} width={im.w} height={im.h} alt="" loading="lazy" decoding="async" />
                  <span className="govde-ad">{lang === "en" ? im.en : b.name}</span>
                  <span className="govde-cm">{b.widthCm} cm</span>
                </Link>
              </li>
            );
          })}
        </Rail>
      </section>

      <section className="parcalar" aria-labelledby="parcalar">
        <header className="bolum-bas">
          <h2 id="parcalar" className="iri">{t.parts.title}</h2>
          <p>{t.parts.body}</p>
        </header>
        <PartsIndex
          lang={lang}
          kinds={KINDS.map((k) => ({
            kind: k.kind,
            label: lang === "en" ? k.en : k.tr,
            count: stats.kinds[k.kind] ?? 0,
            image: `/home/parca/${k.kind.toLowerCase()}.webp`,
          }))}
        />
      </section>

      <section className="adimlar" aria-labelledby="adimlar">
        <picture>
          <source media="(max-width: 860px)" srcSet="/home/m/eller.webp" />
          { }
          <img src="/home/eller.webp" alt={t.steps.photoAlt} loading="lazy" decoding="async" className="adimlar-foto" />
        </picture>
        <div className="adimlar-ic">
          <h2 id="adimlar" className="iri">{t.steps.title}</h2>
          <ol>
            {t.steps.items.map((s) => (
              <li key={s.t}>
                <h3>{s.t}</h3>
                <p>{s.d}</p>
              </li>
            ))}
          </ol>
          <Link href={`/${lang}/customizer`} className="dugme dugme-acik">{t.film.enter}</Link>
        </div>
      </section>

      {counter.length > 0 && (
        <section className="tezgah" aria-labelledby="tezgah">
          <header className="bolum-bas">
            <h2 id="tezgah" className="iri">{t.shop.title}</h2>
            <Link href={`/${lang}/products`} className="alt-cizgi">{t.shop.all}</Link>
          </header>
          <ul className="tezgah-izgara">
            {counter.map(({ p, src }) => (
              <li key={p.id}>
                <Link href={`/${lang}/products/${p.id}`} className="urun">
                  <span className="urun-foto">
                    <Image
                      src={src}
                      alt={p.name}
                      fill
                      sizes="(min-width: 861px) 24vw, 46vw"
                    />
                  </span>
                  <span className="urun-ad">{p.name}</span>
                  <span className="urun-fiyat">{formatPrice(p.price)}</span>
                </Link>
              </li>
            ))}
          </ul>
          <p className="tezgah-magaza">
            {t.shop.store}{" "}
            <a href={BUSINESS.storeUrl} target="_blank" rel="noopener" className="alt-cizgi">{BUSINESS.tradeName}</a>
          </p>
        </section>
      )}
    </main>
  );
}

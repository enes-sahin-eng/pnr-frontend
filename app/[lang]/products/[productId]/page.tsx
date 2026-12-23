import { formatPrice } from "../../../lib/price";
import WhatsappLink from "@/app/components/WhatsappLink";
import AddToCartButton from "@/app/components/AddToCartButton";
import Breadcrumb from "@/app/components/Breadcrumb";
import ProductPhoto from "@/app/components/ProductPhoto";
import ProductGrid from "@/app/components/ProductGrid";
import { BUSINESS } from "@/app/lib/legal";
import { inLang } from "@/app/lib/names";
import { getProducts } from "@/app/lib/queries";
import { getDictionary } from "@/app/dictionaries/getDictionary";
import { fetchJson, fetchList } from "@/app/lib/api";
import { productImage } from "@/app/lib/image";
import type { Lang, Product } from "@/app/lib/types";
import { Metadata } from "next";
import { notFound } from "next/navigation";

interface PageProps {
  params: Promise<{
    productId: string;
    lang: Lang;
  }>;
}

const getProduct = (productId: string) =>
  fetchJson<Product>(`/api/products/${productId}`, {
    next: { revalidate: 3600, tags: ["katalog"] },
  });

export async function generateStaticParams() {
  // fetchList throw etmez: backend build sırasında erişilemezse boş dizi
  // döner ve ürün sayfaları istek anında render edilir.
  const products = await fetchList<Product>("/api/products");

  return products.map((product) => ({
    productId: String(product.id),
  }));
}

export const generateMetadata = async ({
  params,
}: PageProps): Promise<Metadata> => {
  const { productId, lang } = await params;
  const dict = await getDictionary(lang);

  const found = productId ? await getProduct(productId) : null;
  const product = found && inLang(found, lang);

  if (!product) {
    return { title: dict.home.errors.notFound };
  }

  return {
    title: product.name,
    description: product.description ?? dict.home.products.default_desc,
    // Katalog IdeaSoft mağazasında da var; kopya içerik olmaması için bu
    // sayfalar indekslenmez. Sitenin indekslenen yüzü ana sayfa ve atölyedir.
    robots: { index: false, follow: true },
    openGraph: {
      images: [productImage(product.imageUrl, product.name, 800)],
    },
    alternates: {
      canonical: `/${lang}/products/${productId}`,
      languages: {
        tr: `/tr/products/${productId}`,
        en: `/en/products/${productId}`,
        "x-default": `/tr/products/${productId}`,
      },
    },
  };
};

export default async function ProductDetailPage({ params }: PageProps) {
  const { productId, lang } = await params;
  const dict = await getDictionary(lang);

  const found = await getProduct(productId);

  if (!found) {
    notFound();
  }
  const product = inLang(found, lang);

  const tr = lang === "tr";
  const similar = (await getProducts())
    .filter((p) => p.id !== product.id && p.categoryId && p.categoryId === product.categoryId && p.imageUrl)
    .slice(0, 4)
    .map((p) => inLang(p, lang));

  return (
    <main className="sayfa">
      <Breadcrumb
        lang={lang}
        items={[
          [`/${lang}`, dict.navbar.home],
          [`/${lang}/products`, dict.navbar.products],
        ]}
        here={product.name}
      />

      <div className="grid gap-8 md:gap-14 md:grid-cols-[minmax(0,0.9fr)_minmax(0,1fr)] md:items-start">
        <ProductPhoto
          alt={product.name}
          src={productImage(product.imageUrl, product.name, 1000)}
          sizes="(min-width: 768px) 44vw, 100vw"
        />

        <div className="md:sticky md:top-[calc(var(--ust)+2rem)]">
          <h1 className="sayfa-baslik !text-[clamp(2.2rem,4vw,3.6rem)]">{product.name}</h1>
          {/* Gerçek bir indirim alanı olmadan "eski fiyat" gösterilmez. */}
          {product.price > 0 && <p className="mt-5 text-2xl font-semibold tabular-nums">{formatPrice(product.price)}</p>}
          {product.description && (
            <p className="mt-6 max-w-[60ch] whitespace-pre-line text-lg leading-relaxed">{product.description}</p>
          )}
          <AddToCartButton
            product={{
              id: product.id,
              // Sepetteki ad mağazaya giden mesajda geçer: hep Türkçe.
              name: found.name,
              price: product.price,
              imageUrl: productImage(product.imageUrl, product.name, 200),
            }}
            label={tr ? "Sepete ekle" : "Add to cart"}
            addedLabel={tr ? "Sepete eklendi" : "Added to cart"}
          />
          <p className="mt-8 border-t border-cizgi pt-6 max-w-[52ch] text-soluk">
            {tr
              ? "Online ödeme alınmaz. Sipariş talebini gönderdiğinde stok, fiyat ve teslimatı seninle netleştiririz."
              : "No online payment is taken. Once you send your request, we settle stock, price and delivery with you."}
          </p>
          <p className="mt-4 flex flex-wrap items-center gap-x-6 gap-y-2">
            <span>{tr ? "Sorun mu var?" : "Questions?"}</span>
            <WhatsappLink page text={tr ? `Merhaba, bu ürünü soracaktım: ${found.name}` : `Hello, I have a question about this product: ${found.name}`} className="alt-cizgi text-nar">
              {tr ? "WhatsApp'tan yaz" : "Message on WhatsApp"}
            </WhatsappLink>
            <a href={BUSINESS.phoneHref} className="alt-cizgi text-nar">{tr ? "Bizi ara" : "Call us"}</a>
          </p>
        </div>
      </div>

      {similar.length > 0 && (
        <section className="mt-20 md:mt-28" aria-labelledby="benzer">
          <h2 id="benzer" className="ara-baslik !text-4xl text-nar mb-8">{tr ? "Aynı raftan" : "From the same shelf"}</h2>
          <ProductGrid lang={lang} products={similar} />
        </section>
      )}
    </main>
  );
}

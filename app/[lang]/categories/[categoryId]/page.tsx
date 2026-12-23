import Breadcrumb from "@/app/components/Breadcrumb";
import ProductGrid from "@/app/components/ProductGrid";
import { getDictionary } from "@/app/dictionaries/getDictionary";
import {
  getCategories,
  getCategoryById,
  getProductsByCategory,
} from "@/app/lib/queries";
import { inLang } from "@/app/lib/names";
import type { Lang } from "@/app/lib/types";
import { Metadata } from "next";
import { notFound } from "next/navigation";

interface PageProps {
  params: Promise<{
    lang: Lang;
    categoryId: string;
  }>;
}

export async function generateStaticParams() {
  // getCategories asla throw etmez: backend build sırasında uykudaysa
  // boş dizi döner ve sayfalar istek anında render edilir.
  const categories = await getCategories();

  return categories.map((category) => ({
    categoryId: String(category.id),
  }));
}

export const generateMetadata = async ({
  params,
}: PageProps): Promise<Metadata> => {
  const { lang, categoryId } = await params;
  const dics = await getDictionary(lang);
  const found = await getCategoryById(categoryId);
  const category = found && inLang(found, lang);

  if (!category) {
    return { title: dics.home.categories.error };
  }

  return {
    title: category.name,
    description: category.description ?? dics.home.categories.description,
    // Katalog IdeaSoft mağazasında da var; kopya içerik olmaması için bu
    // sayfalar indekslenmez. Sitenin indekslenen yüzü ana sayfa ve atölyedir.
    robots: { index: false, follow: true },
    alternates: {
      // Bu sayfa ile /products?category=... aynı ürünleri listeliyor.
      // Kanonik adres sayfalaması olan ürünler sayfası.
      canonical: `/${lang}/products?category=${categoryId}`,
      languages: {
        tr: `/tr/products?category=${categoryId}`,
        en: `/en/products?category=${categoryId}`,
        "x-default": `/tr/products?category=${categoryId}`,
      },
    },
  };
};

export default async function CategoryDetailPage({ params }: PageProps) {
  const { categoryId, lang } = await params;
  const dict = await getDictionary(lang);

  const [found, items] = await Promise.all([
    getCategoryById(categoryId),
    getProductsByCategory(categoryId),
  ]);

  if (!found) {
    notFound();
  }
  const category = inLang(found, lang);
  const products = items.map((p) => inLang(p, lang));

  return (
    <main className="sayfa">
      <Breadcrumb
        lang={lang}
        items={[
          [`/${lang}`, dict.navbar.home],
          [`/${lang}/categories`, dict.home.categories.title],
        ]}
        here={category.name}
      />
      <h1 className="sayfa-baslik mb-10 md:mb-14">{category.name}</h1>
      {products.length === 0 ? (
        <p className="text-lg text-soluk">{dict.home.errors.notFound}</p>
      ) : (
        <ProductGrid lang={lang} products={products} />
      )}
    </main>
  );
}

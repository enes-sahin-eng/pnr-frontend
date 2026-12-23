import { getDictionary } from "@/app/dictionaries/getDictionary";
import { getFilledCategories } from "@/app/lib/queries";
import { inLang } from "@/app/lib/names";
import type { Lang } from "@/app/lib/types";
import { Metadata } from "next";
import Link from "next/link";

interface PageProps {
  params: Promise<{
    lang: Lang;
  }>;
}

export const generateMetadata = async ({
  params,
}: PageProps): Promise<Metadata> => {
  const { lang } = await params;
  const dics = await getDictionary(lang);
  return {
    title: dics.home.categories.title,
    description: dics.home.categories.description,
    // Katalog IdeaSoft mağazasında da var; kopya içerik olmaması için bu
    // sayfalar indekslenmez. Sitenin indekslenen yüzü ana sayfa ve atölyedir.
    robots: { index: false, follow: true },
    alternates: {
      canonical: `/${lang}/categories`,
      languages: {
        tr: `/tr/categories`,
        en: `/en/categories`,
        "x-default": "/tr/categories",
      },
    },
  };
};

export default async function CategoriesPage({ params }: PageProps) {
  const { lang } = await params;
  const dict = await getDictionary(lang);

  // Backend uykuda ya da hatalıysa boş dizi gelir; sayfa çökmez.
  const categories = (await getFilledCategories()).map((c) => inLang(c, lang));

  return (
    <main className="sayfa">
      <h1 className="sayfa-baslik">{dict.home.categories.title}</h1>
      {categories.length === 0 ? (
        <p role="status" className="mt-8 text-lg text-soluk">{dict.home.categories.serverError}</p>
      ) : (
        <ul className="mt-10 md:mt-14 grid md:grid-cols-2 gap-x-14">
          {categories.map((c) => (
            <li key={c.id} className="border-t border-nar/30">
              <Link href={`/${lang}/products?category=${c.id}`} className="kategori">
                <span className="kategori-ad">{c.name}</span>
                <span className="tabular-nums text-soluk">{c.count || null}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}

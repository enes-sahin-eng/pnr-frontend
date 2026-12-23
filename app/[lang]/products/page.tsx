import ProductGrid from "@/app/components/ProductGrid";
import { getDictionary } from "@/app/dictionaries/getDictionary";
import { getFilledCategories, getProducts, getProductsByCategory } from "@/app/lib/queries";
import { inLang } from "@/app/lib/names";
import type { Lang } from "@/app/lib/types";
import { Metadata } from "next";
import Link from "next/link";

interface PageProps {
  params: Promise<{
    lang: Lang;
  }>;
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}

const PAGE_SIZE = 12;

/**
 * Backend `?p=` parametresini yok sayıyor: hangi sayfa istenirse istensin
 * bütün ürünleri döndürüyor. Bu yüzden listeyi bir kez çekip sayfalamayı
 * burada yapıyoruz — aksi halde her sayfa aynı ürünleri gösteriyor ve
 * "sonraki sayfa" hiç bitmiyordu.
 *
 * Kategori filtresi de app/lib/queries.ts üzerinden yapılıyor; yayındaki
 * backend'de /api/categories/:id/products ucu bulunmuyor.
 */
const getPageProducts = (categoryId?: string) =>
  categoryId ? getProductsByCategory(categoryId) : getProducts();

export const generateMetadata = async ({
  params,
}: PageProps): Promise<Metadata> => {
  const { lang } = await params;
  const dics = await getDictionary(lang);

  return {
    title: dics.home.products.all_products,
    description: dics.home.products.description,
    // Katalog IdeaSoft mağazasında da var; kopya içerik olmaması için bu
    // sayfalar indekslenmez. Sitenin indekslenen yüzü ana sayfa ve atölyedir.
    robots: { index: false, follow: true },
    alternates: {
      canonical: `/${lang}/products`,
      languages: {
        tr: `/tr/products`,
        en: `/en/products`,
        "x-default": `/tr/products`,
      },
    },
  };
};

export default async function ProductsPage(props: PageProps) {
  const { lang } = await props.params;
  const searchParams = await props.searchParams;
  const dict = await getDictionary(lang);

  const categoryId =
    typeof searchParams.category === "string"
      ? searchParams.category
      : undefined;

  const [items, shelves] = await Promise.all([getPageProducts(categoryId), getFilledCategories()]);
  const allProducts = items.map((p) => inLang(p, lang));
  const categories = shelves.map((c) => inLang(c, lang));
  const category = categories.find((c) => String(c.id) === categoryId);
  const tr = lang === "tr";

  const totalPages = Math.max(1, Math.ceil(allProducts.length / PAGE_SIZE));
  const requestedPage =
    typeof searchParams.page === "string"
      ? Number.parseInt(searchParams.page, 10)
      : 1;
  // Geçersiz veya aralık dışı ?page değerlerini sınırlara sıkıştır.
  const currentPage = Number.isFinite(requestedPage)
    ? Math.min(Math.max(requestedPage, 1), totalPages)
    : 1;

  const products = allProducts.slice(
    (currentPage - 1) * PAGE_SIZE,
    currentPage * PAGE_SIZE,
  );

  const pageHref = (page: number) => {
    const query = new URLSearchParams();
    if (categoryId) query.set("category", categoryId);
    if (page > 1) query.set("page", String(page));
    const qs = query.toString();
    return `/${lang}/products${qs ? `?${qs}` : ""}`;
  };

  // Geçerli sayfanın etrafında en fazla 5 sayfa numarası göster.
  const windowStart = Math.max(1, Math.min(currentPage - 2, totalPages - 4));
  const pageNumbers = Array.from(
    { length: Math.min(5, totalPages) },
    (_, i) => windowStart + i,
  ).filter((page) => page >= 1 && page <= totalPages);

  return (
    <main className="sayfa">
      <header className="flex flex-wrap items-end justify-between gap-x-10 gap-y-3">
        <h1 className="sayfa-baslik">{category?.name ?? dict.home.products.all_products}</h1>
        <p className="text-soluk tabular-nums">
          {allProducts.length} {tr ? "ürün" : "products"}
        </p>
      </header>

      {categories.length > 0 && (
        <nav aria-label={dict.home.categories.title} className="etiketler my-8 md:my-10">
          <Link href={`/${lang}/products`} aria-current={categoryId ? undefined : "true"} className="secenek">
            {tr ? "Hepsi" : "All"}
          </Link>
          {categories.map((c) => (
            <Link
              key={c.id}
              href={`/${lang}/products?category=${c.id}`}
              aria-current={String(c.id) === categoryId ? "true" : undefined}
              className="secenek"
            >
              {c.name}
            </Link>
          ))}
        </nav>
      )}

      {products.length === 0 ? (
        <div className="py-20 max-w-xl">
          <p className="ara-baslik text-nar">{tr ? "Burada henüz ürün yok." : "Nothing here yet."}</p>
          <p className="mt-2 text-soluk">
            {tr ? "Başka bir kategori seçebilir ya da tüm ürünlere dönebilirsin." : "Choose another category or go back to all products."}
          </p>
        </div>
      ) : (
        <ProductGrid lang={lang} products={products} />
      )}

      {totalPages > 1 && (
        <nav className="mt-16 flex flex-wrap items-center justify-center gap-2" aria-label={tr ? "Sayfalama" : "Pagination"}>
          {currentPage > 1 && (
            <Link href={pageHref(currentPage - 1)} rel="prev" className="secenek">{tr ? "Önceki" : "Previous"}</Link>
          )}
          {pageNumbers.map((page) => (
            <Link
              key={page}
              href={pageHref(page)}
              aria-current={page === currentPage ? "page" : undefined}
              className="secenek min-w-11 justify-center tabular-nums"
            >
              {page}
            </Link>
          ))}
          {currentPage < totalPages && (
            <Link href={pageHref(currentPage + 1)} rel="next" className="secenek">{tr ? "Sonraki" : "Next"}</Link>
          )}
        </nav>
      )}
    </main>
  );
}

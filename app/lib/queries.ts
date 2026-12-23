import { fetchList } from "./api";
import type { Category, Product } from "./types";

/**
 * ÖNEMLİ — backend'in yayındaki sürümüyle ilgili not
 *
 * backend-karargah kaynağında `/api/categories/:id` ve
 * `/api/categories/:id/products` rotaları tanımlı, ama yayındaki sunucu
 * `node dist/server.js` ile eski bir derlemeyi çalıştırıyor ve bu iki uç
 * orada yok — ikisi de "Cannot GET" ile 404 dönüyor.
 *
 * Bu yüzden kategori bilgisini çalışan `/api/categories` listesinden,
 * kategoriye ait ürünleri de `/api/products` içindeki categoryId alanından
 * türetiyoruz. Backend yeniden derlenip deploy edildiğinde (`npm run build`
 * sonrası deploy) buradaki iki fonksiyon doğrudan o uçlara çevrilebilir.
 */

// "katalog" etiketi: yönetimde değişiklik olunca lib/shopRefresh.ts hepsini tazeler.
export const getCategories = () =>
  fetchList<Category>("/api/categories", { next: { revalidate: 3600, tags: ["katalog"] } });

export const getProducts = () =>
  fetchList<Product>("/api/products", { next: { revalidate: 300, tags: ["katalog"] } });

export async function getCategoryById(
  categoryId: string,
): Promise<Category | null> {
  const categories = await getCategories();
  return categories.find((category) => String(category.id) === categoryId) ?? null;
}

export async function getProductsByCategory(
  categoryId: string,
): Promise<Product[]> {
  const products = await getProducts();
  return products.filter((product) => String(product.categoryId) === categoryId);
}

/** İçinde ürün olan kategoriler ve ürün sayıları. Ürünler alınamazsa hepsi döner. */
export async function getFilledCategories(): Promise<(Category & { count: number })[]> {
  const [categories, products] = await Promise.all([getCategories(), getProducts()]);
  const count = new Map<string, number>();
  for (const p of products) count.set(String(p.categoryId), (count.get(String(p.categoryId)) ?? 0) + 1);
  return categories
    .map((c) => ({ ...c, count: count.get(String(c.id)) ?? 0 }))
    .filter((c) => c.count > 0 || products.length === 0);
}

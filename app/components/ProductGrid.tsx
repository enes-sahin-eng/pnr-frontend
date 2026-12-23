import Image from "next/image";
import Link from "next/link";
import { productImage } from "../lib/image";
import { formatPrice } from "../lib/price";
import type { Product } from "../lib/types";

/** Ürün listesi: fotoğraf, ad ve fiyat. Fiyatı olmayan üründe fiyat yazılmaz. */
export default function ProductGrid({ lang, products }: { lang: string; products: Product[] }) {
  return (
    <ul className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-x-4 gap-y-9 md:gap-x-7 md:gap-y-12">
      {products.map((p, i) => (
        <li key={p.id}>
          <Link href={`/${lang}/products/${p.id}`} className="urun">
            <span className="urun-foto">
              <Image
                src={productImage(p.imageUrl, p.name, 600)}
                alt={p.name}
                fill
                loading={i < 4 ? "eager" : "lazy"}
                sizes="(min-width: 1280px) 25vw, (min-width: 768px) 33vw, 50vw"
              />
            </span>
            <span className="urun-ad">{p.name}</span>
            {p.price > 0 && <span className="urun-fiyat">{formatPrice(p.price)}</span>}
          </Link>
        </li>
      ))}
    </ul>
  );
}

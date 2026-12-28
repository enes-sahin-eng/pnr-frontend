import Link from "next/link";
import { BUSINESS } from "../lib/legal";
import { SITE_NAME } from "../lib/seo";
import WhatsappLink from "./WhatsappLink";

type Shelf = { id: string | number; name: string; count: number };

/** Alt bilgi: koyu bordo raf, üstünde kulbu kenarı aşan gerçek bir çanta. */
export default function Footer({ lang, categories }: { lang: string; categories: Shelf[] }) {
  const tr = lang === "tr";
  const map = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${BUSINESS.tradeName} ${BUSINESS.address}`)}`;
  const [street, city] = BUSINESS.address.split(/,\s*/);
  const shelves = [...categories].sort((a, b) => b.count - a.count).slice(0, 5);
  return (
    <footer className="alt mt-auto">
      <div className="alt-govde">
        <div className="alt-ic">
          <div className="alt-adres">
            <p className="alt-baslik">{tr ? "Beylikdüzü’ndeyiz, uğra." : "Find us in Beylikdüzü."}</p>
            <address>
              {street}
              <br />
              {city}
            </address>
            <p className="alt-dugmeler">
              <a href={map} target="_blank" rel="noopener noreferrer" className="dugme dugme-acik">
                {tr ? "Yol tarifi al" : "Get directions"}
              </a>
              <a href={BUSINESS.phoneHref} className="dugme dugme-cizgi">{tr ? "Bizi ara" : "Call us"}</a>
              <WhatsappLink text={tr ? "Merhaba, siteden yazıyorum." : "Hello, I am writing from your website."} className="dugme dugme-cizgi">
                {tr ? "WhatsApp'tan yaz" : "Message on WhatsApp"}
              </WhatsappLink>
            </p>
          </div>

          <nav className="alt-liste" aria-labelledby="alt-magaza">
            <h2 id="alt-magaza">{tr ? "Mağaza" : "Shop"}</h2>
            <ul>
              <li><Link href={`/${lang}/customizer`}>{tr ? "Tasarım Atölyesi" : "Design Workshop"}</Link></li>
              <li><Link href={`/${lang}/products`}>{tr ? "Tüm Ürünler" : "All Products"}</Link></li>
              <li><Link href={`/${lang}/nasil-calisir`}>{tr ? "Nasıl çalışır?" : "How it works"}</Link></li>
              <li><Link href={`/${lang}/blog`}>{tr ? "Örgü çanta rehberi" : "Crochet bag guide"}</Link></li>
              <li><Link href={`/${lang}/hakkimizda`}>{tr ? "Hakkımızda" : "About us"}</Link></li>
              <li><Link href={`/${lang}/cart`}>{tr ? "Sepet" : "Cart"}</Link></li>
              <li>
                <a href={BUSINESS.storeUrl} target="_blank" rel="noopener">{tr ? "Ana mağazamız" : "Our main store"}</a>
              </li>
            </ul>
          </nav>

          {shelves.length > 0 && (
            <nav className="alt-liste alt-raflar" aria-labelledby="alt-raflar">
              <h2 id="alt-raflar">{tr ? "Raflar" : "Shelves"}</h2>
              <ul>
                {shelves.map((c) => (
                  <li key={c.id}><Link href={`/${lang}/categories/${c.id}`}>{c.name}</Link></li>
                ))}
              </ul>
            </nav>
          )}

          <div className="alt-canta" aria-hidden>
            <div>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/home/alt-canta.webp" alt="" width={740} height={900} loading="lazy" decoding="async" />
            </div>
          </div>
        </div>

        <div className="alt-raf">
          <p>© {new Date().getFullYear()} <Link href={`/${lang}`}>{SITE_NAME}</Link></p>
          <Link href={`/${lang}/kvkk-aydinlatma`}>{tr ? "KVKK Aydınlatma Metni" : "Privacy Notice (KVKK)"}</Link>
          <Link href={`/${lang}/uyelik-sozlesmesi`}>{tr ? "Üyelik Sözleşmesi" : "Membership Terms"}</Link>
        </div>
      </div>
    </footer>
  );
}

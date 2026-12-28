import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

const locales = ["tr", "en"] as const;
const defaultLocale = "tr";

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  const pathnameHasLocale = locales.some(
    (locale) => pathname === `/${locale}` || pathname.startsWith(`/${locale}/`),
  );

  if (pathnameHasLocale) {
    return NextResponse.next();
  }

  const newPath =
    pathname === "/" ? `/${defaultLocale}` : `/${defaultLocale}${pathname}`;

  const url = request.nextUrl.clone();
  url.pathname = newPath;
  // Sorgu parametreleri (?page=2, ?category=...) yönlendirmede korunur.
  // Kalıcı yönlendirme: arama motoru asıl adresi hemen bilsin. Geliştirmede tarayıcı bunu ezberlemesin.
  return NextResponse.redirect(url, process.env.NODE_ENV === "production" ? 308 : 307);
}

export const config = {
  matcher: [
    /*
     * Şunlar hariç her yolda çalışır:
     * - api            : backend'e giden rewrite uçları
     * - _next          : Next.js'in tüm iç varlıkları (static, image, HMR)
     * - içinde nokta olan yollar: public/ altındaki dosyalar
     *   (og-image.jpg, logo.webp, robots.txt, sitemap.xml ...)
     *
     * Nokta mutlaka "\\." olarak yazılmalı. Tek ters eğik çizgi ("\.")
     * JavaScript string'inde kaybolup "herhangi bir karakter" anlamına
     * geliyordu; eşleştirici bu yüzden yalnızca "/" yolunda çalışıyor,
     * /products gibi dilsiz adresler yönlenmeden 404 veriyordu.
     */
    "/((?!api|_next|.*\\..*).*)",
  ],
};

"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useStore } from "@/store/useStore";
import { usePathname } from "next/navigation";
import { authFetch, logoutRequest } from "../lib/authFetch";
import type { Category } from "../lib/types";
import { useIsClient } from "../lib/useIsClient";

interface NavbarDictionary {
  home?: string;
  products?: string;
  categories?: string;
  customizer?: string;
  cart?: string;
}

interface NavbarProps {
  lang: string;
  dict?: NavbarDictionary;
  categories?: Category[];
}

export default function Navbar({
  lang,
  dict = {},
  categories = [],
}: NavbarProps) {
  const { cart, logout, user, setUser, clearUser } = useStore();
  // Sepet ve kullanıcı localStorage'dan gelir; sunucu HTML'i ile
  // uyuşmazlık olmaması için istemcide olana kadar gösterilmez.
  const isClient = useIsClient();
  const pathname = usePathname();

  // localStorage'daki kullanıcı bilgisi tek başına oturum kanıtı değil.
  // Sayfa açılışında gerçek oturumu backend'den doğrula.
  useEffect(() => {
    // Giriş yapmamış ziyaretçi için boşuna istek atma.
    if (!useStore.getState().user) return;
    let cancelled = false;
    (async () => {
      try {
        const res = await authFetch("/api/user/profil");
        if (cancelled) return;
        if (res.ok) {
          const profile = await res.json();
          setUser({
            fullname: profile.fullname,
            email: profile.email,
            role: profile.role,
          });
        } else if (res.status === 401) {
          clearUser();
        }
      } catch {
        // Backend ulaşılamıyor: mevcut durumu bozma.
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [setUser, clearUser]);

  const tr = lang === "tr";
  const home = pathname === `/${lang}` || pathname === "/";
  // Ana sayfada film sürerken çubuk saydamdır; film bitince zemin alır.
  const [overFilm, setOverFilm] = useState(true);
  const menu = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    if (!home) return;
    const check = () => {
      const film = document.getElementById("film");
      setOverFilm(!!film && film.getBoundingClientRect().bottom > 76);
    };
    check();
    addEventListener("scroll", check, { passive: true });
    return () => removeEventListener("scroll", check);
  }, [home]);
  useEffect(() => menu.current?.close(), [pathname]);

  const swap = (to: string) => (pathname ? pathname.replace(`/${lang}`, `/${to}`) : `/${to}`);
  const current = (href: string) => (pathname === href ? ("page" as const) : undefined);
  const staff = user && (user.role === "ADMIN" || user.role === "DESIGNER");
  const links = [
    { href: `/${lang}/customizer`, label: dict.customizer || "Tasarım Atölyesi" },
    { href: `/${lang}/products`, label: dict.products || "Tüm Ürünler" },
  ];
  const signOut = async () => {
    await logoutRequest();
    logout();
    window.location.href = `/${lang}`;
  };
  const languages = (
    <span className="flex items-center gap-3 text-sm font-medium">
      {(["tr", "en"] as const).map((l) => (
        <Link key={l} href={swap(l)} hrefLang={l} aria-current={l === lang ? "true" : undefined} className={l === lang ? "underline underline-offset-4" : "opacity-75 hover:opacity-100"}>
          {l === "tr" ? "TR" : "EN"}
        </Link>
      ))}
    </span>
  );
  const cartCount = isClient ? cart.reduce((n, c) => n + c.quantity, 0) : 0;
  const cartLink = (
    <Link href={`/${lang}/cart`} className="font-medium underline-offset-4 hover:underline py-2 whitespace-nowrap">
      {dict.cart || "Sepet"}
      {cartCount > 0 && <span className="tabular-nums"> ({cartCount})</span>}
    </Link>
  );

  return (
    <>
      <header className="ust" data-film={home && overFilm} data-kat={home}>
        <div className="ust-ic">
          <Link href={`/${lang}`} aria-label={tr ? "PNR Çanta ve Aksesuar, ana sayfa" : "PNR Çanta ve Aksesuar, home"}>
            <span className="logo" />
          </Link>

          <nav aria-label={tr ? "Ana menü" : "Main menu"} className="ust-menu max-lg:!hidden">
            {links.map((l) => (
              <Link key={l.href} href={l.href} aria-current={current(l.href)}>
                {l.label}
              </Link>
            ))}
            {categories.length > 0 && (
              <div className="acilir">
                <Link href={`/${lang}/categories`} aria-current={current(`/${lang}/categories`)}>
                  {dict.categories || (tr ? "Kategoriler" : "Categories")}
                </Link>
                <div className="acilir-kutu">
                  {categories.map((cat) => (
                    <Link key={cat.id} href={`/${lang}/products?category=${cat.id}`}>
                      {cat.name}
                    </Link>
                  ))}
                </div>
              </div>
            )}
          </nav>

          <div className="flex items-center gap-5 lg:gap-7">
            <span className="max-lg:hidden">{languages}</span>
            <div className="ust-menu max-lg:!hidden">
              {isClient && user ? (
                <>
                  {staff && <Link href={`/${lang}/admin`}>{tr ? "Yönetim" : "Admin"}</Link>}
                  <Link href={`/${lang}/profile`} className="max-w-[9rem] truncate">
                    {user.fullname || (tr ? "Hesabım" : "My account")}
                  </Link>
                  <button type="button" onClick={signOut} className="hover:underline">
                    {tr ? "Çıkış" : "Sign out"}
                  </button>
                </>
              ) : (
                <Link href={`/${lang}/login`}>{tr ? "Giriş yap" : "Sign in"}</Link>
              )}
            </div>
            {cartLink}
            <button type="button" className="lg:hidden font-medium py-2" aria-haspopup="dialog" onClick={() => menu.current?.showModal()}>
              {tr ? "Menü" : "Menu"}
            </button>
          </div>
        </div>
      </header>

      <dialog ref={menu} className="mobil-menu" aria-label={tr ? "Menü" : "Menu"} onClick={(e) => (e.target as HTMLElement).closest("a") && menu.current?.close()}>
        <div className="flex items-center justify-between shrink-0" style={{ height: "var(--ust)" }}>
          <span className="logo" />
          <button type="button" className="font-medium py-2" onClick={() => menu.current?.close()}>
            {tr ? "Kapat" : "Close"}
          </button>
        </div>
        <nav aria-label={tr ? "Telefon menüsü" : "Mobile menu"} className="my-auto py-6">
          <Link href={`/${lang}`}>{dict.home || "Ana Sayfa"}</Link>
          {links.map((l) => (
            <Link key={l.href} href={l.href}>{l.label}</Link>
          ))}
          <Link href={`/${lang}/categories`}>{dict.categories || "Kategoriler"}</Link>
          <Link href={`/${lang}/cart`}>{dict.cart || "Sepet"}</Link>
        </nav>
        <div className="flex items-center justify-between gap-4 border-t border-white/30 pt-5">
          <span className="flex items-center gap-5 font-medium">
            {isClient && user ? (
              <>
                <Link href={`/${lang}/profile`}>{tr ? "Hesabım" : "My account"}</Link>
                {staff && <Link href={`/${lang}/admin`}>{tr ? "Yönetim" : "Admin"}</Link>}
                <button type="button" onClick={signOut}>{tr ? "Çıkış" : "Sign out"}</button>
              </>
            ) : (
              <>
                <Link href={`/${lang}/login`}>{tr ? "Giriş yap" : "Sign in"}</Link>
                <Link href={`/${lang}/register`}>{tr ? "Kayıt ol" : "Sign up"}</Link>
              </>
            )}
          </span>
          {languages}
        </div>
      </dialog>
    </>
  );
}

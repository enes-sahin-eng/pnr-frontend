"use client";

import { use, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { authFetch } from "@/app/lib/authFetch";
import { refreshShop } from "@/app/lib/shopRefresh";
import type { Category, Lang, Product } from "@/app/lib/types";
import OrdersPanel from "@/app/components/admin/OrdersPanel";
import ProductsPanel from "@/app/components/admin/ProductsPanel";
import CategoriesPanel from "@/app/components/admin/CategoriesPanel";
import WorkshopPanel from "@/app/components/admin/workshop/WorkshopPanel";

type Access = "checking" | "allowed" | "login" | "forbidden";
type Tab = "orders" | "products" | "categories" | "workshop";

const STAFF = ["ADMIN", "DESIGNER"];

async function fetchCatalog(): Promise<{ products: Product[]; categories: Category[] }> {
  const list = (path: string) =>
    fetch(path, { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : []))
      .then((d) => (Array.isArray(d) ? d : []))
      .catch(() => []);
  const [products, categories] = await Promise.all([list("/api/products"), list("/api/categories")]);
  return { products, categories };
}

export default function AdminPage({ params }: { params: Promise<{ lang: Lang }> }) {
  const { lang } = use(params);
  const [access, setAccess] = useState<Access>("checking");
  const [tab, setTab] = useState<Tab>("orders");
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);

  // Arayüz kontrolü. Asıl yetki kontrolü backend'dedir: yetkisiz biri bu
  // sayfayı açsa bile hiçbir işlem yapamaz.
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await authFetch("/api/user/profil");
        if (cancelled) return;
        if (res.status === 401) return setAccess("login");
        const profile = await res.json().catch(() => null);
        setAccess(res.ok && STAFF.includes(profile?.role) ? "allowed" : "forbidden");
      } catch {
        if (!cancelled) setAccess("forbidden");
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const reloadCatalog = useCallback(async () => {
    const { products, categories } = await fetchCatalog();
    setProducts(products);
    setCategories(categories);
    await refreshShop().catch(() => {});
  }, []);

  const patchProduct = useCallback((id: string, change: Partial<Product>) => {
    setProducts((list) => list.map((p) => (p.id === id ? { ...p, ...change } : p)));
    void refreshShop().catch(() => {});
  }, []);

  useEffect(() => {
    if (access !== "allowed") return;
    let cancelled = false;
    (async () => {
      const catalog = await fetchCatalog();
      if (cancelled) return;
      setProducts(catalog.products);
      setCategories(catalog.categories);
    })();
    return () => {
      cancelled = true;
    };
  }, [access]);

  if (access === "checking") {
    return <main className="min-h-screen flex items-center justify-center">Kontrol ediliyor…</main>;
  }
  if (access !== "allowed") {
    return (
      <main className="min-h-screen flex flex-col items-center justify-center gap-4 p-6 text-center">
        <p className="text-soluk">
          {access === "login"
            ? "Yönetim paneli için giriş yapmalısınız."
            : "Bu sayfaya erişim yetkiniz yok."}
        </p>
        <Link href={`/${lang}/login`} className="btn-primary px-6 py-2 rounded-full">
          Giriş Yap
        </Link>
      </main>
    );
  }

  const tabs: { id: Tab; label: string }[] = [
    { id: "orders", label: "Siparişler" },
    { id: "products", label: `Ürünler (${products.length})` },
    { id: "categories", label: `Kategoriler (${categories.length})` },
    { id: "workshop", label: "Atölye" },
  ];

  return (
    <main className="sayfa min-h-screen !pt-8">
      <div>
        <h1 className="sayfa-baslik mb-6">Yönetim</h1>

        <div role="tablist" className="yonetim-sekme">
          {tabs.map((t) => (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={tab === t.id}
              onClick={() => setTab(t.id)}
            >
              {t.label}
            </button>
          ))}
        </div>

        {tab === "orders" && <OrdersPanel products={products} />}
        {tab === "products" && (
          <ProductsPanel
            lang={lang}
            products={products}
            categories={categories}
            onChange={reloadCatalog}
            onPatched={patchProduct}
          />
        )}
        {tab === "workshop" && <WorkshopPanel products={products} />}
        {tab === "categories" && (
          <CategoriesPanel categories={categories} onChange={reloadCatalog} />
        )}
      </div>
    </main>
  );
}

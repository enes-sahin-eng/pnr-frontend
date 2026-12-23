"use client";

import { formatPrice } from "../../lib/price";
import { use, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useStore } from "@/store/useStore";
import { useIsClient } from "@/app/lib/useIsClient";
import { authFetch, logoutRequest } from "@/app/lib/authFetch";

type Lang = "en" | "tr";

interface OrderSummary {
  id: string;
  totalAmount: number;
  status: "PENDING" | "PAID" | "SHIPPED" | "DELIVERED";
  createdAt: string;
  items: {
    id: string;
    quantity: number;
    price: number;
    product: { id: string; name: string } | null;
  }[];
}

const STATUS_LABELS: Record<Lang, Record<OrderSummary["status"], string>> = {
  tr: { PENDING: "Onay bekliyor", PAID: "Ödendi", SHIPPED: "Kargoda", DELIVERED: "Teslim edildi" },
  en: { PENDING: "Pending", PAID: "Paid", SHIPPED: "Shipped", DELIVERED: "Delivered" },
};

type OrdersState =
  | { status: "idle" }
  | { status: "error" }
  | { status: "done"; orders: OrderSummary[] };
interface PageProps {
  params: Promise<{
    lang: Lang;
  }>;
}

export default function ProfilePage({ params }: PageProps) {
  const { lang } = use(params);
  const { user, logout, clearUser } = useStore();
  const router = useRouter();
  const isClient = useIsClient();
  const [activeTab, setActiveTab] = useState<"orders" | "profile">("orders");
  const [ordersState, setOrdersState] = useState<OrdersState>({ status: "idle" });

  // Siparişler sekmesi ilk açıldığında backend'den çekilir.
  useEffect(() => {
    if (activeTab !== "orders" || ordersState.status !== "idle") return;
    let cancelled = false;
    (async () => {
      // "loading" durumuna geçilmez: durum değişince bu effect kendi isteğini
      // iptal ediyor ve siparişler hiç gelmiyordu. Boşta hali yükleniyor yazar.
      try {
        const res = await authFetch("/api/orders");
        if (cancelled) return;
        if (res.status === 401) {
          clearUser();
          return;
        }
        if (!res.ok) {
          setOrdersState({ status: "error" });
          return;
        }
        const orders = (await res.json()) as OrderSummary[];
        if (!cancelled) setOrdersState({ status: "done", orders });
      } catch {
        if (!cancelled) setOrdersState({ status: "error" });
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [activeTab, ordersState.status, clearUser]);

  // Yönlendirme render sırasında değil, effect içinde yapılmalı.
  // router.push() render gövdesinde çağrıldığında React
  // "cannot update a component while rendering" hatası veriyordu.
  useEffect(() => {
    if (isClient && !user) {
      router.replace(`/${lang}/login`);
    }
  }, [isClient, user, router, lang]);

  if (!isClient || !user) {
    return (
      <main className="sayfa min-h-[70svh] text-soluk" role="status">
        {lang === "tr" ? "Yükleniyor..." : "Loading..."}
      </main>
    );
  }

  const handleLogout = async () => {
    // Çerezler httpOnly: yalnızca sunucu silebilir. Eskiden sadece istemci
    // temizleniyordu ve oturum sunucuda açık kalıyordu.
    await logoutRequest();
    logout();
    window.location.href = `/${lang}`;
  };

  const tr = lang === "tr";
  return (
    <main className="sayfa min-h-[70svh]">
      <header className="flex flex-wrap items-end justify-between gap-6">
        <h1 className="sayfa-baslik">{tr ? "Merhaba" : "Hello"}, {user.fullname.split(" ")[0]}</h1>
        <button type="button" onClick={handleLogout} className="dugme dugme-cizgi text-nar">
          {tr ? "Çıkış yap" : "Sign out"}
        </button>
      </header>

      <div role="tablist" aria-label={tr ? "Hesap bölümleri" : "Account sections"} className="etiketler mt-10 mb-8">
        {(
          [
            ["orders", tr ? "Siparişlerim" : "My orders"],
            ["profile", tr ? "Bilgilerim" : "My details"],
          ] as const
        ).map(([id, label]) => (
          <button key={id} type="button" role="tab" aria-selected={activeTab === id} onClick={() => setActiveTab(id)} className="secenek">
            {label}
          </button>
        ))}
      </div>

      {activeTab === "profile" && (
        <dl className="max-w-xl divide-y divide-cizgi border-y border-cizgi text-lg">
          {[
            [tr ? "Ad soyad" : "Full name", user.fullname],
            [tr ? "E-posta" : "Email", user.email],
          ].map(([k, v]) => (
            <div key={k} className="flex flex-wrap justify-between gap-x-6 py-4">
              <dt className="text-soluk">{k}</dt>
              <dd className="font-medium break-all">{v}</dd>
            </div>
          ))}
        </dl>
      )}

      {activeTab === "orders" && (
        <>
          {ordersState.status === "idle" && (
            <p role="status" className="text-soluk">{tr ? "Siparişler yükleniyor..." : "Loading orders..."}</p>
          )}
          {ordersState.status === "error" && (
            <p role="alert" className="uyari inline-flex flex-wrap items-center gap-4">
              {tr ? "Siparişler yüklenemedi." : "Orders could not be loaded."}
              <button type="button" onClick={() => setOrdersState({ status: "idle" })} className="alt-cizgi">
                {tr ? "Tekrar dene" : "Try again"}
              </button>
            </p>
          )}
          {ordersState.status === "done" && ordersState.orders.length === 0 && (
            <div className="max-w-xl">
              <p className="ara-baslik text-nar">{tr ? "Henüz siparişin yok." : "No orders yet."}</p>
              <p className="mt-2 mb-6 text-soluk">
                {tr ? "Atölyede kurduğun çantayı gönderince burada görünür." : "Once you send a bag from the workshop, it appears here."}
              </p>
              <Link href={`/${lang}/customizer`} className="dugme dugme-nar">{tr ? "Atölyeye gir" : "Enter the workshop"}</Link>
            </div>
          )}
          {ordersState.status === "done" && ordersState.orders.length > 0 && (
            <ul className="grid gap-5 lg:grid-cols-2">
              {ordersState.orders.map((order) => (
                <li key={order.id} className="yuzey p-6">
                  <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                    <h2 className="ara-baslik text-nar">{STATUS_LABELS[lang][order.status] ?? order.status}</h2>
                    <p className="text-soluk tabular-nums">
                      {new Date(order.createdAt).toLocaleDateString(tr ? "tr-TR" : "en-US")}, {order.id.slice(0, 8).toUpperCase()}
                    </p>
                  </div>
                  <ul className="my-4 space-y-1">
                    {order.items.map((item) => (
                      <li key={item.id} className="flex justify-between gap-4">
                        <span>
                          {item.product?.name ?? (tr ? "Ürün kaldırıldı" : "Removed product")} × {item.quantity}
                        </span>
                        <span className="whitespace-nowrap tabular-nums">{formatPrice(item.price * item.quantity)}</span>
                      </li>
                    ))}
                  </ul>
                  <p className="flex justify-between border-t border-cizgi pt-3 text-lg font-semibold">
                    <span>{tr ? "Toplam" : "Total"}</span>
                    <span className="tabular-nums">{formatPrice(order.totalAmount)}</span>
                  </p>
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </main>
  );
}

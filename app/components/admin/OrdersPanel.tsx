"use client";

import { formatPrice } from "../../lib/price";
import { useCallback, useEffect, useMemo, useState } from "react";
import type { Order, OrderStatus, Product } from "@/app/lib/types";
import DesignPreview from "../DesignPreview";
import { adminRequest, jsonBody } from "./adminApi";

const STATUS: { value: OrderStatus; label: string }[] = [
  { value: "PENDING", label: "Yeni talep" },
  { value: "PAID", label: "Ödendi" },
  { value: "SHIPPED", label: "Kargoda" },
  { value: "DELIVERED", label: "Teslim edildi" },
];

// wa.me uluslararası biçim ister: 05xx... -> 905xx...
const whatsappNumber = (phone: string) => {
  const digits = phone.replace(/\D/g, "");
  if (digits.startsWith("90")) return digits;
  if (digits.startsWith("0")) return `9${digits}`;
  return `90${digits}`;
};

export default function OrdersPanel({ products }: { products: Product[] }) {
  const [orders, setOrders] = useState<Order[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState<OrderStatus | "ALL">("PENDING");
  const [updating, setUpdating] = useState<string | null>(null);

  const productById = useMemo(() => new Map(products.map((p) => [p.id, p])), [products]);

  const load = useCallback(async () => {
    setError(null);
    try {
      setOrders(await adminRequest<Order[]>("/api/orders?scope=all"));
    } catch (err) {
      setError((err as Error).message);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const list = await adminRequest<Order[]>("/api/orders?scope=all");
        if (!cancelled) setOrders(list);
      } catch (err) {
        if (!cancelled) setError((err as Error).message);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  async function changeStatus(order: Order, status: OrderStatus) {
    setUpdating(order.id);
    try {
      await adminRequest(`/api/orders/${order.id}/status`, jsonBody("PATCH", { status }));
      setOrders((list) => list?.map((o) => (o.id === order.id ? { ...o, status } : o)) ?? null);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setUpdating(null);
    }
  }

  if (error && !orders) {
    return (
      <p role="alert" className="text-red-700 bg-red-50 rounded-lg px-4 py-3">
        {error}{" "}
        <button type="button" onClick={() => void load()} className="underline font-semibold">
          Tekrar dene
        </button>
      </p>
    );
  }
  if (!orders) return <p className="text-soluk">Talepler yükleniyor...</p>;

  const visible = filter === "ALL" ? orders : orders.filter((o) => o.status === filter);

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap gap-2 items-center">
        {[{ value: "ALL" as const, label: "Tümü" }, ...STATUS].map((s) => (
          <button
            key={s.value}
            type="button"
            onClick={() => setFilter(s.value)}
            className={`min-h-10 px-4 rounded-full text-sm font-medium border ${
              filter === s.value ? "bg-koyu text-[#fff5f1] border-koyu" : "bg-sut border-cizgi"
            }`}
          >
            {s.label} ({s.value === "ALL" ? orders.length : orders.filter((o) => o.status === s.value).length})
          </button>
        ))}
        <button type="button" onClick={() => void load()} className="ml-auto alt-cizgi min-h-10 text-sm font-semibold text-nar">
          Yenile
        </button>
      </div>

      {error && <p role="alert" className="text-sm text-red-700">{error}</p>}

      {visible.length === 0 && <p className="text-soluk py-8 text-center">Bu durumda talep yok.</p>}

      <ul className="space-y-4">
        {visible.map((order) => {
          const base = order.design ? productById.get(order.design.baseBagId) : undefined;
          return (
            <li key={order.id} className="yuzey p-5">
              <div className="flex flex-wrap gap-x-6 gap-y-2 items-center mb-4">
                <span className="font-mono text-sm text-soluk">#{order.id.slice(0, 8).toUpperCase()}</span>
                <span className="text-sm text-soluk">{new Date(order.createdAt).toLocaleString("tr-TR")}</span>
                <span className="font-semibold text-koyu">{order.user?.fullname ?? "—"}</span>
                <span className="text-sm text-soluk">{order.user?.email}</span>
                <select
                  value={order.status}
                  disabled={updating === order.id}
                  onChange={(e) => void changeStatus(order, e.target.value as OrderStatus)}
                  aria-label="Sipariş durumu"
                  className="ml-auto girdi !w-auto !py-2"
                >
                  {STATUS.map((s) => (
                    <option key={s.value} value={s.value}>{s.label}</option>
                  ))}
                </select>
              </div>

              <div className="grid gap-6 md:grid-cols-[1fr_200px]">
                <div className="space-y-3">
                  {order.contactPhone ? (
                    <p className="flex flex-wrap gap-3 items-center">
                      <a href={`tel:${order.contactPhone}`} className="font-semibold text-nar">
                        {order.contactPhone}
                      </a>
                      <a
                        href={`https://wa.me/${whatsappNumber(order.contactPhone)}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-sm text-green-700 font-semibold"
                      >
                        WhatsApp&apos;tan yaz
                      </a>
                    </p>
                  ) : (
                    <p className="text-sm text-soluk">Telefon bırakılmamış.</p>
                  )}
                  {order.note && (
                    <p className="text-sm bg-kagit rounded-lg px-3 py-2 whitespace-pre-line">{order.note}</p>
                  )}
                  <ul className="text-sm text-koyu space-y-1">
                    {order.items.map((item) => (
                      <li key={item.id} className="flex justify-between gap-4">
                        <span>
                          {item.product?.name ?? "Silinmiş ürün"} × {item.quantity}
                        </span>
                        <span>{formatPrice(item.price * item.quantity)}</span>
                      </li>
                    ))}
                  </ul>
                  <p className="font-bold text-nar text-right">{formatPrice(order.totalAmount)}</p>
                </div>

                {order.design && (
                  <div>
                    <p className="text-xs text-soluk mb-1">Müşterinin tasarımı</p>
                    {order.design.baseBagId.startsWith("canta=") ? (
                      <a href={`/tr/customizer?${order.design.baseBagId}`} target="_blank" className="btn-secondary w-full text-center">
                        Çantayı atölyede gör
                      </a>
                    ) : (
                    <DesignPreview
                      baseBag={{ name: base?.name ?? "Çanta", imageUrl: base?.imageUrl }}
                      accessories={order.design.accessories.map((acc, i) => {
                        const product = productById.get(acc.productId);
                        return {
                          key: `${acc.productId}-${i}`,
                          name: product?.name ?? "Aksesuar",
                          imageUrl: product?.imageUrl,
                          x: acc.x,
                          y: acc.y,
                        };
                      })}
                    />
                    )}
                  </div>
                )}
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

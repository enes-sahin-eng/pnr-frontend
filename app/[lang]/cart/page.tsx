"use client";

import { formatPrice } from "../../lib/price";
import { use, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useStore } from "@/store/useStore";
import { useIsClient } from "@/app/lib/useIsClient";
import { authFetch } from "@/app/lib/authFetch";
import { ORDER_WHATSAPP, orderMessage, whatsappLink } from "@/app/lib/whatsapp";
import { useNames } from "@/app/lib/useNames";
import DesignPreview from "@/app/components/DesignPreview";

type CheckoutState =
  | { status: "idle" }
  | { status: "submitting" }
  | { status: "error"; message: string }
  | { status: "whatsapp" }
  | { status: "success"; orderId: string };

type Lang = "en" | "tr";
interface PageProps {
  params: Promise<{
    lang: Lang;
  }>;
}

export default function CartPage({ params }: PageProps) {
  const { lang } = use(params);
  const {
    cart,
    user,
    design,
    removeFromCart,
    updateQuantity,
    clearCart,
    clearUser,
    setDesign,
  } = useStore();
  const [phone, setPhone] = useState("");
  const [note, setNote] = useState("");
  const isClient = useIsClient();
  const names = useNames(lang);
  const nameHere = (s: string) => names?.(s) ?? s;
  const router = useRouter();
  const [checkout, setCheckout] = useState<CheckoutState>({ status: "idle" });

  // Sepetteki fiyat sadece gösterim içindir; gerçek tutarı backend hesaplar.
  const totalAmount = cart.reduce((total, item) => total + (item.price * item.quantity), 0);

  const handleCheckout = async () => {
    if (!user) {
      router.push(`/${lang}/login`);
      return;
    }

    // Ödeme henüz yok: mağaza talebi alınca müşteriyi bu numaradan arar.
    const compactPhone = phone.replace(/[\s\-()]/g, "");
    if (!/^\+?\d{10,13}$/.test(compactPhone)) {
      setCheckout({
        status: "error",
        message:
          lang === "tr"
            ? "Sizi arayabilmemiz için geçerli bir telefon numarası girin."
            : "Please enter a valid phone number so we can call you.",
      });
      return;
    }

    setCheckout({ status: "submitting" });
    try {
      const res = await authFetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          items: cart.map((item) => ({
            productId: item.id,
            quantity: item.quantity,
          })),
          contactPhone: compactPhone,
          note: note.trim() || undefined,
          design: design
            ? {
                baseBagId: design.baseBag.productId,
                accessories: design.accessories.map((acc) => ({
                  productId: acc.productId,
                  x: acc.x,
                  y: acc.y,
                })),
              }
            : undefined,
        }),
      });

      if (res.status === 401) {
        clearUser();
        router.push(`/${lang}/login`);
        return;
      }

      const result = await res.json().catch(() => null);
      if (!res.ok) {
        setCheckout({
          status: "error",
          message:
            result?.msg ||
            (lang === "tr" ? "Sipariş oluşturulamadı." : "Order could not be created."),
        });
        return;
      }

      clearCart();
      setNote("");
      setCheckout({ status: "success", orderId: String(result?.id ?? "") });
    } catch {
      setCheckout({
        status: "error",
        message:
          lang === "tr"
            ? "Sunucuya ulaşılamadı. Birkaç saniye sonra tekrar deneyin."
            : "Could not reach the server. Please try again in a few seconds.",
      });
    }
  };

  const tr = lang === "tr";

  // zustand/persist sepeti localStorage'dan okur; sunucu HTML'i ile
  // uyuşmazlık olmaması için istemciye kadar bekle.
  if (!isClient) {
    return (
      <main className="sayfa min-h-[70svh]">
        <h1 className="sayfa-baslik">{tr ? "Sepetim" : "My cart"}</h1>
      </main>
    );
  }

  // WhatsApp açıksa üyelik ve telefon istenmez; mesaj müşterinin WhatsApp'ında hazır açılır.
  const whatsapp = ORDER_WHATSAPP
    ? whatsappLink(
        orderMessage({
          cart,
          design,
          note,
          site: location.href.split(`/${lang}/cart`)[0],
        }),
      )
    : null;

  const designCard = design && (
    <li className="flex flex-wrap items-center gap-5 py-6">
      <div className="w-32 shrink-0">
        <DesignPreview
          baseBag={{ ...design.baseBag, name: (!tr && design.baseBag.nameEn) || design.baseBag.name }}
          accessories={design.accessories.map((acc, i) => ({
            key: `${acc.productId}-${i}`,
            name: acc.name,
            imageUrl: acc.imageUrl,
            x: acc.x,
            y: acc.y,
          }))}
        />
      </div>
      <div className="min-w-0 flex-1 basis-56">
        <h2 className="ara-baslik text-nar">{tr ? "Atölye tasarımın" : "Your workshop design"}</h2>
        <p className="mt-1 text-soluk">
          {tr ? "Sipariş talebinle birlikte bize gelir." : "It is sent to us with your order request."}
        </p>
        <button type="button" onClick={() => setDesign(null)} className="alt-cizgi mt-2">
          {tr ? "Tasarımı çıkar" : "Remove design"}
        </button>
      </div>
    </li>
  );

  return (
    <main className="sayfa">
      {checkout.status === "success" ? (
        <div role="status" className="max-w-2xl py-10">
          <h1 className="sayfa-baslik">{tr ? "Talebin bize ulaştı." : "We have your request."}</h1>
          <p className="mt-5 text-lg">
            {tr ? "Ödeme ve teslimat için en kısa sürede seni arayacağız." : "We will call you shortly to arrange payment and delivery."}
          </p>
          {checkout.orderId && (
            <p className="mt-2 text-soluk">
              {tr ? "Sipariş no: " : "Order no: "}
              <span className="font-semibold text-koyu">{checkout.orderId.slice(0, 8).toUpperCase()}</span>
            </p>
          )}
          <Link href={`/${lang}/profile`} className="dugme dugme-nar mt-8">
            {tr ? "Siparişlerimi gör" : "View my orders"}
          </Link>
        </div>
      ) : cart.length === 0 && !(whatsapp && design) ? (
        <div className="max-w-2xl py-10">
          <h1 className="sayfa-baslik">{tr ? "Sepetin boş." : "Your cart is empty."}</h1>
          {designCard ? (
            <>
              <ul className="mt-6">{designCard}</ul>
              <p className="mt-2 text-lg">
                {tr ? "Tasarımını göndermek için sepete en az bir ürün ekle." : "Add at least one product to send your design."}
              </p>
            </>
          ) : (
            <p className="mt-5 text-lg">
              {tr ? "Atölyede bir çanta kur ya da tezgâhtan bir parça seç." : "Build a bag in the workshop or pick a piece from the shop."}
            </p>
          )}
          <p className="mt-8 flex flex-wrap gap-3">
            <Link href={`/${lang}/customizer`} className="dugme dugme-nar">{tr ? "Atölyeye gir" : "Enter the workshop"}</Link>
            <Link href={`/${lang}/products`} className="dugme dugme-cizgi text-nar">{tr ? "Ürünlere bak" : "Browse products"}</Link>
          </p>
        </div>
      ) : (
        <>
          <h1 className="sayfa-baslik mb-8 md:mb-12">{tr ? "Sepetim" : "My cart"}</h1>
          <div className="grid gap-x-16 gap-y-12 lg:grid-cols-[minmax(0,1fr)_24rem]">
            <ul className="divide-y divide-cizgi border-y border-cizgi self-start">
              {designCard}
              {cart.map((item) => (
                <li key={item.id} className="grid grid-cols-[88px_minmax(0,1fr)_auto] items-center gap-x-4 gap-y-3 py-5 sm:grid-cols-[104px_minmax(0,1fr)_auto_7rem] sm:gap-x-6">
                  <div className="relative aspect-square overflow-hidden rounded-[10px] bg-white">
                    <Image
                      src={item.imageUrl || `https://placehold.co/200x200/transparent/800020.png?text=${encodeURIComponent(item.name)}`}
                      alt=""
                      fill
                      sizes="104px"
                      className="object-contain"
                    />
                  </div>
                  <div className="min-w-0">
                    <h2 className="font-semibold leading-snug">{nameHere(item.name)}</h2>
                    <p className="text-soluk tabular-nums">{formatPrice(item.price)}</p>
                    <button type="button" onClick={() => removeFromCart(item.id)} className="alt-cizgi mt-1 py-1 text-[0.95rem]">
                      {tr ? "Kaldır" : "Remove"}
                    </button>
                  </div>
                  <div className="flex items-center rounded-full border border-[#d9bdb6]" role="group" aria-label={`${nameHere(item.name)}: ${tr ? "adet" : "quantity"}`}>
                    <button
                      type="button"
                      aria-label={tr ? "Azalt" : "Decrease"}
                      onClick={() => updateQuantity(item.id, item.quantity - 1)}
                      className="size-10 text-xl leading-none"
                    >
                      −
                    </button>
                    <span className="min-w-6 text-center font-semibold tabular-nums">{item.quantity}</span>
                    <button
                      type="button"
                      aria-label={tr ? "Arttır" : "Increase"}
                      onClick={() => updateQuantity(item.id, item.quantity + 1)}
                      className="size-10 text-xl leading-none"
                    >
                      +
                    </button>
                  </div>
                  <p className="hidden text-right font-semibold tabular-nums sm:block">{formatPrice(item.price * item.quantity)}</p>
                </li>
              ))}
            </ul>

            <section aria-labelledby="ozet" className="yuzey h-fit p-6 lg:sticky lg:top-[calc(var(--ust)+1.5rem)]">
              <h2 id="ozet" className="ara-baslik text-nar">{tr ? "Sipariş talebi" : "Order request"}</h2>
              <dl className="mt-5 space-y-2">
                <div className="flex justify-between gap-4">
                  <dt>{tr ? "Kargo" : "Shipping"}</dt>
                  <dd>{tr ? "Görüşmede netleşir" : "To be agreed"}</dd>
                </div>
                {cart.length > 0 && (
                  <div className="flex items-baseline justify-between gap-4 border-t border-cizgi pt-3 text-xl font-semibold">
                    <dt>{tr ? "Ürün toplamı" : "Product total"}</dt>
                    <dd className="tabular-nums text-nar">{formatPrice(totalAmount)}</dd>
                  </div>
                )}
              </dl>

              <div className="mt-6 space-y-4">
                <div hidden={!!whatsapp}>
                  <label htmlFor="contactPhone" className="etiket">{tr ? "Telefon numaran" : "Your phone number"}</label>
                  <input
                    id="contactPhone"
                    type="tel"
                    inputMode="tel"
                    autoComplete="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="05xx xxx xx xx"
                    className="girdi"
                  />
                </div>
                <div>
                  <label htmlFor="orderNote" className="etiket">{tr ? "Notun (isteğe bağlı)" : "Note (optional)"}</label>
                  <textarea id="orderNote" rows={3} maxLength={1000} value={note} onChange={(e) => setNote(e.target.value)} className="girdi" />
                </div>
              </div>

              {checkout.status === "error" && <p role="alert" className="uyari mt-4">{checkout.message}</p>}

              {whatsapp ? (
                <a
                  href={whatsapp}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => setCheckout({ status: "whatsapp" })}
                  className="btn-primary mt-5 w-full"
                >
                  {tr ? "WhatsApp'tan gönder" : "Send on WhatsApp"}
                </a>
              ) : (
              <button type="button" onClick={handleCheckout} disabled={checkout.status === "submitting"} className="btn-primary mt-5 w-full">
                {checkout.status === "submitting"
                  ? tr ? "Gönderiliyor..." : "Sending..."
                  : !user
                    ? tr ? "Göndermek için giriş yap" : "Sign in to send"
                    : tr ? "Talebi gönder" : "Send request"}
              </button>
              )}
              {checkout.status === "whatsapp" && (
                <div role="status" className="mt-4 rounded-[10px] bg-kagit p-4">
                  <p className="font-semibold">
                    {tr ? "WhatsApp'ta gönder tuşuna basınca talebin bize ulaşır." : "Press send in WhatsApp and your request reaches us."}
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      clearCart();
                      setNote("");
                      setCheckout({ status: "idle" });
                    }}
                    className="alt-cizgi mt-2"
                  >
                    {tr ? "Gönderdim, sepeti boşalt" : "I sent it, empty the cart"}
                  </button>
                </div>
              )}
              <p className="mt-4 text-[0.92rem] text-soluk">
                {whatsapp
                  ? tr
                    ? "Mesajın hazır açılır, istersen değiştirip gönderirsin. Online ödeme alınmaz."
                    : "Your message opens ready to send, and you can edit it first. No online payment is taken."
                  : tr
                    ? "Online ödeme alınmıyor. Talebini gönderince ödeme ve teslimat için seni arıyoruz."
                    : "No online payment is taken. After you send your request, we call you to arrange payment and delivery."}{" "}
                <Link href={`/${lang}/kvkk-aydinlatma`} target="_blank" className="alt-cizgi">
                  {tr ? "Aydınlatma Metni" : "Privacy Notice"}
                </Link>
              </p>
            </section>
          </div>
        </>
      )}
    </main>
  );
}

import { BUSINESS } from "./legal";
import { formatPrice } from "./price";
import type { SavedDesign } from "./types";

/**
 * Sipariş taleplerinin gittiği WhatsApp numarası (905xxxxxxxxx). Ayar hiç yoksa
 * mağazanın telefonu; ayar boş bırakılırsa sepet üyelikli sipariş formunu gösterir.
 */
export const ORDER_WHATSAPP = (process.env.NEXT_PUBLIC_ORDER_WHATSAPP ?? BUSINESS.phoneHref).replace(/\D/g, "");

interface Line {
  id: string;
  name: string;
  price: number;
  quantity: number;
}

/** Müşterinin WhatsApp'ında hazır açılan mesaj. Mağaza okur, o yüzden hep Türkçedir. */
export function orderMessage(o: { cart: Line[]; design: SavedDesign | null; note: string; site: string }) {
  const total = o.cart.reduce((s, i) => s + i.price * i.quantity, 0);
  const parts = ["Merhaba, siteden sipariş talebim var."];
  if (o.design)
    parts.push(["*Atölye tasarımım*", o.design.baseBag.name, o.design.query && `Çantayı gör: ${o.site}/tr/customizer/?${o.design.query}`].filter(Boolean).join("\n"));
  if (o.cart.length)
    parts.push(
      [
        "*Ürünler*",
        // Aynı adı taşıyan çok ürün var; mağaza hangisi olduğunu linkten görür.
        ...o.cart.map((i) => `${i.quantity} adet ${i.name}: ${formatPrice(i.price * i.quantity)}\n${o.site}/tr/products/${i.id}/`),
        `Ürün toplamı: ${formatPrice(total)}`,
      ].join("\n"),
    );
  if (o.note.trim()) parts.push(`*Notum*\n${o.note.trim()}`);
  return parts.join("\n\n");
}

const link = (number: string, text: string) => `https://wa.me/${number}?text=${encodeURIComponent(text)}`;
export const whatsappLink = (text: string) => link(ORDER_WHATSAPP, text);
/** Soru sormak için: sipariş numarası boşsa mağazanın telefonu. */
export const contactLink = (text: string) => link(ORDER_WHATSAPP || BUSINESS.phoneHref.replace(/\D/g, ""), text);

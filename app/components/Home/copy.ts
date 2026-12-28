import type { Lang } from "@/app/lib/types";

/** Ana sayfa metinleri. Sayılar katalogdan gelir ({kulp} gibi yer tutucular). */
const tr = {
  film: {
    alt: "Kaydırdıkça ilmek ilmek örülen, sonra örgü deri kulpu, altın kilidi ve kiraz süsü takılan ekru çanta",
    photoAlt: "Aynı ekru örgü çantayı kolunda taşıyan kırmızı paltolu kadın",
    enter: "Atölyeye gir",
    shop: "Ürünlere bak",
    hero: {
      title: ["Çantanı ilmek", "ilmek kendin", "kur."],
      body: "Gövdeyi, kulpu, kilidi ve rengi seç. Çantanın son halini örmeye başlamadan gör.",
    },
    acts: [
      { title: "Önce ip.", body: "Kâğıt ip, rafya, kadife, makrome, metalik. {ip} çeşit ipten birini seç, dokusunu gövdede gör." },
      { title: "Sonra kulp.", body: "Örgü deri, bambu, inci, ahşap boncuk, zincir. {kulp} kulpun hepsini çantanın üstünde dene." },
      { title: "Kilidi, süsü.", body: "Altın çevirmeli kilit, kiraz süs, püskül. Her parça gerçek boyuyla yerine oturur." },
    ],
    colorTitle: "Rengi sana kalmış.",
    colors: ["Ekru", "Nar", "Hardal", "Pudra"],
    end: {
      title: ["Sıra", "sende."],
      body: "Tasarımını sepete ekle, bize gönder. Fiyatı ve teslimatı birlikte konuşalım.",
    },
  },
  bags: {
    title: "{canta} gövde, {malzeme} malzeme",
    body: "Hepsi gerçek boy oranıyla yan yana. Beğendiğine dokun, atölyede onunla başla.",
    fallback: "Atölyede aç",
  },
  parts: {
    title: "Üstüne ne takarsın?",
    body: "Atölyede {toplam} parça var. Türünü seç, çantanın üstünde dene.",
  },
  steps: {
    title: "Tasarla, gönder, konuşalım",
    items: [
      { t: "Tasarla", d: "Gövdeyi, ipi, kulpu ve kilidi seç. Çantan her seçimde ekranda yenilenir." },
      { t: "Gönder", d: "Tasarımını sepete ekle, sipariş talebini gönder. Online ödeme alınmaz." },
      { t: "Konuşalım", d: "Stok, fiyat ve teslimatı birlikte netleştiririz." },
    ],
    photoAlt: "Kırmızı masada ekru iple çanta ören eller",
  },
  shop: { title: "Tezgâhtakiler", all: "Tüm ürünler", store: "Bütün çeşitler ana mağazamızda:" },
};

const en: typeof tr = {
  film: {
    alt: "An ecru crochet bag knitted row by row as you scroll, then fitted with a braided leather handle, gold lock and cherry charm",
    photoAlt: "A woman in a red coat carrying the same ecru crochet bag on her arm",
    enter: "Enter the workshop",
    shop: "Browse products",
    hero: {
      title: ["Build your bag,", "stitch by", "stitch."],
      body: "Choose the body, handle, lock and colour. See the finished bag before you start crocheting.",
    },
    acts: [
      { title: "First, the yarn.", body: "Paper cord, raffia, velvet, macramé, metallic. Pick one of {ip} yarns and see its texture on the bag." },
      { title: "Then a handle.", body: "Braided leather, bamboo, pearl, wooden bead, chain. Try all {kulp} handles on your bag." },
      { title: "A lock, a charm.", body: "Gold turn lock, cherry charm, tassel. Every piece sits at its true size." },
    ],
    colorTitle: "The colour is yours.",
    colors: ["Ecru", "Ruby", "Mustard", "Blush"],
    end: {
      title: ["Your", "turn."],
      body: "Add your design to the cart and send it to us. We will settle price and delivery together.",
    },
  },
  bags: {
    title: "{canta} bodies, {malzeme} materials",
    body: "All shown side by side at true relative size. Tap the one you like to start with it in the workshop.",
    fallback: "Open in the workshop",
  },
  parts: {
    title: "What goes on it?",
    body: "There are {toplam} pieces in the workshop. Pick a type and try it on your bag.",
  },
  steps: {
    title: "Design it, send it, let's talk",
    items: [
      { t: "Design", d: "Choose the body, yarn, handle and lock. Your bag updates with every choice." },
      { t: "Send", d: "Add your design to the cart and send your order request. No online payment is taken." },
      { t: "Talk", d: "We settle stock, price and delivery together." },
    ],
    photoAlt: "Hands crocheting an ecru bag on a red table",
  },
  shop: { title: "On the counter", all: "All products", store: "Our full range is at our main store:" },
};

export type HomeCopy = typeof tr;

/** Metindeki {ad} yer tutucularını sayılarla doldurur. */
export function homeCopy(lang: Lang, n: Record<string, number>): HomeCopy {
  const text = JSON.stringify(lang === "en" ? en : tr).replace(/\{(\w+)\}/g, (m, k: string) => (k in n ? String(n[k]) : m));
  return JSON.parse(text) as HomeCopy;
}

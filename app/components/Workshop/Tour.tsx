"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";

/*
 * İlk girene adım adım tanıtım: ekran buğulanır, anlatılan yer açıkta kalır, ok orayı gösterir.
 * Bir tarayıcıda bir kez çıkar (giriş yapılsa da yapılmasa da); "Nasıl yapılır?" ile yeniden açılır.
 * Kısa tutulur: her adımda tek iş, tek cümle.
 */

/** Tanıtıma önemli bir adım eklenince sayı artar; eskisini görenlere bir kez daha çıkar. */
const SEEN = "atolye-tanitim-3";

/** Tanıtım bu tarayıcıda daha önce çıktı mı? Bakılınca çıkmış sayılır; depolama kapalıysa hiç çıkmaz. */
export function firstVisit(): boolean {
  try {
    if (localStorage.getItem(SEEN)) return false;
    localStorage.setItem(SEEN, "1");
    return localStorage.getItem(SEEN) === "1";
  } catch {
    return false;
  }
}

const PRESSED = "atolye-dugme";

/** Bu tarayıcıda "Neyi değiştirelim?" satırına hiç basıldı mı? Depolama kapalıysa basılmış sayılır. */
export function openerPressed(): boolean {
  try {
    return localStorage.getItem(PRESSED) === "1";
  } catch {
    return true;
  }
}

export function rememberPress() {
  try {
    localStorage.setItem(PRESSED, "1");
  } catch {}
}

type Text = [tr: string, en: string];
/** Telefonda seçim düğmelerini açan satır; bilgisayarda görünmez, adımı da çıkmaz. */
const OPENER = "#ac-dugme";
const STEPS: { on: string; title: Text; text: Text }[] = [
  { on: OPENER, title: ["Buradan başla", "Start here"], text: ["Dokununca çantalar, renkler ve aksesuarlar açılır.", "Tap to see the bags, colours and accessories."] },
  { on: "#ac-canta", title: ["Önce çantanı seç", "Start with the bag"], text: ["Buraya dokununca çantalar açılır.", "All the bags open when you tap here."] },
  {
    on: "[id^='ac-parca-']",
    title: ["Aksesuarını ekle", "Add your accessories"],
    text: ["Hangisini istersen ona dokun, listeden beğendiğini seç.", "Tap the one you want and pick your favourite from the list."],
  },
  {
    on: "#ac-yer",
    title: ["Nereye takılacağını seç", "Choose where it goes"],
    text: ["Dokun, parçanın yeri çantada hemen değişsin.", "Tap and the piece moves on the bag."],
  },
  { on: "#ac-renk, #ac-malzeme", title: ["Rengini ve ipini değiştir", "Change the colour and yarn"], text: ["Çantanın rengi ve ipi buradan değişir.", "This is where you change them."] },
  { on: "#ac-sepet", title: ["Beğendiysen sepete ekle", "Happy with it? Add it to the cart"], text: ["Siparişini sepetten WhatsApp'la gönderirsin.", "You send your order from the cart on WhatsApp."] },
];

interface Spot {
  x: number;
  y: number;
  w: number;
  h: number;
  /** Ekranın boyu. */
  W: number;
  H: number;
}

/** Adımın gösterdiği düğmelerin hepsini saran alan. */
function spotOf(on: string): Spot | null {
  const boxes = [...document.querySelectorAll(on)].map((e) => e.getBoundingClientRect()).filter((r) => r.width > 0);
  if (!boxes.length) return null;
  const pad = 6, W = document.documentElement.clientWidth, H = window.innerHeight;
  const x = Math.max(4, Math.min(...boxes.map((r) => r.left)) - pad);
  const y = Math.max(4, Math.min(...boxes.map((r) => r.top)) - pad);
  return { x, y, w: Math.min(W - 4, Math.max(...boxes.map((r) => r.right)) + pad) - x, h: Math.min(H - 4, Math.max(...boxes.map((r) => r.bottom)) + pad) - y, W, H };
}

/** Bütün ekranı kaplayan, ortasında yuvarlak köşeli delik olan perde. */
function holed({ x, y, w, h, W, H }: Spot, r: number): string {
  const a = `a${r} ${r} 0 0 1`;
  return `path(evenodd, "M0 0H${W + 40}V${H + 40}H0Z M${x + r} ${y}h${w - 2 * r}${a} ${r} ${r}v${h - 2 * r}${a} ${-r} ${r}h${2 * r - w}${a} ${-r} ${-r}v${2 * r - h}${a} ${r} ${-r}Z")`;
}

/** Kart ve ok aradaki boşlukla birlikte bu kadar yer ister. */
const ROOM = 310, GAP = 74;

/** Kart gösterilen yerin üstünde ya da altında; sığmazsa yanında; o da olmazsa (yatık telefon) oksuz, karşı kenarda. */
function placeOf(s: Spot, width: number): { card: CSSProperties; arrow?: CSSProperties } {
  const under = s.H - s.y - s.h, above = s.y > under, middle = s.x + s.w / 2;
  const left = Math.max(16, Math.min(s.W - 16 - width, middle - width / 2));
  if (Math.max(s.y, under) < ROOM) {
    const centre = s.y + s.h / 2, before = s.x > width + GAP + 16;
    if (before || s.W - s.x - s.w > width + GAP + 16) {
      return {
        card: { left: before ? s.x - GAP - width : s.x + s.w + GAP, top: Math.max(16, Math.min(s.H - ROOM, centre - 115)) },
        arrow: { left: before ? s.x - 57 : s.x + s.w + 17, top: Math.min(s.H - 80, Math.max(44, centre)) - 28, rotate: before ? "-90deg" : "90deg" },
      };
    }
    if (Math.max(s.y, under) < ROOM - 8) return { card: { left, ...(above ? { top: 8 } : { bottom: 8 }) } };
  }
  return above
    ? { card: { left, bottom: s.H - s.y + GAP }, arrow: { left: middle - 20, top: s.y - 66 } }
    : { card: { left, top: s.y + s.h + GAP }, arrow: { left: middle - 20, top: s.y + s.h + 10, rotate: "180deg" } };
}

export default function Tour({ t, onPanel, onEnd }: { t: (tr: string, en: string) => string; /** Seçim düğmelerini açar ya da kapatır. */ onPanel: (open: boolean) => void; onEnd: () => void }) {
  const box = useRef<HTMLDialogElement>(null);
  // Takılı parça yoksa yer satırı da yoktur; o adım atlanır. Kapalı duran düğmeler sırası gelince açılır.
  const [steps] = useState(() => STEPS.filter((s) => (s.on === OPENER ? spotOf(s.on) : document.querySelector(s.on))));
  const [at, setAt] = useState(0);
  const [spot, setSpot] = useState<Spot | null>(null);
  const step = steps[at];
  const last = at === steps.length - 1;

  useEffect(() => {
    box.current?.showModal();
  }, []);

  useEffect(() => {
    const measure = () => setSpot(spotOf(step.on));
    // Gösterilecek yer ekranda değilse (alçak bilgisayar ekranı) önce oraya kaydırılır.
    const now = spotOf(step.on);
    const first = document.querySelector(step.on);
    if (now && first && (first.getBoundingClientRect().top < 0 || first.getBoundingClientRect().bottom > now.H)) first.scrollIntoView({ block: "center", behavior: "instant" });
    // Küçük telefonda kart ile ok üstüne sığsın diye gösterilen yer biraz aşağı alınır.
    const seen = spotOf(step.on);
    if (seen && Math.max(seen.y, seen.H - seen.y - seen.h) < ROOM) window.scrollBy({ top: seen.y - ROOM, behavior: "instant" });
    const frame = requestAnimationFrame(measure);
    window.addEventListener("resize", measure);
    window.addEventListener("scroll", measure, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("resize", measure);
      window.removeEventListener("scroll", measure);
    };
  }, [step]);

  const end = () => box.current?.close();
  const next = () => {
    if (last) return end();
    onPanel(steps[at + 1].on !== OPENER);
    setAt(at + 1);
  };

  const width = spot ? Math.min(352, spot.W - 32) : 0;
  const place = spot && placeOf(spot, width);

  return (
    <dialog ref={box} className="tanitim" aria-labelledby="tanitim-baslik" aria-describedby="tanitim-yazi" onClose={onEnd}>
      {spot && place && (
        <>
          <div className="tanitim-perde" style={{ clipPath: holed(spot, Math.min(22, spot.h / 2, spot.w / 2)) }} />
          {/* Müşteri gösterilen yere de dokunur; o da ileri götürür. */}
          <button type="button" tabIndex={-1} aria-hidden onClick={next} className="tanitim-yer" style={{ left: spot.x, top: spot.y, width: spot.w, height: spot.h }} />
          {place.arrow && (
            <svg viewBox="0 0 40 56" aria-hidden className="tanitim-ok" style={place.arrow}>
              <path d="M20 4v46M5 35l15 16 15-16" />
            </svg>
          )}
          <div className="tanitim-kart" style={{ width, ...place.card }}>
            <div aria-live="polite">
              <p className="tanitim-sira">
                {at + 1} / {steps.length}
              </p>
              <h2 id="tanitim-baslik">{t(...step.title)}</h2>
              <p id="tanitim-yazi">{t(...step.text)}</p>
            </div>
            <div className="tanitim-tus">
              {!last && (
                <button type="button" onClick={end} className="tanitim-gec">
                  {t("Geç", "Skip")}
                </button>
              )}
              <button type="button" onClick={next} autoFocus className="btn-primary flex-1">
                {last ? t("Başla", "Start") : t("İleri", "Next")}
              </button>
            </div>
          </div>
        </>
      )}
    </dialog>
  );
}

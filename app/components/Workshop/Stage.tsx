"use client";

import { useEffect, useRef, useState, type ReactNode, type RefObject } from "react";
import type { Lang } from "@/app/lib/types";

/**
 * Atölyenin sahnesi: çantanın resmi, yanında düğmeler, altında ayar satırları.
 * Telefonda mercek yoktur, resim parmakla büyütülür. Resmin üstüne hiçbir düğme konmaz. "Mercek" düğmesi önce ayar penceresini
 * açar (boyu, yakınlığı, örneğiyle); "Tamam" pencereyi kapatıp merceği başlatır.
 * İmleç ya da parmak çantanın üzerinde gezdikçe yuvarlakta o bölge büyür.
 * Açıkken düğme çarpıya döner ve merceği kapatır; Esc ve bir listeyi açmak da
 * kapatır. Görüntü önizleme tuvalinden (1024 px) okunur, ek indirme yoktur.
 */
/** Merceğin boyu, resmin kısa kenarına oranla: [fare, dokunma]; `sample` penceredeki örneğin çapı. */
const SIZES: { id: string; label: [string, string]; share: [number, number]; sample: number }[] = [
  { id: "kucuk", label: ["Küçük", "Small"], share: [0.28, 0.4], sample: 88 },
  { id: "orta", label: ["Orta", "Medium"], share: [0.4, 0.52], sample: 124 },
  { id: "buyuk", label: ["Büyük", "Large"], share: [0.56, 0.64], sample: 160 },
];
const ZOOMS: { id: number; label: [string, string] }[] = [
  { id: 2, label: ["Az", "Low"] },
  { id: 3, label: ["Orta", "Medium"] },
  { id: 4.5, label: ["Çok", "High"] },
];

interface Pos {
  x: number;
  y: number;
  w: number;
  h: number;
  touch: boolean;
  /** Açılışta mercek örnek olarak çantanın ortasında durur. */
  sample?: boolean;
}

/** Tuvalin (cx, cy) çevresini yuvarlağa büyüterek çizer; `k`: tuval pikseli / CSS pikseli. */
function drawLens(lens: HTMLCanvasElement, src: HTMLCanvasElement, cx: number, cy: number, size: number, k: number, zoom: number) {
  const px = Math.round(size * (window.devicePixelRatio || 1));
  if (lens.width !== px) lens.width = lens.height = px;
  const g = lens.getContext("2d");
  if (!g) return;
  const part = (size * k) / zoom;
  g.fillStyle = "#fff";
  g.fillRect(0, 0, px, px);
  g.imageSmoothingQuality = "high";
  g.drawImage(src, cx - part / 2, cy - part / 2, part, part, 0, 0, px, px);
}

export default function Stage({
  source,
  lang,
  label,
  busy,
  picture,
  side,
  below,
}: {
  source: RefObject<HTMLCanvasElement | null>;
  lang: Lang;
  label: string;
  /** Seçim listesi açık: mercek kapanır. */
  busy: boolean;
  /** Tuval ve varsa hata yazısı. */
  picture: ReactNode;
  /** Resmin yanındaki düğmeler; mercek bunların sonuna eklenir. */
  side: ReactNode;
  /** Resmin hemen altındaki satırlar. */
  below: ReactNode;
}) {
  const t = (tr: string, en: string) => (lang === "en" ? en : tr);
  const [on, setOn] = useState(false);
  /** Ayar penceresi açık. */
  const [asking, setAsking] = useState(false);
  const [pos, setPos] = useState<Pos | null>(null);
  const [lensSize, setLensSize] = useState("orta");
  const [zoom, setZoom] = useState(3);
  const lensRef = useRef<HTMLCanvasElement>(null);
  const areaRef = useRef<HTMLDivElement>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const sampleRef = useRef<HTMLCanvasElement>(null);

  const chosen = SIZES.find((s) => s.id === lensSize)!;
  const size = pos ? Math.round(Math.min(pos.w, pos.h) * chosen.share[pos.touch ? 1 : 0]) : 0;

  const stop = () => {
    setOn(false);
    setPos(null);
  };
  if (busy && on) stop();

  /** Penceredeki örnek: çantanın gövdesi seçilen boy ve yakınlıkla. */
  useEffect(() => {
    const src = source.current, lens = sampleRef.current;
    if (!asking || !src?.width || !lens) return;
    drawLens(lens, src, src.width / 2, src.height * 0.58, chosen.sample, src.width / Math.min(src.clientWidth, src.clientHeight), zoom);
  }, [asking, source, chosen, zoom]);
  const ask = () => {
    dialogRef.current?.showModal();
    setAsking(true);
  };
  /** "Tamam": pencere kapanır, mercek çantanın gövdesinde belirir. */
  const begin = (e: React.MouseEvent) => {
    dialogRef.current?.close();
    const r = source.current?.getBoundingClientRect();
    const touch = (e.nativeEvent as PointerEvent).pointerType === "touch";
    setOn(true);
    if (r) setPos({ x: r.width / 2, y: r.height * 0.58, w: r.width, h: r.height, touch, sample: true });
  };

  // Mercek çizimi: konum değişince ve açıkken düzenli aralıkla (tasarım değişip tuval yeniden çizilirse tazelensin).
  useEffect(() => {
    if (!on || !pos) return;
    const draw = () => {
      const src = source.current, lens = lensRef.current, area = areaRef.current;
      if (!src || !lens || !area || !src.width) return;
      const r = area.getBoundingClientRect();
      // Kare görsel alana sığdırılıp ortalanır; kenar boşlukları düşülür.
      const shown = Math.min(r.width, r.height);
      const k = src.width / shown; // tuval pikseli / CSS pikseli
      const cx = (pos.x - (r.width - shown) / 2) * k, cy = (pos.y - (r.height - shown) / 2) * k;
      drawLens(lens, src, cx, cy, size, k, zoom);
    };
    draw();
    const timer = setInterval(draw, 400);
    return () => clearInterval(timer);
  }, [on, pos, size, zoom, source]);

  useEffect(() => {
    if (!on) return;
    const close = () => { setOn(false); setPos(null); };
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") close(); };
    // İmleç pencereden çıkınca mercek ekranda asılı kalmasın.
    const left = () => setPos(null);
    window.addEventListener("keydown", esc);
    document.documentElement.addEventListener("pointerleave", left);
    window.addEventListener("blur", left);
    return () => {
      window.removeEventListener("keydown", esc);
      document.documentElement.removeEventListener("pointerleave", left);
      window.removeEventListener("blur", left);
    };
  }, [on]);

  const move = (e: React.PointerEvent<HTMLDivElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    const x = Math.min(Math.max(e.clientX - r.left, 0), r.width);
    const y = Math.min(Math.max(e.clientY - r.top, 0), r.height);
    setPos({ x, y, w: r.width, h: r.height, touch: e.pointerType === "touch" });
  };

  // Dokunmatikte mercek parmağın çaprazında durur ki el altında kalmasın.
  const place = !pos
    ? undefined
    : pos.touch && !pos.sample
      ? { left: pos.x > pos.w / 2 ? 4 : pos.w - size - 4, top: pos.y > pos.h / 2 ? 4 : pos.h - size - 4 }
      : { left: pos.x - size / 2, top: pos.y - size / 2 };

  return (
    <section aria-label={label} className="atolye-sahne">
      <div className="atolye-tuval">
        {picture}
        {on && (
          <div
            ref={areaRef}
            className="absolute inset-0 z-10 cursor-none"
            style={{ touchAction: "none" }}
            onPointerDown={(e) => {
              if (e.pointerType !== "touch") return;
              e.currentTarget.setPointerCapture(e.pointerId);
              move(e);
            }}
            onPointerCancel={() => setPos(null)}
            onPointerMove={move}
            onPointerLeave={(e) => { if (e.pointerType !== "touch") setPos(null); }}
            onPointerUp={(e) => { if (e.pointerType === "touch") setPos(null); }}
          >
            {pos && <canvas ref={lensRef} aria-hidden className="mercek" style={{ width: size, height: size, ...place }} />}
          </div>
        )}
      </div>

      <div className="yan">
        {side}
        <button
          type="button"
          aria-pressed={on}
          aria-label={on ? t("Merceği kapat", "Close the magnifier") : t("Mercek: yakından bak", "Magnifier: look closer")}
          aria-haspopup={on ? undefined : "dialog"}
          onClick={on ? stop : ask}
          className="yan-dugme mercek-dugme"
        >
          <span className="yan-resim">
            <svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden>
              {on ? (
                <path d="M6 6l12 12M18 6 6 18" />
              ) : (
                <>
                  <circle cx="10.5" cy="10.5" r="6.5" />
                  <path d="M15.5 15.5 21 21M8 10.5h5M10.5 8v5" />
                </>
              )}
            </svg>
          </span>
          {on ? t("Kapat", "Close") : t("Mercek", "Zoom")}
        </button>
      </div>

      <div className="alti">{below}</div>

      <dialog
        ref={dialogRef}
        className="pencere"
        aria-labelledby="mercek-baslik"
        onClose={() => setAsking(false)}
        onClick={(e) => e.target === e.currentTarget && e.currentTarget.close()}
      >
        <div>
          <button type="button" onClick={() => dialogRef.current?.close()} aria-label={t("Vazgeç", "Cancel")} className="pencere-kapat">
            <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden>
              <path d="M6 6l12 12M18 6 6 18" />
            </svg>
          </button>
          <h2 id="mercek-baslik" className="soru">{t("Mercek nasıl olsun?", "Set up the magnifier")}</h2>
          <p>{t("Tamam'a bas, sonra çantanın üzerinde gezdir.", "Press Done, then move over the bag.")}</p>
          <div className="mercek-ornek">
            <canvas ref={sampleRef} aria-hidden style={{ width: chosen.sample, height: chosen.sample }} />
          </div>
          <h3 id="mercek-boy">{t("Boyu", "Size")}</h3>
          <div role="group" aria-labelledby="mercek-boy" className="yerler">
            {SIZES.map((s) => (
              <button key={s.id} type="button" aria-pressed={s.id === lensSize} onClick={() => setLensSize(s.id)}>
                {t(...s.label)}
              </button>
            ))}
          </div>
          <h3 id="mercek-yakin">{t("Yakınlığı", "Zoom")}</h3>
          <div role="group" aria-labelledby="mercek-yakin" className="yerler">
            {ZOOMS.map((z) => (
              <button key={z.id} type="button" aria-pressed={z.id === zoom} onClick={() => setZoom(z.id)}>
                {t(...z.label)}
              </button>
            ))}
          </div>
          <button type="button" onClick={begin} className="btn-primary w-full">
            {t("Tamam", "Done")}
          </button>
        </div>
      </dialog>
    </section>
  );
}

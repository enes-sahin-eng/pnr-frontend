"use client";

import { useEffect, useRef, useState, type RefObject } from "react";
import type { Lang } from "@/app/lib/types";

/**
 * Önizleme için büyüteç. Düğmeye basınca açılır: imleç ya da parmak çantanın
 * üzerinde gezdikçe yuvarlak mercekte o bölge büyütülür; düğmeye yeniden basınca
 * (ya da Esc) kapanır. Görüntü doğrudan önizleme tuvalinden (1024 px) okunur,
 * ek indirme yoktur. Dokunmatikte mercek parmağın biraz üstünde durur.
 * Açıkken sağ üstteki küçük panelden merceğin boyu ve yakınlığı ayarlanır.
 */
const SIZE = { min: 100, max: 320, def: 200 };
const ZOOM = { min: 1.5, max: 5, def: 2.5 };

export default function Loupe({ source, lang }: { source: RefObject<HTMLCanvasElement | null>; lang: Lang }) {
  const t = (tr: string, en: string) => (lang === "en" ? en : tr);
  const [on, setOn] = useState(false);
  const [pos, setPos] = useState<{ x: number; y: number; touch: boolean } | null>(null);
  const lensRef = useRef<HTMLCanvasElement>(null);
  const areaRef = useRef<HTMLDivElement>(null);
  const [lensSize, setLensSize] = useState(SIZE.def);
  const [zoom, setZoom] = useState(ZOOM.def);

  // Dokunmatikte parmak merceğin altını kapatmasın diye biraz küçült.
  const size = pos?.touch ? Math.round(lensSize * 0.8) : lensSize;

  // Ayar değişirken imleç önizlemede değilse mercek ortada görünsün ki boyu/yakınlığı hemen görülsün.
  const showCenter = () => {
    if (pos) return;
    const r = areaRef.current?.getBoundingClientRect();
    if (r) setPos({ x: r.width / 2, y: r.height / 2, touch: false });
  };

  // Mercek çizimi: konum değişince ve açıkken düzenli aralıkla (tasarım değişip tuval yeniden çizilirse tazelensin).
  useEffect(() => {
    if (!on || !pos) return;
    const draw = () => {
      const src = source.current, lens = lensRef.current, area = areaRef.current;
      if (!src || !lens || !area || !src.width) return;
      const r = area.getBoundingClientRect();
      const k = src.width / r.width; // tuval pikseli / CSS pikseli
      const px = Math.round(size * (window.devicePixelRatio || 1));
      if (lens.width !== px) lens.width = lens.height = px;
      const g = lens.getContext("2d");
      if (!g) return;
      const side = (size * k) / zoom;
      g.fillStyle = "#fff";
      g.fillRect(0, 0, px, px);
      g.imageSmoothingQuality = "high";
      g.drawImage(src, pos.x * k - side / 2, pos.y * k - side / 2, side, side, 0, 0, px, px);
    };
    draw();
    const t = setInterval(draw, 400);
    return () => clearInterval(t);
  }, [on, pos, size, zoom, source]);

  useEffect(() => {
    if (!on) return;
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") { setOn(false); setPos(null); } };
    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  }, [on]);

  const move = (e: React.PointerEvent<HTMLDivElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    const x = Math.min(Math.max(e.clientX - r.left, 0), r.width);
    const y = Math.min(Math.max(e.clientY - r.top, 0), r.height);
    setPos({ x, y, touch: e.pointerType === "touch" });
  };

  return (
    <>
      {on && (
        <div
          ref={areaRef}
          className="absolute inset-0 z-10 cursor-none"
          style={{ touchAction: "none" }}
          onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); move(e); }}
          onPointerMove={move}
          onPointerLeave={(e) => { if (e.pointerType !== "touch") setPos(null); }}
          onPointerUp={(e) => { if (e.pointerType === "touch") setPos(null); }}
        >
          {pos ? (
            <canvas
              ref={lensRef}
              aria-hidden
              className="absolute rounded-full border-2 border-white shadow-[0_4px_18px_rgba(0,0,0,0.35)] pointer-events-none bg-white"
              style={{
                width: size,
                height: size,
                left: pos.x - size / 2,
                top: pos.y - size / 2 - (pos.touch ? size * 0.75 : 0),
              }}
            />
          ) : (
            <span className="absolute inset-x-0 top-3 text-center text-sm text-soluk pointer-events-none">
              {t("Yakından bakmak için çantanın üzerinde gezdir", "Move over the bag to look closer")}
            </span>
          )}
        </div>
      )}
      <button
        type="button"
        aria-pressed={on}
        aria-label={on ? t("Büyüteci kapat", "Close magnifier") : t("Büyüteç: yakından bak", "Magnifier: look closer")}
        title={on ? t("Büyüteci kapat", "Close magnifier") : t("Yakından bak", "Look closer")}
        onClick={() => { setOn((v) => !v); setPos(null); }}
        className={`absolute right-2 top-2 z-20 grid h-11 w-11 place-items-center rounded-full border transition-colors ${
          on ? "bg-nar border-nar text-white" : "bg-white border-cizgi text-koyu"
        }`}
      >
        <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden>
          <circle cx="10.5" cy="10.5" r="6.5" />
          <path d="M15.5 15.5 21 21" />
          {on ? <path d="M8 10.5h5" /> : <path d="M8 10.5h5M10.5 8v5" />}
        </svg>
      </button>
      {on && (
        <div
          className="absolute right-2 top-14 z-20 w-44 rounded-yuzey border border-cizgi bg-white p-3 text-sm text-koyu"
          onPointerEnter={showCenter}
          onPointerLeave={(e) => { if (e.pointerType !== "touch") setPos(null); }}
        >
          <label className="block">
            <span className="flex justify-between font-medium">
              <span>{t("Mercek boyu", "Lens size")}</span>
              <span className="text-soluk">{lensSize < 160 ? t("Küçük", "Small") : lensSize < 250 ? t("Orta", "Medium") : t("Büyük", "Large")}</span>
            </span>
            <input
              type="range"
              min={SIZE.min}
              max={SIZE.max}
              step={10}
              value={lensSize}
              onChange={(e) => { setLensSize(+e.target.value); showCenter(); }}
              className="mt-1 w-full accent-nar"
              aria-label={t("Mercek boyu", "Lens size")}
            />
          </label>
          <label className="mt-2 block">
            <span className="flex justify-between font-medium">
              <span>{t("Yakınlık", "Zoom")}</span>
              <span className="text-soluk">{zoom.toLocaleString(lang === "en" ? "en-GB" : "tr-TR")}×</span>
            </span>
            <input
              type="range"
              min={ZOOM.min}
              max={ZOOM.max}
              step={0.5}
              value={zoom}
              onChange={(e) => { setZoom(+e.target.value); showCenter(); }}
              className="mt-1 w-full accent-nar"
              aria-label={t("Yakınlık", "Zoom")}
            />
          </label>
        </div>
      )}
    </>
  );
}

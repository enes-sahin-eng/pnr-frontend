"use client";

import { useEffect, useRef, useState } from "react";
import type { PreparedImage } from "@/app/lib/processImage";
import { composeCutout, holeAt } from "@/app/workshop/vision/refine";

interface CutoutReviewProps {
  prepared: PreparedImage;
  busy?: boolean;
  onConfirm: (filled: Set<number>) => void;
  onCancel: () => void;
}

const OPEN = "rgb(37, 99, 235)"; // mavi: delik (saydam kalacak)
const FILLED = "rgb(22, 163, 74)"; // yeşil: doldurulacak
// Tıklama toleransı (ekran pikseli): küçük perçinler önizlemede birkaç piksel kalır.
const PICK_RADIUS = 10;

/**
 * Fon temizleme sonucunu gözden geçirme: sinir ağı halka içi gibi gerçek
 * delikleri saydam bırakır ama parlak metal perçini de delik sanabilir.
 * Kullanıcı yanlış deliğe tıklayıp doldurur; seçim yüklemeye yansır.
 */
export default function CutoutReview({
  prepared,
  busy,
  onConfirm,
  onCancel,
}: CutoutReviewProps) {
  const { cutout } = prepared;
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [filled, setFilled] = useState<Set<number>>(() => new Set());
  const [hover, setHover] = useState(-1);

  // Esc ile kapat.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) =>
      e.key === "Escape" && !busy && onCancel();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [busy, onCancel]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    canvas.width = cutout.width;
    canvas.height = cutout.height;
    ctx.putImageData(
      new ImageData(composeCutout(cutout, filled), cutout.width, cutout.height),
      0,
      0,
    );
    // İşaretler ekran ölçüsünde çizilir: görsel küçültülse de halka hep görünür kalır.
    const k =
      cutout.width / (canvas.clientWidth || Math.min(cutout.width, 900));
    cutout.holes.forEach((hole) => {
      const isFilled = filled.has(hole.id);
      const r = Math.max(hole.w, hole.h) / 2 + 5 * k;
      ctx.lineWidth = (hole.id === hover ? 4 : 2) * k;
      ctx.strokeStyle = isFilled ? FILLED : OPEN;
      ctx.setLineDash(isFilled ? [] : [5 * k, 4 * k]);
      ctx.beginPath();
      ctx.arc(hole.x + hole.w / 2, hole.y + hole.h / 2, r, 0, Math.PI * 2);
      ctx.stroke();
    });
    ctx.setLineDash([]);
  }, [cutout, filled, hover]);

  /** Ekran koordinatından en yakın delik (doğrudan üstünde değilse tolerans içinde). */
  function pick(e: React.MouseEvent<HTMLCanvasElement>): number {
    const rect = e.currentTarget.getBoundingClientRect();
    const k = cutout.width / rect.width;
    const x = (e.clientX - rect.left) * k;
    const y = (e.clientY - rect.top) * k;
    const direct = holeAt(cutout, x, y);
    if (direct >= 0) return direct;
    const r = PICK_RADIUS * k;
    let best = -1;
    let bestD = Infinity;
    for (const hole of cutout.holes) {
      const dx = Math.max(hole.x - x, 0, x - (hole.x + hole.w));
      const dy = Math.max(hole.y - y, 0, y - (hole.y + hole.h));
      const d = Math.hypot(dx, dy);
      if (d <= r && d < bestD) {
        best = hole.id;
        bestD = d;
      }
    }
    return best;
  }

  const toggle = (id: number) =>
    setFilled((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  const holes = cutout.holes.length;
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Fon temizleme sonucunu kontrol et"
    >
      <div className="w-full max-w-5xl max-h-[95vh] overflow-auto space-y-3 rounded-xl bg-white p-4 shadow-xl">
        <p className="text-sm font-semibold text-gray-800">
          Fon temizlendi (
          {prepared.method === "network"
            ? `sinir ağı${prepared.networkLabel ? `: ${prepared.networkLabel}` : ""}`
            : "klasik yöntem"}
          ).
          Kontrol edin:
        </p>
        {prepared.note && (
          <p className="text-xs text-amber-700">{prepared.note}</p>
        )}
        <canvas
          ref={canvasRef}
          onClick={(e) => {
            const id = pick(e);
            if (id >= 0) toggle(id);
          }}
          onMouseMove={(e) => setHover(pick(e))}
          onMouseLeave={() => setHover(-1)}
          className="block mx-auto max-w-full max-h-[70vh] w-auto h-auto rounded border border-gray-200 bg-[repeating-conic-gradient(#e5e7eb_0%_25%,#fff_0%_50%)] bg-[length:16px_16px]"
          style={{ cursor: hover >= 0 ? "pointer" : "default" }}
          aria-label="Fon temizleme önizlemesi; delikler tıklanarak doldurulur"
        />
        {holes > 0 ? (
          <p className="text-xs text-gray-600">
            {holes} delik bulundu (mavi çerçeve). Halka içi gibi gerçek delikler
            saydam kalmalı. Perçin gibi dolu olması gereken bir yer delik
            görünüyorsa üzerine tıklayın (yeşil = doldurulacak).
            {filled.size > 0 && ` ${filled.size} delik doldurulacak.`}
          </p>
        ) : (
          <p className="text-xs text-gray-600">
            Ürünün içinde delik bulunmadı.
          </p>
        )}
        <div className="flex gap-2">
          <button
            type="button"
            disabled={busy}
            onClick={() => onConfirm(filled)}
            className="px-4 py-2 rounded-lg bg-[#8e0606] text-white font-semibold disabled:opacity-50"
          >
            {busy ? "Yükleniyor..." : "Onayla ve yükle"}
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={onCancel}
            className="px-4 py-2 rounded-lg border border-gray-300 text-gray-700 disabled:opacity-50"
          >
            Vazgeç
          </button>
        </div>
      </div>
    </div>
  );
}

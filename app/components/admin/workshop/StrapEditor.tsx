"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { Vec } from "@/app/workshop/engine/types";
import { loadImage, readPixels } from "@/app/workshop/render";
import type { Pixels } from "@/app/workshop/vision/alpha";
import { samplePath, straighten, suggestPath } from "@/app/workshop/vision/strap";
import { cleanStrip, type CleanStrip } from "@/app/workshop/vision/strand";
import { pixelsToCanvas, STRAND_MAX_SIDE, stripEnds, uploadPixels } from "./strandUpload";

interface StrapEditorProps {
  imageUrl: string;
  /** Düz şerit yüklendi: yeni görsel adresi ve şerit üzerindeki iki uç (0-1). */
  onApply: (url: string, ends: [Vec, Vec]) => void;
  onCancel: () => void;
}

/** Nokta yakalama yarıçapı (ekran pikseli). */
const GRAB = 12;

const toCanvas = pixelsToCanvas;

/** Noktanın p–q doğru parçasına uzaklığı. */
function segDist(pt: Vec, p: Vec, q: Vec): number {
  const dx = q.x - p.x;
  const dy = q.y - p.y;
  const l2 = dx * dx + dy * dy || 1;
  const t = Math.max(0, Math.min(1, ((pt.x - p.x) * dx + (pt.y - p.y) * dy) / l2));
  return Math.hypot(pt.x - (p.x + dx * t), pt.y - (p.y + dy * t));
}

/**
 * Kıvrık, katlı ya da çift fotoğraflanmış esnek kulbu düz şeride çevirir.
 * Orta çizgi otomatik önerilir (iskelet); yönetici noktaları sürükleyerek
 * kulbun üstüne oturtur. Yolun kulbun ortasında olması yeterince yakın
 * olması kadar önemli değildir: hesap yolu kendisi ortalar. Şerit canlı
 * önizlenir; onaylanınca yüklenir ve atölye görseli olur.
 */
export default function StrapEditor({ imageUrl, onApply, onCancel }: StrapEditorProps) {
  const viewRef = useRef<HTMLCanvasElement>(null);
  const stripRef = useRef<HTMLCanvasElement>(null);
  const [pixels, setPixels] = useState<Pixels | null>(null);
  const [source, setSource] = useState<HTMLCanvasElement | null>(null);
  const [auto, setAuto] = useState<Vec[] | null>(null);
  const [ctrl, setCtrl] = useState<Vec[]>([]);
  const [strip, setStrip] = useState<CleanStrip | null>(null);
  const [drag, setDrag] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Görseli oku, orta çizgiyi öner.
  useEffect(() => {
    let cancelled = false;
    loadImage(imageUrl)
      .then((img) => {
        if (cancelled) return;
        setError(null);
        const px = readPixels(img, STRAND_MAX_SIDE);
        const s = suggestPath(px);
        setPixels(px);
        setSource(toCanvas(px));
        if (!s) {
          setError("Görselde kulp bulunamadı (fon temizlenmiş olmalı).");
          return;
        }
        setAuto(s.points);
        setCtrl(s.points);
      })
      .catch((err: Error) => !cancelled && setError(err.message));
    return () => {
      cancelled = true;
    };
  }, [imageUrl]);

  // Şeridi yeniden hesapla (sürüklerken bir kare beklet: ~70 ms süren iş).
  useEffect(() => {
    if (!pixels || ctrl.length < 2) return;
    const id = window.setTimeout(() => setStrip(cleanStrip(straighten(pixels, ctrl))), drag === null ? 0 : 60);
    return () => window.clearTimeout(id);
  }, [pixels, ctrl, drag]);

  // Kaynak görsel + yol + noktalar.
  useEffect(() => {
    const canvas = viewRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx || !source) return;
    canvas.width = source.width;
    canvas.height = source.height;
    ctx.drawImage(source, 0, 0);
    const k = source.width / (canvas.clientWidth || source.width);
    if (strip) {
      // Hesabın kullandığı (ortalanmış) orta çizgi.
      ctx.strokeStyle = "rgba(22, 163, 74, 0.9)";
      ctx.lineWidth = 2 * k;
      ctx.beginPath();
      strip.path.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
      ctx.stroke();
    }
    if (ctrl.length >= 2) {
      const { p } = samplePath(ctrl, 4);
      ctx.strokeStyle = "rgba(37, 99, 235, 0.9)";
      ctx.setLineDash([6 * k, 5 * k]);
      ctx.lineWidth = 2 * k;
      ctx.beginPath();
      p.forEach((q, i) => (i ? ctx.lineTo(q.x, q.y) : ctx.moveTo(q.x, q.y)));
      ctx.stroke();
      ctx.setLineDash([]);
    }
    ctrl.forEach((p, i) => {
      const end = i === 0 || i === ctrl.length - 1;
      ctx.fillStyle = i === 0 ? "#dc2626" : i === ctrl.length - 1 ? "#2563eb" : "#ffffff";
      ctx.strokeStyle = "#111827";
      ctx.lineWidth = 1.5 * k;
      ctx.beginPath();
      ctx.arc(p.x, p.y, (end ? 7 : 5.5) * k, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    });
  }, [source, ctrl, strip]);

  // Şerit önizlemesi (dama deseni CSS'ten).
  useEffect(() => {
    const canvas = stripRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx || !strip) return;
    canvas.width = strip.pixels.width;
    canvas.height = strip.pixels.height;
    ctx.putImageData(new ImageData(new Uint8ClampedArray(strip.pixels.data), strip.pixels.width, strip.pixels.height), 0, 0);
  }, [strip]);

  const toImage = useCallback((e: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const k = e.currentTarget.width / rect.width;
    return { p: { x: (e.clientX - rect.left) * k, y: (e.clientY - rect.top) * k }, k };
  }, []);

  function onPointerDown(e: React.PointerEvent<HTMLCanvasElement>) {
    if (!source) return;
    const { p, k } = toImage(e);
    const hit = ctrl.findIndex((c) => Math.hypot(c.x - p.x, c.y - p.y) <= GRAB * k);
    if (hit >= 0) {
      // Alt ya da sağ tık: ara noktayı sil (en az iki nokta kalır).
      if ((e.altKey || e.button === 2) && hit > 0 && hit < ctrl.length - 1) {
        setCtrl(ctrl.filter((_, i) => i !== hit));
        return;
      }
      setDrag(hit);
      e.currentTarget.setPointerCapture(e.pointerId);
      return;
    }
    if (e.button !== 0) return;
    // Yolun yanına tıklama: en yakın parçaya yeni nokta.
    let best = 0;
    let bestD = Infinity;
    for (let i = 0; i < ctrl.length - 1; i++) {
      const d = segDist(p, ctrl[i], ctrl[i + 1]);
      if (d < bestD) {
        bestD = d;
        best = i;
      }
    }
    const next = [...ctrl.slice(0, best + 1), p, ...ctrl.slice(best + 1)];
    setCtrl(next);
    setDrag(best + 1);
    e.currentTarget.setPointerCapture(e.pointerId);
  }

  function onPointerMove(e: React.PointerEvent<HTMLCanvasElement>) {
    if (drag === null || !source) return;
    const { p } = toImage(e);
    const clamped = { x: Math.max(0, Math.min(source.width, p.x)), y: Math.max(0, Math.min(source.height, p.y)) };
    setCtrl((prev) => prev.map((c, i) => (i === drag ? clamped : c)));
  }

  async function apply() {
    if (!strip) return;
    setBusy(true);
    setError(null);
    try {
      onApply(await uploadPixels(strip.pixels), stripEnds(strip));
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  // Esc ile kapat.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && !busy && onCancel();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [busy, onCancel]);

  const checker = "bg-[repeating-conic-gradient(#e5e7eb_0%_25%,#fff_0%_50%)] bg-[length:16px_16px]";
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Kulbu düzleştir"
    >
      <div className="w-full max-w-5xl max-h-[95vh] overflow-auto space-y-3 rounded-xl bg-white p-4 shadow-xl">
        <p className="text-sm font-semibold text-gray-800">Kulbu düzleştir</p>
        <p className="text-xs text-gray-600">
          Mavi kesikli çizgi kulbun bir ucundan (kırmızı) öbür ucuna (mavi) gitmeli. Fotoğrafta iki kulp varsa
          birini seçin: noktaları o kulbun üstüne sürükleyin. Çizgiye yakın tıklayınca nokta eklenir, Alt + tık ile
          ara nokta silinir. Yeşil çizgi kulbun ortasına oturtulmuş hâlidir.
        </p>
        {error && (
          <p role="alert" className="text-sm text-red-700">
            {error}
          </p>
        )}
        {!source && !error && <p className="text-sm text-gray-600">Görsel inceleniyor...</p>}
        <canvas
          ref={viewRef}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={() => setDrag(null)}
          onPointerCancel={() => setDrag(null)}
          onContextMenu={(e) => e.preventDefault()}
          className={`block mx-auto max-w-full max-h-[55vh] w-auto h-auto rounded border border-gray-200 touch-none ${checker}`}
          style={{ cursor: drag !== null ? "grabbing" : "crosshair" }}
          aria-label="Kulp fotoğrafı; orta çizgi noktaları sürüklenebilir"
        />
        {strip && (
          <div className="space-y-1">
            <p className="text-xs font-semibold text-gray-700">
              Düz şerit ({strip.pixels.width}×{strip.pixels.height} px). Atölyede bu şerit kemere giydirilir.
            </p>
            <canvas
              ref={stripRef}
              className={`block w-full h-auto rounded border border-gray-200 ${checker}`}
              aria-label="Düzleştirilmiş kulp önizlemesi"
            />
          </div>
        )}
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            disabled={busy || !strip}
            onClick={() => void apply()}
            className="px-4 py-2 rounded-lg bg-[#8e0606] text-white font-semibold disabled:opacity-50"
          >
            {busy ? "Yükleniyor..." : "Düzleştir ve kullan"}
          </button>
          {auto && (
            <button
              type="button"
              disabled={busy}
              onClick={() => setCtrl(auto)}
              className="px-4 py-2 rounded-lg border border-gray-300 text-gray-700 disabled:opacity-50"
            >
              Otomatik öneriye dön
            </button>
          )}
          <button
            type="button"
            disabled={busy || ctrl.length < 2}
            onClick={() => setCtrl([...ctrl].reverse())}
            className="px-4 py-2 rounded-lg border border-gray-300 text-gray-700 disabled:opacity-50"
          >
            Uçları değiştir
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

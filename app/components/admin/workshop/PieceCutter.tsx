"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { authFetch } from "@/app/lib/authFetch";
import { loadImage, readPixels } from "@/app/workshop/render";
import type { Pixels } from "@/app/workshop/vision/alpha";
import {
  extractPieces,
  extractPolygon,
  extractRect,
  findPieces,
  pieceAt,
} from "@/app/workshop/vision/pieces";

interface PieceCutterProps {
  imageUrl: string;
  /** Kesilen parça yüklendi: yeni görsel adresi. */
  onApply: (url: string) => void;
  onCancel: () => void;
}

/** Kesimde kullanılan en büyük kenar (görsel pikseli). */
const MAX_SIDE = 2000;
/** Bu kadar (ekran pikseli) sürüklenirse tıklama değil dikdörtgen sayılır. */
const DRAG_MIN = 6;
/** Kementte ilk noktaya bu kadar (ekran pikseli) yakın tıklama çokgeni kapatır. */
const CLOSE_R = 12;
const COLORS = [
  "#dc2626",
  "#2563eb",
  "#16a34a",
  "#d97706",
  "#9333ea",
  "#0891b2",
  "#db2777",
  "#4b5563",
];

type Mode = "auto" | "lasso";

interface Rect {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
}

function toCanvas(p: Pixels): HTMLCanvasElement {
  const c = document.createElement("canvas");
  c.width = p.width;
  c.height = p.height;
  c.getContext("2d")?.putImageData(
    new ImageData(new Uint8ClampedArray(p.data), p.width, p.height),
    0,
    0,
  );
  return c;
}

/**
 * Set ürün fotoğrafından tek parçayı ayırır: kulp, askı, kapak aynı
 * fotoğraftaysa her parça kendi atölye görselini alır. Ayrık parçalar
 * otomatik bulunur, tıklayarak seçilir (birden çok seçilebilir: kancası
 * ayrı duran askı gibi). Parçalar birbirine değiyorsa dikdörtgen çizilir;
 * üst üste biniyorsa (askının ucu kapağın üstünde) kementle çokgen çizilir.
 */
export default function PieceCutter({
  imageUrl,
  onApply,
  onCancel,
}: PieceCutterProps) {
  const viewRef = useRef<HTMLCanvasElement>(null);
  const previewRef = useRef<HTMLCanvasElement>(null);
  const [pixels, setPixels] = useState<Pixels | null>(null);
  const [mode, setMode] = useState<Mode>("auto");
  const [poly, setPoly] = useState<{ x: number; y: number }[]>([]);
  const [closed, setClosed] = useState(false);
  const [selected, setSelected] = useState<number[]>([]);
  const [rect, setRect] = useState<Rect | null>(null);
  const [press, setPress] = useState<{
    x: number;
    y: number;
    sx: number;
    sy: number;
  } | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    loadImage(imageUrl)
      .then((img) => !cancelled && setPixels(readPixels(img, MAX_SIDE)))
      .catch((err: Error) => !cancelled && setError(err.message));
    return () => {
      cancelled = true;
    };
  }, [imageUrl]);

  const map = useMemo(
    () =>
      pixels
        ? findPieces(
            pixels,
            Math.round(Math.max(pixels.width, pixels.height) / 250),
          )
        : null,
    [pixels],
  );
  const source = useMemo(() => (pixels ? toCanvas(pixels) : null), [pixels]);

  const result = useMemo(() => {
    if (!pixels || !map) return null;
    if (mode === "lasso")
      return poly.length >= 3 ? extractPolygon(pixels, poly) : null;
    if (rect) return extractRect(pixels, rect.x0, rect.y0, rect.x1, rect.y1);
    return selected.length ? extractPieces(pixels, map, selected) : null;
  }, [pixels, map, mode, poly, rect, selected]);

  // Görsel + parça kutuları + seçim.
  useEffect(() => {
    const canvas = viewRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx || !source || !map) return;
    canvas.width = source.width;
    canvas.height = source.height;
    ctx.drawImage(source, 0, 0);
    const k = source.width / (canvas.clientWidth || source.width);
    if (mode === "lasso") {
      if (poly.length) {
        ctx.fillStyle = "rgba(37, 99, 235, 0.12)";
        ctx.strokeStyle = "#2563eb";
        ctx.lineWidth = 2 * k;
        ctx.beginPath();
        poly.forEach((q, i) =>
          i ? ctx.lineTo(q.x, q.y) : ctx.moveTo(q.x, q.y),
        );
        if (closed) ctx.closePath();
        if (poly.length >= 3) ctx.fill();
        ctx.stroke();
        poly.forEach((q, i) => {
          ctx.fillStyle = i === 0 ? "#dc2626" : "#ffffff";
          ctx.strokeStyle = "#111827";
          ctx.lineWidth = 1.5 * k;
          ctx.beginPath();
          ctx.arc(q.x, q.y, (i === 0 ? 6 : 4) * k, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        });
      }
      return;
    }
    map.pieces.forEach((p, i) => {
      const on = !rect && selected.includes(p.id);
      const color = COLORS[i % COLORS.length];
      if (on) {
        ctx.fillStyle = `${color}22`;
        ctx.fillRect(p.x0, p.y0, p.x1 - p.x0, p.y1 - p.y0);
      }
      ctx.strokeStyle = color;
      ctx.lineWidth = (on ? 3 : 1.5) * k;
      ctx.setLineDash(on ? [] : [6 * k, 4 * k]);
      ctx.strokeRect(p.x0, p.y0, p.x1 - p.x0, p.y1 - p.y0);
      ctx.setLineDash([]);
      const r = 11 * k;
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(p.x0 + r, p.y0 + r, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#fff";
      ctx.font = `bold ${13 * k}px sans-serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(String(i + 1), p.x0 + r, p.y0 + r);
    });
    if (rect) {
      ctx.strokeStyle = "#111827";
      ctx.lineWidth = 2 * k;
      ctx.setLineDash([8 * k, 5 * k]);
      ctx.strokeRect(rect.x0, rect.y0, rect.x1 - rect.x0, rect.y1 - rect.y0);
      ctx.setLineDash([]);
    }
  }, [source, map, mode, poly, closed, selected, rect]);

  // Kesit önizlemesi.
  useEffect(() => {
    const canvas = previewRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx || !result) return;
    canvas.width = result.width;
    canvas.height = result.height;
    ctx.putImageData(
      new ImageData(
        new Uint8ClampedArray(result.data),
        result.width,
        result.height,
      ),
      0,
      0,
    );
  }, [result]);

  function toImage(e: React.PointerEvent<HTMLCanvasElement>) {
    const box = e.currentTarget.getBoundingClientRect();
    const k = e.currentTarget.width / box.width;
    return { x: (e.clientX - box.left) * k, y: (e.clientY - box.top) * k };
  }

  function onPointerDown(e: React.PointerEvent<HTMLCanvasElement>) {
    if (!map || e.button !== 0) return;
    const p = toImage(e);
    if (mode === "lasso") {
      if (closed) return;
      const k =
        e.currentTarget.width / e.currentTarget.getBoundingClientRect().width;
      const first = poly[0];
      if (
        poly.length >= 3 &&
        first &&
        Math.hypot(first.x - p.x, first.y - p.y) <= CLOSE_R * k
      )
        setClosed(true);
      else setPoly([...poly, p]);
      return;
    }
    setPress({ ...p, sx: e.clientX, sy: e.clientY });
    e.currentTarget.setPointerCapture(e.pointerId);
  }

  function onPointerMove(e: React.PointerEvent<HTMLCanvasElement>) {
    if (!press) return;
    if (Math.hypot(e.clientX - press.sx, e.clientY - press.sy) < DRAG_MIN)
      return;
    const p = toImage(e);
    setRect({
      x0: Math.min(press.x, p.x),
      y0: Math.min(press.y, p.y),
      x1: Math.max(press.x, p.x),
      y1: Math.max(press.y, p.y),
    });
  }

  function onPointerUp(e: React.PointerEvent<HTMLCanvasElement>) {
    if (!press || !map || !pixels) return;
    setPress(null);
    if (Math.hypot(e.clientX - press.sx, e.clientY - press.sy) >= DRAG_MIN) {
      setSelected([]);
      return;
    }
    // Tıklama: parçayı seçime ekle/çıkar, elle çizilen dikdörtgeni bırak.
    const hit = pieceAt(map, pixels.width, press.x, press.y);
    setRect(null);
    if (!hit) return;
    setSelected((s) =>
      s.includes(hit.id) ? s.filter((id) => id !== hit.id) : [...s, hit.id],
    );
  }

  async function apply() {
    if (!result) return;
    setBusy(true);
    setError(null);
    try {
      const blob = await new Promise<Blob | null>((r) =>
        toCanvas(result).toBlob(r, "image/png"),
      );
      if (!blob) throw new Error("Parça kodlanamadı.");
      const res = await authFetch("/api/uploads/image", {
        method: "POST",
        headers: { "Content-Type": "image/png" },
        body: blob,
      });
      const data = await res.json().catch(() => null);
      if (!res.ok || typeof data?.url !== "string")
        throw new Error(data?.msg || "Parça yüklenemedi.");
      onApply(data.url);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !busy) onCancel();
      if (e.key === "Backspace" && mode === "lasso") {
        e.preventDefault();
        setClosed(false);
        setPoly((p) => p.slice(0, -1));
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [busy, onCancel, mode]);

  const checker =
    "bg-[repeating-conic-gradient(#e5e7eb_0%_25%,#fff_0%_50%)] bg-[length:16px_16px]";
  const count = map?.pieces.length ?? 0;
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Parçayı ayır"
    >
      <div className="w-full max-w-5xl max-h-[95vh] overflow-auto space-y-3 rounded-xl bg-white p-4 shadow-xl">
        <p className="text-sm font-semibold text-gray-800">Parçayı ayır</p>
        <p className="text-xs text-gray-600">
          {mode === "auto"
              ? "Bu parçanın görselini fotoğraftan kesin. Numaralı kutulardan birine tıklayın (birden çok parça da seçilebilir: ayrı duran kanca gibi). Parçalar birbirine değiyorsa fareyle dikdörtgen çizin; üst üste biniyorsa kemente geçin."
              : "Parçanın çevresine tıklaya tıklaya çokgen çizin; kırmızı ilk noktaya tıklayınca kapanır. Backspace son noktayı siler. Yalnız çokgenin içi alınır, fon zaten temiz olduğundan kenarı tam izlemek gerekmez: parçanın dışındaki boşluktan geçin, yalnız komşu parçanın üstünden geçerken dikkatli olun."}
        </p>
        <div className="flex gap-1" role="group" aria-label="Seçim biçimi">
          {(
            [
              ["auto", "Otomatik parçalar"],
              ["lasso", "Kement (çokgen)"],
            ] as const
          ).map(([m, label]) => (
            <button
              key={m}
              type="button"
              aria-pressed={mode === m}
              onClick={() => setMode(m)}
              className={`px-3 py-1 rounded-lg border text-sm ${mode === m ? "border-[#8e0606] bg-[#8e0606] text-white" : "border-gray-300 text-gray-700"}`}
            >
              {label}
            </button>
          ))}
        </div>
        {error && (
          <p role="alert" className="text-sm text-red-700">
            {error}
          </p>
        )}
        {!pixels && !error && (
          <p className="text-sm text-gray-600">Görsel inceleniyor...</p>
        )}
        {map && count === 0 && (
          <p className="text-sm text-amber-700">
            Opak parça bulunamadı; önce fonu temizleyin ya da dikdörtgen çizin.
          </p>
        )}
        {map && count > 0 && mode === "auto" && (
          <p className="text-xs text-gray-700">
            {count} parça bulundu
            {selected.length ? `, ${selected.length} seçili` : ""}
            {rect ? ", elle çizilen alan" : ""}.
          </p>
        )}
        <div className="grid gap-3 md:grid-cols-[minmax(0,2fr)_minmax(0,1fr)] items-start">
          <canvas
            ref={viewRef}
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={onPointerUp}
            onPointerCancel={() => setPress(null)}
            className={`block mx-auto max-w-full max-h-[60vh] w-auto h-auto rounded border border-gray-200 touch-none cursor-crosshair ${checker}`}
            aria-label="Set fotoğrafı; parçaya tıklayın ya da dikdörtgen çizin"
          />
          <div className="space-y-1">
            <p className="text-xs font-semibold text-gray-700">
              {result
                ? `Kesit (${result.width}×${result.height} px)`
                : "Henüz seçim yok"}
            </p>
            {result && (
              <canvas
                ref={previewRef}
                className={`block w-full h-auto max-h-[50vh] object-contain rounded border border-gray-200 ${checker}`}
                aria-label="Kesilen parçanın önizlemesi"
              />
            )}
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            disabled={busy || !result}
            onClick={() => void apply()}
            className="px-4 py-2 rounded-lg bg-[#8e0606] text-white font-semibold disabled:opacity-50"
          >
            {busy ? "Yükleniyor..." : "Bu parçayı kullan"}
          </button>
          <button
            type="button"
            disabled={
              busy ||
              (mode === "auto" ? !rect && !selected.length : !poly.length)
            }
            onClick={() => {
              setRect(null);
              setSelected([]);
              setPoly([]);
              setClosed(false);
            }}
            className="px-4 py-2 rounded-lg border border-gray-300 text-gray-700 disabled:opacity-50"
          >
            Seçimi temizle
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

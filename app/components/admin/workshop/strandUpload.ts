import { authFetch } from "@/app/lib/authFetch";
import type { Vec } from "@/app/workshop/engine/types";
import { loadImage, readPixels } from "@/app/workshop/render";
import type { Pixels } from "@/app/workshop/vision/alpha";
import { straighten, suggestPath } from "@/app/workshop/vision/strap";
import { cleanStrip, photoMetal, type CleanOptions, type CleanStrip } from "@/app/workshop/vision/strand";

/** Düzleştirmede kullanılan en büyük kenar (görsel pikseli). */
export const STRAND_MAX_SIDE = 1600;

/** Bir görsel düz şerit mi (en/boy oranı)? Şeride ikinci kez düzleştirme yapılmaz. */
export const isStrip = (w: number, h: number) => w >= 3 * h;

export function pixelsToCanvas(p: Pixels): HTMLCanvasElement {
  const c = document.createElement("canvas");
  c.width = p.width;
  c.height = p.height;
  c.getContext("2d")?.putImageData(new ImageData(new Uint8ClampedArray(p.data), p.width, p.height), 0, 0);
  return c;
}

/** Pikselleri PNG olarak yükler, adresini döndürür. */
export async function uploadPixels(p: Pixels): Promise<string> {
  const blob = await new Promise<Blob | null>((r) => pixelsToCanvas(p).toBlob(r, "image/png"));
  if (!blob) throw new Error("Şerit kodlanamadı.");
  const res = await authFetch("/api/uploads/image", {
    method: "POST",
    headers: { "Content-Type": "image/png" },
    body: blob,
  });
  const data = await res.json().catch(() => null);
  if (!res.ok || typeof data?.url !== "string") throw new Error(data?.msg || "Şerit yüklenemedi.");
  return data.url;
}

/** Şerit üzerindeki uçlar, görsele göre 0-1. */
export const stripEnds = (s: CleanStrip): [Vec, Vec] => [
  { x: s.ends[0].x / s.pixels.width, y: s.ends[0].y / s.pixels.height },
  { x: s.ends[1].x / s.pixels.width, y: s.ends[1].y / s.pixels.height },
];

export interface AutoStrand {
  url: string;
  ends: [Vec, Vec];
  strip: CleanStrip;
}

/**
 * Fon temizlenmiş kulp/askı fotoğrafını otomatik olarak temiz düz şeride
 * çevirip yükler: orta çizgi önerilir, düzleştirilir, temizlenir (strand.ts).
 * Kulp bulunamazsa null.
 */
export async function autoStrand(url: string, options?: CleanOptions): Promise<AutoStrand | null> {
  const img = await loadImage(url);
  const px = readPixels(img, STRAND_MAX_SIDE);
  const path = suggestPath(px);
  if (!path) return null;
  const strip = cleanStrip(straighten(px, path.points), { metal: photoMetal(px), ...options });
  return { url: await uploadPixels(strip.pixels), ends: stripEnds(strip), strip };
}

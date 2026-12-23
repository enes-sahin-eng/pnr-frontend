/*
 * Fon temizleme ağının (BiRefNet-lite ya da Colab'da eğittiğimiz model) giriş
 * ve çıkış dönüşümleri. vision-service/segmenter.py ile birebir aynı kalmalı:
 * S×S RGB, ImageNet ortalama/sapma, NCHW; çıktı lojit → sigmoid.
 * Tarayıcı modeli 512×512 (vision-service/training/browser_model.ipynb);
 * sunucudaki segmenter.py 1024 kullanır.
 * Saf işlevler: Node test koşucusunda da çalışır.
 */

export const MODEL_SIZE = 512;
const MEAN = [0.485, 0.456, 0.406];
const STD = [0.229, 0.224, 0.225];

/** MODEL_SIZE² RGBA → 1×3×S×S Float32 (NCHW, normalize). */
export function toInputTensor(rgba: Uint8ClampedArray, size = MODEL_SIZE): Float32Array {
  const n = size * size;
  if (rgba.length !== n * 4) throw new Error(`Girdi ${size}×${size} RGBA olmalı`);
  const out = new Float32Array(3 * n);
  for (let i = 0; i < n; i++) {
    for (let c = 0; c < 3; c++) out[c * n + i] = (rgba[i * 4 + c] / 255 - MEAN[c]) / STD[c];
  }
  return out;
}

/** Lojitler → 0-255 olasılık maskesi (sigmoid). */
export function logitsToMask(logits: ArrayLike<number>): Uint8Array {
  const out = new Uint8Array(logits.length);
  for (let i = 0; i < logits.length; i++) {
    const p = 1 / (1 + Math.exp(-logits[i]));
    out[i] = Math.min(255, Math.max(0, Math.round(p * 255)));
  }
  return out;
}

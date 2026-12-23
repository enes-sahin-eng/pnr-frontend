import type { Box, Vec } from "../engine/types.ts";

/*
 * Şeffaf (fonu temizlenmiş) görseller üzerinde klasik görüntü işleme.
 * Girdi ImageData benzeri bir nesnedir; tarayıcıdan bağımsız test edilebilir.
 */

export interface Pixels {
  data: Uint8ClampedArray;
  width: number;
  height: number;
}

const ALPHA_MIN = 24;

/** Opak piksellerin sınır kutusu (görsele göre 0-1). Hiç opak piksel yoksa null. */
export function alphaBounds(img: Pixels, alphaMin = ALPHA_MIN): Box | null {
  const { data, width, height } = img;
  let minX = width;
  let minY = height;
  let maxX = -1;
  let maxY = -1;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (data[(y * width + x) * 4 + 3] >= alphaMin) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }
  if (maxX < 0) return null;
  return {
    x: minX / width,
    y: minY / height,
    w: (maxX + 1 - minX) / width,
    h: (maxY + 1 - minY) / height,
  };
}

/** Görselin tamamen opak olup olmadığı (fonu temizlenmemiş fotoğraf uyarısı için). */
export function opaqueRatio(img: Pixels, alphaMin = ALPHA_MIN): number {
  const { data } = img;
  let opaque = 0;
  for (let i = 3; i < data.length; i += 4) if (data[i] >= alphaMin) opaque++;
  return opaque / (data.length / 4);
}

/**
 * Kulbun iki takılma ucunu önerir. Şeklin ağırlık merkezinden en uzaktaki
 * sol ve sağ uç pikseller alınır:
 *  - "∩" biçimli sert kulpta (akrilik, bambu) bu, iki ayağın dibidir;
 *  - düz yatırılmış esnek kulpta (deri, zincir) iki ucun ortasıdır
 *    (üst ve alt köşeler eşit uzaklıkta olduğu için ortalamaları alınır).
 * Sonuç bir ÖNERİDİR; yönetim panelinde sürüklenip düzeltilir.
 */
export function suggestEnds(img: Pixels, alphaMin = ALPHA_MIN): [Vec, Vec] | null {
  const { data, width, height } = img;
  const box = alphaBounds(img, alphaMin);
  if (!box) return null;
  const x0 = Math.round(box.x * width);
  const x1 = Math.round((box.x + box.w) * width) - 1;
  const y0 = Math.round(box.y * height);
  const y1 = Math.round((box.y + box.h) * height) - 1;

  let cx = 0;
  let cy = 0;
  let count = 0;
  for (let y = y0; y <= y1; y++) {
    for (let x = x0; x <= x1; x++) {
      if (data[(y * width + x) * 4 + 3] >= alphaMin) {
        cx += x;
        cy += y;
        count++;
      }
    }
  }
  cx /= count;
  cy /= count;

  const band = Math.max(2, Math.round((x1 - x0 + 1) * 0.08));
  const pick = (from: number, to: number): Vec => {
    let best = 0;
    const pts: { x: number; y: number; d: number }[] = [];
    for (let y = y0; y <= y1; y++) {
      for (let x = from; x <= to; x++) {
        if (data[(y * width + x) * 4 + 3] >= alphaMin) {
          const d = Math.hypot(x - cx, y - cy);
          pts.push({ x, y, d });
          if (d > best) best = d;
        }
      }
    }
    const far = pts.filter((p) => p.d >= best * 0.97);
    const ax = far.reduce((s, p) => s + p.x, 0) / far.length;
    const ay = far.reduce((s, p) => s + p.y, 0) / far.length;
    return { x: (ax + 0.5) / width, y: (ay + 0.5) / height };
  };

  return [pick(x0, x0 + band - 1), pick(x1 - band + 1, x1)];
}

/**
 * Kapağın iki noktasını önerir: dikiş çizgisinin ortası (opak kısmın üst
 * kenarı) ve kilit ucu (alt kenar), ikisi de yatay ortada. Kapak fotoğrafı
 * dikiş yukarıda olacak şekilde çekilmiş varsayılır; yanlışsa sürüklenir.
 */
export function suggestFlapEnds(img: Pixels, alphaMin = ALPHA_MIN): [Vec, Vec] | null {
  const box = alphaBounds(img, alphaMin);
  if (!box) return null;
  const cx = box.x + box.w / 2;
  const inset = Math.min(box.h * 0.03, 4 / img.height);
  return [
    { x: cx, y: box.y + inset },
    { x: cx, y: box.y + box.h - inset },
  ];
}

/**
 * Düz, uzun parçanın (fermuar, taban) iki ucu: opak piksellerin ana ekseni
 * (temel bileşen) boyunca en uç izdüşümleri, ağırlık merkezinden geçen eksen
 * üzerinde. Fotoğraf eğik çekilmiş olsa da ekseni bulur. Sol uç önce gelir.
 */
export function suggestAxisEnds(img: Pixels, alphaMin = ALPHA_MIN): [Vec, Vec] | null {
  const { data, width, height } = img;
  let n = 0;
  let sx = 0;
  let sy = 0;
  for (let y = 0; y < height; y++)
    for (let x = 0; x < width; x++)
      if (data[(y * width + x) * 4 + 3] >= alphaMin) {
        n++;
        sx += x;
        sy += y;
      }
  if (n < 2) return null;
  const cx = sx / n;
  const cy = sy / n;
  let xx = 0;
  let xy = 0;
  let yy = 0;
  for (let y = 0; y < height; y++)
    for (let x = 0; x < width; x++)
      if (data[(y * width + x) * 4 + 3] >= alphaMin) {
        const dx = x - cx;
        const dy = y - cy;
        xx += dx * dx;
        xy += dx * dy;
        yy += dy * dy;
      }
  // 2×2 kovaryansın büyük özvektörünün açısı.
  const theta = 0.5 * Math.atan2(2 * xy, xx - yy);
  let ux = Math.cos(theta);
  let uy = Math.sin(theta);
  if (ux < 0 || (ux === 0 && uy < 0)) {
    ux = -ux;
    uy = -uy;
  }
  let lo = Infinity;
  let hi = -Infinity;
  for (let y = 0; y < height; y++)
    for (let x = 0; x < width; x++)
      if (data[(y * width + x) * 4 + 3] >= alphaMin) {
        const t = (x + 0.5 - cx) * ux + (y + 0.5 - cy) * uy;
        if (t < lo) lo = t;
        if (t > hi) hi = t;
      }
  const at = (t: number): Vec => ({ x: (cx + 0.5 + ux * t) / width, y: (cy + 0.5 + uy * t) / height });
  return [at(lo), at(hi)];
}

/**
 * Opak kısmın iki uçtan geçen eksene dik yayılımı (piksel, işaretli): eksenin
 * solu negatif. Tabanın derinliğini ölçmek için (en × derinlik).
 */
export function axisSpread(img: Pixels, ends: [Vec, Vec], alphaMin = ALPHA_MIN): { min: number; max: number } | null {
  const { data, width, height } = img;
  const ax = ends[0].x * width;
  const ay = ends[0].y * height;
  const dx = ends[1].x * width - ax;
  const dy = ends[1].y * height - ay;
  const l = Math.hypot(dx, dy);
  if (l < 1e-6) return null;
  // perp(dir) = (dy, -dx)/l: motorun assetFrame normaliyle aynı yön.
  const nx = dy / l;
  const ny = -dx / l;
  let min = Infinity;
  let max = -Infinity;
  for (let y = 0; y < height; y++)
    for (let x = 0; x < width; x++)
      if (data[(y * width + x) * 4 + 3] >= alphaMin) {
        const w = (x + 0.5 - ax) * nx + (y + 0.5 - ay) * ny;
        if (w < min) min = w;
        if (w > max) max = w;
      }
  return min <= max ? { min, max } : null;
}

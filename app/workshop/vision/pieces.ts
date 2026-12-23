import type { Pixels } from "./alpha.ts";

/*
 * Set ürün fotoğrafında (kulp + askı + kapak bir arada) parçaları ayırma.
 * Fonu temizlenmiş görselde birbirine değmeyen her opak öbek bir parçadır.
 * Zincir halkası, kopçanın arkasındaki boşluk gibi küçük aralıklar parçayı
 * bölmesin diye maske önce `gap` kadar genişletilip öyle etiketlenir.
 */

const ALPHA_MIN = 24;

export interface Piece {
  /** labels dizisindeki etiket (1'den başlar). */
  id: number;
  /** Sınır kutusu, piksel: [x0, x1) × [y0, y1). */
  x0: number;
  y0: number;
  x1: number;
  y1: number;
  /** Opak piksel sayısı. */
  area: number;
}

export interface PieceMap {
  /** Her piksel için parça etiketi; 0 = boş ya da elenmiş kırıntı. */
  labels: Int32Array;
  /** Büyükten küçüğe. */
  pieces: Piece[];
}

/** Kare çekirdekle (2r+1) ikili genişletme; iki geçişli kayan toplam. */
function dilate(mask: Uint8Array, w: number, h: number, r: number): Uint8Array {
  if (r <= 0) return mask;
  const tmp = new Uint8Array(w * h);
  for (let y = 0; y < h; y++) {
    const row = y * w;
    let count = 0;
    for (let x = 0; x < Math.min(r, w); x++) count += mask[row + x];
    for (let x = 0; x < w; x++) {
      if (x + r < w) count += mask[row + x + r];
      if (x - r - 1 >= 0) count -= mask[row + x - r - 1];
      tmp[row + x] = count > 0 ? 1 : 0;
    }
  }
  const out = new Uint8Array(w * h);
  for (let x = 0; x < w; x++) {
    let count = 0;
    for (let y = 0; y < Math.min(r, h); y++) count += tmp[y * w + x];
    for (let y = 0; y < h; y++) {
      if (y + r < h) count += tmp[(y + r) * w + x];
      if (y - r - 1 >= 0) count -= tmp[(y - r - 1) * w + x];
      out[y * w + x] = count > 0 ? 1 : 0;
    }
  }
  return out;
}

/**
 * Parçaları bulur. `gap` (piksel) kadar ayrık öbekler aynı parça sayılır;
 * en büyük parçanın `minRatio` katından küçük öbekler kırıntıdır, elenir.
 */
export function findPieces(img: Pixels, gap = 4, minRatio = 0.02, alphaMin = ALPHA_MIN): PieceMap {
  const { data, width: w, height: h } = img;
  const n = w * h;
  const solid = new Uint8Array(n);
  for (let i = 0; i < n; i++) solid[i] = data[i * 4 + 3] >= alphaMin ? 1 : 0;
  const grown = dilate(solid, w, h, gap);

  const comp = new Int32Array(n);
  const stack = new Int32Array(n);
  const found: Piece[] = [];
  let next = 0;
  for (let start = 0; start < n; start++) {
    if (!grown[start] || comp[start]) continue;
    const id = ++next;
    const piece: Piece = { id, x0: w, y0: h, x1: 0, y1: 0, area: 0 };
    let top = 0;
    stack[top++] = start;
    comp[start] = id;
    while (top) {
      const i = stack[--top];
      const x = i % w;
      const y = (i - x) / w;
      if (solid[i]) {
        piece.area++;
        if (x < piece.x0) piece.x0 = x;
        if (y < piece.y0) piece.y0 = y;
        if (x >= piece.x1) piece.x1 = x + 1;
        if (y >= piece.y1) piece.y1 = y + 1;
      }
      const visit = (j: number) => {
        if (grown[j] && !comp[j]) {
          comp[j] = id;
          stack[top++] = j;
        }
      };
      if (x > 0) visit(i - 1);
      if (x < w - 1) visit(i + 1);
      if (y > 0) visit(i - w);
      if (y < h - 1) visit(i + w);
    }
    if (piece.area) found.push(piece);
  }

  const largest = found.reduce((m, p) => Math.max(m, p.area), 0);
  const keep = new Set(found.filter((p) => p.area >= Math.max(16, largest * minRatio)).map((p) => p.id));
  // Kenardaki yarı saydam pikseller de genişletilmiş öbeğin etiketini alır.
  const labels = new Int32Array(n);
  for (let i = 0; i < n; i++) if (data[i * 4 + 3] > 0 && keep.has(comp[i])) labels[i] = comp[i];
  return { labels, pieces: found.filter((p) => keep.has(p.id)).sort((a, b) => b.area - a.area) };
}

/** Noktadaki parça; boşluğa tıklandıysa sınır kutusu içine düşen en küçük parça. */
export function pieceAt(map: PieceMap, width: number, x: number, y: number): Piece | null {
  const xi = Math.floor(x);
  const yi = Math.floor(y);
  const id = map.labels[yi * width + xi];
  if (id) return map.pieces.find((p) => p.id === id) ?? null;
  const inBox = map.pieces.filter((p) => x >= p.x0 && x < p.x1 && y >= p.y0 && y < p.y1);
  return inBox.sort((a, b) => (a.x1 - a.x0) * (a.y1 - a.y0) - (b.x1 - b.x0) * (b.y1 - b.y0))[0] ?? null;
}

/**
 * Seçilen parçaları kesip yeni bir görsel yapar: yalnız o parçaların pikselleri
 * kalır (kutuya taşan komşu parçalar silinir), kenarda `pad` piksel boşluk.
 */
export function extractPieces(img: Pixels, map: PieceMap, ids: number[], pad = 8): Pixels | null {
  const chosen = map.pieces.filter((p) => ids.includes(p.id));
  if (!chosen.length) return null;
  const set = new Set(chosen.map((p) => p.id));
  const x0 = Math.max(0, Math.min(...chosen.map((p) => p.x0)) - pad);
  const y0 = Math.max(0, Math.min(...chosen.map((p) => p.y0)) - pad);
  const x1 = Math.min(img.width, Math.max(...chosen.map((p) => p.x1)) + pad);
  const y1 = Math.min(img.height, Math.max(...chosen.map((p) => p.y1)) + pad);
  const width = x1 - x0;
  const height = y1 - y0;
  const out = new Uint8ClampedArray(width * height * 4);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const src = (y + y0) * img.width + (x + x0);
      if (!set.has(map.labels[src])) continue;
      const d = (y * width + x) * 4;
      out[d] = img.data[src * 4];
      out[d + 1] = img.data[src * 4 + 1];
      out[d + 2] = img.data[src * 4 + 2];
      out[d + 3] = img.data[src * 4 + 3];
    }
  }
  return { data: out, width, height };
}

/** Elle çizilen dikdörtgenden kesme (birbirine değen parçalar için). */
export function extractRect(img: Pixels, x0: number, y0: number, x1: number, y1: number): Pixels | null {
  const ax = Math.max(0, Math.floor(Math.min(x0, x1)));
  const ay = Math.max(0, Math.floor(Math.min(y0, y1)));
  const bx = Math.min(img.width, Math.ceil(Math.max(x0, x1)));
  const by = Math.min(img.height, Math.ceil(Math.max(y0, y1)));
  const width = bx - ax;
  const height = by - ay;
  if (width < 4 || height < 4) return null;
  const out = new Uint8ClampedArray(width * height * 4);
  for (let y = 0; y < height; y++) {
    const s = ((y + ay) * img.width + ax) * 4;
    out.set(img.data.subarray(s, s + width * 4), y * width * 4);
  }
  return { data: out, width, height };
}

/**
 * Elle çizilen çokgenden (kement) kesme: üst üste binen parçalar için.
 * Yalnız çokgenin içindeki pikseller kalır; kenarda `pad` piksel boşluk.
 */
export function extractPolygon(img: Pixels, poly: { x: number; y: number }[], pad = 8): Pixels | null {
  if (poly.length < 3) return null;
  const x0 = Math.max(0, Math.floor(Math.min(...poly.map((p) => p.x))) - pad);
  const y0 = Math.max(0, Math.floor(Math.min(...poly.map((p) => p.y))) - pad);
  const x1 = Math.min(img.width, Math.ceil(Math.max(...poly.map((p) => p.x))) + pad);
  const y1 = Math.min(img.height, Math.ceil(Math.max(...poly.map((p) => p.y))) + pad);
  const width = x1 - x0;
  const height = y1 - y0;
  if (width < 4 || height < 4) return null;
  const out = new Uint8ClampedArray(width * height * 4);
  let any = false;
  for (let y = 0; y < height; y++) {
    // Satır ortasının çokgen kenarlarını kestiği x'ler (çift-tek kuralı).
    const sy = y + y0 + 0.5;
    const xs: number[] = [];
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      const a = poly[i];
      const b = poly[j];
      if (a.y > sy !== b.y > sy) xs.push(a.x + ((sy - a.y) / (b.y - a.y)) * (b.x - a.x));
    }
    xs.sort((a, b) => a - b);
    for (let k = 0; k + 1 < xs.length; k += 2) {
      const from = Math.max(x0, Math.ceil(xs[k] - 0.5));
      const to = Math.min(x1, Math.ceil(xs[k + 1] - 0.5));
      for (let x = from; x < to; x++) {
        const s = ((y + y0) * img.width + x) * 4;
        if (!img.data[s + 3]) continue;
        out.set(img.data.subarray(s, s + 4), (y * width + (x - x0)) * 4);
        any = true;
      }
    }
  }
  return any ? { data: out, width, height } : null;
}

/**
 * Maskeyle kesme (SAM 3 gibi bir ağın verdiği parça maskesi, görselle aynı
 * boyutta, 0-255). Maske dışı silinir; kenarda `pad` piksel boşluk bırakılır.
 */
export function extractMasked(img: Pixels, mask: Uint8Array, pad = 8): Pixels | null {
  const { width: w, height: h } = img;
  let x0 = w;
  let y0 = h;
  let x1 = -1;
  let y1 = -1;
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const i = y * w + x;
      if (mask[i] < 128 || !img.data[i * 4 + 3]) continue;
      if (x < x0) x0 = x;
      if (y < y0) y0 = y;
      if (x > x1) x1 = x;
      if (y > y1) y1 = y;
    }
  if (x1 < 0) return null;
  x0 = Math.max(0, x0 - pad);
  y0 = Math.max(0, y0 - pad);
  x1 = Math.min(w - 1, x1 + pad);
  y1 = Math.min(h - 1, y1 + pad);
  const width = x1 - x0 + 1;
  const height = y1 - y0 + 1;
  const out = new Uint8ClampedArray(width * height * 4);
  for (let y = 0; y < height; y++)
    for (let x = 0; x < width; x++) {
      const i = (y + y0) * w + (x + x0);
      if (mask[i] < 128) continue;
      out.set(img.data.subarray(i * 4, i * 4 + 4), (y * width + x) * 4);
    }
  return { data: out, width, height };
}

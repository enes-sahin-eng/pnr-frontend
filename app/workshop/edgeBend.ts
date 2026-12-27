/*
 * Kancalı kulp, çantanın ön yüzüne değil iki üst köşesindeki halkaya takılır.
 * Katman fotoğrafı kulbu ortada gösterdiği için kulp kendi ekseni boyunca
 * bükülür: boyu ve kalınlığı (boncuk, zincir) aynı kalır, yalnız ayakları açılır.
 * Aynı hesap eğitim verisinde de kullanılır: model-egitim/takma.py
 */

type Pt = [number, number];
const N = 320;

const lengths = (p: Pt[]) => {
  const s = [0];
  for (let i = 1; i < p.length; i++) s.push(s[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]));
  return s;
};

/** Eğriyi eşit aralıklı n noktaya böler. */
export function resample(p: Pt[], n = N): { pts: Pt[]; len: number } {
  const s = lengths(p);
  const len = s[s.length - 1];
  const pts: Pt[] = [];
  let j = 0;
  for (let i = 0; i < n; i++) {
    const t = (len * i) / (n - 1);
    while (j < s.length - 2 && s[j + 1] < t) j++;
    const f = s[j + 1] > s[j] ? Math.min(1, (t - s[j]) / (s[j + 1] - s[j])) : 0;
    pts.push([p[j][0] + (p[j + 1][0] - p[j][0]) * f, p[j][1] + (p[j + 1][1] - p[j][1]) * f]);
  }
  return { pts, len };
}

/** Eğrinin her noktasındaki birim teğet. */
export const tangents = (p: Pt[]): Pt[] =>
  p.map((_, i) => {
    const a = p[Math.max(0, i - 1)], b = p[Math.min(p.length - 1, i + 1)];
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    return [(b[0] - a[0]) / l, (b[1] - a[1]) / l];
  });

export function smooth(p: Pt[], r: number): Pt[] {
  const at = (i: number): Pt => {
    // uçlarda noktasal yansıtma: uç yerinden oynamaz
    const e = p.length - 1;
    if (i < 0) return [2 * p[0][0] - p[-i][0], 2 * p[0][1] - p[-i][1]];
    if (i > e) return [2 * p[e][0] - p[2 * e - i][0], 2 * p[e][1] - p[2 * e - i][1]];
    return p[i];
  };
  return p.map((_, i) => {
    let x = 0, y = 0, w = 0;
    for (let k = -3 * r; k <= 3 * r; k++) {
      const g = Math.exp((-0.5 * k * k) / (r * r));
      const q = at(i + k);
      x += q[0] * g;
      y += q[1] * g;
      w += g;
    }
    return [x / w, y / w];
  });
}

/** Kulbun orta çizgisi (katman pikseli): sol uçtan tepeye, sağ uca. */
export function centerline(alpha: Uint8ClampedArray, W: number, H: number): { pts: Pt[]; len: number } | null {
  let x0 = W, x1 = 0, y1 = 0;
  const on = (x: number, y: number) => alpha[(y * W + x) * 4 + 3] > 127;
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++)
      if (on(x, y)) {
        x0 = Math.min(x0, x);
        x1 = Math.max(x1, x);
        y1 = y;
      }
  if (x1 <= x0) return null;
  const cx = (x0 + x1) / 2, cy = y1 - 0.02 * H;
  const B = 90;
  const acc: { x: number; y: number; n: number; f: number }[] = [];
  const angle = (x: number, y: number) => {
    const f = Math.atan2(cy - y, x - cx);
    return f < -Math.PI / 2 ? f + 2 * Math.PI : f;
  };
  let f0 = Infinity, f1 = -Infinity;
  const rMin = 0.12 * W;
  const each = (fn: (x: number, y: number, f: number) => void) => {
    for (let y = 0; y < H; y++)
      for (let x = 0; x < W; x++) if (on(x, y) && Math.hypot(x - cx, y - cy) > rMin) fn(x, y, angle(x, y));
  };
  each((_x, _y, f) => {
    f0 = Math.min(f0, f);
    f1 = Math.max(f1, f);
  });
  if (!(f1 > f0)) return null;
  for (let i = 0; i < B; i++) acc.push({ x: 0, y: 0, n: 0, f: 0 });
  each((x, y, f) => {
    const a = acc[Math.min(B - 1, Math.floor(((f1 - f) / (f1 - f0)) * B))];
    a.x += x;
    a.y += y;
    a.n++;
  });
  const raw: Pt[] = acc.filter((a) => a.n > 3).map((a) => [a.x / a.n, a.y / a.n]);
  if (raw.length < 8) return null;
  let p = smooth(resample(raw).pts, Math.round(N * 0.035));
  // uçlar katmanın dibine (kancanın ucuna) kadar uzar
  const extend = (end: Pt, inner: Pt): Pt => {
    const l = Math.hypot(end[0] - inner[0], end[1] - inner[1]) || 1;
    const d: Pt = [(end[0] - inner[0]) / l, (end[1] - inner[1]) / l];
    const k = Math.max(0, (y1 - end[1]) / Math.max(0.3, Math.abs(d[1])));
    return [end[0] + d[0] * k, end[1] + d[1] * k];
  };
  p = [extend(p[0], p[8]), ...p, extend(p[N - 1], p[N - 9])];
  return resample(p);
}

/** İki uç arasında `len` boyunda, doğal duran kemer. */
export function archBetween(a: Pt, b: Pt, len: number): Pt[] {
  const w = b[0] - a[0];
  const K = 400;
  let lo = 1e-3, hi = 40;
  for (let i = 0; i < 50; i++) {
    const c = (lo + hi) / 2;
    if ((Math.sinh(c) / c) * w < len) lo = c;
    else hi = c;
  }
  const c = (lo + hi) / 2;
  const top = ((Math.cosh(c) - 1) / (2 * c)) * w;
  let h = top;
  const g = 0.55; // zincir eğrisi ile elips karışımı: uzun kulp sivrilmez
  const curve = (): Pt[] =>
    Array.from({ length: K }, (_, i) => {
      const k = (2 * i) / (K - 1) - 1;
      const cat = (Math.cosh(c) - Math.cosh(c * k)) / (Math.cosh(c) - 1);
      const el = Math.sqrt(Math.max(0, 1 - Math.pow(Math.abs(k), 2.4)));
      const f = (k + 1) / 2;
      return [a[0] + f * w, a[1] + f * (b[1] - a[1]) - h * (g * el + (1 - g) * cat)];
    });
  for (let i = 0; i < 25; i++) {
    const s = lengths(curve());
    h *= 1 + 0.7 * (len / s[s.length - 1] - 1);
  }
  return resample(curve()).pts;
}

export interface EdgeWarp {
  x: number;
  y: number;
  w: number;
  h: number;
  /** Her hedef pikselin kaynak konumu (x, y); boşsa -1. */
  map: Float32Array;
}

/**
 * Bükme haritası. `scale`: katman pikseli → sahne pikseli; uçlar sahne
 * konumunda. Kulp iki köşeye yetişmeyecek kadar kısaysa orantılı büyür.
 */
export function edgeWarp(alpha: Uint8ClampedArray, W: number, H: number, scale: number, left: Pt, right: Pt, stiff = 0): EdgeWarp | null {
  const c = centerline(alpha, W, H);
  if (!c) return null;
  // Uçtaki halka ve kanca metaldir, eğilmez: orada iki eğri de düz gider.
  const n = Math.round(stiff * N);
  const straighten = (p: Pt[]) => {
    for (let i = 1; i < n; i++)
      for (const [e, k] of [[0, i], [N - 1, N - 1 - i]] as const) {
        const m = e ? N - 1 - n : n;
        p[k] = [p[e][0] + ((p[m][0] - p[e][0]) * i) / n, p[e][1] + ((p[m][1] - p[e][1]) * i) / n];
      }
  };
  const q = Math.max(scale, (1.3 * (right[0] - left[0])) / c.len);
  const T = archBetween(left, right, c.len * q);
  if (n > 1) {
    // halkanın iki yanı eşit görünmeyebilir: uç, halkanın ortasından dik iner
    for (const [e, m] of [[0, n], [N - 1, N - 1 - n]] as const) {
      const lo = c.pts[e][1], hi = c.pts[m][1];
      let sx = 0, k = 0;
      for (let y = Math.max(0, Math.floor(lo - 0.45 * (lo - hi))); y < Math.min(H, lo - 1); y++) {
        let a = -1, b = -1;
        for (let x = e ? W >> 1 : 0; x < (e ? W : W >> 1); x++) if (alpha[(y * W + x) * 4 + 3] > 127) { if (a < 0) a = x; b = x; }
        if (a >= 0) { sx += (a + b) / 2; k++; }
      }
      if (k) c.pts[e] = [sx / k, lo];
    }
    straighten(c.pts);
    straighten(T);
  }
  const tk = tangents(c.pts), tt = tangents(T);
  // kulbun yarı kalınlığı
  let thick = 0;
  for (let y = 0; y < H; y += 3)
    for (let x = 0; x < W; x += 3)
      if (alpha[(y * W + x) * 4 + 3] > 76) {
        let d = Infinity;
        for (let i = 0; i < N; i += 2) d = Math.min(d, (c.pts[i][0] - x) ** 2 + (c.pts[i][1] - y) ** 2);
        thick = Math.max(thick, d);
      }
  const pad = Math.min(Math.sqrt(thick), 0.2 * W) * q + 3;
  const xs = T.map((p) => p[0]), ys = T.map((p) => p[1]);
  const x0 = Math.floor(Math.min(...xs) - pad), y0 = Math.floor(Math.min(...ys) - pad);
  const w = Math.ceil(Math.max(...xs) + pad) - x0, h = Math.ceil(Math.max(...ys) + pad) - y0;
  const map = new Float32Array(w * h * 2).fill(-1);
  const best = new Float32Array(w * h).fill(pad * pad);
  const near = new Int16Array(w * h).fill(-1);
  // her eğri noktası yalnız çevresindeki pikselleri dener
  T.forEach((p, i) => {
    const ax = Math.max(0, Math.floor(p[0] - x0 - pad)), bx = Math.min(w - 1, Math.ceil(p[0] - x0 + pad));
    const ay = Math.max(0, Math.floor(p[1] - y0 - pad)), by = Math.min(h - 1, Math.ceil(p[1] - y0 + pad));
    for (let y = ay; y <= by; y++)
      for (let x = ax; x <= bx; x++) {
        const d = (x + x0 - p[0]) ** 2 + (y + y0 - p[1]) ** 2;
        const o = y * w + x;
        if (d < best[o]) {
          best[o] = d;
          near[o] = i;
        }
      }
  });
  for (let o = 0; o < w * h; o++) {
    const i = near[o];
    if (i < 0) continue;
    const vx = (o % w) + x0 - T[i][0], vy = Math.floor(o / w) + y0 - T[i][1];
    const along = (vx * tt[i][0] + vy * tt[i][1]) / q;
    const across = (-vx * tt[i][1] + vy * tt[i][0]) / q;
    map[o * 2] = c.pts[i][0] + tk[i][0] * along - tk[i][1] * across;
    map[o * 2 + 1] = c.pts[i][1] + tk[i][1] * along + tk[i][0] * across;
  }
  return { x: x0, y: y0, w, h, map };
}

/** Kaynak pikselleri haritaya göre taşır (alfa ile ağırlıklı çift doğrusal örnekleme). */
export function applyWarp(src: Uint8ClampedArray, W: number, H: number, e: EdgeWarp): Uint8ClampedArray<ArrayBuffer> {
  const out = new Uint8ClampedArray(e.w * e.h * 4);
  for (let o = 0; o < e.w * e.h; o++) {
    const sx = e.map[o * 2], sy = e.map[o * 2 + 1];
    if (sx < 0 || sy < 0 || sx >= W - 1 || sy >= H - 1) continue;
    const ix = Math.floor(sx), iy = Math.floor(sy), fx = sx - ix, fy = sy - iy;
    let r = 0, g = 0, b = 0, a = 0;
    for (let k = 0; k < 4; k++) {
      const dx = k & 1, dy = k >> 1;
      const s = ((iy + dy) * W + ix + dx) * 4;
      const wa = (dx ? fx : 1 - fx) * (dy ? fy : 1 - fy) * src[s + 3];
      r += src[s] * wa;
      g += src[s + 1] * wa;
      b += src[s + 2] * wa;
      a += wa;
    }
    if (a < 0.5) continue;
    out[o * 4] = r / a;
    out[o * 4 + 1] = g / a;
    out[o * 4 + 2] = b / a;
    out[o * 4 + 3] = a;
  }
  return out;
}

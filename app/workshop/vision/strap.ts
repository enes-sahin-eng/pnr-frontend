import type { Vec } from "../engine/types.ts";
import type { Pixels } from "./alpha.ts";

/*
 * Esnek kulbu (deri, kayış) fotoğraftaki hâlinden bağımsız hâle getirir.
 *
 * Ürün fotoğraflarında kulp çoğu zaman düz değildir: "U" gibi kıvrılmış, iki
 * kulp üst üste ya da yan yana durur. Atölye motoru ise kulbu düz bir şerit
 * olarak kemere giydirir (render.ts → drawFlexible). Buradaki hat, fotoğrafı
 * o düz şeride çevirir:
 *
 *  1. suggestPath: fon temizlenmiş görselin maskesinden iskelet (orta çizgi)
 *     çıkarılır, en uzun yol tek kulbun bir ucundan öbür ucuna giden yol
 *     kabul edilir; uçlar maske sınırına kadar uzatılır ve birkaç kontrol
 *     noktasına indirgenir. Yalnızca ÖNERİDİR: yönetim panelinde noktalar
 *     sürüklenerek düzeltilir (iki kulp birbirine değiyorsa gerekebilir).
 *  2. straighten: kontrol noktalarından geçen eğri boyunca her adımda eğriye
 *     dik bir piksel sütunu örneklenir → düz şerit. Uçlardaki deri tab ve
 *     metal halka da şeritte kalır (uç bölgelerinde kırpma yapılmaz); orta
 *     bölgede yalnızca kulbun kendi genişliği alınır, böylece değen öbür
 *     kulp şeride karışmaz.
 *
 * Saf hesap: tarayıcıdan bağımsız, Node testinde çalışır.
 */

const ALPHA_ON = 128;
/** İskelet çıkarımı bu çözünürlükte yapılır (hız; ince ayrıntı gerekmez). */
const GRID_SIDE = 480;

const sub = (a: Vec, b: Vec): Vec => ({ x: a.x - b.x, y: a.y - b.y });
const len = (v: Vec) => Math.hypot(v.x, v.y);
const norm = (v: Vec): Vec => {
  const l = len(v);
  return l > 1e-9 ? { x: v.x / l, y: v.y / l } : { x: 1, y: 0 };
};

// --------------------------------------------------------------------- ızgara

interface Grid {
  w: number;
  h: number;
  /** Bir ızgara hücresi kaç görsel pikseli. */
  s: number;
  on: Uint8Array;
}

function alphaGrid(img: Pixels, maxSide = GRID_SIDE): Grid {
  const s = Math.max(1, Math.max(img.width, img.height) / maxSide);
  const w = Math.max(1, Math.round(img.width / s));
  const h = Math.max(1, Math.round(img.height / s));
  const on = new Uint8Array(w * h);
  for (let gy = 0; gy < h; gy++) {
    const y0 = Math.floor(gy * s);
    const y1 = Math.min(img.height, Math.max(y0 + 1, Math.floor((gy + 1) * s)));
    for (let gx = 0; gx < w; gx++) {
      const x0 = Math.floor(gx * s);
      const x1 = Math.min(img.width, Math.max(x0 + 1, Math.floor((gx + 1) * s)));
      let sum = 0;
      for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) sum += img.data[(y * img.width + x) * 4 + 3];
      on[gy * w + gx] = sum >= ALPHA_ON * (y1 - y0) * (x1 - x0) ? 1 : 0;
    }
  }
  return { w, h, s, on };
}

/** Sınıra uzaklık (3-4 chamfer, piksel cinsinden yaklaşık Öklid). */
function distanceToEdge(g: Grid): Float32Array {
  const { w, h, on } = g;
  const INF = 1e9;
  const d = new Float32Array(w * h);
  for (let i = 0; i < d.length; i++) d[i] = on[i] ? INF : 0;
  const at = (x: number, y: number) => (x < 0 || y < 0 || x >= w || y >= h ? 0 : d[y * w + x]);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const i = y * w + x;
      if (!d[i]) continue;
      d[i] = Math.min(d[i], at(x - 1, y) + 3, at(x, y - 1) + 3, at(x - 1, y - 1) + 4, at(x + 1, y - 1) + 4);
    }
  for (let y = h - 1; y >= 0; y--)
    for (let x = w - 1; x >= 0; x--) {
      const i = y * w + x;
      if (!d[i]) continue;
      d[i] = Math.min(d[i], at(x + 1, y) + 3, at(x, y + 1) + 3, at(x + 1, y + 1) + 4, at(x - 1, y + 1) + 4);
    }
  for (let i = 0; i < d.length; i++) d[i] /= 3;
  return d;
}

/** Zhang-Suen inceltme: maske tek piksel kalınlığında orta çizgiye iner. */
function thin(g: Grid): Uint8Array {
  const { w, h } = g;
  const s = g.on.slice();
  const px = (x: number, y: number) => (x < 0 || y < 0 || x >= w || y >= h ? 0 : s[y * w + x]);
  const del: number[] = [];
  let changed = true;
  while (changed) {
    changed = false;
    for (let pass = 0; pass < 2; pass++) {
      del.length = 0;
      for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
          if (!s[y * w + x]) continue;
          const p2 = px(x, y - 1), p3 = px(x + 1, y - 1), p4 = px(x + 1, y), p5 = px(x + 1, y + 1);
          const p6 = px(x, y + 1), p7 = px(x - 1, y + 1), p8 = px(x - 1, y), p9 = px(x - 1, y - 1);
          const b = p2 + p3 + p4 + p5 + p6 + p7 + p8 + p9;
          if (b < 2 || b > 6) continue;
          const seq = [p2, p3, p4, p5, p6, p7, p8, p9, p2];
          let a = 0;
          for (let k = 0; k < 8; k++) if (!seq[k] && seq[k + 1]) a++;
          if (a !== 1) continue;
          if (pass === 0 ? p2 * p4 * p6 || p4 * p6 * p8 : p2 * p4 * p8 || p2 * p6 * p8) continue;
          del.push(y * w + x);
        }
      }
      for (const i of del) s[i] = 0;
      if (del.length) changed = true;
    }
  }
  return s;
}

const NB = [
  [-1, -1, Math.SQRT2],
  [0, -1, 1],
  [1, -1, Math.SQRT2],
  [-1, 0, 1],
  [1, 0, 1],
  [-1, 1, Math.SQRT2],
  [0, 1, 1],
  [1, 1, Math.SQRT2],
] as const;

/** İskelet üstünde start'tan en kısa yollar (küçük ikili yığınla Dijkstra). */
function geodesic(skel: Uint8Array, w: number, h: number, start: number) {
  const dist = new Float64Array(w * h).fill(Infinity);
  const prev = new Int32Array(w * h).fill(-1);
  const heap: [number, number][] = [];
  const push = (item: [number, number]) => {
    heap.push(item);
    let i = heap.length - 1;
    while (i > 0) {
      const p = (i - 1) >> 1;
      if (heap[p][0] <= heap[i][0]) break;
      [heap[p], heap[i]] = [heap[i], heap[p]];
      i = p;
    }
  };
  const pop = () => {
    const top = heap[0];
    const last = heap.pop()!;
    if (heap.length) {
      heap[0] = last;
      let i = 0;
      for (;;) {
        const l = 2 * i + 1;
        const r = l + 1;
        let m = i;
        if (l < heap.length && heap[l][0] < heap[m][0]) m = l;
        if (r < heap.length && heap[r][0] < heap[m][0]) m = r;
        if (m === i) break;
        [heap[m], heap[i]] = [heap[i], heap[m]];
        i = m;
      }
    }
    return top;
  };
  dist[start] = 0;
  push([0, start]);
  let far = start;
  while (heap.length) {
    const [d, i] = pop();
    if (d > dist[i]) continue;
    if (d > dist[far]) far = i;
    const x = i % w;
    const y = (i - x) / w;
    for (const [dx, dy, c] of NB) {
      const nx = x + dx;
      const ny = y + dy;
      if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
      const j = ny * w + nx;
      if (!skel[j] || d + c >= dist[j]) continue;
      dist[j] = d + c;
      prev[j] = i;
      push([d + c, j]);
    }
  }
  return { dist, prev, far };
}

/** En büyük iskelet bileşeninin bir pikseli (iki ayrı kulp varsa büyüğü). */
function largestComponentSeed(skel: Uint8Array, w: number, h: number): number {
  const seen = new Uint8Array(w * h);
  let best = -1;
  let bestSize = 0;
  const stack: number[] = [];
  for (let i = 0; i < skel.length; i++) {
    if (!skel[i] || seen[i]) continue;
    let size = 0;
    seen[i] = 1;
    stack.push(i);
    while (stack.length) {
      const k = stack.pop()!;
      size++;
      const x = k % w;
      const y = (k - x) / w;
      for (const [dx, dy] of NB) {
        const nx = x + dx;
        const ny = y + dy;
        if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
        const j = ny * w + nx;
        if (skel[j] && !seen[j]) {
          seen[j] = 1;
          stack.push(j);
        }
      }
    }
    if (size > bestSize) {
      bestSize = size;
      best = i;
    }
  }
  return best;
}

const alphaAt = (img: Pixels, x: number, y: number): number => {
  const xi = Math.round(x);
  const yi = Math.round(y);
  if (xi < 0 || yi < 0 || xi >= img.width || yi >= img.height) return 0;
  return img.data[(yi * img.width + xi) * 4 + 3];
};

function smoothPolyline(pts: Vec[], radius: number): Vec[] {
  if (radius < 1 || pts.length < 3) return pts;
  return pts.map((_, i) => {
    // Uçlarda pencere daralır: uç noktası yerinde kalır.
    const r = Math.min(radius, i, pts.length - 1 - i);
    let x = 0;
    let y = 0;
    for (let k = i - r; k <= i + r; k++) {
      x += pts[k].x;
      y += pts[k].y;
    }
    return { x: x / (2 * r + 1), y: y / (2 * r + 1) };
  });
}

/** Çoklu çizgiyi yay uzunluğuna göre n noktaya böler (ilk ve son nokta korunur). */
function resample(pts: Vec[], n: number): Vec[] {
  const cum = [0];
  for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + len(sub(pts[i], pts[i - 1])));
  const total = cum[cum.length - 1];
  const out: Vec[] = [];
  let j = 0;
  for (let k = 0; k < n; k++) {
    const target = (total * k) / (n - 1);
    while (j < pts.length - 2 && cum[j + 1] < target) j++;
    const seg = cum[j + 1] - cum[j] || 1;
    const t = Math.min(1, Math.max(0, (target - cum[j]) / seg));
    out.push({ x: pts[j].x + (pts[j + 1].x - pts[j].x) * t, y: pts[j].y + (pts[j + 1].y - pts[j].y) * t });
  }
  return out;
}

/** Ucu, son birkaç noktanın yönünde maske bitene kadar uzatır. */
function extendEnd(img: Pixels, pts: Vec[], back: number, limit: number): Vec {
  const tip = pts[pts.length - 1];
  const from = pts[Math.max(0, pts.length - 1 - back)];
  const dir = norm(sub(tip, from));
  let p = tip;
  for (let step = 1; step <= limit; step++) {
    const q = { x: tip.x + dir.x * step, y: tip.y + dir.y * step };
    if (alphaAt(img, q.x, q.y) < ALPHA_ON) break;
    p = q;
  }
  return p;
}

export interface PathSuggestion {
  /** Kontrol noktaları (görsel pikseli), soldaki uçtan sağdakine. */
  points: Vec[];
  /** Kulbun orta bölgedeki tahmini genişliği (görsel pikseli). */
  width: number;
}

/**
 * Fonu temizlenmiş kulp görselinden orta çizgi önerisi. Görselde ürün yoksa
 * null döner.
 */
export function suggestPath(img: Pixels): PathSuggestion | null {
  const g = alphaGrid(img);
  const skel = thin(g);
  const seed = largestComponentSeed(skel, g.w, g.h);
  if (seed < 0) return null;
  // Ağaçta iki geçiş en uzun yolu verir; halka gibi döngülerde iyi bir yaklaşıklıktır.
  const a = geodesic(skel, g.w, g.h, seed).far;
  const { prev, far: b } = geodesic(skel, g.w, g.h, a);
  const cells: number[] = [];
  for (let i = b; i >= 0; i = prev[i]) cells.push(i);
  if (cells.length < 2) return null;

  const dt = distanceToEdge(g);
  const radii = cells.map((i) => dt[i]).sort((x, y) => x - y);
  // Orta bölgenin genişliği: tablar ve halkalar daha geniş, medyan kayışı verir.
  const half = radii[Math.floor(radii.length / 2)] * g.s;
  const width = Math.max(2, 2 * half);

  let pts = cells.map((i) => {
    const x = i % g.w;
    return { x: (x + 0.5) * g.s, y: ((i - x) / g.w + 0.5) * g.s };
  });
  // İskelet merdiven gibi kırıklı: kulp genişliğinin yarısı kadar pencereyle yumuşat.
  pts = smoothPolyline(pts, Math.max(2, Math.round(half / g.s)));
  // İnceltme uçları yarım genişlik kadar kısaltır; uçlar maske sınırına uzatılır.
  const back = Math.min(pts.length - 1, Math.max(3, Math.round((2 * half) / g.s)));
  const limit = Math.ceil(width * 2 + 4 * g.s);
  const endB = extendEnd(img, pts, back, limit);
  const endA = extendEnd(img, [...pts].reverse(), back, limit);
  pts = [endA, ...pts, endB];

  let total = 0;
  for (let i = 1; i < pts.length; i++) total += len(sub(pts[i], pts[i - 1]));
  const n = Math.min(14, Math.max(5, Math.round(total / (width * 2.5))));
  let points = resample(pts, n);
  if (points[0].x > points[points.length - 1].x) points = points.reverse();
  return { points, width };
}

// --------------------------------------------------------------------- eğri

/** Merkezcil Catmull-Rom: kontrol noktalarından geçen, sivri dönmeyen eğri. */
function catmullRom(p0: Vec, p1: Vec, p2: Vec, p3: Vec, t: number): Vec {
  const knot = (a: Vec, b: Vec) => Math.max(1e-4, Math.sqrt(len(sub(b, a))));
  const t1 = knot(p0, p1);
  const t2 = t1 + knot(p1, p2);
  const t3 = t2 + knot(p2, p3);
  const u = t1 + (t2 - t1) * t;
  const lerp = (a: Vec, b: Vec, ta: number, tb: number): Vec => {
    const k = (u - ta) / (tb - ta);
    return { x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k };
  };
  const a1 = lerp(p0, p1, 0, t1);
  const a2 = lerp(p1, p2, t1, t2);
  const a3 = lerp(p2, p3, t2, t3);
  const b1 = lerp(a1, a2, 0, t2);
  const b2 = lerp(a2, a3, t1, t3);
  return lerp(b1, b2, t1, t2);
}

export interface SampledPath {
  /** Yay uzunluğu boyunca `step` aralıklı noktalar. */
  p: Vec[];
  /** Birim teğetler (yumuşatılmış). */
  t: Vec[];
}

/** Kontrol noktalarından geçen eğriyi yay uzunluğuna göre eşit aralıkla örnekler. */
export function samplePath(ctrl: Vec[], step = 1, tangentRadius = 6): SampledPath {
  if (ctrl.length < 2) return { p: [...ctrl], t: ctrl.map(() => ({ x: 1, y: 0 })) };
  const ext = [
    { x: 2 * ctrl[0].x - ctrl[1].x, y: 2 * ctrl[0].y - ctrl[1].y },
    ...ctrl,
    { x: 2 * ctrl[ctrl.length - 1].x - ctrl[ctrl.length - 2].x, y: 2 * ctrl[ctrl.length - 1].y - ctrl[ctrl.length - 2].y },
  ];
  const dense: Vec[] = [];
  for (let i = 1; i < ext.length - 2; i++) {
    const segLen = len(sub(ext[i + 1], ext[i]));
    const k = Math.max(8, Math.ceil(segLen / Math.max(0.25, step / 2)));
    for (let j = 0; j < k; j++) dense.push(catmullRom(ext[i - 1], ext[i], ext[i + 1], ext[i + 2], j / k));
  }
  dense.push(ctrl[ctrl.length - 1]);
  let total = 0;
  for (let i = 1; i < dense.length; i++) total += len(sub(dense[i], dense[i - 1]));
  const n = Math.max(2, Math.round(total / step) + 1);
  const p = resample(dense, n);
  const t = p.map((_, i) => {
    const a = p[Math.max(0, i - tangentRadius)];
    const b = p[Math.min(p.length - 1, i + tangentRadius)];
    return norm(sub(b, a));
  });
  return { p, t };
}

// --------------------------------------------------------------------- şerit

export interface Strip {
  pixels: Pixels;
  /** Şerit üzerindeki iki uç (piksel): kulbun takıldığı yerler (tab varsa ortası). */
  ends: [Vec, Vec];
  /** Orta bölgedeki kulp genişliği (piksel). */
  width: number;
  /** Ortalanmış orta çizgi (görsel pikseli); editörde gösterilir. */
  path: Vec[];
  /** Şeritte kayışın kendisi (uç parçaları dışı): [başlangıç, bitiş) sütun. */
  body?: [number, number];
  /** Tabların (geniş uç parçası) şerit içindeki sınırı: [sol tab sonu, sağ tab başı]. */
  tabs?: [number, number];
}

/** Ön çarpımlı çift doğrusal örnekleme (saydam komşu kenarı karartmasın). */
function sampleInto(img: Pixels, x: number, y: number, out: Uint8ClampedArray, o: number, fade: number) {
  const { data, width, height } = img;
  const x0 = Math.floor(x);
  const y0 = Math.floor(y);
  const fx = x - x0;
  const fy = y - y0;
  let r = 0;
  let g = 0;
  let b = 0;
  let a = 0;
  for (let k = 0; k < 4; k++) {
    const xi = x0 + (k & 1);
    const yi = y0 + (k >> 1);
    if (xi < 0 || yi < 0 || xi >= width || yi >= height) continue;
    const wgt = (k & 1 ? fx : 1 - fx) * (k >> 1 ? fy : 1 - fy);
    const i = (yi * width + xi) * 4;
    const al = (data[i + 3] / 255) * wgt;
    r += data[i] * al;
    g += data[i + 1] * al;
    b += data[i + 2] * al;
    a += al;
  }
  if (a <= 1e-6) return;
  out[o] = r / a;
  out[o + 1] = g / a;
  out[o + 2] = b / a;
  out[o + 3] = a * 255 * fade;
}

/** Merkezden dışa, en çok `gap` piksellik saydam boşluğu atlayarak opak koşunun sınırı. */
function runExtent(img: Pixels, c: Vec, n: Vec, sign: 1 | -1, gap: number, limit: number): number {
  let last = 0;
  let miss = 0;
  for (let d = 1; d <= limit; d++) {
    if (alphaAt(img, c.x + n.x * d * sign, c.y + n.y * d * sign) >= ALPHA_ON) {
      last = d;
      miss = 0;
    } else if (++miss > gap) break;
  }
  return last;
}


interface Run {
  lo: number;
  hi: number;
  on: boolean;
}

/** Orta çizgiden iki yana sıkı koşu (2 piksellik boşluk atlanır). */
function tightRuns(img: Pixels, p: Vec[], nrm: Vec[], limit: number): Run[] {
  return p.map((c, i) => {
    if (alphaAt(img, c.x, c.y) < ALPHA_ON) return { lo: 0, hi: 0, on: false };
    return { lo: -runExtent(img, c, nrm[i], -1, 2, limit), hi: runExtent(img, c, nrm[i], 1, 2, limit), on: true };
  });
}

/**
 * Kayış genişliği yakın taraftan ölçülür: öbür kulp değiyorsa yalnızca bir
 * yanı uzar; kısa yan, kulbun kendi yarı genişliğidir.
 */
function nearHalves(runs: Run[]): number[] {
  return runs.map((r) => (r.on ? Math.min(-r.lo, r.hi) : -1));
}

/**
 * Kayışın kendi genişliği: yakın taraf genişliklerinin alt çeyreği. Tablar
 * ve iki kulbun yapıştığı bölgeler daha geniş ölçülür; kayışın tek başına
 * görünen kısmı en dar ölçülen yerlerdir.
 */
function strapWidth(halves: number[]): number {
  const v = halves.filter((h) => h >= 0).sort((a, b) => a - b);
  if (!v.length) return 2;
  return Math.max(2, 2 * v[Math.floor(v.length * 0.25)] + 1);
}

function normals(t: Vec[]): Vec[] {
  return t.map((v) => ({ x: -v.y, y: v.x }));
}

function tangents(p: Vec[], radius: number): Vec[] {
  return p.map((_, i) => norm(sub(p[Math.min(p.length - 1, i + radius)], p[Math.max(0, i - radius)])));
}

/**
 * Yolu kulbun ortasına oturtur. Yönetici noktaları kabaca koyar; yol kenara
 * kaymış ya da iki kulp arasındaki ince boşluğa düşmüş olabilir. Her adımda
 * opak koşunun ortası bulunur, kaymalar kulp genişliği kadar pencereyle
 * yumuşatılır (yol kıvrılmaz), birkaç turda yakınsar. Halka içi gibi büyük
 * deliklerde kayma komşulardan aradeğerlenir; yol deliğe çekilmez.
 */
function recenter(img: Pixels, ctrl: Vec[], limit: number): SampledPath {
  let { p, t } = samplePath(ctrl, 1, 16);
  for (let iter = 0; iter < 3; iter++) {
    const L = p.length;
    const nrm = normals(t);
    const runs = tightRuns(img, p, nrm, limit);
    const m = strapWidth(nearHalves(runs));
    const snap = Math.max(2, Math.round(m / 4));
    const off = new Float64Array(L).fill(NaN);
    const endSpan = L * 0.2;
    let prevOff = 0;
    for (let i = 0; i < L; i++) {
      const r = runs[i];
      if (r.on) {
        if (r.hi - r.lo + 1 <= 1.3 * m) off[i] = (r.lo + r.hi) / 2;
        else {
          // Kayıştan geniş: ya uçtaki tab (ortası alınır) ya da yapışık öbür kulp
          // (kenarlardan biri, yarım kayış içeri). Yolun zaten durduğu yere en
          // yakın aday seçilir (yönetici kulbun üstüne koydu); eşitlikte bir
          // önceki sütun belirler, yol kulplar arasında zıplamaz. Orta, yalnızca
          // uç bölgelerinde aday olur.
          const cands = [r.lo + (m - 1) / 2, r.hi - (m - 1) / 2];
          if (i < endSpan || i >= L - endSpan) cands.push((r.lo + r.hi) / 2);
          const score = (c: number) => Math.abs(c) + 0.5 * Math.abs(c - prevOff);
          off[i] = cands.reduce((a, b) => (score(b) < score(a) ? b : a));
        }
        prevOff = off[i];
        continue;
      }
      // Merkez saydam: yakında (ince dikiş/boşluk) opak varsa ona kay.
      for (let d = 1; d <= snap && Number.isNaN(off[i]); d++) {
        for (const sg of [1, -1]) {
          if (alphaAt(img, p[i].x + nrm[i].x * d * sg, p[i].y + nrm[i].y * d * sg) >= ALPHA_ON) {
            off[i] = d * sg;
            break;
          }
        }
      }
    }
    // Boşlukları komşulardan doldur.
    let last = -1;
    for (let i = 0; i <= L; i++) {
      if (i < L && Number.isNaN(off[i])) continue;
      const a = last >= 0 ? off[last] : i < L ? off[i] : 0;
      const b = i < L ? off[i] : a;
      for (let k = last + 1; k < i; k++) off[k] = last < 0 ? b : i >= L ? a : a + ((b - a) * (k - last)) / (i - last);
      last = i;
    }
    if (last < 0) break;
    // Yumuşat ve sınırla.
    const R = Math.max(2, Math.round(m));
    const smooth = new Float64Array(L);
    for (let i = 0; i < L; i++) {
      let sum = 0;
      let n = 0;
      for (let k = Math.max(0, i - R); k <= Math.min(L - 1, i + R); k++) {
        sum += off[k];
        n++;
      }
      smooth[i] = Math.max(-m / 2, Math.min(m / 2, sum / n));
    }
    const moved = p.map((q, i) => ({ x: q.x + nrm[i].x * smooth[i], y: q.y + nrm[i].y * smooth[i] }));
    let total = 0;
    for (let i = 1; i < moved.length; i++) total += len(sub(moved[i], moved[i - 1]));
    p = resample(moved, Math.max(2, Math.round(total) + 1));
    t = tangents(p, 16);
  }
  return { p, t };
}

/**
 * Kontrol noktalarından geçen eğri boyunca kulbu düz şeride açar. Şeridin
 * x ekseni kulbun boyu (1 piksel = eğri üzerinde 1 görsel pikseli), y ekseni
 * kalınlığıdır; orta çizgi yatay ortadadır. Yol önce kulbun ortasına
 * oturtulur (recenter).
 */
export function straighten(img: Pixels, ctrl: Vec[]): Strip {
  const limit = Math.ceil(Math.max(img.width, img.height) / 4);
  const { p, t } = recenter(img, ctrl, limit);
  const L = p.length;
  const nrm = normals(t);
  const tight = tightRuns(img, p, nrm, limit);
  const halves = nearHalves(tight);
  const m = strapWidth(halves);

  // Uç bölgeleri (tab, halka, perçinli kayış ucu): uçtan, kayıştan belirgin
  // geniş son sütuna kadar; üstüne halka ve perçinli kayış ucu için ~3 kayış
  // genişliği pay (bu parçalar dar ama içleri delikli, koşuyla alınamaz).
  const wide = (i: number) => halves[i] >= 0 && 2 * halves[i] + 1 > 1.4 * m;
  const reach = Math.floor(L * 0.45);
  let z0 = 0;
  for (let i = 0; i < reach; i++) if (wide(i)) z0 = i + 1;
  let z1 = L;
  for (let i = L - 1; i >= L - reach; i--) if (wide(i)) z1 = i;
  // Sert kesitle alınacak geniş kısım (tab) ile bükülerek alınacak pay (halka,
  // perçinli kayış ucu) ayrı tutulur.
  const w0 = z0;
  const w1 = z1;
  const pad = Math.round(3 * m);
  if (z0 > 0) z0 = Math.min(reach, z0 + pad);
  if (z1 < L) z1 = Math.max(L - reach, z1 - pad);
  const allEnd = z0 >= z1;
  const inEnd = (i: number) => allEnd || i < z0 || i >= z1;

  // Her sütunun alınacağı aralık. Uç bölgelerinde iç delikler (halka içi,
  // perçin) koşuyu böler; orada sabit genişlikte bant alınır, bant içindeki
  // saydamlık olduğu gibi kalır.
  const cap = 0.65 * m + 2;
  const endHalves: number[] = [];
  for (let i = 0; i < L; i++) if (inEnd(i) && halves[i] >= 0) endHalves.push(halves[i]);
  endHalves.sort((a, b) => a - b);
  const endHalf = Math.max(cap, (endHalves[Math.floor(endHalves.length * 0.9)] ?? 0) + 2);
  const lo = new Float64Array(L);
  const hi = new Float64Array(L);
  const on = new Uint8Array(L);
  // Halka ve perçinli kayış ucu tabdan dardır: bu payda bant daha ince tutulur,
  // yoksa yandaki öbür kulbun tabı da girer.
  const padHalf = Math.max(cap, endHalf * 0.55);
  for (let i = 0; i < L; i++) {
    if (inEnd(i)) {
      const band = allEnd || i < w0 || i >= w1 ? endHalf : padHalf;
      lo[i] = -band;
      hi[i] = band;
    } else if (!tight[i].on) {
      // Orta çizgi saydama düştü (perçin deliği, dikiş): kayış genişliğinde bant
      // alınır, kopukluk yerine oradaki ne varsa görünür.
      lo[i] = -m / 2;
      hi[i] = m / 2;
    } else {
      let a = tight[i].lo;
      let b = tight[i].hi;
      // Kayıştan belirgin genişse bir yana başka şey (değen kulp) eklenmiştir:
      // uzun yan, toplam genişlik kayış genişliği olacak şekilde kesilir.
      if (b - a + 1 > 1.3 * m) {
        if (-a <= b) b = Math.min(b, a + m - 1);
        else a = Math.max(a, b - m + 1);
      }
      lo[i] = Math.max(a, -cap);
      hi[i] = Math.min(b, cap);
    }
    on[i] = 1;
  }

  // Dalgayı al: orta bölgede her sütun kayışın ortası şeridin ortasına gelecek
  // kadar kaydırılır (hafif yumuşatılmış); uç bölgeleri komşu orta sütunun
  // kaymasını alır, böylece tab kayışla hizalı kalır.
  const shift = new Float64Array(L);
  const midIdx: number[] = [];
  for (let i = 0; i < L; i++) if (on[i] && !inEnd(i)) midIdx.push(i);
  if (midIdx.length) {
    const raw = new Float64Array(L).fill(NaN);
    for (const i of midIdx) raw[i] = -(lo[i] + hi[i]) / 2;
    for (let i = 0; i < L; i++) {
      let sum = 0;
      let n = 0;
      for (let k = Math.max(0, i - 3); k <= Math.min(L - 1, i + 3); k++)
        if (!Number.isNaN(raw[k])) {
          sum += raw[k];
          n++;
        }
      shift[i] = n ? sum / n : NaN;
    }
    // Boşlukları (uç bölgeleri, kopuk sütunlar) en yakın bilinen kaymayla doldur.
    let prev = NaN;
    for (let i = 0; i < L; i++) if (Number.isNaN(shift[i])) shift[i] = prev; else prev = shift[i];
    prev = NaN;
    for (let i = L - 1; i >= 0; i--) if (Number.isNaN(shift[i])) shift[i] = prev; else prev = shift[i];
    for (let i = 0; i < L; i++) if (Number.isNaN(shift[i])) shift[i] = 0;
  }

  let H = 1;
  for (let i = 0; i < L; i++) if (on[i]) H = Math.max(H, -(lo[i] + shift[i]), hi[i] + shift[i]);
  H = Math.ceil(H) + 2;
  const W = L;
  const rows = 2 * H + 1;
  const out = new Uint8ClampedArray(W * rows * 4);

  // Uç parçaları (tab, halka) fotoğrafta zaten düz duran sert parçalardır;
  // eğri boyunca bükülürse iç tarafta katlanır. O yüzden uç bölgesi, uçtan
  // bölge sınırına giden kirişe hizalı tek bir katı dönüşümle alınır.
  // Sınırda bükülen kayışla buluşsun diye kiriş boyu bölge boyuna oranlanır.
  type Rigid = { o: Vec; d: Vec; n: Vec; k: number };
  const rigidEnd = (tip: number, edge: number): Rigid | null => {
    const span = Math.abs(edge - tip);
    if (allEnd || span < 2) return null;
    const chord = sub(p[edge], p[tip]);
    const c = len(chord);
    if (c < 1) return null;
    const dir = { x: chord.x / c, y: chord.y / c };
    // Kirişin dik yönü, eğrinin normaliyle aynı tarafa bakmalı.
    const sgn = edge > tip ? 1 : -1;
    let n = { x: -dir.y * sgn, y: dir.x * sgn };
    if (n.x * nrm[edge].x + n.y * nrm[edge].y < 0) n = { x: -n.x, y: -n.y };
    return { o: p[tip], d: dir, n, k: c / span };
  };
  // Her uçta iki katı parça: tab (uçtan w0'a) ve halka/kayış ucu (w0'dan z0'a).
  // Fotoğrafta aralarında açı olabilir (tab halkada döner); her biri kendi
  // kirişine hizalanır.
  const pieces: { from: number; to: number; tip: number; rig: Rigid }[] = [];
  const addPiece = (tip: number, edge: number) => {
    const rig = rigidEnd(tip, edge);
    if (rig) pieces.push({ from: Math.min(tip, edge), to: Math.max(tip, edge), tip, rig });
  };
  if (!allEnd) {
    if (w0 > 0) addPiece(0, Math.min(L - 1, w0));
    if (z0 > w0) addPiece(w0, Math.min(L - 1, z0));
    if (w1 < L) addPiece(L - 1, Math.max(0, w1 - 1));
    if (z1 < w1) addPiece(w1 - 1, Math.max(0, z1 - 1));
  }

  for (let i = 0; i < L; i++) {
    if (!on[i]) continue;
    const piece = pieces.find((q) => i >= q.from && i <= q.to);
    const rig = piece?.rig;
    const along = piece ? Math.abs(i - piece.tip) : 0;
    for (let r = 0; r < rows; r++) {
      const w = r - H - shift[i];
      // Aralığın 1 piksel dışına kadar yumuşak geçiş.
      const fade = Math.min(1, Math.max(0, Math.min(w - (lo[i] - 1), hi[i] + 1 - w)));
      if (fade <= 0) continue;
      const o = (r * W + i) * 4;
      if (rig) {
        const u = along * rig.k;
        sampleInto(img, rig.o.x + rig.d.x * u + rig.n.x * w, rig.o.y + rig.d.y * u + rig.n.y * w, out, o, fade);
      } else {
        sampleInto(img, p[i].x + nrm[i].x * w, p[i].y + nrm[i].y * w, out, o, fade);
      }
    }
  }

  // Boş baş/son sütunları at (uç uzatması fazla gitmiş olabilir).
  const colOn = (x: number) => {
    for (let r = 0; r < rows; r++) if (out[(r * W + x) * 4 + 3] >= 24) return true;
    return false;
  };
  let x0 = 0;
  let x1 = W - 1;
  while (x0 < x1 && !colOn(x0)) x0++;
  while (x1 > x0 && !colOn(x1)) x1--;
  const cw = x1 - x0 + 1;
  const cropped = new Uint8ClampedArray(cw * rows * 4);
  for (let r = 0; r < rows; r++) cropped.set(out.subarray((r * W + x0) * 4, (r * W + x1 + 1) * 4), r * cw * 4);

  // Takılma noktası: tab varsa tabın ortası (dikiş/perçin yeri), yoksa uç.
  // Motor uçtan ötesini kemerin teğeti boyunca uzatır; böylece tabın kalan
  // yarısı gövdenin üstüne sarkar.
  const clampX = (x: number) => Math.min(cw - 1, Math.max(0, x));
  const endX0 = !allEnd && w0 > 0 ? clampX(w0 / 2 - x0) : 0;
  const endX1 = !allEnd && w1 < L ? clampX((w1 + L - 1) / 2 - x0) : cw - 1;
  return {
    pixels: { data: cropped, width: cw, height: rows },
    ends: [
      { x: endX0, y: H },
      { x: endX1, y: H },
    ],
    width: m,
    path: p,
    body: allEnd ? undefined : [clampX(z0 - x0), Math.min(cw, Math.max(0, z1 - x0))],
    tabs: allEnd ? undefined : [Math.max(0, Math.min(cw, w0 - x0)), Math.max(0, Math.min(cw, w1 - x0))],
  };
}

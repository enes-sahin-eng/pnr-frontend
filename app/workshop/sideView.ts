/*
 * Yandan takılış. Kulp çantanın yan yüzüne bağlanınca yassı kısmı yana bakar:
 * önden yalnız kalınlığı, ince bir çizgi görünür. Yuvarlak gövde (boncuk,
 * zincir, fitilli deri) her yönden aynıdır, eni değişmez.
 *
 * `side` tarifi uçtan tepeye yazılır; sayı, katman boyunun yüzdesidir:
 *   D yassı (deri, kumaş)  H halka/köprü  K kanca  T yuvarlak
 *   "K12 H16 D" = %12'ye kadar kanca, %16'ya kadar köprü, gerisi yassı kayış
 */

import { archBetween, centerline, resample, smooth, tangents } from "./edgeBend.ts";

type Pt = [number, number];
type Kind = "D" | "H" | "K" | "T";
interface Zone {
  kind: Kind;
  to: number;
}

export function parseSide(side: string): Zone[] {
  return side.split(" ").map((z) => ({ kind: z[0] as Kind, to: z.length > 1 ? Number(z.slice(1)) : Infinity }));
}

export interface SideInput {
  side: string;
  strap: boolean;
  /** Katmanın pikselleri ve boyutu. */
  layer: Uint8ClampedArray;
  yarn: Uint8ClampedArray;
  W: number;
  H: number;
  scale: number;
  /** Ağız genişliği (sahne pikseli). */
  span: number;
  /** Çantanın dış kenarı: verilen yükseklikte x. */
  edge: (y: number, left: boolean) => number;
  /** Ağzın iki ucu. */
  corner: [Pt, Pt];
}

export interface SideOut {
  x: number;
  y: number;
  w: number;
  h: number;
  layer: Uint8ClampedArray<ArrayBuffer>;
  yarn: Uint8ClampedArray<ArrayBuffer>;
  /** Çantanın kulbu tutan ilmeği (yalnız halkalı ve kancalı uçta). */
  loops: { top: Pt; bottom: Pt; width: number }[];
  tips: [Pt, Pt];
}

const lerp = (a: number, b: number, f: number) => a + (b - a) * f;
const clamp = (v: number) => Math.max(0, Math.min(1, v));

/** Bölgedeki metalin (ya da ahşabın) orta tonu. */
function toneOf(d: Uint8ClampedArray, yarn: Uint8ClampedArray, W: number, y0: number, y1: number): number[] {
  const px: number[][] = [];
  for (let y = Math.max(0, Math.floor(y0)); y < y1; y++)
    for (let x = 0; x < W; x++) {
      const o = (y * W + x) * 4;
      if (d[o + 3] > 230 && yarn[o + 3] < 30) px.push([d[o], d[o + 1], d[o + 2], d[o] + d[o + 1] + d[o + 2]]);
    }
  if (px.length < 20) return [196, 160, 96];
  px.sort((a, b) => a[3] - b[3]);
  const mid = px.slice(Math.floor(px.length * 0.4), Math.floor(px.length * 0.65));
  return [0, 1, 2].map((k) => mid.reduce((s, p) => s + p[k], 0) / mid.length);
}

export function sideView(i: SideInput): SideOut | null {
  const { layer: L, W, H, span } = i;
  const c = centerline(L, W, H);
  if (!c) return null;
  const n = c.pts.length;
  const zones = parseSide(i.side);
  let bottom = 0;
  for (let o = 3; o < L.length; o += 4) if (L[o] > 127) bottom = Math.floor(o / 4 / W);
  const first = zones[0].kind;
  const sewn = first === "D" || first === "T";

  // Uç, ağızdan ne kadar aşağıda başlar; kancalıda önce çantanın kendi halkası gelir.
  const ringLen = first === "K" ? 0.05 * span : 0;
  const lead = ringLen * 0.72;
  const dropFor = (q: number) =>
    sewn ? Math.min(0.17 * span, ((Math.min(zones[0].to, 22) / 100) * H * q)) : 0.03 * span;

  // Çantanın yan kenarı boyunca inen parça (ağızdan aşağı)
  const lift = 0.004 * span;
  const wall = (left: boolean, drop: number): Pt[] => {
    const s = left ? -1 : 1;
    const y = i.corner[left ? 0 : 1][1] + 0.008 * span;
    const pts: Pt[] = [];
    for (let k = 0; k <= 12; k++) pts.push([i.edge(y + (drop * k) / 12, left) + s * lift, y + (drop * k) / 12]);
    return pts;
  };

  let q = i.scale;
  let path: Pt[] = [];
  let drop = 0;
  for (let round = 0; round < 4; round++) {
    drop = dropFor(q);
    const a = wall(true, drop), b = wall(false, drop);
    const w = b[0][0] - a[0][0];
    const used = drop - lead;
    let arch: Pt[];
    if (i.strap) {
      // Askı fotoğraftaki kıvrımını korur, orantılı büyür.
      const cut = Math.max(0, Math.round((used / q / c.len) * (n - 1)));
      const mid = c.pts.slice(cut, n - cut);
      const [p, r] = [mid[0], mid[mid.length - 1]];
      q = w / (r[0] - p[0]);
      const turn = (b[0][1] - a[0][1]) / w - (r[1] - p[1]) / (r[0] - p[0]);
      arch = mid.map((m): Pt => [a[0][0] + (m[0] - p[0]) * q, a[0][1] + (m[1] - p[1]) * q + (m[0] - p[0]) * q * turn]);
    } else {
      q = Math.max(i.scale, (1.3 * w + 2 * used) / c.len);
      arch = archBetween(a[0], b[0], Math.max(1.05 * w, c.len * q - 2 * used));
    }
    path = [...a.slice(1).reverse(), ...arch, ...b.slice(1)];
  }
  const M = 640;
  const line = resample(path, M);
  const T = smooth(line.pts, 5);
  const step = line.len / (M - 1);
  const tt = tangents(T);
  const src = resample(c.pts, M).pts;
  const tk = tangents(src);

  // Kaynakta kulbun her noktadaki ortası ve yarı eni
  const alpha = (x: number, y: number) => {
    const X = Math.round(x), Y = Math.round(y);
    return X < 0 || Y < 0 || X >= W || Y >= H ? 0 : L[(Y * W + X) * 4 + 3];
  };
  const reach = 0.13 * W;
  const mid = new Float32Array(M), half = new Float32Array(M), wire = new Float32Array(M);
  for (let k = 0; k < M; k++) {
    let lo = Infinity, hi = -Infinity, run = 0;
    for (let v = -reach; v <= reach; v += 0.5)
      if (alpha(src[k][0] - tk[k][1] * v, src[k][1] + tk[k][0] * v) > 127) {
        if (v < lo) lo = v;
        hi = v;
      }
    if (hi < lo) continue;
    for (let v = lo; v <= hi && alpha(src[k][0] - tk[k][1] * v, src[k][1] + tk[k][0] * v) > 127; v += 0.5) run += 0.5;
    mid[k] = (lo + hi) / 2;
    half[k] = (hi - lo) / 2;
    wire[k] = run;
  }

  const zoneAt = (k: number) => {
    const h = ((bottom - src[k][1]) / H) * 100;
    return zones.findIndex((z) => h <= z.to);
  };
  const kinds = Array.from({ length: M }, (_, k) => zones[Math.max(0, zoneAt(k))].kind);
  // Yassı parçanın kalınlığı: çanta ağzı 30 cm sayılırsa kat kat dikilmiş kulp 4-5 mm, askı 3 mm.
  const flat = (i.strap ? 0.0055 : 0.0078) * span;
  const tones = zones.map((z, k) => (z.kind === "H" || z.kind === "K" ? toneOf(L, i.yarn, W, bottom - (z.to / 100) * H, bottom - ((k ? zones[k - 1].to : 0) / 100) * H + 1) : null));
  const ringTone = tones.find(Boolean) ?? toneOf(L, i.yarn, W, bottom - 0.08 * H, bottom + 1);
  // halkanın teli: bölgenin orta kısmındaki en ince kesit
  const wires = zones.map((z, j) => {
    if (z.kind !== "H") return 0;
    const v = Array.from(wire).filter((_, k) => zoneAt(k) === j && wire[k] > 0).sort((a, b) => a - b);
    return v.length ? v[Math.floor(v.length * 0.3)] : 6;
  });
  const wireHalf = (z: number) => Math.max(0.0035 * span, Math.min(0.012 * span, (wires[z] * q) / 2));

  /** Yandan kanca: altta ince çene, ortada gövde, üstte küçük halka. */
  const hook = (k: number, z: number) => {
    const from = z ? zones[z - 1].to : 0;
    const f = clamp((((bottom - src[k][1]) / H) * 100 - from) / (zones[z].to - from));
    const stops: Pt[] = [[0, 0.0035], [0.1, 0.0052], [0.5, 0.0056], [0.58, 0.0085], [0.72, 0.0085], [0.78, 0.004], [1, 0.004]];
    const j = Math.max(1, stops.findIndex((p) => f <= p[0]));
    const [a, b] = [stops[j - 1], stops[j]];
    return lerp(a[1], b[1], clamp((f - a[0]) / (b[0] - a[0]))) * span;
  };
  /** k noktasındaki yarı en (sahne pikseli). */
  const wide = new Float32Array(M);
  for (let k = 0; k < M; k++) {
    const z = Math.max(0, zoneAt(k));
    const kind = kinds[k];
    wide[k] = kind === "D" ? flat * (z === 0 ? 1.25 : 1) : kind === "H" ? wireHalf(z) : kind === "K" ? hook(k, z) : (half[k] + Math.abs(mid[k]) + 1.5) * q;
  }
  const perIndex = c.len / M;
  const run = (percent: number) => Math.max(2, Math.round(((percent / 100) * H) / perIndex));
  const soft = new Float32Array(wide);
  /** İncelen bölgede 0 (yassı uç) → 1 (tam gövde); başka yerde -1. */
  const taper = new Float32Array(M).fill(-1);
  for (let k = 1; k < M; k++) {
    const pair = [kinds[k - 1], kinds[k]];
    if (pair[0] === pair[1] || !pair.includes("T")) continue;
    const up = pair[1] === "T" ? 1 : -1;
    const base = up > 0 ? k - 1 : k;
    const inside = (at: number) => at >= 0 && at < M && kinds[at] === "T";
    if (pair.includes("D")) {
      // Yuvarlak gövde yassı uca birden değil, incelerek geçer.
      const R = run(20);
      const full = inside(base + up * R) ? wide[base + up * R] : wide[base + up];
      for (let j = 1; j <= R && inside(base + up * j); j++) {
        const f = j / R;
        soft[base + up * j] = lerp(wide[base], full, f * f * (3 - 2 * f));
        taper[base + up * j] = f;
      }
    } else {
      // Halkanın gövdeye değen omuzları yandan görünmez: en, hemen üstteki gövdeyi aşmaz.
      let body = 0;
      for (let j = run(4); j <= run(9); j++) if (inside(base + up * j)) body = Math.max(body, wide[base + up * j]);
      const R = run(3.5);
      for (let j = 1; body && j < R && inside(base + up * j); j++) {
        // gövdenin ucu yuvarlak kapanır
        const f = 1 - j / R;
        const cap = wide[base] + Math.max(0, body - wide[base]) * Math.sqrt(1 - f * f);
        soft[base + up * j] = Math.min(wide[base + up * j], cap);
      }
    }
  }
  // Yassı parçanın rengi: enine kesitin orta tonu (perçin ve dikiş sayılmaz)
  const skin = kinds.map((kind, k): number[] | null => {
    if (kind !== "D" || !half[k]) return null;
    const px: number[][] = [];
    for (let v = -0.85; v <= 0.86; v += 0.1) {
      const f = mid[k] + v * half[k];
      const X = Math.round(src[k][0] - tk[k][1] * f), Y = Math.round(src[k][1] + tk[k][0] * f);
      const o = (Y * W + X) * 4;
      if (X >= 0 && Y >= 0 && X < W && Y < H && L[o + 3] > 200) px.push([L[o], L[o + 1], L[o + 2], L[o] + L[o + 1] + L[o + 2]]);
    }
    px.sort((a, b) => a[3] - b[3]);
    return px.length ? px[px.length >> 1] : null;
  });
  const skinAt = (k: number): number[] | null => {
    const sum = [0, 0, 0];
    let n = 0;
    for (let j = Math.max(0, k - 3); j <= Math.min(M - 1, k + 3); j++) {
      const p = skin[j];
      if (!p) continue;
      for (let q = 0; q < 3; q++) sum[q] += p[q];
      n++;
    }
    return n ? sum.map((v) => v / n) : null;
  };
  const skins = kinds.map((kind, k) => (kind === "D" ? skinAt(k) : null));

  let widest = 0;
  for (const v of soft) widest = Math.max(widest, v);
  const pad = widest + 3;
  const xs = T.map((p) => p[0]), ys = T.map((p) => p[1]);
  const x0 = Math.floor(Math.min(...xs) - pad), y0 = Math.floor(Math.min(...ys) - pad);
  const w = Math.ceil(Math.max(...xs) + pad) - x0, h = Math.ceil(Math.max(...ys) + pad) - y0;
  const best = new Float32Array(w * h).fill(pad * pad);
  const near = new Int16Array(w * h).fill(-1);
  T.forEach((p, k) => {
    const ax = Math.max(0, Math.floor(p[0] - x0 - pad)), bx = Math.min(w - 1, Math.ceil(p[0] - x0 + pad));
    const ay = Math.max(0, Math.floor(p[1] - y0 - pad)), by = Math.min(h - 1, Math.ceil(p[1] - y0 + pad));
    for (let y = ay; y <= by; y++)
      for (let x = ax; x <= bx; x++) {
        const d = (x + x0 - p[0]) ** 2 + (y + y0 - p[1]) ** 2;
        if (d < best[y * w + x]) {
          best[y * w + x] = d;
          near[y * w + x] = k;
        }
      }
  });

  const layer = new Uint8ClampedArray(w * h * 4), yarn = new Uint8ClampedArray(w * h * 4);
  const pick = (d: Uint8ClampedArray, sx: number, sy: number): [number, number, number, number] => {
    if (sx < 0 || sy < 0 || sx >= W - 1 || sy >= H - 1) return [0, 0, 0, 0];
    const ix = Math.floor(sx), iy = Math.floor(sy), fx = sx - ix, fy = sy - iy;
    let r = 0, g = 0, b = 0, a = 0;
    for (let k = 0; k < 4; k++) {
      const s = ((iy + (k >> 1)) * W + ix + (k & 1)) * 4;
      const wa = (k & 1 ? fx : 1 - fx) * (k >> 1 ? fy : 1 - fy) * d[s + 3];
      r += d[s] * wa;
      g += d[s + 1] * wa;
      b += d[s + 2] * wa;
      a += wa;
    }
    return a < 0.5 ? [0, 0, 0, 0] : [r / a, g / a, b / a, a];
  };
  /** Pikseli öncekinin üstüne koyar. */
  const over = (o: number, rgb: number[], a: number) => {
    const b = layer[o + 3] / 255, t = a / 255;
    const all = t + b * (1 - t);
    if (all <= 0) return;
    for (let k = 0; k < 3; k++) layer[o + k] = (rgb[k] * t + layer[o + k] * b * (1 - t)) / all;
    layer[o + 3] = all * 255;
  };
  /** Yuvarlak telin enine ışığı. */
  const rod = (u: number) => 1.12 - 0.62 * u * u + (u < -0.1 && u > -0.55 ? 0.32 : 0);

  const total = line.len;
  for (let o = 0; o < w * h; o++) {
    const k = near[o];
    if (k < 0) continue;
    const vx = (o % w) + x0 - T[k][0], vy = Math.floor(o / w) + y0 - T[k][1];
    const along = vx * tt[k][0] + vy * tt[k][1];
    const v = -vx * tt[k][1] + vy * tt[k][0];
    const t = k * step + along;
    if ((k === 0 && along < -0.5) || (k === M - 1 && along > 0.5)) continue;
    const fromEnd = Math.min(t, total - t);
    // çantanın kendi halkası, yandan: ince tel
    if (ringLen && fromEnd < ringLen) {
      const hw = 0.0045 * span;
      const cover = clamp(hw - Math.abs(v) + 0.5);
      if (cover > 0) over(o * 4, ringTone.map((x) => x * rod(v / hw)), 255 * cover);
    }
    if (fromEnd < lead) continue;
    const g = ((t - lead) / (total - 2 * lead)) * (M - 1);
    const s = Math.max(0, Math.min(M - 1, Math.round(g)));
    const rest = ((g - s) * c.len) / (M - 1);
    const hw = soft[s];
    const u = v / Math.max(0.5, hw);
    if (Math.abs(v) > hw + 0.5) continue;
    const kind = kinds[s];
    const cover = clamp(hw - Math.abs(v) + 0.5);
    if (kind === "H" || kind === "K") {
      const tone = tones[Math.max(0, zoneAt(s))] ?? ringTone;
      over(o * 4, tone.map((x) => x * rod(u)), 255 * cover);
      continue;
    }
    if (kind === "D") {
      const tone = skins[s];
      if (tone) over(o * 4, tone.map((x) => x * (0.96 - 0.3 * u * u)), 255 * cover);
      continue;
    }
    const f = taper[s];
    const off = f < 0 ? v / q : mid[s] * (1 - f) + u * (half[s] + Math.abs(mid[s]) * f);
    const sx = src[s][0] + tk[s][0] * rest - tk[s][1] * off, sy = src[s][1] + tk[s][1] * rest + tk[s][0] * off;
    const p = pick(L, sx, sy);
    if (!p[3]) continue;
    const y = pick(i.yarn, sx, sy);
    over(o * 4, p, p[3] * cover);
    if (y[3]) yarn.set([255, 255, 255, y[3] * cover], o * 4);
  }

  const loops: SideOut["loops"] = [];
  if (!sewn)
    for (const left of [true, false]) {
      const e = wall(left, drop);
      loops.push({ top: e[Math.round(12 * 0.15)], bottom: [e[12][0], e[12][1] + 0.012 * span], width: 0.021 * span });
    }
  const tip = (left: boolean): Pt => {
    const e = wall(left, drop)[0];
    return [e[0] + (left ? -1 : 1) * 0.004 * span, e[1] + 0.01 * span];
  };
  return { x: x0, y: y0, w, h, layer, yarn, loops, tips: [tip(true), tip(false)] };
}

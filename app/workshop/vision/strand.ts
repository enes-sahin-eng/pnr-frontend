import type { Vec } from "../engine/types.ts";
import type { Pixels } from "./alpha.ts";
import type { Strip } from "./strap.ts";
import { capLength, drawCap, metalColor, type CapStyle, type RGB } from "./caps.ts";

/*
 * Hat boyunca çizilen aksesuarlar (deri kulp, kolon askı, zincir, inci askı,
 * ip kulp, fermuar) için düz şeridi TEMİZ bir şeride çevirir.
 *
 * Ürün fotoğrafından düzleştirilen şerit (strap.ts → straighten) fotoğrafın
 * bütün kusurlarını taşır: iki kulp üst üste binmişse uçta iki tab, kayışta
 * değen öbür kulbun kenarı, kıvrımdan kalan dalga. Burada şeridin yalnızca
 * iki bilgisi kullanılır, gerisi yeniden kurulur:
 *
 *  1. Kayış birimi: kayışın en temiz bölümünden alınır.
 *     - Tekrarlı kayış (zincir halkası, inci, örgü): öz ilişkiyle dönem
 *       bulunur, tek dönem olduğu gibi döşenir.
 *     - Düz kayış (deri, kumaş): her satırın ortalama rengi (kesit profili:
 *       rengi ve fotoğraftaki ışığı taşır) + temiz bölümün ince dokusu
 *       aynalanarak döşenir. Dalga, kıvrım izi ve değen kulp böylece kaybolur.
 *  2. Uç parçaları (tab, halka, kanca): iki uçtan hangisi daha düzgünse
 *     (orta çizgiye göre simetri, tek parça) o alınır; öbür uç bozuksa onun
 *     aynası konur (kulplar simetriktir). Uçtan kopuk parçacıklar atılır.
 *
 * Şeridin boyu korunur: atölye ölçeği (lengthCm ↔ piksel) değişmez.
 * Saf hesap: tarayıcıdan bağımsız, Node testinde çalışır.
 */

const ON = 128;

export type StrandMode = "continuous" | "periodic";

export interface CleanStrip extends Strip {
  mode: StrandMode;
  /** Tekrarlı kayışta bir birimin boyu (piksel). */
  period?: number;
  /** Bozuk bulunup öbür ucun aynasıyla değiştirilen uç. */
  mirrored?: "left" | "right";
  /** Uçlar fotoğraftan değil, takılma biçimine göre çizildi. */
  synthesized?: boolean;
  /** Tanı: uç puanları ve kayışın temiz sütun oranı. */
  quality?: { left: number; right: number; body: number };
}

interface Img {
  w: number;
  h: number;
  d: Uint8ClampedArray;
}

const img = (p: Pixels): Img => ({ w: p.width, h: p.height, d: p.data });
const A = (m: Img, x: number, y: number) => m.d[(y * m.w + x) * 4 + 3];

/** Sütunda orta satırı içeren opak koşu (yoksa null). */
function runAt(m: Img, x: number, cy: number, reach: number): [number, number] | null {
  let y = cy;
  if (A(m, x, y) < ON) {
    // Orta satır saydamsa (perçin deliği) birkaç piksel yakında ara.
    let found = -1;
    for (let k = 1; k <= 3 && found < 0; k++) {
      if (cy - k >= 0 && A(m, x, cy - k) >= ON) found = cy - k;
      else if (cy + k < m.h && A(m, x, cy + k) >= ON) found = cy + k;
    }
    if (found < 0) return null;
    y = found;
  }
  let a = y;
  let b = y;
  while (a > 0 && y - a < reach && A(m, x, a - 1) >= ON) a--;
  while (b < m.h - 1 && b - y < reach && A(m, x, b + 1) >= ON) b++;
  return [a, b];
}

/** Sütunda koşu dışında başka opak piksel var mı (değen öbür kulp)? */
function strayIn(m: Img, x: number, run: [number, number], band: number): number {
  let n = 0;
  const y0 = Math.max(0, run[0] - band);
  const y1 = Math.min(m.h - 1, run[1] + band);
  for (let y = y0; y <= y1; y++) if ((y < run[0] - 1 || y > run[1] + 1) && A(m, x, y) >= ON) n++;
  return n;
}

/** Kayış bölgesinde temiz sütunlar: genişlik ve merkez beklenen, yanında başka şey yok. */
function cleanColumns(m: Img, b0: number, b1: number, cy: number, width: number): Uint8Array {
  const ok = new Uint8Array(m.w);
  for (let x = b0; x < b1; x++) {
    const r = runAt(m, x, cy, Math.ceil(width * 1.5));
    if (!r) continue;
    const w = r[1] - r[0] + 1;
    const c = (r[0] + r[1]) / 2;
    if (Math.abs(w - width) > 0.18 * width + 1) continue;
    if (Math.abs(c - cy) > 0.15 * width + 1) continue;
    if (strayIn(m, x, r, Math.ceil(width * 0.6)) > 0) continue;
    ok[x] = 1;
  }
  return ok;
}

/** Temiz sütunların en uzun ardışık bölümü. */
function longestRun(ok: Uint8Array, b0: number, b1: number): [number, number] {
  let best: [number, number] = [b0, b0];
  let start = -1;
  for (let x = b0; x <= b1; x++) {
    if (x < b1 && ok[x]) {
      if (start < 0) start = x;
    } else if (start >= 0) {
      if (x - start > best[1] - best[0]) best = [start, x];
      start = -1;
    }
  }
  return best;
}

/** Sütunun kayış bandındaki ortalama parlaklığı (dönem aramak için imza). */
function signature(m: Img, x0: number, x1: number, cy: number, half: number): Float64Array {
  const s = new Float64Array(x1 - x0);
  for (let x = x0; x < x1; x++) {
    let sum = 0;
    let n = 0;
    for (let y = Math.max(0, cy - half); y <= Math.min(m.h - 1, cy + half); y++) {
      const o = (y * m.w + x) * 4;
      const a = m.d[o + 3] / 255;
      sum += a * (0.3 * m.d[o] + 0.59 * m.d[o + 1] + 0.11 * m.d[o + 2]) + (1 - a) * 128;
      n++;
    }
    s[x - x0] = n ? sum / n : 0;
  }
  return s;
}

/**
 * Tekrar dönemi: normalize öz ilişkinin ilk belirgin tepesi. Zincir ve
 * incide güçlü (≥ 0,55), düz deride zayıftır.
 */
export function findPeriod(sig: Float64Array, minLag: number, maxLag: number): { lag: number; score: number } | null {
  const n = sig.length;
  if (n < 3 * minLag) return null;
  let mean = 0;
  for (const v of sig) mean += v;
  mean /= n;
  let varSum = 0;
  for (const v of sig) varSum += (v - mean) ** 2;
  // Neredeyse düz sinyal (tek renk deri): dönem yok.
  if (varSum / n < 4) return null;
  const top = Math.min(maxLag, Math.floor(n / 3));
  const r = new Float64Array(top + 2);
  for (let lag = 1; lag <= top + 1; lag++) {
    let s = 0;
    let a2 = 0;
    let b2 = 0;
    for (let i = 0; i + lag < n; i++) {
      const a = sig[i] - mean;
      const b = sig[i + lag] - mean;
      s += a * b;
      a2 += a * a;
      b2 += b * b;
    }
    r[lag] = s / Math.sqrt(a2 * b2 || 1);
  }
  let best: { lag: number; score: number } | null = null;
  for (let lag = Math.max(2, minLag); lag <= top; lag++) {
    if (r[lag] >= r[lag - 1] && r[lag] >= r[lag + 1] && (!best || r[lag] > best.score + 0.05)) {
      best = { lag, score: r[lag] };
      if (r[lag] > 0.7) break;
    }
  }
  return best && best.score >= 0.55 ? best : null;
}

/** Uç parçasının orta satıra göre simetrisi (alfa IoU) ve tek parça oluşu. */
function capScore(m: Img, x0: number, x1: number, cy: number): number {
  let inter = 0;
  let uni = 0;
  for (let x = x0; x < x1; x++) {
    for (let y = 0; y < m.h; y++) {
      const yy = 2 * cy - y;
      const a = A(m, x, y) >= ON;
      const b = yy >= 0 && yy < m.h && A(m, x, yy) >= ON;
      if (a && b) inter++;
      if (a || b) uni++;
    }
  }
  return uni ? inter / uni : 0;
}

/** Kayışa bağlı (orta satırdan ulaşılan) piksellerin dışını saydam yapar. */
function keepConnected(m: Img, x0: number, x1: number, seed: Vec): void {
  const w = x1 - x0;
  if (w <= 0) return;
  const seen = new Uint8Array(w * m.h);
  const stack: number[] = [];
  const push = (x: number, y: number) => {
    if (x < x0 || x >= x1 || y < 0 || y >= m.h) return;
    const k = y * w + (x - x0);
    if (seen[k] || A(m, x, y) < 24) return;
    seen[k] = 1;
    stack.push(x, y);
  };
  // Tohum: sınır sütununda orta satıra en yakın opak piksel.
  for (let dy = 0; dy < m.h; dy++) {
    for (const y of [seed.y - dy, seed.y + dy]) if (y >= 0 && y < m.h && A(m, seed.x, y) >= 24) push(seed.x, y);
    if (stack.length) break;
  }
  while (stack.length) {
    const y = stack.pop()!;
    const x = stack.pop()!;
    push(x + 1, y);
    push(x - 1, y);
    push(x, y + 1);
    push(x, y - 1);
  }
  for (let y = 0; y < m.h; y++)
    for (let x = x0; x < x1; x++) if (!seen[y * w + (x - x0)]) m.d[(y * m.w + x) * 4 + 3] = 0;
}

/** m'den [x0, x1) sütunlarını out'a dx'ten itibaren kopyalar (flip: yatay ayna). */
function blit(src: Img, x0: number, x1: number, out: Img, dx: number, flip = false) {
  const n = x1 - x0;
  for (let i = 0; i < n; i++) {
    const sx = flip ? x1 - 1 - i : x0 + i;
    const tx = dx + i;
    if (tx < 0 || tx >= out.w) continue;
    for (let y = 0; y < out.h; y++) {
      const so = (y * src.w + sx) * 4;
      const to = (y * out.w + tx) * 4;
      out.d[to] = src.d[so];
      out.d[to + 1] = src.d[so + 1];
      out.d[to + 2] = src.d[so + 2];
      out.d[to + 3] = src.d[so + 3];
    }
  }
}

/** Düz kayış: satır profili + aynalanan ince doku ile [0, len) boyunca birim üretir. */
interface Fill {
  /** u: kayış boyunca piksel, y: satır → RGBA. */
  at: (u: number, y: number) => [number, number, number, number];
  /** Satır profili (ön çarpımsız RGBA, satır başına 4). */
  prof: Float64Array;
}

function continuousFill(m: Img, c0: number, c1: number, cy: number, width: number): Fill {
  const n = Math.max(1, c1 - c0);
  // Satır profili: ön çarpımlı ortalama.
  const prof = new Float64Array(m.h * 4);
  for (let y = 0; y < m.h; y++) {
    let r = 0, g = 0, b = 0, a = 0;
    for (let x = c0; x < c1; x++) {
      const o = (y * m.w + x) * 4;
      const al = m.d[o + 3];
      r += m.d[o] * al;
      g += m.d[o + 1] * al;
      b += m.d[o + 2] * al;
      a += al;
    }
    const k = y * 4;
    prof[k + 3] = a / n;
    if (a > 0) {
      prof[k] = r / a;
      prof[k + 1] = g / a;
      prof[k + 2] = b / a;
    }
  }
  // Kenar yumuşak olsun, sert basamak kalmasın: alfayı orta satıra göre simetrik yap.
  for (let d = 0; cy - d >= 0 && cy + d < m.h; d++) {
    const a = (prof[(cy - d) * 4 + 3] + prof[(cy + d) * 4 + 3]) / 2;
    prof[(cy - d) * 4 + 3] = a;
    prof[(cy + d) * 4 + 3] = a;
  }
  const inner = Math.max(1, Math.floor(width / 2) - 2);
  // İnce doku = piksel − yerel ortalama (satır boyunca ±r). Profile yalnız bu
  // eklenir: fotoğraftaki geniş ışık lekeleri ve renk kaymaları döşemede
  // tekrar eden dalgalar yapmaz, yalnız gren ve dikiş kalır.
  const r = Math.max(2, Math.round(width / 3));
  const local = new Float32Array(m.h * n * 3);
  for (let y = 0; y < m.h; y++) {
    const pre = new Float64Array((n + 1) * 3);
    for (let i = 0; i < n; i++) {
      const o = (y * m.w + c0 + i) * 4;
      for (let c = 0; c < 3; c++) pre[(i + 1) * 3 + c] = pre[i * 3 + c] + m.d[o + c];
    }
    for (let i = 0; i < n; i++) {
      const a = Math.max(0, i - r);
      const b = Math.min(n, i + r + 1);
      for (let c = 0; c < 3; c++) local[(y * n + i) * 3 + c] = (pre[b * 3 + c] - pre[a * 3 + c]) / (b - a);
    }
  }
  const at = (u: number, y: number): [number, number, number, number] => {
    const k = y * 4;
    const a = prof[k + 3];
    if (a < 2) return [0, 0, 0, 0];
    // Ayna döşeme: dikiş izi olmadan sonsuz uzar.
    const p = u % (2 * n);
    const i = p < n ? p : 2 * n - 1 - p;
    const o = (y * m.w + c0 + i) * 4;
    const l = (y * n + i) * 3;
    let r = prof[k];
    let g = prof[k + 1];
    let b = prof[k + 2];
    if (Math.abs(y - cy) <= inner && m.d[o + 3] >= 250) {
      // İnce doku (gren, dikiş) profile eklenir, yarı şiddette.
      // Parlama, perçin, değen parça gibi aykırı pikseller dokuya girmez.
      const dr = m.d[o] - local[l];
      const dg = m.d[o + 1] - local[l + 1];
      const db = m.d[o + 2] - local[l + 2];
      if (Math.abs(0.3 * dr + 0.59 * dg + 0.11 * db) < 28) {
        const c = (v: number) => Math.max(-5, Math.min(5, 0.5 * v));
        r += c(dr);
        g += c(dg);
        b += c(db);
      }
    }
    return [r, g, b, a];
  };
  return { at, prof };
}

/**
 * Şeridi temizler. Kayış bölgesi bilinmiyorsa ya da temiz bölüm çok kısaysa
 * şerit olduğu gibi döner (mode: continuous, değişiklik yok).
 */
export interface CleanOptions {
  /** Bozuk ucu öbür ucun aynasıyla değiştir (kulp, askı). Fermuarda kapalı: çekecek tek uçtadır. */
  mirror?: boolean;
  /** Fotoğraftaki uç kullanılamazsa çizilecek uç (takılma biçiminden: capStyleFor). */
  capStyle?: CapStyle;
  /** Çizilen uçların metal rengi (fotoğrafın tamamından: photoMetal). */
  metal?: RGB | null;
}

/** Fotoğraftaki metal parçaların rengi (kanca, halka, kovan); yoksa null. */
export function photoMetal(p: { data: Uint8ClampedArray; width: number; height: number }): RGB | null {
  const idx: number[] = [];
  const step = Math.max(1, Math.floor(Math.sqrt((p.width * p.height) / 120000)));
  for (let y = 0; y < p.height; y += step) for (let x = 0; x < p.width; x += step) idx.push((y * p.width + x) * 4);
  return metalColor(p.data, idx, 0.03);
}

/** Takılma biçimine göre çizilecek uç. */
export function capStyleFor(mount: string): CapStyle {
  if (mount === "HOOK") return "hook";
  if (mount === "RING" || mount === "LOOP_THROUGH") return "ring";
  if (mount === "FRAME") return "plain";
  return "tab";
}

export function cleanStrip(strip: Strip, { mirror = true, capStyle = "tab", metal: photoMetalRgb = null }: CleanOptions = {}): CleanStrip {
  const src = img(strip.pixels);
  const cy = Math.round(strip.ends[0].y);
  const width = Math.max(2, strip.width);
  const body = strip.body;
  if (!body || body[1] - body[0] < 2 * width) return { ...strip, mode: "continuous" };
  const [b0, b1] = body;

  const ok = cleanColumns(src, b0, b1, cy, width);
  let [c0, c1] = longestRun(ok, b0, b1);
  if (c1 - c0 < Math.max(6, width * 0.6)) {
    // Temiz bölüm yok: kayışın ortası (en az bozuk olması beklenen yer).
    const mid = (b0 + b1) >> 1;
    c0 = Math.max(b0, mid - width);
    c1 = Math.min(b1, mid + width);
  }

  // Dönem: zincir halkası, inci, örgü.
  const sig = signature(src, c0, c1, cy, Math.max(1, Math.floor(width / 3)));
  const per = findPeriod(sig, Math.max(3, Math.round(width * 0.35)), Math.round(width * 4));

  // Uç parçaları: tab + kayışa doğru kısa bir pay (halka, perçinli kayış ucu).
  // Paydaki bant kayış kalınlığıyla sınırlanır: yandaki kulbun parçası girmez.
  const W0 = src.w;
  const ext = Math.round(0.8 * width);
  const tabs = strip.tabs;
  const capEndL = tabs && tabs[0] > 2 ? Math.min(b0, tabs[0] + ext) : b0;
  const capStartR = tabs && tabs[1] < W0 - 2 ? Math.max(b1, tabs[1] - ext) : b1;
  const work: Img = { w: W0, h: src.h, d: new Uint8ClampedArray(src.d) };
  // Bant tab sınırında geniş başlar, kayışa doğru daralır: tabın kenarı
  // dikey bir kesikle bitmez.
  const narrow = 0.62 * width;
  const wideHalf = src.h;
  const clipBand = (x0: number, x1: number, fromTab: number) => {
    const span = Math.max(1, x1 - x0);
    for (let x = x0; x < x1; x++) {
      const t = Math.min(1, Math.abs(x - fromTab) / (span * 0.6));
      const half = wideHalf + (narrow - wideHalf) * Math.sqrt(t);
      for (let y = 0; y < work.h; y++) {
        const f = Math.max(0, Math.min(1, half + 1 - Math.abs(y - cy)));
        if (f < 1) work.d[(y * W0 + x) * 4 + 3] *= f;
      }
    }
  };
  if (tabs) {
    clipBand(tabs[0], capEndL, tabs[0]);
    clipBand(capStartR, tabs[1], tabs[1] - 1);
  }
  keepConnected(work, 0, capEndL, { x: Math.max(0, capEndL - 1), y: cy });
  keepConnected(work, capStartR, W0, { x: capStartR, y: cy });

  // Uç ne kadar güvenilir: tek, simetrik ve yanında başka parça yok.
  // Kancalı/halkalı üründe uçta metal olmalı: yoksa uç bir katlanma yeridir.
  const needMetal = capStyle === "hook" || capStyle === "ring";
  const metalOk = (x0: number, x1: number) => !needMetal || metalColor(work.d, capPixels(work, x0, x1), 0.12) !== null;
  const qL = metalOk(0, capEndL) ? capQuality(work, 0, tabs ? tabs[0] : capEndL, cy, width) : 0;
  const qR = metalOk(capStartR, W0) ? capQuality(work, tabs ? tabs[1] : capStartR, W0, cy, width) : 0;
  // Kayış ne kadar güvenilir: orta çizgi bir kulptan öbürüne atladıysa
  // temiz sütun azdır; o zaman şeridin boyu da yanlıştır.
  let okCount = 0;
  for (let x = b0; x < b1; x++) okCount += ok[x];
  const bodyRatio = okCount / Math.max(1, b1 - b0);
  const bodyOk = bodyRatio >= 0.35;
  const quality = { left: qL, right: qR, body: bodyRatio };
  const capsOk = Math.max(qL, qR) >= CAP_OK;

  const fill = continuousFill(src, c0, c1, cy, width);
  if (!bodyOk || !capsOk) {
    const metal = photoMetalRgb ?? metalColor(src.d, capPixels(src, 0, capEndL).concat(capPixels(src, capStartR, W0)), 0.05) ?? GOLD;
    return synthesize(strip, fill, per ? { from: c0, lag: per.lag } : null, src, width, cy, {
      style: capStyle,
      metal,
      // Boy da güvenilmez: kayış kalınlığının ~40 katı (55 cm kulp, 1,3 cm kalınlık).
      length: bodyOk ? W0 : Math.round(width * LENGTH_RATIO),
    }, quality);
  }

  let left: { from: number; to: number; flip: boolean } = { from: 0, to: capEndL, flip: false };
  let right: { from: number; to: number; flip: boolean } = { from: capStartR, to: W0, flip: false };
  let mirrored: CleanStrip["mirrored"];
  let endL = strip.ends[0].x;
  let endR = strip.ends[1].x;
  const capL = capEndL;
  const capR = W0 - capStartR;
  const better = (a: number, b: number) => a - b > 0.12 || (a >= CAP_OK && b < CAP_OK);
  if (mirror && capL > 2 && capR > 2 && better(qR, qL)) {
    left = { from: capStartR, to: W0, flip: true };
    mirrored = "left";
    endL = capR - 1 - (strip.ends[1].x - capStartR);
  } else if (mirror && capL > 2 && capR > 2 && better(qL, qR)) {
    right = { from: 0, to: capEndL, flip: true };
    mirrored = "right";
  }
  const lenL = left.to - left.from;
  const lenR = right.to - right.from;
  const W = src.w;
  const midLen = W - lenL - lenR;
  if (midLen < width) return { ...strip, mode: "continuous" };
  if (mirrored === "right") endR = W - lenR + (lenR - 1 - strip.ends[0].x);
  else endR = W - lenR + (strip.ends[1].x - capStartR);

  const out: Img = { w: W, h: src.h, d: new Uint8ClampedArray(W * src.h * 4) };
  blit(work, left.from, left.to, out, 0, left.flip);
  blit(work, right.from, right.to, out, W - lenR, right.flip);
  fillBody(out, lenL, midLen, src, fill, per ? { from: c0, lag: per.lag } : null, cy);

  // Uç–kayış birleşimi: uç parçasının son sütunları kayışa yumuşakça geçer.
  const blend = Math.min(6, Math.floor(midLen / 4));
  const mix = (capX: number, bodyX: number, t: number) => {
    for (let y = 0; y < out.h; y++) {
      const a = (y * W + capX) * 4;
      const b = (y * W + bodyX) * 4;
      for (let c = 0; c < 4; c++) out.d[a + c] = out.d[a + c] * (1 - t) + out.d[b + c] * t;
    }
  };
  for (let k = 1; k <= blend; k++) {
    const t = 1 - k / (blend + 1);
    if (lenL - k >= 0) mix(lenL - k, lenL, t * 0.5);
    if (W - lenR + k - 1 < W) mix(W - lenR + k - 1, W - lenR - 1, t * 0.5);
  }

  return {
    pixels: { data: out.d, width: W, height: out.h },
    ends: [
      { x: Math.max(0, Math.min(W - 1, endL)), y: strip.ends[0].y },
      { x: Math.max(0, Math.min(W - 1, endR)), y: strip.ends[1].y },
    ],
    width,
    path: strip.path,
    body: [lenL, W - lenR],
    mode: per ? "periodic" : "continuous",
    period: per?.lag,
    mirrored,
    quality,
  };
}

const GOLD: RGB = [196, 160, 92];
/** Uç fotoğrafı bu puanın altındaysa kullanılmaz, çizilir. */
const CAP_OK = 0.4;
/** Boy bilinmediğinde kulp boyu / kalınlık oranı. */
const LENGTH_RATIO = 40;

function capPixels(m: Img, x0: number, x1: number): number[] {
  const out: number[] = [];
  for (let y = 0; y < m.h; y++) for (let x = x0; x < x1; x++) out.push((y * m.w + x) * 4);
  return out;
}

/**
 * Uç güvenilirliği: orta çizgiye göre simetri × (1 − yayılma). Yayılma:
 * opak piksellerin kayıştan çok uzakta (değen öbür kulp, yığılmış kancalar)
 * olanlarının oranı.
 */
function capQuality(m: Img, x0: number, x1: number, cy: number, width: number): number {
  if (x1 - x0 < 3) return 0;
  let far = 0;
  let all = 0;
  for (let x = x0; x < x1; x++)
    for (let y = 0; y < m.h; y++)
      if (A(m, x, y) >= ON) {
        all++;
        if (Math.abs(y - cy) > 1.6 * width) far++;
      }
  if (!all) return 0;
  return capScore(m, x0, x1, cy) * (1 - far / all);
}

/** Kayış bölgesini doldurur. Tekrarlıda birim döşenir, kenar (alfa) profilden gelir. */
function fillBody(out: Img, x0: number, len: number, src: Img, fill: Fill, per: { from: number; lag: number } | null, cy: number) {
  for (let i = 0; i < len; i++) {
    const tx = x0 + i;
    if (tx < 0 || tx >= out.w) continue;
    for (let y = 0; y < out.h; y++) {
      let px: [number, number, number, number];
      if (per) {
        const sx = per.from + (i % per.lag);
        const pa = fill.prof[y * 4 + 3];
        // Birimin kendi kenarı (örgü dişi) dönemden döneme farklıdır:
        // tırtıklı görünmesin diye örtü (alfa) profilden alınır. Renk
        // birimden; kenarda birim saydamsa orta çizgiye doğru ilk dolu piksel.
        let yy = y;
        const step = y < cy ? 1 : -1;
        while (yy !== cy && src.d[(yy * src.w + sx) * 4 + 3] < 128) yy += step;
        const so = (yy * src.w + sx) * 4;
        px = src.d[so + 3] >= 128
          ? [src.d[so], src.d[so + 1], src.d[so + 2], pa]
          : [fill.prof[y * 4], fill.prof[y * 4 + 1], fill.prof[y * 4 + 2], pa];
      } else {
        px = fill.at(i, y);
      }
      const to = (y * out.w + tx) * 4;
      out.d[to] = px[0];
      out.d[to + 1] = px[1];
      out.d[to + 2] = px[2];
      out.d[to + 3] = px[3];
    }
  }
}

/**
 * Fotoğrafın ucu ya da boyu kullanılamıyorsa: temiz kayış birimi döşenir,
 * iki uç takılma biçimine göre çizilir (caps.ts).
 */
function synthesize(
  strip: Strip,
  fill: Fill,
  per: { from: number; lag: number } | null,
  src: Img,
  width: number,
  cy: number,
  opt: { style: CapStyle; metal: RGB; length: number },
  quality: CleanStrip["quality"],
): CleanStrip {
  const { len, attach } = capLength(opt.style, width);
  const W = Math.max(opt.length, 2 * len + 2 * width);
  const out: Img = { w: W, h: src.h, d: new Uint8ClampedArray(W * src.h * 4) };
  // Kayış uçların altına kadar uzanır: kovanın, tabın içine girer.
  const inset = opt.style === "hook" ? Math.round(2.9 * width) : opt.style === "plain" ? 0 : Math.round(0.6 * width);
  fillBody(out, inset, W - 2 * inset, src, fill, per, cy);
  const leather = profColor(fill.prof, cy);
  const spec = { style: opt.style, width, cy, leather, metal: opt.metal };
  drawCap(out, 0, 1, spec);
  drawCap(out, W - 1, -1, spec);
  return {
    pixels: { data: out.d, width: W, height: out.h },
    ends: [
      { x: attach, y: strip.ends[0].y },
      { x: W - 1 - attach, y: strip.ends[1].y },
    ],
    width,
    path: strip.path,
    body: [len, W - len],
    mode: per ? "periodic" : "continuous",
    period: per?.lag,
    synthesized: true,
    quality,
  };
}

/** Kayışın orta satırlarının rengi (tab, halka dönüşü için). */
function profColor(prof: Float64Array, cy: number): RGB {
  const k = cy * 4;
  return [prof[k], prof[k + 1], prof[k + 2]];
}

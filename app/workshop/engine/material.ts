import type { Box, YarnType } from "./types.ts";

/*
 * Gövde malzemesi (çanta ipi) için saf piksel matematiği.
 *
 * İp ürünlerinin fotoğrafı yumak ya da renk kartelasıdır; gövdeye yapıştırılacak
 * bir geometrisi yoktur. Bunun yerine gövde, o iple örülmüş gibi yeniden boyanır:
 *  1. Gövdenin ışığı (aydınlık/gölge) korunur: parlaklığın büyük ölçekli hali
 *     ipin rengine çarpan olarak uygulanır (parlaklığı koruyan boyama).
 *  2. Üstüne ip türüne uygun yordamsal bir doku basılır: kağıt ip/rafya için
 *     tığ işi sıraları, makrome için düğüm ağı, kadife/kuzu/kürk için yumuşak
 *     tüylü yüzey, metalik için parıltı.
 *  3. Kenarlar hafifçe koyulaşır (hacim) ve ilmeklerin arasında tırtıklanır.
 *
 * Tarayıcıdan bağımsızdır; Node'un test koşucusunda da çalışır.
 */

export interface RGB {
  r: number;
  g: number;
  b: number;
}

/** ImageData benzeri RGBA piksel dizisi (vision/alpha.ts Pixels ile uyumlu). */
export interface PixelsLike {
  data: Uint8ClampedArray;
  width: number;
  height: number;
}

// --- Renk yardımcıları ------------------------------------------------------------

/** "#rgb" ya da "#rrggbb" → RGB; geçersizse null. */
export function parseHex(hex: string): RGB | null {
  const m = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(hex.trim());
  if (!m) return null;
  let s = m[1];
  if (s.length === 3) s = s[0] + s[0] + s[1] + s[1] + s[2] + s[2];
  const n = parseInt(s, 16);
  return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
}

export function toHex({ r, g, b }: RGB): string {
  const h = (v: number) => Math.round(Math.min(255, Math.max(0, v))).toString(16).padStart(2, "0");
  return `#${h(r)}${h(g)}${h(b)}`;
}

/** Algısal parlaklık (0-1). */
export const luma = (r: number, g: number, b: number) => (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;

const srgbToLinear = (v: number) => {
  const c = v / 255;
  return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
};

/** sRGB → CIE Lab (D65). Renk kümeleme ve "aynı renk mi" kararı için. */
export function toLab(r: number, g: number, b: number): [number, number, number] {
  const R = srgbToLinear(r);
  const G = srgbToLinear(g);
  const B = srgbToLinear(b);
  const x = (0.4124 * R + 0.3576 * G + 0.1805 * B) / 0.95047;
  const y = 0.2126 * R + 0.7152 * G + 0.0722 * B;
  const z = (0.0193 * R + 0.1192 * G + 0.9505 * B) / 1.08883;
  const f = (t: number) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);
  const fx = f(x);
  const fy = f(y);
  const fz = f(z);
  return [116 * fy - 16, 500 * (fx - fy), 200 * (fy - fz)];
}

/** İki renk arasındaki Lab uzaklığı (ΔE76). */
export function deltaE(a: RGB, b: RGB): number {
  const [l1, a1, b1] = toLab(a.r, a.g, a.b);
  const [l2, a2, b2] = toLab(b.r, b.g, b.b);
  return Math.hypot(l1 - l2, a1 - a2, b1 - b2);
}

/**
 * Rengi gölgelendirir: s < 1 koyulaştırır (çarpma), s > 1 aydınlatır (beyaza
 * doğru, doymadan). s = 1 rengi değiştirmez. Parlaklığı koruyan boyamanın çekirdeği.
 */
export function shadeColor(c: RGB, s: number): RGB {
  if (s <= 1) {
    const k = Math.max(0, s);
    return { r: c.r * k, g: c.g * k, b: c.b * k };
  }
  const t = (1 - 1 / s) * 0.85;
  return { r: c.r + (255 - c.r) * t, g: c.g + (255 - c.g) * t, b: c.b + (255 - c.b) * t };
}

// --- Fotoğraftan baskın renkler (k-ortalamalar) ---------------------------------------

export interface DominantColor {
  hex: string;
  /** Ürün piksellerindeki payı (0-1). */
  share: number;
}

/** Tekrarlanabilir sözde rastgele sayı üreteci (mulberry32). */
function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Kenar şeridindeki piksellerden fon rengi (medyan) ve fonun düzgünlüğü. */
function borderBackground(px: PixelsLike): { color: RGB; uniform: boolean } | null {
  const { data, width, height } = px;
  const band = Math.max(1, Math.round(Math.min(width, height) * 0.04));
  const rs: number[] = [];
  const gs: number[] = [];
  const bs: number[] = [];
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (x >= band && x < width - band && y >= band && y < height - band) continue;
      const i = (y * width + x) * 4;
      if (data[i + 3] < 128) continue;
      rs.push(data[i]);
      gs.push(data[i + 1]);
      bs.push(data[i + 2]);
    }
  }
  if (rs.length < 8) return null;
  const med = (a: number[]) => a.sort((p, q) => p - q)[a.length >> 1];
  const color = { r: med([...rs]), g: med([...gs]), b: med([...bs]) };
  // Kenar piksellerinin çoğu medyana yakınsa fon düzdür (stüdyo fonu, beyaz kağıt).
  let close = 0;
  for (let i = 0; i < rs.length; i++) {
    if (Math.abs(rs[i] - color.r) + Math.abs(gs[i] - color.g) + Math.abs(bs[i] - color.b) < 45) close++;
  }
  return { color, uniform: close / rs.length > 0.6 };
}

/**
 * Kümeleme özelliği: renklilik (r/(r+g+b), g/(r+g+b)) ve düşük ağırlıklı
 * parlaklık. Çok koyu piksellerde oranlar gürültülü olduğundan nötre çekilir.
 */
function chromaFeature(r: number, g: number, b: number): [number, number, number] {
  const sum = r + g + b + 1;
  const l = luma(r, g, b);
  const k = smooth(0.004, 0.05, l);
  const cr = 1 / 3 + (r / sum - 1 / 3) * k;
  const cg = 1 / 3 + (g / sum - 1 / 3) * k;
  return [cr * 600, cg * 600, l * 64];
}

/**
 * Ürün fotoğrafındaki baskın renkler. Saydam pikseller, beyaza yakın pikseller
 * ve (kenarlardan ölçülen) düz fon atlanır; kalan pikseller k-ortalamalarla
 * kümelenir. Kümeleme renklilik (r, g oranları) üzerindedir, parlaklığın
 * ağırlığı düşüktür: gölge rengi çarparak koyulaştırır, oranları değiştirmez;
 * böylece yumağın gölgeli ve ışıklı yüzleri aynı renk sayılır (siyah ile beyaz
 * ip yine ayrılır). Birbirine çok yakın kümeler birleşir,
 * çok küçük kümeler atılır. Paya göre büyükten küçüğe sıralı döner.
 */
export function dominantColors(px: PixelsLike, k = 6, seed = 7): DominantColor[] {
  const { data, width, height } = px;
  const bg = borderBackground(px);
  const step = Math.max(1, Math.floor(Math.sqrt((width * height) / 40000)));
  const gw = Math.ceil(width / step);
  const gh = Math.ceil(height / step);
  // Fon: kenardan başlayıp fon rengine (renklilik aynı, parlaklık biraz düşük
  // olabilir: fondaki gölge) benzeyen komşulara yayılan bölge. Yumağın içindeki
  // açık renkli lekeler kenara bağlı olmadığı için fon sayılmaz.
  const isBg = new Uint8Array(gw * gh);
  if (bg?.uniform) {
    const bf = chromaFeature(bg.color.r, bg.color.g, bg.color.b);
    const bgL = luma(bg.color.r, bg.color.g, bg.color.b);
    const like = (gi: number) => {
      const x = (gi % gw) * step;
      const y = Math.floor(gi / gw) * step;
      const i = (y * width + x) * 4;
      if (data[i + 3] < 128) return true;
      const f = chromaFeature(data[i], data[i + 1], data[i + 2]);
      const l = luma(data[i], data[i + 1], data[i + 2]);
      return Math.hypot(f[0] - bf[0], f[1] - bf[1]) < 9 && l > bgL - 0.2 && l < bgL + 0.12;
    };
    const stack: number[] = [];
    for (let gx = 0; gx < gw; gx++) stack.push(gx, (gh - 1) * gw + gx);
    for (let gy = 0; gy < gh; gy++) stack.push(gy * gw, gy * gw + gw - 1);
    while (stack.length) {
      const gi = stack.pop()!;
      if (isBg[gi] || !like(gi)) continue;
      isBg[gi] = 1;
      const gx = gi % gw;
      if (gx > 0) stack.push(gi - 1);
      if (gx < gw - 1) stack.push(gi + 1);
      if (gi >= gw) stack.push(gi - gw);
      if (gi < (gh - 1) * gw) stack.push(gi + gw);
    }
  }
  // Kenar bandı ≈ 2 piksel (ızgara adımına göre).
  const band = Math.max(1, Math.round(2 / step));
  const nearBg = (gx: number, gy: number) => {
    for (let dy = -band; dy <= band; dy++) {
      for (let dx = -band; dx <= band; dx++) {
        const x = gx + dx;
        const y = gy + dy;
        if (x >= 0 && y >= 0 && x < gw && y < gh && isBg[y * gw + x]) return true;
      }
    }
    return false;
  };
  const pts: number[] = [];
  const rgbs: number[] = [];
  for (let gy = 0; gy < gh; gy++) {
    for (let gx = 0; gx < gw; gx++) {
      const gi = gy * gw + gx;
      if (isBg[gi]) continue;
      // Fona değen kenar pikselleri ürünle fonun karışımıdır (yarı açık ton): atla.
      if (nearBg(gx, gy)) continue;
      const i = (gy * step * width + gx * step) * 4;
      if (data[i + 3] < 128) continue;
      const r = data[i];
      const g = data[i + 1];
      const b = data[i + 2];
      const mx = Math.max(r, g, b);
      const mn = Math.min(r, g, b);
      if (mn > 232 && mx - mn < 20) continue; // beyaza yakın (ışık patlaması, kağıt)
      if (bg?.uniform && Math.abs(r - bg.color.r) + Math.abs(g - bg.color.g) + Math.abs(b - bg.color.b) < 30) continue;
      pts.push(...chromaFeature(r, g, b));
      rgbs.push(r, g, b);
    }
  }
  const n = pts.length / 3;
  if (n < 10) return [];
  const kk = Math.max(1, Math.min(k, n));
  const rand = rng(seed);

  // k-means++ başlangıcı.
  const cents: number[] = [];
  const first = Math.floor(rand() * n);
  cents.push(pts[first * 3], pts[first * 3 + 1], pts[first * 3 + 2]);
  const d2 = new Float64Array(n).fill(Infinity);
  for (let c = 1; c < kk; c++) {
    const last = (c - 1) * 3;
    let sum = 0;
    for (let i = 0; i < n; i++) {
      const d = (pts[i * 3] - cents[last]) ** 2 + (pts[i * 3 + 1] - cents[last + 1]) ** 2 + (pts[i * 3 + 2] - cents[last + 2]) ** 2;
      if (d < d2[i]) d2[i] = d;
      sum += d2[i];
    }
    let pick = rand() * sum;
    let idx = n - 1;
    for (let i = 0; i < n; i++) {
      pick -= d2[i];
      if (pick <= 0) {
        idx = i;
        break;
      }
    }
    cents.push(pts[idx * 3], pts[idx * 3 + 1], pts[idx * 3 + 2]);
  }

  const assign = new Int32Array(n);
  for (let iter = 0; iter < 20; iter++) {
    let changed = 0;
    for (let i = 0; i < n; i++) {
      let best = 0;
      let bestD = Infinity;
      for (let c = 0; c < kk; c++) {
        const d = (pts[i * 3] - cents[c * 3]) ** 2 + (pts[i * 3 + 1] - cents[c * 3 + 1]) ** 2 + (pts[i * 3 + 2] - cents[c * 3 + 2]) ** 2;
        if (d < bestD) {
          bestD = d;
          best = c;
        }
      }
      if (assign[i] !== best || iter === 0) changed++;
      assign[i] = best;
    }
    const sums = new Float64Array(kk * 4);
    for (let i = 0; i < n; i++) {
      const c = assign[i];
      sums[c * 4] += pts[i * 3];
      sums[c * 4 + 1] += pts[i * 3 + 1];
      sums[c * 4 + 2] += pts[i * 3 + 2];
      sums[c * 4 + 3]++;
    }
    for (let c = 0; c < kk; c++) {
      const m = sums[c * 4 + 3];
      if (!m) continue;
      cents[c * 3] = sums[c * 4] / m;
      cents[c * 3 + 1] = sums[c * 4 + 1] / m;
      cents[c * 3 + 2] = sums[c * 4 + 2] / m;
    }
    if (!changed) break;
  }

  // Kümenin temsilci rengi: gölgedeki pikseller rengi koyu gösterir; kümenin
  // daha aydınlık yarısının ortalaması ipin gerçek rengine daha yakındır.
  type Cluster = { rgb: RGB; count: number };
  let clusters: Cluster[] = [];
  for (let c = 0; c < kk; c++) {
    const members: number[] = [];
    for (let i = 0; i < n; i++) if (assign[i] === c) members.push(i);
    if (!members.length) continue;
    const lumas = members.map((i) => luma(rgbs[i * 3], rgbs[i * 3 + 1], rgbs[i * 3 + 2])).sort((a, b) => a - b);
    const cut = lumas[Math.floor(lumas.length * 0.35)];
    let r = 0;
    let g = 0;
    let b = 0;
    let m = 0;
    for (const i of members) {
      if (luma(rgbs[i * 3], rgbs[i * 3 + 1], rgbs[i * 3 + 2]) < cut) continue;
      r += rgbs[i * 3];
      g += rgbs[i * 3 + 1];
      b += rgbs[i * 3 + 2];
      m++;
    }
    if (!m) continue;
    clusters.push({ rgb: { r: r / m, g: g / m, b: b / m }, count: members.length });
  }

  // Yakın kümeleri birleştir (aynı ipin tonları).
  clusters.sort((a, b) => b.count - a.count);
  const merged: Cluster[] = [];
  for (const c of clusters) {
    const f = chromaFeature(c.rgb.r, c.rgb.g, c.rgb.b);
    const twin = merged.find((m) => {
      const g = chromaFeature(m.rgb.r, m.rgb.g, m.rgb.b);
      return Math.hypot(f[0] - g[0], f[1] - g[1], f[2] - g[2]) < 20 || deltaE(m.rgb, c.rgb) < 10;
    });
    if (!twin) {
      merged.push({ ...c, rgb: { ...c.rgb } });
      continue;
    }
    const t = c.count / (twin.count + c.count);
    twin.rgb = {
      r: twin.rgb.r + (c.rgb.r - twin.rgb.r) * t,
      g: twin.rgb.g + (c.rgb.g - twin.rgb.g) * t,
      b: twin.rgb.b + (c.rgb.b - twin.rgb.b) * t,
    };
    twin.count += c.count;
  }
  clusters = merged.filter((c) => c.count / n >= 0.03).sort((a, b) => b.count - a.count);
  return clusters.map((c) => ({ hex: toHex(c.rgb), share: c.count / n }));
}

// --- Yordamsal ip dokusu ------------------------------------------------------------

const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
const smooth = (a: number, b: number, v: number) => {
  const t = clamp01((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};

/** Tamsayı ızgara noktasından [0,1) sözde rastgele değer. */
function hash2(x: number, y: number, seed: number): number {
  let h = Math.imul(x | 0, 0x27d4eb2d) ^ Math.imul(y | 0, 0x165667b1) ^ Math.imul(seed | 0, 0x9e3779b1);
  h = Math.imul(h ^ (h >>> 15), 0x85ebca6b);
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

/** Yumuşak değer gürültüsü (0-1). */
function noise(x: number, y: number, seed: number): number {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = x - ix;
  const fy = y - iy;
  const ux = fx * fx * (3 - 2 * fx);
  const uy = fy * fy * (3 - 2 * fy);
  const a = hash2(ix, iy, seed);
  const b = hash2(ix + 1, iy, seed);
  const c = hash2(ix, iy + 1, seed);
  const d = hash2(ix + 1, iy + 1, seed);
  return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy;
}

const fbm = (x: number, y: number, seed: number) =>
  noise(x, y, seed) * 0.55 + noise(x * 2.03, y * 2.03, seed + 1) * 0.3 + noise(x * 4.1, y * 4.1, seed + 2) * 0.15;

/** Bir ilmekteki ip parçası: hücre biriminde iki uç ve yarı kalınlık (hücre eni cinsinden). */
interface Strand {
  ax: number;
  ay: number;
  bx: number;
  by: number;
  w: number;
  /** Yükseklik çarpanı (alttaki ip parçaları daha basık). */
  z?: number;
}

type StitchKind = "crochet" | "knit" | "knot" | "fur";

interface YarnSpec {
  stitch: StitchKind;
  /** İlmek hücresi: en ve boy (cm). Makromede düğüm aralığı. */
  cell: [number, number];
  /** Kalınlık çarpanı (ilmek parçalarının yarı kalınlığına). */
  thick: number;
  /** Bükümlü ipin çizgileri: adım (cm) ve derinlik (0-1). */
  twist: [number, number];
  /** İnce lif çizgileri (rafya): derinlik. */
  fibre: number;
  /** Parlaklık: ilmek sırtındaki ışık (0-1). */
  gloss: number;
  /** Tüylülük: ince gürültü ve kontrast yumuşatma (0-1). */
  fuzz: number;
  /** Metalik parıltı noktalarının yoğunluğu (0-1). */
  sparkle: number;
  /** İlmek araları ne kadar koyu (0: siyah, 1: hiç). */
  gap: number;
}

/** İp türlerine göre doku ayarları. Ölçüler gerçek ipten (cm). */
export const YARN_SPECS: Record<YarnType, YarnSpec> = {
  kagit_ip: { stitch: "crochet", cell: [0.95, 0.8], thick: 1, twist: [0.32, 0.38], fibre: 0, gloss: 0.06, fuzz: 0.02, sparkle: 0, gap: 0.36 },
  rafya: { stitch: "crochet", cell: [1.05, 0.78], thick: 1.05, twist: [0, 0], fibre: 0.32, gloss: 0.32, fuzz: 0, sparkle: 0, gap: 0.32 },
  makrome: { stitch: "knot", cell: [2.6, 2.6], thick: 1, twist: [0.4, 0.45], fibre: 0, gloss: 0.04, fuzz: 0.04, sparkle: 0, gap: 0.3 },
  kadife: { stitch: "knit", cell: [1.35, 1.1], thick: 1.15, twist: [0, 0], fibre: 0, gloss: 0.12, fuzz: 0.32, sparkle: 0, gap: 0.36 },
  kuzu: { stitch: "knit", cell: [1.25, 1.0], thick: 1.2, twist: [0, 0], fibre: 0, gloss: 0.02, fuzz: 0.85, sparkle: 0, gap: 0.5 },
  penye: { stitch: "knit", cell: [1.55, 1.3], thick: 1.1, twist: [0, 0], fibre: 0, gloss: 0.03, fuzz: 0.08, sparkle: 0, gap: 0.3 },
  puff: { stitch: "knit", cell: [1.8, 1.45], thick: 1.45, twist: [0, 0], fibre: 0, gloss: 0.05, fuzz: 0.2, sparkle: 0, gap: 0.38 },
  ribbon: { stitch: "knit", cell: [1.3, 1.05], thick: 1.05, twist: [0, 0], fibre: 0.12, gloss: 0.42, fuzz: 0, sparkle: 0, gap: 0.3 },
  supra: { stitch: "crochet", cell: [1.15, 0.95], thick: 1.1, twist: [0.42, 0.5], fibre: 0, gloss: 0.12, fuzz: 0, sparkle: 0, gap: 0.28 },
  metalik: { stitch: "crochet", cell: [0.85, 0.72], thick: 1, twist: [0.28, 0.25], fibre: 0, gloss: 0.55, fuzz: 0, sparkle: 0.8, gap: 0.25 },
  kurk: { stitch: "fur", cell: [1, 1], thick: 1, twist: [0, 0], fibre: 0, gloss: 0.04, fuzz: 1, sparkle: 0, gap: 0.45 },
};

// Tığ işi (sık iğne): her sırada üstte yatay bir halka (sıranın bağı) ve altında
// eğik iki bacak. Sıralar yarım ilmek kaydırılır.
const CROCHET: Strand[] = [
  { ax: -0.1, ay: 0.13, bx: 1.1, by: 0.13, w: 0.17 },
  { ax: 0.5, ay: 0.3, bx: 0.5, by: 0.98, w: 0.2, z: 0.7 },
  { ax: 0.24, ay: 0.3, bx: 0.45, by: 1.0, w: 0.25 },
  { ax: 0.76, ay: 0.3, bx: 0.55, by: 1.0, w: 0.25 },
];
// Şiş örgüsü (düz örgü): üst köşelerden alt ortaya inen "V" bacakları; bacaklar
// komşu sıraya taşar, ilmekler iç içe geçmiş görünür.
const KNIT: Strand[] = [
  { ax: 0.04, ay: -0.12, bx: 0.5, by: 1.02, w: 0.25 },
  { ax: 0.96, ay: -0.12, bx: 0.5, by: 1.02, w: 0.25 },
];

/** Dokunun bir noktadaki örneği. */
export interface YarnSample {
  /** İpin yüksekliği (0: ilmek arası boşluk, 1: ipin sırtı). */
  h: number;
  /** Renge çarpan ışık (≈0,2–1,3). */
  light: number;
  /** Beyaza doğru parlama (0-1). */
  gloss: number;
}

/** Tek ip parçasına uzaklık; yüksekliği ve ışığı (sol üstten gelen ışık) verir. */
function strandAt(
  s: Strand,
  px: number,
  py: number,
  sx: number,
  sy: number,
  thick: number,
  out: { h: number; t: number; along: number; nx: number; ny: number },
) {
  const ax = s.ax * sx;
  const ay = s.ay * sy;
  const dx = s.bx * sx - ax;
  const dy = s.by * sy - ay;
  const len2 = dx * dx + dy * dy;
  const u = clamp01(((px - ax) * dx + (py - ay) * dy) / len2);
  const cx = ax + dx * u;
  const cy = ay + dy * u;
  const ox = px - cx;
  const oy = py - cy;
  const d = Math.hypot(ox, oy);
  const w = s.w * sx * thick;
  if (d >= w) return false;
  const t = d / w;
  const h = Math.sqrt(1 - t * t) * (s.z ?? 1);
  if (h <= out.h) return false;
  out.h = h;
  out.t = t;
  out.along = u * Math.sqrt(len2);
  // Yüzey normalinin düzlemdeki bileşeni (uzaklık yönünde).
  out.nx = d > 1e-9 ? (ox / d) * t : 0;
  out.ny = d > 1e-9 ? (oy / d) * t : 0;
  return true;
}

// Işık sol üstten gelir (ekran koordinatında aşağı +y).
const LX = -0.55;
const LY = -0.75;

function stitchSample(spec: YarnSpec, strands: Strand[], stagger: number, u: number, v: number, seed: number): YarnSample & { cell: number } {
  const [sx, sy] = spec.cell;
  const row = Math.floor(v / sy);
  const hit = { h: 0, t: 0, along: 0, nx: 0, ny: 0 };
  let cellId = 0;
  for (let dr = -1; dr <= 1; dr++) {
    const r = row + dr;
    const off = (r & 1) * stagger * sx;
    const col0 = Math.floor((u - off) / sx);
    for (let dc = -1; dc <= 1; dc++) {
      const c = col0 + dc;
      const ox = c * sx + off;
      const oy = r * sy;
      for (const s of strands) {
        // Hızlı ret: nokta parçanın kalınlıkla büyütülmüş kutusunun dışındaysa atla.
        const lx = u - ox;
        const ly = v - oy;
        const m = s.w * sx * spec.thick;
        if (lx < Math.min(s.ax, s.bx) * sx - m || lx > Math.max(s.ax, s.bx) * sx + m) continue;
        if (ly < Math.min(s.ay, s.by) * sy - m || ly > Math.max(s.ay, s.by) * sy + m) continue;
        if (strandAt(s, lx, ly, sx, sy, spec.thick, hit)) cellId = hash2(c, r, seed);
      }
    }
  }
  return { ...shadeStrand(spec, hit, u, v, seed, cellId), cell: cellId };
}

/** İp yüzeyinin ışığı: kabartma + büküm + lif + tüy + parıltı. */
function shadeStrand(
  spec: YarnSpec,
  hit: { h: number; t: number; along: number; nx: number; ny: number },
  u: number,
  v: number,
  seed: number,
  cellId: number,
): YarnSample {
  const { h } = hit;
  // Yarım küre gibi kabarık ipin basit Lambert ışığı.
  const lambert = clamp01(0.62 * h + 0.55 * (hit.nx * LX + hit.ny * LY) + 0.18);
  let light = spec.gap + (1.08 - spec.gap) * lambert;
  // İlmek arası: derin gölge (ipin kenarına yaklaştıkça koyulaşır).
  light *= 0.55 + 0.45 * smooth(0, 0.45, h);
  if (spec.twist[1] > 0 && h > 0) {
    const stripe = 0.5 + 0.5 * Math.sin((2 * Math.PI * hit.along) / spec.twist[0] + hit.t * 2.4);
    light *= 1 - spec.twist[1] * (1 - stripe) * h;
  }
  if (spec.fibre > 0 && h > 0) {
    const f = noise(hit.along * 2.5, hit.t * 9 + cellId * 50, seed + 11);
    light *= 1 - spec.fibre * (0.5 - f);
  }
  // İlmekten ilmeğe hafif ton farkı (boyanın düzensizliği).
  light *= 0.95 + 0.1 * cellId;
  // Parlama ipin sırtında, ışığa bakan yüzde.
  const facing = hit.nx * LX + hit.ny * LY;
  let gloss = spec.gloss * Math.pow(h, 6) * clamp01(0.5 + 0.9 * facing);
  if (spec.fuzz > 0) {
    const n = noise(u * 14, v * 14, seed + 3) - 0.5;
    light = light + (0.8 - light) * spec.fuzz * 0.45; // tüy kontrastı yumuşatır
    light *= 1 + n * spec.fuzz * 0.35;
  }
  if (spec.sparkle > 0) gloss += sparkleAt(u, v, seed) * spec.sparkle * (0.3 + 0.7 * h);
  return { h, light, gloss: clamp01(gloss) };
}

/** Simli ip: küçük hücrelerde rastgele parlayan noktalar. */
function sparkleAt(u: number, v: number, seed: number): number {
  const g = 0.3;
  const ix = Math.floor(u / g);
  const iy = Math.floor(v / g);
  let best = 0;
  for (let dy = -1; dy <= 1; dy++) {
    for (let dx = -1; dx <= 1; dx++) {
      const cx = ix + dx;
      const cy = iy + dy;
      const r = hash2(cx, cy, seed + 21);
      if (r < 0.82) continue;
      const px = (cx + hash2(cx, cy, seed + 22)) * g;
      const py = (cy + hash2(cx, cy, seed + 23)) * g;
      const d = Math.hypot(u - px, v - py) / (g * 0.6);
      if (d < 1) best = Math.max(best, (1 - d) ** 2 * (0.5 + (r - 0.82) * 2.8));
    }
  }
  return best;
}

/** Bukle halkaları: küçük hücrelerde rastgele merkezli, rastgele yarıçaplı halkalar. */
function curlAt(u: number, v: number, seed: number): { h: number; light: number } {
  const g = 0.42;
  const ix = Math.floor(u / g);
  const iy = Math.floor(v / g);
  let best = 0;
  let light = 0;
  for (let dy = -1; dy <= 1; dy++) {
    for (let dx = -1; dx <= 1; dx++) {
      const cx = ix + dx;
      const cy = iy + dy;
      const px = (cx + hash2(cx, cy, seed + 51)) * g;
      const py = (cy + hash2(cx, cy, seed + 52)) * g;
      const r0 = g * (0.32 + 0.3 * hash2(cx, cy, seed + 53));
      const wr = g * 0.16;
      const ox = u - px;
      const oy = v - py;
      const d = Math.hypot(ox, oy);
      const t = (d - r0) / wr;
      if (Math.abs(t) >= 1) continue;
      const h = Math.sqrt(1 - t * t);
      if (h <= best) continue;
      best = h;
      // Halkanın ışığa bakan yüzü aydınlık.
      const nx = d > 1e-9 ? (ox / d) * t : 0;
      const ny = d > 1e-9 ? (oy / d) * t : 0;
      light = clamp01(0.55 * h + 0.6 * (nx * LX + ny * LY) + 0.2);
    }
  }
  return { h: best, light };
}

/**
 * Makrome: çapraz kordonlardan baklava ağı; kesişimlerde kare düğüm, baklava
 * ortalarında çantanın arka yüzü görünür (gölgede).
 */
function knotSample(spec: YarnSpec, u: number, v: number, seed: number): YarnSample {
  const p = spec.cell[0];
  const hit = knotHit(spec, u, v);
  const cellId = hash2(Math.round(u / p), Math.round(v / p), seed);
  if (hit.h > 0) return shadeStrand(spec, hit, u, v, seed, cellId);
  // Baklava ortaları: arkadaki iç yüz (aynı ağ, kaymış ve gölgede) görünür.
  const back = knotHit(spec, u + p * 0.37, v + p * 0.21);
  const s = shadeStrand(spec, back, u, v, seed, cellId);
  s.light = back.h > 0 ? s.light * 0.55 : spec.gap * (0.75 + 0.3 * noise(u * 2, v * 2, seed + 5));
  s.gloss = 0;
  s.h = 0;
  return s;
}

/** Makrome ağında bir noktadaki en üstteki kordon ya da düğüm. */
function knotHit(spec: YarnSpec, u: number, v: number) {
  const p = spec.cell[0];
  const cord = 0.22 * spec.thick; // kordon yarı kalınlığı (cm)
  const hit = { h: 0, t: 0, along: 0, nx: 0, ny: 0 };
  // İki köşegen kordon ailesi: u + v = n·p ve u − v = n·p.
  const k = Math.SQRT1_2;
  for (const sgn of [1, -1]) {
    const a = (u + sgn * v) * k; // kordona dik koordinat
    const along = (u - sgn * v) * k;
    const pitch = p * k;
    const local = a - Math.round(a / pitch) * pitch;
    const d = Math.abs(local);
    if (d < cord) {
      const t = d / cord;
      const h = Math.sqrt(1 - t * t) * 0.92;
      if (h > hit.h) {
        hit.h = h;
        hit.t = t;
        hit.along = along;
        const s = Math.sign(local) * t;
        hit.nx = s * k;
        hit.ny = s * k * sgn;
      }
    }
  }
  // Düğümler: kesişim noktalarında iki yatay lob (kare düğüm).
  const gx = Math.round(u / p) * p;
  const gy = Math.round(v / p) * p;
  const onLattice = ((Math.round(u / p) + Math.round(v / p)) & 1) === 0;
  const kx = onLattice ? gx : gx + (u > gx ? p / 2 : -p / 2);
  const ky = onLattice ? gy : gy + (v > gy ? p / 2 : -p / 2);
  for (const lobe of [-1, 1]) {
    const cx = kx + lobe * cord * 1.3;
    const dx = (u - cx) / (cord * 1.9);
    const dy = (v - ky) / (cord * 1.5);
    const d = Math.hypot(dx, dy);
    if (d < 1) {
      const h = Math.sqrt(1 - d * d);
      if (h > hit.h) {
        hit.h = h;
        hit.t = d;
        hit.along = (v - ky) * 3 + lobe;
        hit.nx = dx * 0.9;
        hit.ny = dy * 0.9;
      }
    }
  }
  return hit;
}

/** Kürk ip: aşağı akan, akışı hafifçe dalgalanan tüy demetleri. */
function furSample(spec: YarnSpec, u: number, v: number, seed: number): YarnSample {
  const warp = (fbm(u * 0.35, v * 0.35, seed + 31) - 0.5) * 2.2;
  const x = u + warp;
  const strands = fbm(x * 5.5, v * 0.9, seed + 32);
  const tufts = fbm(u * 0.9, v * 0.9, seed + 33);
  const h = clamp01((strands - 0.25) * 1.6) * (0.6 + 0.4 * tufts);
  const fine = noise(x * 22, v * 3, seed + 34) - 0.5;
  const light = (0.42 + 0.75 * h) * (1 + fine * 0.35);
  return { h, light, gloss: spec.gloss * h * h };
}

/** İp dokusunun (u, v) noktasındaki örneği; u, v gövdede cm. */
export function yarnSample(yarn: YarnType, u: number, v: number, seed = 1): YarnSample {
  const spec = YARN_SPECS[yarn];
  switch (spec.stitch) {
    case "crochet":
      return stitchSample(spec, CROCHET, 0.5, u, v, seed);
    case "knit": {
      const s = stitchSample(spec, KNIT, 0, u, v, seed);
      if (yarn === "kuzu") {
        // Kuzu (bukle) ip: ilmeklerin üstünde sık, küçük kıvırcık halkalar.
        const c = curlAt(u, v, seed);
        if (c.h > s.h * 0.75) {
          s.h = c.h;
          s.light = 0.5 + 0.62 * c.light;
        } else {
          s.light *= 0.82;
        }
      }
      return s;
    }
    case "knot":
      return knotSample(spec, u, v, seed);
    default:
      return furSample(spec, u, v, seed);
  }
}

// --- Gövdeye uygulama ------------------------------------------------------------

/** İntegral görüntü ile kutu bulanıklığı (yarıçap r piksel). */
function boxBlur(src: Float32Array, w: number, h: number, r: number): Float32Array {
  const W = w + 1;
  const sat = new Float64Array(W * (h + 1));
  for (let y = 0; y < h; y++) {
    let row = 0;
    for (let x = 0; x < w; x++) {
      row += src[y * w + x];
      sat[(y + 1) * W + x + 1] = sat[y * W + x + 1] + row;
    }
  }
  const out = new Float32Array(w * h);
  for (let y = 0; y < h; y++) {
    const y0 = Math.max(0, y - r);
    const y1 = Math.min(h, y + r + 1);
    for (let x = 0; x < w; x++) {
      const x0 = Math.max(0, x - r);
      const x1 = Math.min(w, x + r + 1);
      const s = sat[y1 * W + x1] - sat[y0 * W + x1] - sat[y1 * W + x0] + sat[y0 * W + x0];
      out[y * w + x] = s / ((x1 - x0) * (y1 - y0));
    }
  }
  return out;
}

export interface MaterialOptions {
  yarn: YarnType;
  /** İpin rengi (#rrggbb ya da RGB). */
  color: string | RGB;
  /** Çıktı pikselinde 1 cm kaç piksel (gerçek ilmek boyu için). */
  pxPerCm: number;
  /** Gövdenin sınırı (çıktı pikseli). Verilmezse opak piksellerin kutusu. */
  box?: Box;
  /** Eski dokudan korunacak ince ayrıntı payı (0-1). */
  detail?: number;
  seed?: number;
}

/**
 * Gövde piksellerini seçilen iple örülmüş gibi yeniden boyar. Girdi: gövdenin
 * çizim çözünürlüğündeki RGBA pikselleri. Çıktı: aynı boyutta yeni RGBA dizisi
 * (saydam pikseller saydam kalır; kenarlar ilmek aralarında tırtıklanır).
 */
const meanLightCache = new Map<string, number>();

/**
 * Dokunun ortalama ışığı. Işık bununla bölünür: ilmek araları koyu olduğu için
 * doku rengi genel olarak koyulaştırmasın, gövdenin ortalaması seçilen renge
 * yakın kalsın (müşteri kartelada gördüğü rengi görür).
 */
export function meanLight(yarn: YarnType, seed = 1): number {
  const key = `${yarn}|${seed}`;
  const hit = meanLightCache.get(key);
  if (hit) return hit;
  let sum = 0;
  const N = 40;
  for (let i = 0; i < N; i++) {
    for (let j = 0; j < N; j++) sum += yarnSample(yarn, 1 + (i * 7.3) / N, 1 + (j * 6.1) / N, seed).light;
  }
  const mean = Math.max(0.2, sum / (N * N));
  meanLightCache.set(key, mean);
  return mean;
}

export function applyMaterial(src: PixelsLike, opts: MaterialOptions): Uint8ClampedArray {
  const { data, width: w, height: h } = src;
  const out = new Uint8ClampedArray(data.length);
  const color = typeof opts.color === "string" ? parseHex(opts.color) ?? { r: 160, g: 130, b: 100 } : opts.color;
  const spec = YARN_SPECS[opts.yarn];
  const ppc = Math.max(0.5, opts.pxPerCm);
  const seed = opts.seed ?? 1;
  const detail = opts.detail ?? 0.2;

  const lum = new Float32Array(w * h);
  const alpha = new Float32Array(w * h);
  let sumL = 0;
  let sumA = 0;
  let minX = w;
  let minY = h;
  let maxX = -1;
  let maxY = -1;
  for (let i = 0, p = 0; p < w * h; p++, i += 4) {
    const a = data[i + 3] / 255;
    alpha[p] = a;
    // Saydam piksellerin rengi anlamsız: parlaklık ortalamasına katılmasın.
    lum[p] = luma(data[i], data[i + 1], data[i + 2]) * a;
    if (a > 0.1) {
      sumL += lum[p];
      sumA += a;
      const x = p % w;
      const y = (p - x) / w;
      if (x < minX) minX = x;
      if (x > maxX) maxX = x;
      if (y < minY) minY = y;
      if (y > maxY) maxY = y;
    }
  }
  if (maxX < 0) return out;
  const box = opts.box ?? { x: minX, y: minY, w: maxX + 1 - minX, h: maxY + 1 - minY };
  const meanL = sumL / Math.max(1e-6, sumA);

  // Büyük ölçekli ışık: gövde eninin ~%4'ü kadar bulanık parlaklık (alfa ile normalize).
  const rLight = Math.max(2, Math.round(Math.min(box.w, box.h) * 0.04));
  const blurL = boxBlur(lum, w, h, rLight);
  const blurA = boxBlur(alpha, w, h, rLight);
  // Kenar hacmi ve tırtık için kenara yakınlık (yaklaşık bir ilmek boyu).
  const rEdge = Math.max(2, Math.round(ppc * Math.min(1, spec.cell[1]) * 0.6));
  const edgeA = boxBlur(alpha, w, h, rEdge);

  const cx = box.x + box.w / 2;
  const half = Math.max(1, box.w / 2);
  const furEdge = spec.stitch === "fur" ? 1.6 : 1;
  const norm = 1 / meanLight(opts.yarn, seed);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const p = y * w + x;
      const a = alpha[p];
      if (a <= 0.004) continue;
      // Gövdenin silindir gibi kıvrıldığını varsay: kenarlara doğru ilmekler sıkışır
      // ve sıralar hafifçe aşağı kavislenir.
      const nxr = Math.max(-0.999, Math.min(0.999, (x + 0.5 - cx) / half));
      const arc = Math.asin(nxr) / (Math.PI / 2);
      const ux = cx + half * (nxr + (arc - nxr) * 0.55);
      const u = (ux - box.x) / ppc;
      const v = (y + 0.5 - box.y) / ppc + nxr * nxr * 0.35 * spec.cell[1];
      const s = yarnSample(opts.yarn, u, v, seed);

      // Parlaklığı koruyan boyama: büyük ölçekli ışık + az miktar ince ayrıntı.
      const ba = Math.max(1e-4, blurA[p]);
      const big = blurL[p] / ba;
      const own = lum[p] / Math.max(1e-4, a);
      const bodyLight = (big + 0.05) / (meanL + 0.05);
      const fine = 1 + ((own + 0.05) / (big + 0.05) - 1) * detail;
      // Kenarlar yuvarlanır: kenara yaklaştıkça koyulaşır.
      const rim = 0.7 + 0.3 * smooth(0.5, 0.92, edgeA[p]);
      const shade = Math.max(0.15, Math.min(1.7, bodyLight)) * fine * rim * s.light * norm;
      const c = shadeColor(color, shade);
      // Parlama: metalikte rengin açık tonu, diğerlerinde beyaza yakın.
      const hr = spec.sparkle > 0 ? 0.72 : 0.85;
      const tr = 255 * hr + color.r * (1 - hr);
      const tg = 255 * hr + color.g * (1 - hr);
      const tb = 255 * hr + color.b * (1 - hr);
      const g = s.gloss;
      // Kenarda ilmek araları boş kalır: silüet tırtıklı görünür.
      const edge = 1 - clamp01((edgeA[p] - 0.5) * 2.4);
      const cut = edge * furEdge * (1 - smooth(0.05, 0.4, s.h));
      const i = p * 4;
      out[i] = c.r + (tr - c.r) * g;
      out[i + 1] = c.g + (tg - c.g) * g;
      out[i + 2] = c.b + (tb - c.b) * g;
      out[i + 3] = 255 * a * clamp01(1 - cut);
    }
  }
  return out;
}

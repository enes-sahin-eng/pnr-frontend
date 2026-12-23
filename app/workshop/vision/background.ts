import type { Pixels } from "./alpha.ts";

/*
 * Ürün fotoğrafından fon temizleme (klasik görüntü işleme, dış servis yok).
 *
 * Yalnızca "çok açık ve renksiz" pikselleri silen eşik yöntemi; gölgeli,
 * degrade ya da hafif gri fonlarda adacıklar bırakıyordu. Bu modül:
 *
 *  1. Fon modeli: kenar halkasındaki piksellerin Lab uzayında medyanı ve
 *     yayılımı (MAD → σ). Beyaz olması gerekmez; her tekdüze fonda çalışır.
 *     Uzaklık gölgeye duyarlıdır (bkz. bgDistance).
 *  2. Bölge büyütme: kenardan başlar; komşudan gelen ADIM küçükse (yumuşak
 *     geçiş: degrade, gölge) ve piksel fon modeline makul yakınsa fona katılır.
 *     Ürün kenarındaki keskin renk sıçraması büyümeyi durdurur.
 *  3. Delikler: kulp halkasının içi gibi kapalı fon bölgeleri, fona SIKI
 *     benzerlik + en küçük alan şartıyla temizlenir.
 *  4. Kırıntılar: en büyük parçaya göre çok küçük opak adacıklar silinir.
 *  5. Kenar matlama: fona değen piksellerde α = (P−B)·(F−B)/|F−B|² ve renk
 *     arındırma C = B + (P−B)/α. Beyaz hale kalmaz.
 *
 * Sınır: keskin kenarlı ATILAN gölge (flaş) ile gümüş halka/zincir renkçe ve
 * kenarca ayırt edilemez; gölge bandı bırakılır, ürün yenmez. Çekim standardı
 * (yaygın ışık) bunu önler; anlamsal ayrım F4+ ağ katmanının işidir.
 *
 * Girdi yerinde değiştirilir (RGBA). Tarayıcıdan bağımsızdır; node ile test edilir.
 */

export interface BackgroundResult {
  /** Saydam yapılan piksel oranı (0-1). */
  removedRatio: number;
  /** Kenar halkasında fona uyan piksel oranı. Düşükse fon tekdüze değil demektir. */
  borderMatch: number;
  /** Fon modelinin yayılımı (Lab ΔE). */
  sigma: number;
  /** Temizleme yapılmadıysa nedeni. */
  skipped?: "no_uniform_border";
}

// --- Renk uzayı ---------------------------------------------------------------

const LINEAR = new Float32Array(256);
for (let i = 0; i < 256; i++) {
  const c = i / 255;
  LINEAR[i] = c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
}
const f = (t: number) => (t > 216 / 24389 ? Math.cbrt(t) : (24389 / 27 * t + 16) / 116);

/** sRGB → CIE Lab (D65). Çıktı: n×3 (L, a, b). */
function toLab(rgb: Uint8ClampedArray | Uint8Array, stride: number, n: number): Float32Array {
  const out = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    const o = i * stride;
    const r = LINEAR[rgb[o]];
    const g = LINEAR[rgb[o + 1]];
    const b = LINEAR[rgb[o + 2]];
    const fx = f((0.4124 * r + 0.3576 * g + 0.1805 * b) / 0.95047);
    const fy = f(0.2126 * r + 0.7152 * g + 0.0722 * b);
    const fz = f((0.0193 * r + 0.1192 * g + 0.9505 * b) / 1.08883);
    out[i * 3] = 116 * fy - 16;
    out[i * 3 + 1] = 500 * (fx - fy);
    out[i * 3 + 2] = 200 * (fy - fz);
  }
  return out;
}

/** 3×3 kutu bulanıklığı (JPEG gürültüsünü bastırmak için; yalnızca karar verisinde). */
function blurRgb(data: Uint8ClampedArray, w: number, h: number): Uint8Array {
  const tmp = new Uint16Array(w * h * 3);
  const out = new Uint8Array(w * h * 3);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      for (let c = 0; c < 3; c++) {
        const l = data[(y * w + Math.max(0, x - 1)) * 4 + c];
        const m = data[(y * w + x) * 4 + c];
        const r = data[(y * w + Math.min(w - 1, x + 1)) * 4 + c];
        tmp[(y * w + x) * 3 + c] = l + m + r;
      }
    }
  }
  for (let y = 0; y < h; y++) {
    const up = Math.max(0, y - 1);
    const dn = Math.min(h - 1, y + 1);
    for (let x = 0; x < w; x++) {
      for (let c = 0; c < 3; c++) {
        const s = tmp[(up * w + x) * 3 + c] + tmp[(y * w + x) * 3 + c] + tmp[(dn * w + x) * 3 + c];
        out[(y * w + x) * 3 + c] = Math.round(s / 9);
      }
    }
  }
  return out;
}

const deltaE = (lab: Float32Array, i: number, j: number) =>
  Math.hypot(lab[i * 3] - lab[j * 3], lab[i * 3 + 1] - lab[j * 3 + 1], lab[i * 3 + 2] - lab[j * 3 + 2]);

function median(values: number[]): number {
  if (!values.length) return 0;
  const s = [...values].sort((a, b) => a - b);
  const m = s.length >> 1;
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
}

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/*
 * Fona uzaklık, gölgeye duyarlı: gölge fonu KOYULAŞTIRIR ama rengini pek
 * değiştirmez. Bu yüzden açıklık (L) farkı koyu yönde 0,4, açık yönde 0,8
 * ağırlıkla; renk (a, b) farkı tam ağırlıkla sayılır. Ölçüm (Trendyol kulp
 * fotoğrafı): gölgeli kağıt L≈75 a≈0, bordo deri L≈56 a≈16; düz ΔE ≈ 25 iken
 * bu ölçüyle gölge ≈ 10, deri ≈ 24 olur. Asıl ayrımı yine kenar adımı yapar.
 */
const SHADOW_L_WEIGHT = 0.4;
const LIGHT_L_WEIGHT = 0.8;
function bgDistance(lab: Float32Array, i: number, model: number[]): number {
  const dL = lab[i * 3] - model[0];
  const wL = dL < 0 ? SHADOW_L_WEIGHT : LIGHT_L_WEIGHT;
  return Math.hypot(dL * wL, lab[i * 3 + 1] - model[1], lab[i * 3 + 2] - model[2]);
}

// --- Ana işlem ------------------------------------------------------------------

const TRANSPARENT = 16;
/** Stüdyo degradesinde kenar yayılımı ~3-6 ΔE; bunun çok üstü "fon yok" demektir. */
const MAX_BORDER_SIGMA = 10;

export function removeBackground(img: Pixels): BackgroundResult {
  const { data, width: w, height: h } = img;
  const n = w * h;
  if (n === 0) return { removedRatio: 0, borderMatch: 0, sigma: 0, skipped: "no_uniform_border" };

  const lab = toLab(blurRgb(data, w, h), 3, n);
  const transparent = (i: number) => data[i * 4 + 3] < TRANSPARENT;

  // 1) Fon modeli: dış halka (kenar şeridinin en dışı) ve onun yakını.
  const ring: number[] = [];
  for (let x = 0; x < w; x++) ring.push(x, (h - 1) * w + x);
  for (let y = 1; y < h - 1; y++) ring.push(y * w, y * w + w - 1);
  const stride = Math.max(1, Math.floor(ring.length / 4000));
  const sample = ring.filter((i, k) => k % stride === 0 && !transparent(i));

  const allTransparent = sample.length === 0;
  const model = [0, 0, 0];
  let sigma = 1;
  let uniformity = 0;
  let stepNoise = 1;
  if (!allTransparent) {
    for (let c = 0; c < 3; c++) model[c] = median(sample.map((i) => lab[i * 3 + c]));
    sigma = Math.max(1, 1.4826 * median(sample.map((i) => bgDistance(lab, i, model))));
    // Tekdüzelik denetimi düz ΔE ile: gölge toleransı burada kullanılmaz, yoksa
    // kadrajı dolduran koyu-açık çizgili bir deri "tekdüze fon" sanılır.
    uniformity = 1.4826 * median(
      sample.map((i) => Math.hypot(lab[i * 3] - model[0], lab[i * 3 + 1] - model[1], lab[i * 3 + 2] - model[2])),
    );
    // Komşu kenar pikselleri arasındaki tipik fark = gürültü seviyesi.
    const steps: number[] = [];
    for (let x = 1; x < w; x += Math.max(1, Math.floor(w / 1000))) steps.push(deltaE(lab, x - 1, x));
    stepNoise = median(steps);
  }

  // Eşikler (ΔE76). Geniş kapı degrade fonu kapsar; adım sınırı ürün kenarında durdurur.
  const gate = clamp(4 * sigma + 10, 15, 35);
  const step = clamp(3 * stepNoise + 1.5, 2.5, 6);
  const strict = clamp(2 * sigma + 3, 4, 10);

  const dBg = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    dBg[i] = bgDistance(lab, i, model);
  }

  const borderHits = ring.filter((i) => transparent(i) || dBg[i] <= gate).length;
  const borderMatch = borderHits / ring.length;
  // Kenar tekdüze değilse ya da çoğu fona uymuyorsa (ürün kadrajı dolduruyor) dokunma:
  // ürünü silmek, fonu bırakmaktan kötüdür.
  if (uniformity > MAX_BORDER_SIGMA || borderMatch < 0.5) return { removedRatio: 0, borderMatch, sigma, skipped: "no_uniform_border" };

  // 2) Bölge büyütme.
  const bg = new Uint8Array(n);
  const queue = new Int32Array(n);
  let head = 0;
  let tail = 0;
  const push = (i: number) => {
    bg[i] = 1;
    queue[tail++] = i;
  };
  const grow = () => {
    while (head < tail) {
      const i = queue[head++];
      const x = i % w;
      const visit = (j: number) => {
        if (bg[j]) return;
        if (transparent(j) || (dBg[j] <= gate && deltaE(lab, i, j) <= step)) push(j);
      };
      if (x > 0) visit(i - 1);
      if (x < w - 1) visit(i + 1);
      if (i >= w) visit(i - w);
      if (i < n - w) visit(i + w);
    }
  };
  for (const i of ring) if (!bg[i] && (transparent(i) || dBg[i] <= gate)) push(i);
  grow();

  // Bağlı bileşen etiketleme (4-komşu). Etiketi -1 olanlar dışarıda kalır.
  const labels = new Int32Array(n);
  const components = (member: (i: number) => boolean) => {
    labels.fill(-1);
    const sizes: number[] = [];
    for (let s = 0; s < n; s++) {
      if (labels[s] !== -1 || !member(s)) continue;
      const id = sizes.length;
      let qh = 0;
      let qt = 0;
      queue[qt++] = s;
      labels[s] = id;
      while (qh < qt) {
        const i = queue[qh++];
        const x = i % w;
        const nb = [x > 0 ? i - 1 : -1, x < w - 1 ? i + 1 : -1, i >= w ? i - w : -1, i < n - w ? i + w : -1];
        for (const j of nb) {
          if (j >= 0 && labels[j] === -1 && member(j)) {
            labels[j] = id;
            queue[qt++] = j;
          }
        }
      }
      sizes.push(qt);
    }
    return sizes;
  };

  // 3) Kapalı fon bölgeleri (halka içi): sıkı benzerlik + en küçük alan.
  // Alan sınırı, parlak derideki beyaz yansımaları (küçük, uzun lekeler)
  // "delik" sanmamak için; kulp halkasının içi bunun çok üstündedir.
  const minHole = Math.max(30, Math.round(n * 0.0015));
  const holeSizes = components((i) => !bg[i] && dBg[i] <= strict);
  head = 0;
  tail = 0;
  for (let i = 0; i < n; i++) {
    const id = labels[i];
    if (id >= 0 && holeSizes[id] >= minHole) push(i);
  }
  grow();

  // 4) Kırıntılar: en büyük opak parçanın %2'sinden küçük adacıklar.
  const partSizes = components((i) => !bg[i]);
  const largest = partSizes.length ? Math.max(...partSizes) : 0;
  const minPart = Math.max(16, largest * 0.02);
  for (let i = 0; i < n; i++) {
    const id = labels[i];
    if (id >= 0 && partSizes[id] < minPart) bg[i] = 1;
  }

  // 5) Kenar matlama + renk arındırma (fona R piksel yakın opak pikseller).
  const edits: number[] = [];
  const R = 2;
  for (let i = 0; i < n; i++) {
    if (bg[i]) continue;
    const x = i % w;
    const y = (i - x) / w;

    let br = 0;
    let bgG = 0;
    let bb = 0;
    let bc = 0;
    let fr = 0;
    let fg = 0;
    let fb = 0;
    let fBest = -1;
    const o = i * 4;
    for (let dy = -R; dy <= R; dy++) {
      const yy = y + dy;
      if (yy < 0 || yy >= h) continue;
      for (let dx = -R; dx <= R; dx++) {
        const xx = x + dx;
        if (xx < 0 || xx >= w) continue;
        const j = yy * w + xx;
        const q = j * 4;
        if (bg[j]) {
          if (data[q + 3] >= TRANSPARENT) {
            br += data[q];
            bgG += data[q + 1];
            bb += data[q + 2];
            bc++;
          }
        } else {
          const d = dBg[j];
          if (d > fBest) {
            fBest = d;
            fr = data[q];
            fg = data[q + 1];
            fb = data[q + 2];
          }
        }
      }
    }
    // Fona R piksel mesafede değilse iç piksel: dokunma. (Karar verisi bulanık
    // olduğu için büyüme kenardan bir piksel önce durabilir; bant bunu kapsar.)
    if (bc === 0) continue;
    br /= bc;
    bgG /= bc;
    bb /= bc;
    const fx = fr - br;
    const fy = fg - bgG;
    const fz = fb - bb;
    const ff = fx * fx + fy * fy + fz * fz;
    // Ürün rengi fona çok yakınsa (beyaz ürün, beyaz fon) α tahmini güvenilmez: opak bırak.
    if (ff < 30 * 30) continue;
    const px = data[o] - br;
    const py = data[o + 1] - bgG;
    const pz = data[o + 2] - bb;
    const a = clamp((px * fx + py * fy + pz * fz) / ff, 0, 1);
    if (a >= 0.98) continue;
    const inv = a > 0.05 ? 1 / a : 0;
    edits.push(
      i,
      Math.round(a * data[o + 3]),
      clamp(Math.round(br + px * inv), 0, 255),
      clamp(Math.round(bgG + py * inv), 0, 255),
      clamp(Math.round(bb + pz * inv), 0, 255),
    );
  }

  let removed = 0;
  for (let i = 0; i < n; i++) {
    if (bg[i]) {
      if (data[i * 4 + 3] >= TRANSPARENT) removed++;
      data[i * 4 + 3] = 0;
    }
  }
  for (let k = 0; k < edits.length; k += 5) {
    const o = edits[k] * 4;
    data[o + 3] = edits[k + 1];
    if (edits[k + 1] > 0) {
      data[o] = edits[k + 2];
      data[o + 1] = edits[k + 3];
      data[o + 2] = edits[k + 4];
    }
  }

  return { removedRatio: removed / n, borderMatch, sigma };
}

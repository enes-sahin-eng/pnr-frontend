import type { Pixels } from "./alpha.ts";

/*
 * Sinir ağı maskesinin inceltilmesi (tarayıcıda, tam çözünürlükte).
 *
 * Ağ (vision-service) 1024×1024'te çalışır; maske büyütülünce kenar yumuşar
 * ve fonun rengi kenara sızar (beyaz saçak). Bu modül:
 *
 *  1. Kenar bandı: ağın kararsız kaldığı pikseller + kesin ön plan/fon sınırı.
 *  2. Renkle matlama: her bant pikselinde yakın çevredeki kesin ön plan (F) ve
 *     kesin fon (B) ortalaması alınır; α = (P−B)·(F−B)/|F−B|². Ağın α'sı
 *     düşük ağırlıkla karıştırılır. Ürün ve fon rengi çok yakınsa ağa güvenilir.
 *  3. Renk arındırma: C = B + (P−B)/α. Kenarda fon rengi kalmaz.
 *  4. Kırıntılar: ana parçaya göre çok küçük opak adacıklar silinir.
 *  5. Delikler: kenara değmeyen saydam bölgeler listelenir. Ağ bunları çoğu
 *     zaman doğru bilir (halka içi) ama parlak metal perçini de delik sanabilir;
 *     ölçümde renkçe ayırt edilemedi (bkz. ATOLYE-PLAN F2/F4). Bu yüzden karar
 *     varsayılan olarak ağda kalır, düzenleyicide tek tıkla doldurulur.
 *     Bu düzeltmeler ileride ağın ince ayarı için eğitim verisi olur.
 */

export interface HoleRegion {
  id: number;
  area: number;
  /** Sınır kutusu (piksel). */
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface Cutout {
  width: number;
  height: number;
  /** Özgün piksel renkleri (dokunulmaz). */
  source: Uint8ClampedArray;
  /** Kenarı arındırılmış RGB + inceltilmiş α. */
  refined: Uint8ClampedArray;
  /** Delik bölgesi kimliği (piksel başına), değilse -1. */
  holeLabels: Int32Array;
  holes: HoleRegion[];
}

const HARD_FG = 242; // ≈0,95
const HARD_BG = 13; // ≈0,05
const WINDOW = 6; // renk tahmini penceresi yarıçapı (13×13); bant ortasından kesin piksele ulaşsın
const MIN_COLOR_GAP = 30; // RGB uzaklığı; altında renkle matlama güvenilmez
const NET_WEIGHT = 0.15;
const MIN_HOLE = 16;

const clamp = (v: number, lo: number, hi: number) => (v < lo ? lo : v > hi ? hi : v);

function neighbors4(i: number, w: number, n: number): number[] {
  const x = i % w;
  const out: number[] = [];
  if (x > 0) out.push(i - 1);
  if (x < w - 1) out.push(i + 1);
  if (i >= w) out.push(i - w);
  if (i < n - w) out.push(i + w);
  return out;
}

/** member(i) olan piksellerin 4-komşu bileşenleri. */
function components(
  n: number,
  w: number,
  member: (i: number) => boolean,
): { labels: Int32Array; sizes: number[]; touchesBorder: boolean[]; boxes: number[][] } {
  const h = n / w;
  const labels = new Int32Array(n).fill(-1);
  const queue = new Int32Array(n);
  const sizes: number[] = [];
  const touchesBorder: boolean[] = [];
  const boxes: number[][] = [];
  for (let s = 0; s < n; s++) {
    if (labels[s] !== -1 || !member(s)) continue;
    const id = sizes.length;
    let head = 0;
    let tail = 0;
    queue[tail++] = s;
    labels[s] = id;
    let border = false;
    let x0 = w;
    let y0 = h;
    let x1 = -1;
    let y1 = -1;
    while (head < tail) {
      const i = queue[head++];
      const x = i % w;
      const y = (i - x) / w;
      if (x === 0 || y === 0 || x === w - 1 || y === h - 1) border = true;
      if (x < x0) x0 = x;
      if (x > x1) x1 = x;
      if (y < y0) y0 = y;
      if (y > y1) y1 = y;
      for (const j of neighbors4(i, w, n)) {
        if (labels[j] === -1 && member(j)) {
          labels[j] = id;
          queue[tail++] = j;
        }
      }
    }
    sizes.push(tail);
    touchesBorder.push(border);
    boxes.push([x0, y0, x1 - x0 + 1, y1 - y0 + 1]);
  }
  return { labels, sizes, touchesBorder, boxes };
}

export function refineCutout(img: Pixels, mask: ArrayLike<number>): Cutout {
  const { data, width: w, height: h } = img;
  const n = w * h;
  if (mask.length !== n) throw new Error(`Maske boyutu görselle uyuşmuyor (${mask.length} ≠ ${n})`);

  const fg = (i: number) => mask[i] >= HARD_FG;
  const bg = (i: number) => mask[i] <= HARD_BG;
  const refined = new Uint8ClampedArray(data);
  const alpha = new Uint8ClampedArray(n);
  for (let i = 0; i < n; i++) alpha[i] = mask[i];

  // 1) Kenar bandı.
  const band: number[] = [];
  for (let i = 0; i < n; i++) {
    if (!fg(i) && !bg(i)) {
      band.push(i);
      continue;
    }
    const isFg = fg(i);
    if (neighbors4(i, w, n).some((j) => fg(j) !== isFg)) band.push(i);
  }

  // 2-3) Renkle matlama + arındırma. Sonuçlar önce toplanır (sıra etkisi olmasın).
  const edits: number[] = [];
  for (const i of band) {
    const x = i % w;
    const y = (i - x) / w;
    let fr = 0;
    let fgG = 0;
    let fb = 0;
    let fc = 0;
    let br = 0;
    let bgG = 0;
    let bb = 0;
    let bc = 0;
    for (let yy = Math.max(0, y - WINDOW); yy <= Math.min(h - 1, y + WINDOW); yy++) {
      for (let xx = Math.max(0, x - WINDOW); xx <= Math.min(w - 1, x + WINDOW); xx++) {
        const j = yy * w + xx;
        const o = j * 4;
        if (fg(j)) {
          fr += data[o];
          fgG += data[o + 1];
          fb += data[o + 2];
          fc++;
        } else if (bg(j)) {
          br += data[o];
          bgG += data[o + 1];
          bb += data[o + 2];
          bc++;
        }
      }
    }
    if (fc < 3 || bc < 3) continue;
    fr /= fc;
    fgG /= fc;
    fb /= fc;
    br /= bc;
    bgG /= bc;
    bb /= bc;
    const dx = fr - br;
    const dy = fgG - bgG;
    const dz = fb - bb;
    const dd = dx * dx + dy * dy + dz * dz;
    if (dd < MIN_COLOR_GAP * MIN_COLOR_GAP) continue;
    const o = i * 4;
    const px = data[o] - br;
    const py = data[o + 1] - bgG;
    const pz = data[o + 2] - bb;
    const aColor = clamp((px * dx + py * dy + pz * dz) / dd, 0, 1);
    const a = (1 - NET_WEIGHT) * aColor + NET_WEIGHT * (mask[i] / 255);
    const inv = a > 0.02 ? 1 / a : 0;
    edits.push(
      i,
      Math.round(a * 255),
      Math.round(br + px * inv),
      Math.round(bgG + py * inv),
      Math.round(bb + pz * inv),
    );
  }
  for (let k = 0; k < edits.length; k += 5) {
    const i = edits[k];
    alpha[i] = edits[k + 1];
    if (edits[k + 1] > 0) {
      refined[i * 4] = edits[k + 2];
      refined[i * 4 + 1] = edits[k + 3];
      refined[i * 4 + 2] = edits[k + 4];
    }
  }

  // 4) Kırıntılar: en büyük opak parçanın %2'sinden ve görselin %0,05'inden küçükler.
  const parts = components(n, w, (i) => alpha[i] >= 128);
  const largest = parts.sizes.length ? Math.max(...parts.sizes) : 0;
  const minPart = Math.min(largest * 0.02, n * 0.0005);
  for (let i = 0; i < n; i++) {
    const id = parts.labels[i];
    if (id >= 0 && parts.sizes[id] < minPart) alpha[i] = 0;
  }

  // 5) Delikler.
  const gaps = components(n, w, (i) => alpha[i] < 128);
  const holeLabels = new Int32Array(n).fill(-1);
  const holes: HoleRegion[] = [];
  const idMap = new Map<number, number>();
  gaps.sizes.forEach((size, id) => {
    if (gaps.touchesBorder[id] || size < MIN_HOLE) return;
    const [x, y, bw, bh] = gaps.boxes[id];
    idMap.set(id, holes.length);
    holes.push({ id: holes.length, area: size, x, y, w: bw, h: bh });
  });
  for (let i = 0; i < n; i++) {
    const hid = idMap.get(gaps.labels[i]);
    if (hid !== undefined) holeLabels[i] = hid;
  }

  for (let i = 0; i < n; i++) refined[i * 4 + 3] = alpha[i];
  return { width: w, height: h, source: new Uint8ClampedArray(data), refined, holeLabels, holes };
}

/**
 * Son RGBA: inceltilmiş sonuç; "doldur" denen deliklerde özgün piksel, tam opak.
 * Doldurulan bölgenin kenarındaki yarı saydam pikseller de opak yapılır
 * (yoksa dolu perçinin çevresinde ince bir halka kalırdı).
 */
export function composeCutout(c: Cutout, filled: ReadonlySet<number>): Uint8ClampedArray<ArrayBuffer> {
  const out = new Uint8ClampedArray(c.refined);
  if (filled.size === 0) return out;
  const { width: w, height: h } = c;
  const n = w * h;
  for (let i = 0; i < n; i++) {
    const id = c.holeLabels[i];
    if (id < 0 || !filled.has(id)) continue;
    const x = i % w;
    const y = (i - x) / w;
    for (let yy = Math.max(0, y - 1); yy <= Math.min(h - 1, y + 1); yy++) {
      for (let xx = Math.max(0, x - 1); xx <= Math.min(w - 1, x + 1); xx++) {
        const j = (yy * w + xx) * 4;
        out[j] = c.source[j];
        out[j + 1] = c.source[j + 1];
        out[j + 2] = c.source[j + 2];
        out[j + 3] = 255;
      }
    }
  }
  return out;
}

/** Bir pikselin hangi deliğe ait olduğu (tıklama için); yoksa -1. */
export const holeAt = (c: Cutout, x: number, y: number): number =>
  x < 0 || y < 0 || x >= c.width || y >= c.height ? -1 : c.holeLabels[Math.floor(y) * c.width + Math.floor(x)];

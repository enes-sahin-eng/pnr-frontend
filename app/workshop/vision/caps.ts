/*
 * Kulp/askı uç parçalarını çizer (fotoğraftaki uç kullanılamadığında).
 *
 * Fotoğrafta iki kulp birbirine bağlıysa, kancalar üst üste yığılmışsa ya da
 * orta çizgi bir kulptan öbürüne atladıysa şeridin uçları çöp olur. O zaman
 * uç, ürünün takılma biçimine göre çizilir; renkler fotoğraftan gelir:
 *
 *  - tab   (dikmeli, kovanlı, vidalı): kayış renginde yuvarlak deri tab,
 *          kenarında dikiş, ortasında perçin.
 *  - hook  (kancalı): metal kovan + döner halka + kanca.
 *  - ring  (troklu, halkadan geçme): kayış metal halkadan dönüp geri dikilir.
 *  - plain (burs vb.): kayışın ucu yuvarlatılır.
 *
 * Her şekil işaretli uzaklık alanı (SDF) ile çizilir: kenarlar yumuşak, ışık
 * silindir gibi (orta parlak, kenar koyu). Saf hesap, Node testinde çalışır.
 */

export type CapStyle = "tab" | "hook" | "ring" | "plain";
export type RGB = [number, number, number];

export interface CapCanvas {
  w: number;
  h: number;
  d: Uint8ClampedArray;
}

export interface CapSpec {
  style: CapStyle;
  /** Kayış kalınlığı (piksel). */
  width: number;
  /** Orta satır. */
  cy: number;
  /** Kayışın rengi (tab ve halka dönüşü için). */
  leather: RGB;
  /** Metal rengi (kanca, halka, perçin). */
  metal: RGB;
}

/** Uç parçasının şerit boyunca kapladığı uzunluk ve takılma noktasının uca uzaklığı. */
export function capLength(style: CapStyle, width: number): { len: number; attach: number } {
  switch (style) {
    case "tab":
      return { len: Math.round(2.6 * width), attach: Math.round(1.0 * width) };
    case "hook":
      return { len: Math.round(3.6 * width), attach: Math.round(0.55 * width) };
    case "ring":
      return { len: Math.round(2.4 * width), attach: Math.round(0.6 * width) };
    default:
      return { len: Math.round(0.6 * width), attach: 0 };
  }
}

const clamp = (v: number, a = 0, b = 255) => Math.max(a, Math.min(b, v));
const mixRgb = (c: RGB, k: number): RGB => [clamp(c[0] * k), clamp(c[1] * k), clamp(c[2] * k)];

/** Pikseli üstüne bindirir (alfa ile). */
function over(cv: CapCanvas, x: number, y: number, c: RGB, a: number) {
  if (a <= 0 || x < 0 || y < 0 || x >= cv.w || y >= cv.h) return;
  const o = (y * cv.w + x) * 4;
  const da = cv.d[o + 3] / 255;
  const oa = a + da * (1 - a);
  if (oa <= 0) return;
  for (let i = 0; i < 3; i++) cv.d[o + i] = (c[i] * a + cv.d[o + i] * da * (1 - a)) / oa;
  cv.d[o + 3] = oa * 255;
}

// --- SDF ilkelleri (u: uçtan kayışa doğru, v: orta çizgiden) ---------------

const sdEllipse = (u: number, v: number, cu: number, ru: number, rv: number) =>
  (Math.hypot((u - cu) / ru, v / rv) - 1) * Math.min(ru, rv);
const sdBox = (u: number, v: number, u0: number, u1: number, hv: number, r: number) => {
  const cu = (u0 + u1) / 2;
  const hu = (u1 - u0) / 2;
  const qx = Math.abs(u - cu) - hu + r;
  const qy = Math.abs(v) - hv + r;
  return Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - r;
};
const ring = (d: number, t: number) => Math.abs(d) - t / 2;

/** Silindir ışığı: v/yarıçap → parlaklık çarpanı. */
const tube = (v: number, half: number) => {
  const t = Math.min(1, Math.abs(v) / Math.max(1, half));
  return 0.62 + 0.5 * Math.sqrt(Math.max(0, 1 - t * t)) - 0.12 * Math.max(0, v / Math.max(1, half));
};
/** Metal: koyu kenar, parlak çizgi. */
const shine = (v: number, half: number) => {
  const t = clamp(v / Math.max(1, half), -1, 1);
  return 0.55 + 0.55 * Math.exp(-((t + 0.35) ** 2) * 9) + 0.25 * (1 - Math.abs(t));
};

/**
 * Uç parçasını cv'ye çizer. tip: uç sütunu; dir: kayışa doğru yön (+1: uç
 * solda, kayış sağda). Kayışın kendisi bu parçanın altında zaten çizili
 * olabilir; parça üstüne biner.
 */
export function drawCap(cv: CapCanvas, tip: number, dir: 1 | -1, spec: CapSpec): void {
  const { style, width, cy, leather, metal } = spec;
  const half = width / 2;
  const { len } = capLength(style, width);
  const x0 = Math.max(0, Math.min(tip, tip + dir * len) - 2);
  const x1 = Math.min(cv.w - 1, Math.max(tip, tip + dir * len) + 2);
  const y0 = Math.max(0, Math.floor(cy - 2 * width));
  const y1 = Math.min(cv.h - 1, Math.ceil(cy + 2 * width));
  const aa = (d: number) => clamp(0.5 - d, 0, 1);

  for (let y = y0; y <= y1; y++) {
    for (let x = x0; x <= x1; x++) {
      const u = (x - tip) * dir;
      const v = y - cy;
      if (style === "tab") {
        // Deri tab: kayıştan geniş yuvarlak dikdörtgen; kenarda dikiş, ortada perçin.
        const tl = 2.2 * width;
        const hv = 1.05 * width;
        const d = sdBox(u, v, 0, tl, hv, 0.55 * width);
        if (d < 0.5) {
          const k = tube(v, hv) * (0.96 + 0.04 * Math.sin(u * 0.9));
          over(cv, x, y, mixRgb(leather, k), aa(d));
        }
        // Dikiş: kenardan içeride kesikli çizgi.
        const ds = ring(d + 0.22 * width, 0.07 * width);
        if (ds < 0.5 && Math.sin((u + v) * (6 / Math.max(4, width))) > 0.1) over(cv, x, y, mixRgb(leather, 1.35), 0.8 * aa(ds));
        // Perçin.
        const dr = sdEllipse(u, v, width, 0.26 * width, 0.26 * width);
        if (dr < 0.5) over(cv, x, y, mixRgb(metal, shine(v, 0.26 * width)), aa(dr));
      } else if (style === "hook") {
        // Kovan: kayışın ucunu saran metal silindir.
        const fu0 = 2.3 * width;
        const fu1 = 3.5 * width;
        const df = sdBox(u, v, fu0, fu1, 0.62 * width, 0.15 * width);
        if (df < 0.5) over(cv, x, y, mixRgb(metal, shine(v, 0.62 * width)), aa(df));
        // Döner bağlantı (kısa çubuk) ve kanca gövdesi (oval halka).
        const dl = sdBox(u, v, 1.75 * width, 2.35 * width, 0.16 * width, 0.08 * width);
        if (dl < 0.5) over(cv, x, y, mixRgb(metal, shine(v, 0.2 * width)), aa(dl));
        const dh = ring(sdEllipse(u, v, 1.0 * width, 0.8 * width, 0.55 * width), 0.2 * width);
        // Kancanın ağzı: üst yanda küçük aralık (yay kapağı).
        const gap = v < -0.2 * width && u < 0.65 * width && u > 0.25 * width;
        if (dh < 0.5 && !gap) over(cv, x, y, mixRgb(metal, shine(v + 0.4 * width, 0.9 * width)), aa(dh));
        // Yay kapağı: aralığın içinde ince çizgi.
        const dg = sdBox(u, v, 0.28 * width, 0.62 * width, 0.045 * width, 0.02 * width);
        if (gap && Math.abs(v + 0.42 * width) < 0.2 * width && dg < 4) over(cv, x, y, mixRgb(metal, 0.9), 0.85);
      } else if (style === "ring") {
        // Metal halka ucunda; kayış halkadan dönüp geri dikilir (üstte ikinci kat).
        const dr = ring(sdEllipse(u, v, 0.55 * width, 0.42 * width, 0.95 * width), 0.2 * width);
        if (dr < 0.5) over(cv, x, y, mixRgb(metal, shine(v, 0.95 * width)), aa(dr));
        const dl = sdBox(u, v, 0.75 * width, 2.4 * width, half * 1.02, 0.3 * width);
        if (dl < 0.5) over(cv, x, y, mixRgb(leather, tube(v, half) * 1.04), aa(dl));
        const ds = sdEllipse(u, v, 2.0 * width, 0.12 * width, 0.12 * width);
        if (ds < 0.5) over(cv, x, y, mixRgb(metal, shine(v, 0.12 * width)), aa(ds));
      } else {
        // Yuvarlatılmış kayış ucu.
        const d = sdBox(u, v, 0, len + width, half, half * 0.9);
        if (d < 0.5) over(cv, x, y, mixRgb(leather, tube(v, half)), aa(d));
      }
    }
  }
}

/**
 * Kancalar, halkalar: parlak, doygunluğu düşük ya da altın tonlu pikseller.
 * minShare: opak piksellerin en az bu oranı metal olmalı (deri parlaması
 * tek başına metal sayılmasın).
 */
export function metalColor(d: Uint8ClampedArray, idx: Iterable<number>, minShare = 0): RGB | null {
  // Altın ve gümüş ayrı toplanır: bej ip, deri parlaması gümüş gibi görünebilir;
  // fotoğrafta altın kanca varsa altın baskın sayılır.
  const gold = [0, 0, 0, 0];
  const silver = [0, 0, 0, 0];
  let opaque = 0;
  for (const o of idx) {
    if (d[o + 3] < 200) continue;
    opaque++;
    const R = d[o], G = d[o + 1], B = d[o + 2];
    const mx = Math.max(R, G, B);
    const mn = Math.min(R, G, B);
    const sat = mx ? (mx - mn) / mx : 0;
    // Altın sarısı: yeşil kırmızıya yakın (ten rengi deri parlamasından ayrılır).
    const isGold = R > 165 && G / R > 0.8 && B / G < 0.78 && R - B > 50;
    const acc = isGold ? gold : mx > 160 && sat < 0.12 ? silver : null;
    if (!acc) continue;
    acc[0] += R;
    acc[1] += G;
    acc[2] += B;
    acc[3]++;
  }
  const pick = gold[3] >= 30 && gold[3] >= 0.35 * silver[3] ? gold : silver;
  const n = pick[3];
  if (n < 30 || n < minShare * opaque) return null;
  // Ortalama, parlamalarla açık kalır; metalin kendi tonu biraz daha koyu.
  return [(pick[0] / n) * 0.85, (pick[1] / n) * 0.85, (pick[2] / n) * 0.85];
}

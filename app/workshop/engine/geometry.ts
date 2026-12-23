import type { Vec } from "./types.ts";

/*
 * Atölye motorunun saf geometri işlevleri. Tarayıcıya bağımlı değildir.
 * Ekran koordinatı: x sağa, y aşağı; açı 0 = sağ, -90 = yukarı.
 */

export const v = (x: number, y: number): Vec => ({ x, y });
export const add = (a: Vec, b: Vec): Vec => ({ x: a.x + b.x, y: a.y + b.y });
export const sub = (a: Vec, b: Vec): Vec => ({ x: a.x - b.x, y: a.y - b.y });
export const mul = (a: Vec, k: number): Vec => ({ x: a.x * k, y: a.y * k });
export const dot = (a: Vec, b: Vec): number => a.x * b.x + a.y * b.y;
export const len = (a: Vec): number => Math.hypot(a.x, a.y);
export const dist = (a: Vec, b: Vec): number => Math.hypot(a.x - b.x, a.y - b.y);
export const mid = (a: Vec, b: Vec): Vec => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });
export const angleOf = (a: Vec): number => Math.atan2(a.y, a.x);
export const deg = (rad: number): number => (rad * 180) / Math.PI;
export const rad = (degrees: number): number => (degrees * Math.PI) / 180;

/** Açıdan (derece) birim vektör. */
export const fromAngle = (degrees: number): Vec => ({ x: Math.cos(rad(degrees)), y: Math.sin(rad(degrees)) });

export function normalize(a: Vec): Vec {
  const l = len(a);
  return l === 0 ? { x: 0, y: 0 } : { x: a.x / l, y: a.y / l };
}

/** Saat yönünün tersine 90° (ekranda: sağa giden vektör için yukarıyı gösterir). */
export const perp = (a: Vec): Vec => ({ x: a.y, y: -a.x });

/**
 * 2B benzerlik/afin dönüşümü, canvas'ın setTransform(a, b, c, d, e, f) sırasıyla:
 * x' = a·x + c·y + e,  y' = b·x + d·y + f
 */
export interface Mat {
  a: number;
  b: number;
  c: number;
  d: number;
  e: number;
  f: number;
}

export const apply = (m: Mat, p: Vec): Vec => ({ x: m.a * p.x + m.c * p.y + m.e, y: m.b * p.x + m.d * p.y + m.f });

/** Önce `inner`, sonra `outer` uygulanır. */
export function compose(outer: Mat, inner: Mat): Mat {
  return {
    a: outer.a * inner.a + outer.c * inner.b,
    b: outer.b * inner.a + outer.d * inner.b,
    c: outer.a * inner.c + outer.c * inner.d,
    d: outer.b * inner.c + outer.d * inner.d,
    e: outer.a * inner.e + outer.c * inner.f + outer.e,
    f: outer.b * inner.e + outer.d * inner.f + outer.f,
  };
}

/** Döndürme (radyan) + eşit ölçek + öteleme. */
export function similarity(scale: number, rotation: number, translate: Vec): Mat {
  const cos = Math.cos(rotation) * scale;
  const sin = Math.sin(rotation) * scale;
  return { a: cos, b: sin, c: -sin, d: cos, e: translate.x, f: translate.y };
}

/**
 * `src` doğru parçasının ortasını `dst` parçasının ortasına taşıyan, yönünü
 * `dst`ye çeviren ve verilen ölçeği uygulayan dönüşüm. Ölçek parça
 * uzunluklarından değil dışarıdan (gerçek cm'den) gelir: kulp gövdedeki
 * noktalardan geniş ya da dar olabilir, bu bilinçli olarak korunur.
 */
export function alignSegment(src0: Vec, src1: Vec, dst0: Vec, dst1: Vec, scale: number): Mat {
  const rotation = angleOf(sub(dst1, dst0)) - angleOf(sub(src1, src0));
  const base = similarity(scale, rotation, { x: 0, y: 0 });
  const moved = apply(base, mid(src0, src1));
  const target = mid(dst0, dst1);
  return { ...base, e: target.x - moved.x, f: target.y - moved.y };
}

// --- Esnek kulp eğrisi -----------------------------------------------------------

export interface CurveSample {
  /** Eğri üzerindeki nokta. */
  p: Vec;
  /** Birim teğet (p0'dan p1'e doğru). */
  t: Vec;
  /** p0'dan itibaren eğri boyunca uzunluk. */
  s: number;
}

export interface Arch {
  samples: CurveSample[];
  length: number;
  /** Kiriş ortasından eğrinin en uzak noktasına yükseklik. */
  rise: number;
  /** Kulp iki nokta arasındaki düz mesafeden kısaysa true (gergin, düz çizilir). */
  taut: boolean;
}

/** sinh(u)/u = k denklemini u > 0 için çözer (k ≥ 1). */
function solveSinhRatio(k: number): number {
  if (k <= 1 + 1e-12) return 0;
  let lo = 1e-9;
  let hi = 1;
  while (Math.sinh(hi) / hi < k) hi *= 2;
  for (let i = 0; i < 200; i++) {
    const m = (lo + hi) / 2;
    if (Math.sinh(m) / m < k) lo = m;
    else hi = m;
  }
  return (lo + hi) / 2;
}

/**
 * p0 ile p1 arasında, toplam uzunluğu `length` olan ve `outward` yönüne doğru
 * kalkan katener (ters asılı zincir) kemeri. Örnekler eğri boyunca EŞİT
 * ARALIKLIDIR (doku eşlemesi için gerekli): x(s) kapalı formülle hesaplanır.
 */
export function catenaryArch(p0: Vec, p1: Vec, length: number, outward: Vec, count = 64): Arch {
  const chord = dist(p0, p1);
  const axis = chord === 0 ? { x: 1, y: 0 } : normalize(sub(p1, p0));
  const n = Math.max(2, Math.floor(count));

  if (length <= chord || chord === 0) {
    const samples: CurveSample[] = [];
    for (let i = 0; i <= n; i++) {
      const s = (chord * i) / n;
      samples.push({ p: add(p0, mul(axis, s)), t: axis, s });
    }
    return { samples, length: chord, rise: 0, taut: true };
  }

  // Yerel çerçeve: kiriş x ekseninde, ortası orijinde. Kemer "yukarı"
  // (bulge) yönüne kalkar; bulge, kirişe dik ve outward ile aynı tarafta.
  let bulge = perp(axis);
  if (dot(bulge, outward) < 0) bulge = mul(bulge, -1);

  const half = chord / 2;
  const u = solveSinhRatio(length / chord); // u = half / a
  const a = half / u;
  const coshU = Math.cosh(u);
  const center = mid(p0, p1);
  const samples: CurveSample[] = [];

  for (let i = 0; i <= n; i++) {
    const s = (length * i) / n;
    // Yay uzunluğu: s(x) = a·sinh(x/a) + a·sinh(u)  →  x = a·asinh(s/a − sinh(u))
    const x = a * Math.asinh(s / a - Math.sinh(u));
    const sag = a * coshU - a * Math.cosh(x / a); // uçlarda 0, ortada en büyük
    const slope = -Math.sinh(x / a); // d(sag)/dx
    const p = add(center, add(mul(axis, x), mul(bulge, sag)));
    const t = normalize(add(axis, mul(bulge, slope)));
    samples.push({ p, t, s });
  }
  // Uçları tam noktalara oturt (kayan nokta hatası).
  samples[0].p = { ...p0 };
  samples[n].p = { ...p1 };
  return { samples, length, rise: a * coshU - a, taut: false };
}

/** Eğri boyunca `s` uzunluğundaki noktayı ve teğeti verir (uçların dışına teğet boyunca uzatır). */
export function pointAt(arch: Arch, s: number): CurveSample {
  const { samples } = arch;
  const first = samples[0];
  const last = samples[samples.length - 1];
  if (s <= 0) return { p: add(first.p, mul(first.t, s)), t: first.t, s };
  if (s >= last.s) return { p: add(last.p, mul(last.t, s - last.s)), t: last.t, s };
  let lo = 0;
  let hi = samples.length - 1;
  while (hi - lo > 1) {
    const m = (lo + hi) >> 1;
    if (samples[m].s <= s) lo = m;
    else hi = m;
  }
  const A = samples[lo];
  const B = samples[hi];
  const k = (s - A.s) / (B.s - A.s || 1);
  return {
    p: add(A.p, mul(sub(B.p, A.p), k)),
    t: normalize(add(mul(A.t, 1 - k), mul(B.t, k))),
    s,
  };
}

export function polylineLength(points: Vec[]): number {
  let total = 0;
  for (let i = 1; i < points.length; i++) total += dist(points[i - 1], points[i]);
  return total;
}

/**
 * Üçgenden üçgene afin dönüşüm: src[i] → dst[i]. Ağ (mesh) bükmede her
 * üçgen kendi dönüşümüyle çizilir; komşu üçgenler ortak kenarda birebir
 * buluştuğu için şerit yönteminin aksine boşluk kalmaz. Dejenere üçgende null.
 */
export function triangleAffine(src: [Vec, Vec, Vec], dst: [Vec, Vec, Vec]): Mat | null {
  const [s0, s1, s2] = src;
  const [d0, d1, d2] = dst;
  const sx1 = s1.x - s0.x;
  const sy1 = s1.y - s0.y;
  const sx2 = s2.x - s0.x;
  const sy2 = s2.y - s0.y;
  const det = sx1 * sy2 - sx2 * sy1;
  if (Math.abs(det) < 1e-9) return null;
  const dx1 = d1.x - d0.x;
  const dy1 = d1.y - d0.y;
  const dx2 = d2.x - d0.x;
  const dy2 = d2.y - d0.y;
  // [a c; b d] = D · S⁻¹
  const a = (dx1 * sy2 - dx2 * sy1) / det;
  const c = (dx2 * sx1 - dx1 * sx2) / det;
  const b = (dy1 * sy2 - dy2 * sy1) / det;
  const d = (dy2 * sx1 - dy1 * sx2) / det;
  return { a, b, c, d, e: d0.x - a * s0.x - c * s0.y, f: d0.y - b * s0.x - d * s0.y };
}

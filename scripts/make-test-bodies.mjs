// Atölye için çizimle üretilmiş TEST çanta gövdeleri (sapsız, önden görünüm).
// Gerçek fotoğraflar çekilene kadar kullanılır. Her gövde santimetre cinsinden
// tanımlanır; SVG ve takma noktaları AYNI ölçülerden üretildiği için noktalar
// çizimle birebir örtüşür.
//
//   node scripts/make-test-bodies.mjs
//
// Çıktı: public/workshop/test-bodies/*.svg ve manifest.json
// (backend-karargah/scripts/seed-workshop.js bu manifesti veritabanına yazar).
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const OUT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "public", "workshop", "test-bodies");
const S = 20; // piksel / cm
const M = 2; // kenar boşluğu (cm)

// --- Yol oluşturucu: hem SVG "d" yazar hem sınır kutusu için örnekler -------
class PathBuilder {
  constructor() { this.d = []; this.pts = []; this.cur = [0, 0]; this.start = [0, 0]; }
  M(x, y) { this.d.push(`M${f(x)} ${f(y)}`); this.cur = [x, y]; this.start = [x, y]; this.pts.push([x, y]); return this; }
  L(x, y) { this.d.push(`L${f(x)} ${f(y)}`); this.cur = [x, y]; this.pts.push([x, y]); return this; }
  Q(cx, cy, x, y) {
    const [x0, y0] = this.cur;
    for (let i = 1; i <= 40; i++) {
      const t = i / 40, u = 1 - t;
      this.pts.push([u * u * x0 + 2 * u * t * cx + t * t * x, u * u * y0 + 2 * u * t * cy + t * t * y]);
    }
    this.d.push(`Q${f(cx)} ${f(cy)} ${f(x)} ${f(y)}`); this.cur = [x, y]; return this;
  }
  C(c1x, c1y, c2x, c2y, x, y) {
    const [x0, y0] = this.cur;
    for (let i = 1; i <= 60; i++) {
      const t = i / 60, u = 1 - t;
      this.pts.push([
        u ** 3 * x0 + 3 * u * u * t * c1x + 3 * u * t * t * c2x + t ** 3 * x,
        u ** 3 * y0 + 3 * u * u * t * c1y + 3 * u * t * t * c2y + t ** 3 * y,
      ]);
    }
    this.d.push(`C${f(c1x)} ${f(c1y)} ${f(c2x)} ${f(c2y)} ${f(x)} ${f(y)}`); this.cur = [x, y]; return this;
  }
  Z() { this.d.push("Z"); this.cur = this.start; return this; }
  toString() { return this.d.join(" "); }
  bbox() {
    const xs = this.pts.map((p) => p[0]), ys = this.pts.map((p) => p[1]);
    return { x0: Math.min(...xs), y0: Math.min(...ys), x1: Math.max(...xs), y1: Math.max(...ys) };
  }
}
const f = (n) => Number(n.toFixed(3)).toString();
/** Simetrik ikinci derece Bezier üst kenarında x için y (x doğrusal olduğunda). */
const quadY = (x0, x1, yEnd, yCtrl, x) => {
  const t = (x - x0) / (x1 - x0), u = 1 - t;
  return u * u * yEnd + 2 * u * t * yCtrl + t * t * yEnd;
};
/** Rengi açar (+) ya da koyulaştırır (-). */
const shade = (hex, amt) => {
  const n = parseInt(hex.slice(1), 16);
  const ch = (v) => Math.max(0, Math.min(255, Math.round(amt >= 0 ? v + (255 - v) * amt : v * (1 + amt))));
  return `#${[(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => ch(v).toString(16).padStart(2, "0")).join("")}`;
};

// --- Dokular (cm biriminde desenler) ----------------------------------------
const textures = {
  leather: (c) => `
    <pattern id="tex" width="0.7" height="0.7" patternUnits="userSpaceOnUse">
      <rect width="0.7" height="0.7" fill="${c}"/>
      <circle cx="0.15" cy="0.2" r="0.05" fill="#000" opacity="0.07"/>
      <circle cx="0.5" cy="0.45" r="0.06" fill="#000" opacity="0.06"/>
      <circle cx="0.32" cy="0.6" r="0.04" fill="#fff" opacity="0.06"/>
      <circle cx="0.62" cy="0.12" r="0.035" fill="#fff" opacity="0.05"/>
    </pattern>`,
  suede: (c) => `
    <pattern id="tex" width="0.36" height="0.36" patternUnits="userSpaceOnUse">
      <rect width="0.36" height="0.36" fill="${c}"/>
      <circle cx="0.08" cy="0.1" r="0.05" fill="#fff" opacity="0.06"/>
      <circle cx="0.26" cy="0.24" r="0.06" fill="#000" opacity="0.06"/>
    </pattern>`,
  straw: (c) => `
    <pattern id="tex" width="1.6" height="1.6" patternUnits="userSpaceOnUse">
      <rect width="1.6" height="1.6" fill="${shade(c, -0.12)}"/>
      <rect x="0.05" y="0.05" width="0.7" height="0.7" rx="0.12" fill="${c}"/>
      <rect x="0.85" y="0.85" width="0.7" height="0.7" rx="0.12" fill="${c}"/>
      <rect x="0.85" y="0.05" width="0.7" height="0.7" rx="0.12" fill="${shade(c, 0.12)}"/>
      <rect x="0.05" y="0.85" width="0.7" height="0.7" rx="0.12" fill="${shade(c, 0.12)}"/>
      <path d="M0.1 0.25H0.7M0.1 0.55H0.7M1.05 0.9V1.5M1.35 0.9V1.5" stroke="${shade(c, -0.25)}" stroke-width="0.04" opacity="0.5"/>
      <path d="M0.95 0.25H1.5M0.95 0.55H1.5M0.25 0.9V1.5M0.55 0.9V1.5" stroke="${shade(c, -0.2)}" stroke-width="0.04" opacity="0.35"/>
    </pattern>`,
  crochet: (c) => `
    <pattern id="tex" width="0.9" height="0.72" patternUnits="userSpaceOnUse">
      <rect width="0.9" height="0.72" fill="${shade(c, -0.3)}"/>
      <path d="M0.08 0.08 Q0.2 0.5 0.45 0.66 Q0.7 0.5 0.82 0.08" fill="none" stroke="${c}" stroke-width="0.26" stroke-linecap="round"/>
      <path d="M0.12 0.1 Q0.22 0.42 0.45 0.56" fill="none" stroke="${shade(c, 0.22)}" stroke-width="0.07" stroke-linecap="round"/>
    </pattern>`,
  macrame: (c) => `
    <pattern id="tex" width="2.2" height="2.2" patternUnits="userSpaceOnUse">
      <rect width="2.2" height="2.2" fill="${shade(c, -0.22)}"/>
      <path d="M0 0L2.2 2.2M2.2 0L0 2.2" stroke="${c}" stroke-width="0.32" stroke-linecap="round"/>
      <path d="M0 0L2.2 2.2" stroke="${shade(c, 0.15)}" stroke-width="0.08" opacity="0.8"/>
      <circle cx="1.1" cy="1.1" r="0.34" fill="${c}"/>
      <circle cx="1.04" cy="1.03" r="0.14" fill="${shade(c, 0.2)}"/>
      <circle cx="0" cy="0" r="0.34" fill="${c}"/><circle cx="2.2" cy="0" r="0.34" fill="${c}"/>
      <circle cx="0" cy="2.2" r="0.34" fill="${c}"/><circle cx="2.2" cy="2.2" r="0.34" fill="${c}"/>
    </pattern>`,
  canvas: (c) => `
    <pattern id="tex" width="0.2" height="0.2" patternUnits="userSpaceOnUse">
      <rect width="0.2" height="0.2" fill="${c}"/>
      <path d="M0 0.05H0.2M0.05 0V0.2" stroke="#000" stroke-width="0.03" opacity="0.06"/>
    </pattern>`,
  velvet: (c) => `
    <radialGradient id="tex" cx="0.4" cy="0.35" r="0.75">
      <stop offset="0" stop-color="${shade(c, 0.25)}"/>
      <stop offset="0.55" stop-color="${c}"/>
      <stop offset="1" stop-color="${shade(c, -0.35)}"/>
    </radialGradient>`,
};

// Metal parçalar (halka, toka) için ortak çizimler.
const gold = `<linearGradient id="gold" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f4dc8a"/><stop offset="0.5" stop-color="#c79a35"/><stop offset="1" stop-color="#8f6a1c"/></linearGradient>`;
const dRing = (x, y, r = 0.55) =>
  `<path d="M${f(x - r)} ${f(y + r * 0.6)} L${f(x - r)} ${f(y)} A${f(r)} ${f(r)} 0 0 1 ${f(x + r)} ${f(y)} L${f(x + r)} ${f(y + r * 0.6)}" fill="none" stroke="url(#gold)" stroke-width="0.16"/>` +
  `<rect x="${f(x - r - 0.25)}" y="${f(y + r * 0.45)}" width="${f(2 * r + 0.5)}" height="0.75" rx="0.12" fill="#000" opacity="0.25"/>`;
const stitch = (d, color, w = 0.05) =>
  `<path d="${d}" fill="none" stroke="${color}" stroke-width="${w}" stroke-dasharray="0.22 0.14" opacity="0.75"/>`;

// --- Gövdeler ------------------------------------------------------------------
// Her gövde: outline (PathBuilder), detaylar (SVG), takma noktaları (cm).
const bodies = [];

// 1) Tote: üstte 40 cm, altta 35 cm, 33 cm boy.
{
  const p = new PathBuilder().M(0, 0).L(40, 0).L(37.6, 31.4).Q(37.45, 33, 35.9, 33).L(4.1, 33).Q(2.55, 33, 2.4, 31.4).Z();
  const c = "#a8723f";
  bodies.push({
    slug: "tote", kind: "tote", name: "Tote — test çizimi", material: "Deri", color: "Taba", sizeLabel: "large",
    depthCm: 14, texture: "leather", base: c, outline: p,
    details: `
      <rect x="0" y="0" width="40" height="1.8" fill="${shade(c, -0.18)}"/>
      ${stitch("M0.4 1.45H39.6", shade(c, 0.45))}
      ${stitch("M2.9 30.6 H37.1", shade(c, 0.35))}
      <path d="M8 1.8 L9.3 31.5 M32 1.8 L30.7 31.5" stroke="#000" stroke-width="0.06" opacity="0.15"/>`,
    anchors: [
      { role: "handle_left", x: 20 - 8.8, y: 0.6, angle: -90 },
      { role: "handle_right", x: 20 + 8.8, y: 0.6, angle: -90 },
      { role: "mouth_left", x: 0.2, y: 0, angle: -90 },
      { role: "mouth_right", x: 39.8, y: 0, angle: -90 },
    ],
  });
}

// 2) Omuz çantası: 30 × 22, üst kenar hafif kavisli, fermuarlı.
{
  const top = (x) => quadY(1.4, 28.6, 0.55, -0.55, x);
  const p = new PathBuilder().M(0.6, 1.2).Q(0.6, 0.6, 1.4, 0.55).Q(15, -0.55, 28.6, 0.55).Q(29.4, 0.6, 29.4, 1.2)
    .L(30, 19).Q(30, 22, 27, 22).L(3, 22).Q(0, 22, 0, 19).Z();
  const c = "#2b2a2e";
  bodies.push({
    slug: "shoulder", kind: "shoulder", name: "Omuz çantası — test çizimi", material: "Deri", color: "Siyah",
    sizeLabel: "medium", depthCm: 11, texture: "leather", base: c, outline: p,
    details: `
      <path d="M2 2 Q15 0.95 28 2" fill="none" stroke="#9a9aa0" stroke-width="0.28" stroke-dasharray="0.1 0.08"/>
      <rect x="25.2" y="1.75" width="0.5" height="1.6" rx="0.15" fill="#c9c9cf"/>
      ${stitch("M1.6 4 Q15 3 28.4 4 L28.8 19.2 Q28.8 20.8 27 20.8 L3 20.8 Q1.2 20.8 1.2 19.2 Z", "#6d6c72")}
      ${dRing(1.25, 0.95, 0.5)}${dRing(28.75, 0.95, 0.5)}`,
    anchors: [
      { role: "handle_left", x: 15 - 6.6, y: top(15 - 6.6) + 0.3, angle: -90 },
      { role: "handle_right", x: 15 + 6.6, y: top(15 + 6.6) + 0.3, angle: -90 },
      { role: "ring_left", x: 1.25, y: 0.75, angle: -90 },
      { role: "ring_right", x: 28.75, y: 0.75, angle: -90 },
    ],
  });
}

// 3) Baget: 27 × 13, kapaklı ve tokalı.
{
  const p = new PathBuilder().M(2, 0).L(25, 0).Q(27, 0, 27, 2).L(27, 9).Q(27, 13, 23, 13).L(4, 13).Q(0, 13, 0, 9).L(0, 2).Q(0, 0, 2, 0).Z();
  const c = "#7a1f2b";
  bodies.push({
    slug: "baguette", kind: "baguette", name: "Baget — test çizimi", material: "Süet", color: "Bordo",
    sizeLabel: "small", depthCm: 7, texture: "suede", base: c, outline: p,
    details: `
      <path d="M0 0.6 L27 0.6 L27 7 Q27 8.4 25.6 8.4 L1.4 8.4 Q0 8.4 0 7 Z" fill="${shade(c, 0.08)}"/>
      <path d="M0 8.4 L27 8.4" stroke="#000" stroke-width="0.1" opacity="0.35"/>
      ${stitch("M0.6 7.6 H26.4", shade(c, 0.4))}
      <rect x="11.6" y="6.6" width="3.8" height="2.6" rx="0.5" fill="url(#gold)"/>
      <rect x="12.3" y="7.25" width="2.4" height="1.3" rx="0.25" fill="${shade(c, -0.2)}"/>
      ${dRing(0.9, 1.9, 0.45)}${dRing(26.1, 1.9, 0.45)}`,
    anchors: [
      { role: "handle_left", x: 13.5 - 9.7, y: 0.6, angle: -90 },
      { role: "handle_right", x: 13.5 + 9.7, y: 0.6, angle: -90 },
      { role: "ring_left", x: 0.9, y: 1.7, angle: -90 },
      { role: "ring_right", x: 26.1, y: 1.7, angle: -90 },
    ],
  });
}

// 4) Hobo: hilal biçimi, 36 × 28; sap iki uçtaki boynuzlardan takılır.
{
  const p = new PathBuilder().M(3, 0).Q(18, 14, 33, 0).C(35.6, 4, 36.4, 12, 34, 19).C(31, 26, 24, 28, 18, 28)
    .C(12, 28, 5, 26, 2, 19).C(-0.4, 12, 0.4, 4, 3, 0).Z();
  const c = "#8a7262";
  bodies.push({
    slug: "hobo", kind: "hobo", name: "Hobo — test çizimi", material: "Süet", color: "Vizon",
    sizeLabel: "large", depthCm: 12, texture: "suede", base: c, outline: p,
    details: `
      <path d="M12 6.4 Q13 14 11 22 M18 7 Q18 16 18 26 M24 6.4 Q23 14 25 22" fill="none" stroke="#000" stroke-width="0.12" opacity="0.13"/>
      <path d="M12.3 6.5 Q13.2 14 11.3 22 M24.3 6.5 Q23.3 14 25.3 22" fill="none" stroke="#fff" stroke-width="0.08" opacity="0.1"/>
      ${stitch("M4 1.6 Q18 14.6 32 1.6", shade(c, 0.35))}`,
    anchors: [
      { role: "handle_left", x: 3.05, y: 0.35, angle: -100 },
      { role: "handle_right", x: 32.95, y: 0.35, angle: -80 },
    ],
  });
}

// 5) Kova: silindir, 23 × 28, büzgü ipli ağız (ağız elipsi önden hafif görünür).
{
  const p = new PathBuilder().M(0, 1.6).Q(0, 0, 11.5, 0).Q(23, 0, 23, 1.6).L(22, 25.8).Q(21.8, 28, 11.5, 28).Q(1.2, 28, 1, 25.8).Z();
  const c = "#9c5a2c";
  const eyelets = [3, 6.5, 10, 13, 16.5, 20].map((x) => `<circle cx="${x}" cy="${f(2.6 + 0.35 * Math.sin((x / 23) * Math.PI))}" r="0.32" fill="url(#gold)"/>`).join("");
  bodies.push({
    slug: "bucket", kind: "bucket", name: "Kova — test çizimi", material: "Deri", color: "Konyak",
    sizeLabel: "medium", depthCm: 23, texture: "leather", base: c, outline: p,
    details: `
      <path d="M0.6 1.6 Q0.6 0.55 11.5 0.55 Q22.4 0.55 22.4 1.6 Q22.4 2.4 11.5 2.4 Q0.6 2.4 0.6 1.6 Z" fill="#1d1510" opacity="0.85"/>
      <path d="M0 1.6 Q0 3.4 11.5 3.4 Q23 3.4 23 1.6" fill="none" stroke="${shade(c, -0.3)}" stroke-width="0.18"/>
      ${eyelets}
      <path d="M3 2.6 Q11.5 3.6 20 2.6" fill="none" stroke="#e9dcc3" stroke-width="0.16" stroke-dasharray="1.2 2.3"/>
      <path d="M11.5 3.2 Q11 6 10.4 8.2 M11.5 3.2 Q12.2 6 12.8 8.6" fill="none" stroke="#e9dcc3" stroke-width="0.16"/>
      <circle cx="10.4" cy="8.4" r="0.32" fill="url(#gold)"/><circle cx="12.8" cy="8.8" r="0.32" fill="url(#gold)"/>
      ${stitch("M1.5 24.6 Q11.5 26.6 21.5 24.6", shade(c, 0.4))}`,
    anchors: [
      { role: "handle_left", x: 11.5 - 6.9, y: 3.0, angle: -90 },
      { role: "handle_right", x: 11.5 + 6.9, y: 3.0, angle: -90 },
      { role: "mouth_left", x: 0.4, y: 1.6, angle: -90 },
      { role: "mouth_right", x: 22.6, y: 1.6, angle: -90 },
      { role: "ring_left", x: 0.2, y: 2.2, angle: -90 },
      { role: "ring_right", x: 22.8, y: 2.2, angle: -90 },
    ],
  });
}

// 6) Postacı (kapaklı): 28 × 20, kapak 13 cm'ye iner, ortada manyetik kapama.
{
  const p = new PathBuilder().M(1, 0).L(27, 0).Q(28, 0, 28, 1).L(28, 18).Q(28, 20, 26, 20).L(2, 20).Q(0, 20, 0, 18).L(0, 1).Q(0, 0, 1, 0).Z();
  const c = "#4a3427";
  bodies.push({
    slug: "messenger", kind: "messenger", name: "Postacı (kapaklı) — test çizimi", material: "Deri", color: "Kahverengi",
    sizeLabel: "medium", depthCm: 9, texture: "leather", base: c, outline: p,
    details: `
      <path d="M0 0.4 L28 0.4 L28 10 Q28 13 25 13 L3 13 Q0 13 0 10 Z" fill="${shade(c, 0.12)}"/>
      <path d="M0 13 Q0 13.4 0.5 13.5 L27.5 13.5 Q28 13.4 28 13" fill="#000" opacity="0.25"/>
      ${stitch("M0.7 1 L27.3 1 L27.3 10 Q27.3 12.3 25 12.3 L3 12.3 Q0.7 12.3 0.7 10 Z", shade(c, 0.45))}
      <ellipse cx="14" cy="12.4" rx="1" ry="0.7" fill="url(#gold)"/>
      ${stitch("M1.2 18.8 H26.8", shade(c, 0.35))}
      ${dRing(0.35, 1.2, 0.45)}${dRing(27.65, 1.2, 0.45)}`,
    anchors: [
      { role: "handle_left", x: 14 - 5.6, y: 0.5, angle: -90 },
      { role: "handle_right", x: 14 + 5.6, y: 0.5, angle: -90 },
      { role: "ring_left", x: 0.35, y: 1.0, angle: -90 },
      { role: "ring_right", x: 27.65, y: 1.0, angle: -90 },
      { role: "flap_center", x: 14, y: 12.4, angle: 90 },
    ],
  });
}

// 7) Çapraz / kamera çantası: 21 × 14, kemerli fermuar, ön cep.
{
  const p = new PathBuilder().M(2.5, 0).L(18.5, 0).Q(21, 0, 21, 2.5).L(21, 11.5).Q(21, 14, 18.5, 14).L(2.5, 14).Q(0, 14, 0, 11.5).L(0, 2.5).Q(0, 0, 2.5, 0).Z();
  const c = "#e6d8bd";
  bodies.push({
    slug: "crossbody", kind: "crossbody", name: "Çapraz (kamera) — test çizimi", material: "Suni deri", color: "Krem",
    sizeLabel: "small", depthCm: 7, texture: "leather", base: c, outline: p,
    details: `
      <path d="M1.5 1.4 Q10.5 0.4 19.5 1.4" fill="none" stroke="#b3a27f" stroke-width="0.26" stroke-dasharray="0.1 0.08"/>
      <path d="M1.4 6 H19.6 V11.6 Q19.6 12.8 18.4 12.8 H2.6 Q1.4 12.8 1.4 11.6 Z" fill="${shade(c, -0.06)}"/>
      ${stitch("M1.9 6.5 H19.1 V11.4 Q19.1 12.3 18.2 12.3 H2.8 Q1.9 12.3 1.9 11.4 Z", shade(c, -0.35))}
      <rect x="16.8" y="1.05" width="0.45" height="1.4" rx="0.15" fill="url(#gold)"/>
      ${dRing(0.45, 1.1, 0.42)}${dRing(20.55, 1.1, 0.42)}`,
    anchors: [
      { role: "ring_left", x: 0.45, y: 0.9, angle: -90 },
      { role: "ring_right", x: 20.55, y: 0.9, angle: -90 },
      { role: "handle_left", x: 10.5 - 5.25, y: 0.4, angle: -90 },
      { role: "handle_right", x: 10.5 + 5.25, y: 0.4, angle: -90 },
    ],
  });
}

// 8) Hasır sepet: 40 × 32, örgü bant ağız, oval dip.
{
  const p = new PathBuilder().M(0, 0).L(40, 0).L(40, 2.2).C(39, 14, 38, 26, 33, 30.5).Q(31, 32, 27, 32).L(13, 32).Q(9, 32, 7, 30.5).C(2, 26, 1, 14, 0, 2.2).Z();
  const c = "#d9b97a";
  const braid = Array.from({ length: 27 }, (_, i) => `<ellipse cx="${f(0.75 + i * 1.5)}" cy="1.1" rx="0.85" ry="0.62" transform="rotate(-28 ${f(0.75 + i * 1.5)} 1.1)" fill="${shade(c, i % 2 ? 0.1 : -0.05)}" stroke="${shade(c, -0.3)}" stroke-width="0.05"/>`).join("");
  bodies.push({
    slug: "basket", kind: "basket", name: "Hasır sepet — test çizimi", material: "Hasır", color: "Doğal",
    sizeLabel: "large", depthCm: 18, texture: "straw", base: c, outline: p,
    details: `<rect x="0" y="0" width="40" height="2.2" fill="${shade(c, -0.1)}"/>${braid}
      <path d="M0.3 2.4 H39.7" stroke="#000" stroke-width="0.1" opacity="0.25"/>`,
    anchors: [
      { role: "handle_left", x: 20 - 9.6, y: 0.8, angle: -90 },
      { role: "handle_right", x: 20 + 9.6, y: 0.8, angle: -90 },
      { role: "mouth_left", x: 0.4, y: 0.6, angle: -90 },
      { role: "mouth_right", x: 39.6, y: 0.6, angle: -90 },
    ],
  });
}

// 9) Örgü çanta (kağıt ip): 32 × 28, yumuşak yuvarlak dip.
{
  const p = new PathBuilder().M(0.4, 0).L(31.6, 0).C(32.4, 8, 32.2, 18, 30, 23.5).Q(28, 28, 22, 28).L(10, 28).Q(4, 28, 2, 23.5).C(-0.2, 18, -0.4, 8, 0.4, 0).Z();
  const c = "#c8a676";
  bodies.push({
    slug: "knit", kind: "knit", name: "Örgü (kağıt ip) — test çizimi", material: "Kağıt ip", color: "Kraft",
    sizeLabel: "medium", depthCm: 10, texture: "crochet", base: c, outline: p,
    details: `<rect x="0" y="0" width="32" height="1.5" fill="${shade(c, -0.12)}"/>
      <path d="M0.3 0.45 H31.7 M0.3 1.05 H31.7" stroke="${shade(c, 0.2)}" stroke-width="0.22" stroke-dasharray="0.5 0.2"/>`,
    anchors: [
      { role: "handle_left", x: 16 - 7.7, y: 0.6, angle: -90 },
      { role: "handle_right", x: 16 + 7.7, y: 0.6, angle: -90 },
      { role: "mouth_left", x: 0.5, y: 0, angle: -90 },
      { role: "mouth_right", x: 31.5, y: 0, angle: -90 },
    ],
  });
}

// 10) Makrome çanta: 28 × 32 (püsküller dahil), aşağı doğru daralan ağ.
{
  const p = new PathBuilder().M(0.6, 0).L(27.4, 0).C(28.4, 9, 27, 18, 22.5, 24).Q(18, 29, 14, 29).Q(10, 29, 5.5, 24).C(1, 18, -0.4, 9, 0.6, 0).Z();
  const c = "#efe5cf";
  const fringe = Array.from({ length: 9 }, (_, i) => {
    const x = 10 + i;
    return `<path d="M${x} 28.4 Q${f(x + 0.2)} 30.4 ${f(x - 0.1 + (i % 3) * 0.1)} 32" fill="none" stroke="${shade(c, -0.08)}" stroke-width="0.28" stroke-linecap="round"/>`;
  }).join("");
  bodies.push({
    slug: "macrame", kind: "macrame", name: "Makrome — test çizimi", material: "Makrome ipi", color: "Ekru",
    sizeLabel: "medium", depthCm: 8, texture: "macrame", base: c, outline: p, extraBbox: { y1: 32 },
    details: `<rect x="0" y="0" width="28" height="1.6" fill="${c}"/>
      <path d="M0.4 0.5 H27.6 M0.4 1.1 H27.6" stroke="${shade(c, -0.15)}" stroke-width="0.12" stroke-dasharray="0.4 0.15"/>`,
    after: fringe,
    anchors: [
      { role: "handle_left", x: 14 - 6.7, y: 0.6, angle: -90 },
      { role: "handle_right", x: 14 + 6.7, y: 0.6, angle: -90 },
      { role: "mouth_left", x: 0.8, y: 0, angle: -90 },
      { role: "mouth_right", x: 27.2, y: 0, angle: -90 },
    ],
  });
}

// 11) Burslu çanta: ağız 20 cm (x 4-24, 20 cm'lik burslarla birebir), gövde 28 × 22, büzgülü.
{
  const p = new PathBuilder().M(4, 0).L(24, 0).C(27, 2.5, 28.4, 8, 27.6, 14).Q(26.6, 22, 14, 22).Q(1.4, 22, 0.4, 14).C(-0.4, 8, 1, 2.5, 4, 0).Z();
  const c = "#24315c";
  const folds = [6, 9, 12, 16, 19, 22].map((x, i) => `<path d="M${x} 0.3 Q${f(x + (i < 3 ? -1.4 : 1.4))} 7 ${f(x + (i < 3 ? -2.2 : 2.2))} 14" fill="none" stroke="#000" stroke-width="0.16" opacity="0.18"/><path d="M${f(x + 0.3)} 0.3 Q${f(x + 0.3 + (i < 3 ? -1.4 : 1.4))} 7 ${f(x + 0.3 + (i < 3 ? -2.2 : 2.2))} 14" fill="none" stroke="#fff" stroke-width="0.1" opacity="0.1"/>`).join("");
  bodies.push({
    slug: "frame", kind: "frame", name: "Burslu çanta — test çizimi", material: "Kadife", color: "Lacivert",
    sizeLabel: "medium", depthCm: 10, texture: "velvet", base: c, outline: p,
    details: folds,
    anchors: [
      { role: "mouth_left", x: 4, y: 0, angle: -90 },
      { role: "mouth_right", x: 24, y: 0, angle: -90 },
      { role: "handle_left", x: 4, y: 0, angle: -90 },
      { role: "handle_right", x: 24, y: 0, angle: -90 },
    ],
  });
}

// --- SVG üretimi -------------------------------------------------------------------
mkdirSync(OUT, { recursive: true });
const manifest = [];

bodies.forEach((b, index) => {
  const bb = b.outline.bbox();
  if (b.extraBbox?.y1) bb.y1 = Math.max(bb.y1, b.extraBbox.y1);
  // Çizim (0,0)'dan başlamayabilir: sınır kutusunu kenar boşluğuna hizala.
  const ox = M - bb.x0, oy = M - bb.y0;
  const wCm = bb.x1 - bb.x0, hCm = bb.y1 - bb.y0;
  const W = Math.round((wCm + 2 * M) * S), H = Math.round((hCm + 2 * M) * S);
  const id = `test-${b.slug}`;

  const svg = `<?xml version="1.0" encoding="UTF-8"?>
<!-- PNR atölye TEST gövdesi: ${b.name}. scripts/make-test-bodies.mjs tarafından üretildi, elle düzenlemeyin. -->
<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
  <defs>
    ${textures[b.texture](b.base)}
    ${gold}
    <linearGradient id="vol" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#fff" stop-opacity="0.16"/>
      <stop offset="0.35" stop-color="#fff" stop-opacity="0"/>
      <stop offset="0.75" stop-color="#000" stop-opacity="0.08"/>
      <stop offset="1" stop-color="#000" stop-opacity="0.3"/>
    </linearGradient>
    <linearGradient id="side" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stop-color="#000" stop-opacity="0.28"/>
      <stop offset="0.12" stop-color="#000" stop-opacity="0.06"/>
      <stop offset="0.5" stop-color="#000" stop-opacity="0"/>
      <stop offset="0.88" stop-color="#000" stop-opacity="0.06"/>
      <stop offset="1" stop-color="#000" stop-opacity="0.28"/>
    </linearGradient>
    <clipPath id="body"><path d="${b.outline}"/></clipPath>
  </defs>
  <g transform="scale(${S}) translate(${f(ox)} ${f(oy)})">
    <path d="${b.outline}" fill="url(#tex)"/>
    <g clip-path="url(#body)">
      ${b.details}
      <rect x="${f(bb.x0)}" y="${f(bb.y0)}" width="${f(wCm)}" height="${f(hCm)}" fill="url(#vol)"/>
      <rect x="${f(bb.x0)}" y="${f(bb.y0)}" width="${f(wCm)}" height="${f(hCm)}" fill="url(#side)"/>
    </g>
    <path d="${b.outline}" fill="none" stroke="${shade(b.base, -0.45)}" stroke-width="0.07" stroke-linejoin="round"/>
    ${b.after ?? ""}
  </g>
</svg>
`;
  writeFileSync(path.join(OUT, `${b.slug}.svg`), svg);

  const nx = (x) => Number(((x + ox) * S / W).toFixed(5));
  const ny = (y) => Number(((y + oy) * S / H).toFixed(5));
  manifest.push({
    id,
    name: b.name,
    kind: b.kind,
    material: b.material,
    color: b.color,
    sizeLabel: b.sizeLabel,
    widthCm: Number(wCm.toFixed(2)),
    heightCm: Number(hCm.toFixed(2)),
    depthCm: b.depthCm,
    view: "front",
    imageUrl: `/workshop/test-bodies/${b.slug}.svg`,
    imageWidth: W,
    imageHeight: H,
    bodyBox: { x: nx(bb.x0), y: ny(bb.y0), w: Number((wCm * S / W).toFixed(5)), h: Number((hCm * S / H).toFixed(5)) },
    anchors: b.anchors.map((a) => ({ role: a.role, x: nx(a.x), y: ny(a.y), angle: a.angle })),
    isTest: true,
    published: true,
    sortOrder: index,
  });
  console.log(`${b.slug.padEnd(10)} ${wCm.toFixed(1)} × ${hCm.toFixed(1)} cm  ${W}×${H}px  ${b.anchors.length} nokta`);
});

writeFileSync(path.join(OUT, "manifest.json"), JSON.stringify(manifest, null, 2) + "\n");
console.log(`\n${manifest.length} gövde yazıldı: ${OUT}`);

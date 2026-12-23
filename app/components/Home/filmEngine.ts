/*
 * Ana sayfa filmi: kaydırma ilerlemesi (0–1) neyse sahne odur. Video yok;
 * gerçek ürün katmanları (public/home) tuvale çizilir, bu yüzden ileri ve
 * geri kaydırmak aynı akıcılıktadır ve görüntü her boyutta nettir.
 *
 * Ölçüler film.json'daki 1280 × 1855'lik "birim" uzayındadır.
 */

/** Gövdenin birim uzayındaki kutusu. */
const BODY = { x: 122, y: 953, w: 1038, h: 595, cx: 641, cy: 1250 };
const FULL_H = 1263;
/** Örgü sırası sayısı ve (alttan üste) her sıranın sol/sağ kenarı. */
const ROWS = 24;
const ROW_H = BODY.h / ROWS;
const EDGES: [number, number][] = [
  [447, 840], [363, 918], [332, 947], [296, 984], [274, 1007], [256, 1024], [240, 1040], [226, 1053],
  [213, 1066], [200, 1079], [191, 1089], [181, 1098], [172, 1108], [165, 1116], [157, 1123], [150, 1131],
  [145, 1137], [139, 1143], [133, 1147], [128, 1151], [125, 1154], [123, 1157], [124, 1154], [124, 1154],
];
const STITCH = 24;
/** Fotoğraftaki (kolda.webp) çantanın yeri: orta ve gövde eni, fotoğrafa oranla. */
const PHOTO_BAG = { cx: 0.4945, cy: 0.655, w: 0.671, ratio: 895 / 1120 };

export type LayerName =
  | "govde" | "kulp" | "kulp-takili" | "kilit" | "kilit-takili" | "sus" | "sus-takili"
  | "son-0" | "son-1" | "son-2" | "son-3" | "yumak";

const BOX: Record<Exclude<LayerName, "yumak">, [number, number, number, number]> = {
  govde: [122, 953, 1038, 595],
  kulp: [302, 285, 655, 865],
  "kulp-takili": [302, 285, 655, 891],
  kilit: [590, 933, 106, 291],
  "kilit-takili": [589, 933, 107, 291],
  sus: [221, 1056, 177, 364],
  "sus-takili": [221, 1056, 177, 364],
  "son-0": [122, 285, 1038, 1263],
  "son-1": [122, 285, 1038, 1263],
  "son-2": [122, 285, 1038, 1263],
  "son-3": [122, 285, 1038, 1263],
};
/** İlk karede gerekenler; renkler arkadan iner. */
export const FIRST_LAYERS: LayerName[] = ["govde", "kulp", "yumak", "kilit", "sus", "kulp-takili", "kilit-takili", "sus-takili"];
export const LATE_LAYERS: LayerName[] = ["son-0", "son-1", "son-2", "son-3"];

type RGB = [number, number, number];
const rgb = (h: string): RGB => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)) as RGB;
export const css = (c: RGB) => `rgb(${c.map(Math.round).join(" ")})`;
const mix = (a: RGB, b: RGB, t: number): RGB => [0, 1, 2].map((i) => a[i] + (b[i] - a[i]) * t) as RGB;

/** Renk perdesi: çanta görseli, fon ve yazı rengi. İlk ve son kare aynı (nar fon, ekru çanta). */
export const SCENES: { layer: LayerName; ground: RGB; ink: RGB }[] = [
  { layer: "son-0", ground: rgb("#8e0606"), ink: rgb("#fdf1ec") },
  { layer: "son-1", ground: rgb("#e2aca1"), ink: rgb("#43080a") },
  { layer: "son-2", ground: rgb("#1f2a44"), ink: rgb("#fdf1ec") },
  { layer: "son-3", ground: rgb("#5a5932"), ink: rgb("#fdf1ec") },
  { layer: "son-0", ground: rgb("#8e0606"), ink: rgb("#fdf1ec") },
];
export const WIPES: [number, number][] = [[0.745, 0.778], [0.79, 0.823], [0.835, 0.868], [0.88, 0.913]];
export const MATCH: [number, number] = [0.918, 0.975];

export const clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const lin = (t: number, a: number, b: number) => clamp((t - a) / (b - a));
const smooth = (u: number) => u * u * (3 - 2 * u);
const outCubic = (u: number) => 1 - Math.pow(1 - u, 3);
const lerp = (a: number, b: number, u: number) => a + (b - a) * u;
export const seg = (t: number, a: number, b: number) => smooth(lin(t, a, b));

const WALL = rgb("#6b1b20");

/** Kamera: [an, x, y, ölçek]; x, y ekranın oranı, gövdenin ortası. */
type Key = [number, number, number, number];
const WIDE: Key[] = [
  [0, 0.7, 0.745, 1], [0.08, 0.7, 0.73, 1.02], [0.19, 0.75, 0.6, 1.6], [0.31, 0.74, 0.62, 1.5], [0.41, 0.7, 0.735, 1.02],
  [0.54, 0.69, 0.73, 1], [0.62, 0.72, 0.56, 1.45], [0.69, 0.72, 0.56, 1.45], [0.745, 0.5, 0.752, 1.02], [0.913, 0.5, 0.752, 1.02],
];
const TALL: Key[] = [
  [0, 0.53, 0.78, 1], [0.08, 0.53, 0.77, 1.02], [0.19, 0.64, 0.6, 1.42], [0.31, 0.63, 0.62, 1.36], [0.41, 0.5, 0.78, 1],
  [0.54, 0.5, 0.78, 1], [0.62, 0.5, 0.785, 1.07], [0.69, 0.5, 0.785, 1.07], [0.745, 0.5, 0.76, 1.08], [0.913, 0.5, 0.76, 1.08],
];
/** Anahtar kareler arasında durmadan akan (monoton Hermite) ara değer. */
function camera(keys: Key[], t: number, k: 1 | 2 | 3) {
  const n = keys.length;
  if (t <= keys[0][0]) return keys[0][k];
  if (t >= keys[n - 1][0]) return keys[n - 1][k];
  let i = 0;
  while (t > keys[i + 1][0]) i++;
  const slope = (j: number) => (keys[j + 1][k] - keys[j][k]) / (keys[j + 1][0] - keys[j][0]);
  const tan = (j: number) => {
    if (j === 0 || j === n - 1) return 0;
    const a = slope(j - 1), b = slope(j);
    return a * b <= 0 ? 0 : (2 * a * b) / (a + b);
  };
  const h = keys[i + 1][0] - keys[i][0];
  const u = (t - keys[i][0]) / h, u2 = u * u, u3 = u2 * u;
  return (
    (2 * u3 - 3 * u2 + 1) * keys[i][k] + (u3 - 2 * u2 + u) * h * tan(i) +
    (-2 * u3 + 3 * u2) * keys[i + 1][k] + (u3 - u2) * h * tan(i + 1)
  );
}

/** k sıra örülmüşken gövdenin sınırı; sıradaki ilmeğin ucunu döndürür. */
function knitPath(ctx: CanvasRenderingContext2D, k: number, top = BODY.y - 4) {
  const r = Math.min(ROWS - 1, Math.floor(k));
  const f = k >= ROWS ? 1 : k - r;
  const [l, rt] = EDGES[r];
  const ltr = r % 2 === 0;
  const tip = ltr ? lerp(l, rt, f) : lerp(rt, l, f);
  const base = BODY.y + BODY.h;
  const lo = base - r * ROW_H;
  const hi = k >= ROWS ? top : base - (r + 1) * ROW_H;
  const x0 = BODY.x - 12, x1 = BODY.x + BODY.w + 12;
  const bumps = (from: number, to: number, y: number) => {
    for (let x = from; x < to; x += STITCH) ctx.quadraticCurveTo(x + STITCH / 2, y - 9, Math.min(x + STITCH, to), y);
  };
  ctx.beginPath();
  ctx.moveTo(x0, base + 14);
  ctx.lineTo(x0, ltr ? hi : lo);
  bumps(x0, tip, ltr ? hi : lo);
  ctx.quadraticCurveTo(tip + (ltr ? 7 : -7), (lo + hi) / 2, tip, ltr ? lo : hi);
  bumps(tip, x1, ltr ? lo : hi);
  ctx.lineTo(x1, base + 14);
  ctx.closePath();
  return { x: tip, y: (lo + hi) / 2 };
}

type P = { x: number; y: number };
/** Bükümlü ip: gölge, gövde, ışık ve büküm çizgileri. */
function rope(ctx: CanvasRenderingContext2D, a: P, b: P, c: P, d: P, w: number, u: number) {
  if (u <= 0.01) return;
  // Eğrinin ilk u kadarı (de Casteljau).
  const m = (p: P, q: P): P => ({ x: lerp(p.x, q.x, u), y: lerp(p.y, q.y, u) });
  const ab = m(a, b), bc = m(b, c), cd = m(c, d), abc = m(ab, bc), bcd = m(bc, cd), e = m(abc, bcd);
  const line = (dy: number) => {
    ctx.beginPath();
    ctx.moveTo(a.x, a.y + dy);
    ctx.bezierCurveTo(ab.x, ab.y + dy, abc.x, abc.y + dy, e.x, e.y + dy);
    ctx.stroke();
  };
  ctx.lineCap = "round";
  ctx.strokeStyle = "rgb(40 0 0 / .22)";
  ctx.lineWidth = w * 1.1;
  line(w * 1.1);
  ctx.strokeStyle = "#a8946f";
  ctx.lineWidth = w;
  line(0);
  ctx.strokeStyle = "#dfd2b4";
  ctx.lineWidth = w * 0.7;
  line(-w * 0.08);
  const len = Math.hypot(e.x - a.x, e.y - a.y) * 1.25;
  const n = Math.min(260, Math.round(len / (w * 0.85)));
  ctx.strokeStyle = "rgb(120 98 64 / .75)";
  ctx.lineWidth = Math.max(0.8, w * 0.13);
  ctx.beginPath();
  for (let i = 1; i < n; i++) {
    const s = i / n, q = 1 - s;
    const x = q * q * q * a.x + 3 * q * q * s * ab.x + 3 * q * s * s * abc.x + s * s * s * e.x;
    const y = q * q * q * a.y + 3 * q * q * s * ab.y + 3 * q * s * s * abc.y + s * s * s * e.y;
    let tx = 3 * q * q * (ab.x - a.x) + 6 * q * s * (abc.x - ab.x) + 3 * s * s * (e.x - abc.x);
    let ty = 3 * q * q * (ab.y - a.y) + 6 * q * s * (abc.y - ab.y) + 3 * s * s * (e.y - abc.y);
    const L = Math.hypot(tx, ty) || 1;
    tx = (tx / L) * w; ty = (ty / L) * w;
    ctx.moveTo(x - ty * 0.42 - tx * 0.32, y + tx * 0.42 - ty * 0.32);
    ctx.lineTo(x + ty * 0.42 + tx * 0.32, y - tx * 0.42 + ty * 0.32);
  }
  ctx.stroke();
}

export interface Frame {
  ground: string;
  ink: string;
  /** Fotoğrafın yeri (CSS pikseli) ve görünürlüğü. */
  photo: { x: number; y: number; w: number; h: number; a: number };
}

export function drawFilm(
  ctx: CanvasRenderingContext2D,
  img: Partial<Record<LayerName, CanvasImageSource>>,
  t: number,
  W: number,
  H: number,
): Frame {
  const tall = W / H < 0.9;
  // Tarayıcı çubukları açık telefon: açılıştaki parçalar düğmelerin altına sığsın diye küçülür.
  const short = tall && H < 740;
  const keys = tall ? TALL : WIDE;
  const fit = Math.min((H * (tall ? 0.53 : 0.83)) / FULL_H, (W * 0.88) / BODY.w);
  const match = seg(t, ...MATCH);

  // Son kare: çanta, fotoğraftaki çantanın tam üstüne oturur.
  // Dikey ekranda fotoğraf üstte durur: kol, palto ve çantanın tamamı görünür, yazı altta kalır.
  const ph = tall ? Math.min((W * 1.3) / PHOTO_BAG.ratio, H * (short ? 0.7 : 0.73)) : H * 1.06;
  const pw = ph * PHOTO_BAG.ratio;
  const photo = { x: (tall ? 0.5 : 0.7) * W - pw * PHOTO_BAG.cx, y: H * (tall ? -0.01 : -0.03), w: pw, h: ph, a: tall ? seg(t, 0.97, 0.988) : seg(t, 0.95, 0.985) };
  const px = photo.x + pw * PHOTO_BAG.cx, py = photo.y + ph * PHOTO_BAG.cy, ps = (pw * PHOTO_BAG.w) / BODY.w;

  const cx = lerp(camera(keys, t, 1) * W, px, match);
  const cy = lerp((camera(keys, t, 2) + (short ? 0.045 * (1 - seg(t, 0.03, 0.15)) : 0)) * H, py, match);
  const s = lerp(camera(keys, t, 3) * fit, ps, match);

  ctx.clearRect(0, 0, W, H);
  ctx.imageSmoothingQuality = "high";
  const put = (n: Exclude<LayerName, "yumak">) => {
    const i = img[n];
    if (i) ctx.drawImage(i, ...BOX[n]);
  };

  // --- gövde ve ip ---
  const knit = lerp(8.4, ROWS, Math.pow(lin(t, 0.05, 0.395), 0.9));
  const land = lin(t, 0.525, 0.56);
  const squash = land > 0 && land < 1 ? Math.sin(land * Math.PI) * 0.014 : 0;
  const colouring = t >= WIPES[0][0] && !!img["son-0"];
  let tip: P = { x: 0, y: 0 };

  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(s, s);
  ctx.translate(-BODY.cx, -BODY.cy);

  const floor = (1 - match) * 0.55;
  if (floor > 0.01) {
    ctx.save();
    ctx.translate(BODY.cx + 30, BODY.y + BODY.h - 4);
    ctx.scale(1, 0.09);
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 520);
    g.addColorStop(0, `rgb(20 0 0 / ${floor})`);
    g.addColorStop(0.55, `rgb(20 0 0 / ${floor * 0.5})`);
    g.addColorStop(1, "rgb(20 0 0 / 0)");
    ctx.fillStyle = g;
    ctx.fillRect(-540, -540, 1080, 1080);
    ctx.restore();
  }

  let ground = SCENES[0].ground, ink = SCENES[0].ink;
  if (colouring) {
    let at = 0;
    for (let i = 0; i < WIPES.length; i++) if (t >= WIPES[i][0]) at = i;
    const u = lin(t, ...WIPES[at]);
    put(SCENES[at].layer as "son-0");
    if (u > 0) {
      ctx.save();
      knitPath(ctx, u * ROWS);
      ctx.clip();
      put(SCENES[at + 1].layer as "son-0");
      ctx.restore();
    }
    const g = smooth(u);
    ground = mix(SCENES[at].ground, SCENES[at + 1].ground, g);
    ink = mix(SCENES[at].ink, SCENES[at + 1].ink, g);
  } else {
    ctx.save();
    if (squash) {
      ctx.translate(0, BODY.y + BODY.h);
      ctx.scale(1 + squash * 0.6, 1 - squash);
      ctx.translate(0, -(BODY.y + BODY.h));
    }
    ctx.save();
    if (knit < ROWS) {
      tip = knitPath(ctx, knit);
      ctx.clip();
    } else tip = { x: EDGES[ROWS - 1][0], y: BODY.y + 10 };
    put("govde");
    ctx.restore();

    // --- parçalar: ilk karede havada, sonra kadrajdan çıkar, sırası gelince takılır ---
    const part = (
      n: "kulp" | "kilit" | "sus",
      pose: [number, number, number, number],
      away: [number, number, number],
      enter: [number, number],
      from: [number, number, number, number],
      pivotTop: boolean,
      swing = 0,
    ) => {
      const [x, y, w, h] = BOX[n];
      const px2 = x + w / 2, py2 = pivotTop ? y + 12 : y + h / 2;
      let dx: number, dy: number, rot: number, sc: number, seated = 0;
      if (t < enter[0]) {
        const o = Math.pow(lin(t, 0.03, 0.2), 1.7);
        if (o >= 1) return;
        [dx, dy, rot, sc] = pose;
        dx += away[0] * o; dy += away[1] * o; rot += away[2] * o;
      } else {
        const u = outCubic(lin(t, ...enter));
        dx = from[0] * (1 - u); dy = from[1] * (1 - u); rot = from[2] * (1 - u); sc = lerp(from[3], 1, u);
        seated = seg(t, lerp(enter[0], enter[1], 0.82), enter[1]);
        const after = lin(t, lerp(enter[0], enter[1], 0.6), enter[1] + 0.05);
        if (swing && after > 0 && after < 1) rot += Math.sin(after * Math.PI * 3) * swing * (1 - after);
      }
      ctx.save();
      ctx.translate(px2 + dx, py2 + dy);
      ctx.rotate((rot * Math.PI) / 180);
      ctx.scale(sc, sc);
      ctx.translate(-px2, -py2);
      put(n);
      if (seated > 0) {
        ctx.globalAlpha = seated;
        put(`${n}-takili`);
      }
      ctx.restore();
    };
    // Dikey ekranda yazı üstte olduğundan parçalar yandan girip çıkar, yazının önünden geçmez.
    part("kulp", short ? [10, 305, -6, 0.56] : tall ? [0, 205, -6, 0.74] : [20, -120, -7, 1], tall ? [1500, -60, 34] : [120, -1500, -14], [0.42, 0.535], tall ? [1450, -170, 38, 1.05] : [40, -1500, 9, 1.05], false);
    part("kilit", short ? [430, -120, 22, 0.75] : tall ? [440, -170, 22, 0.9] : [540, -300, 24, 1.15], [1500, -500, 70], [0.565, 0.635], [1100, -420, 130, 1.9], false);
    part("sus", short ? [335, -120, 10, 0.56] : tall ? [325, -190, 10, 0.72] : [372, -345, 10, 1], [-1300, tall ? -260 : -900, -60], [0.615, 0.68], [-900, -620, -50, 1.7], true, 16);
    ctx.restore();
  }
  ctx.restore();

  // --- ip yumağı: çanta büyüdükçe küçülür, iş bitince yuvarlanıp gider ---
  const roll = lin(t, 0.4, 0.5);
  if (roll < 1 && img.yumak) {
    const u = lin(t, 0.04, 0.4);
    const m = Math.min(W, H);
    const r = m * lerp(tall ? 0.17 : 0.155, tall ? 0.1 : 0.075, u);
    const y0 = tall ? 0.94 : 0.9;
    const bx = W * (lerp(tall ? 0.21 : 0.4, tall ? 0.17 : 0.3, smooth(u)) - roll * roll * 0.7);
    const by = H * lerp(y0, 0.93, u) - r * 0.25;
    const g = ctx.createRadialGradient(bx, by + r * 0.95, 0, bx, by + r * 0.95, r * 1.25);
    g.addColorStop(0, "rgb(20 0 0 / .5)");
    g.addColorStop(1, "rgb(20 0 0 / 0)");
    ctx.save();
    ctx.translate(0, (by + r * 0.95) * 0.84);
    ctx.scale(1, 0.16);
    ctx.fillStyle = g;
    ctx.fillRect(bx - r * 1.3, by - r * 0.4, r * 2.6, r * 2.7);
    ctx.restore();

    const T: P = { x: cx + (tip.x - BODY.cx) * s, y: cy + (tip.y - BODY.cy) * s };
    const A: P = { x: bx + r * 0.62, y: by - r * 0.62 };
    const wave = Math.sin(t * 60) * H * 0.02;
    rope(
      ctx, A,
      { x: A.x + W * 0.09, y: A.y - H * 0.3 + wave },
      { x: T.x - W * (tall ? 0.2 : 0.12), y: T.y - H * (tall ? 0.1 : 0.2) - wave },
      T,
      Math.max(3.2, 13 * s),
      1 - outCubic(lin(t, 0.395, 0.43)),
    );
    ctx.save();
    ctx.translate(bx, by);
    ctx.rotate(-u * 4.2 - roll * 9);
    ctx.drawImage(img.yumak, -r, -r, r * 2, r * 2);
    ctx.restore();
  }

  // Fon, fotoğraftaki duvarın rengine kayar; kareler dikişsiz birleşir.
  ground = mix(ground, WALL, match);
  return { ground: css(ground), ink: css(ink), photo };
}

/*
 * Aksesuarın çantaya takılışı. Katman fotoğrafları her parçayı tek bir yerde
 * gösterir; burada seçilen takılışa göre yeniden yerleştirilir:
 *   ic  : uçlar ağızdan içeri girer, ön kenarın arkasında kalır
 *   yan : uçlar çantanın yan yüzüne bağlanır, önden kalınlığı görünür (sideView)
 *   on  : fotoğraftaki gibi ön yüzde durur (dikilen, vidalanan parçalar)
 * Süs ve etiketler için: sol, orta, sag (hangCharm).
 */

import { applyWarp, centerline, edgeWarp } from "./edgeBend";
import { sideView } from "./sideView";

export type Mount = "ic" | "yan" | "on" | "sol" | "orta" | "sag";
type Pt = [number, number];
type Canvas = HTMLCanvasElement;

export interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}
export interface Layers {
  layer: CanvasImageSource;
  core: CanvasImageSource;
  yarnPart: CanvasImageSource;
}

export interface MountInput {
  mode: "ic" | "yan";
  /** Ön ağız kenarının üst çizgisi (sahne pikseli, soldan sağa). */
  lip: Pt[];
  /** Askı: kulp gibi bükülmez, orantılı büyür ya da küçülür. */
  strap: boolean;
  /** Sert kulp (bambu gibi) bükülmez, yalnız yer değiştirir. */
  rigid: boolean;
  /** İçten takılırken kenarın arkasında kalan pay (katman boyuna oranı). */
  hide: number;
  /** Uçta eğilmeyen kısım (kulp boyuna oranı): halka, kanca, düğüm. */
  stiff?: number;
  /** Yandan görünüş tarifi (sideView). */
  side?: string;
  /** Fotoğraftaki yeri (önden takılış). */
  at: Box;
  src: Layers;
  /** Çanta fotoğrafı ve gövde maskesi (kare). */
  photo: CanvasImageSource;
  mask: CanvasImageSource;
  size: number;
}

const make = (w: number, h: number): [Canvas, CanvasRenderingContext2D] => {
  const c = document.createElement("canvas");
  c.width = Math.max(1, Math.ceil(w));
  c.height = Math.max(1, Math.ceil(h));
  return [c, c.getContext("2d", { willReadFrequently: true })!];
};
const sizeOf = (s: CanvasImageSource): Pt => {
  const i = s as HTMLImageElement & Canvas;
  return [i.naturalWidth || i.width, i.naturalHeight || i.height];
};
const pixels = (s: CanvasImageSource, w: number, h: number) => {
  const [, x] = make(w, h);
  x.drawImage(s, 0, 0, w, h);
  return x.getImageData(0, 0, w, h).data;
};

/** Ağız çizgisinin x'teki yüksekliği (uçların dışında uçtaki değer). */
export function lipAt(lip: Pt[], x: number): number {
  if (x <= lip[0][0]) return lip[0][1];
  for (let i = 1; i < lip.length; i++) {
    const [a, b] = [lip[i - 1], lip[i]];
    if (x <= b[0]) return a[1] + ((b[1] - a[1]) * (x - a[0])) / (b[0] - a[0]);
  }
  return lip[lip.length - 1][1];
}

/** Katmanın sol ve sağ ucunun en alt noktası. */
export function endPoints(d: Uint8ClampedArray, w: number, h: number): [Pt, Pt] {
  const find = (x0: number, x1: number): Pt => {
    for (let y = h - 1; y >= 0; y--) {
      let n = 0;
      for (let x = x0; x < x1; x++) if (d[(y * w + x) * 4 + 3] > 127) n++;
      if (n < 2) continue;
      let s = 0, m = 0;
      for (let yy = Math.max(0, y - 5); yy <= y; yy++)
        for (let x = x0; x < x1; x++)
          if (d[(yy * w + x) * 4 + 3] > 127) {
            s += x;
            m++;
          }
      return [s / m, y];
    }
    return [(x0 + x1) / 2, h - 1];
  };
  return [find(0, w >> 1), find(w >> 1, w)];
}

/** Çantanın yan kenarı: verilen yükseklikte gövdenin ilk/son pikseli. */
function sideAt(mask: Uint8ClampedArray, size: number, y: number, left: boolean): number {
  const row = Math.max(0, Math.min(size - 1, Math.round(y)));
  for (let i = 0; i < size; i++) {
    const x = left ? i : size - 1 - i;
    if (mask[(row * size + x) * 4] > 127) return x;
  }
  return size / 2;
}

export interface Mounted {
  at: Box;
  layers: Layers;
  /** Süsün takılacağı yer: sol ve sağ ucun göründüğü nokta. */
  tips?: [Pt, Pt];
}

/** Yandan takılış: yassı parçaların yalnız kalınlığı görünür; halkayı çantanın ilmeği tutar. */
function mountSide(i: MountInput): Mounted | null {
  const { lip, src, at, size } = i;
  const [W, H] = sizeOf(src.layer);
  const M = pixels(i.mask, size, size);
  const corner: [Pt, Pt] = [lip[0], lip[lip.length - 1]];
  const span = corner[1][0] - corner[0][0];
  const edge = (y: number, left: boolean) => {
    const p = corner[left ? 0 : 1];
    // Şeffaf çantada maske yalnız biyeyi tutar: kenar bulunamazsa ağız çizgisinin ucu alınır.
    const found = sideAt(M, size, Math.max(y, p[1] + 0.02 * span), left);
    return Math.abs(found - p[0]) < 0.09 * span ? found : p[0];
  };
  const v = sideView({
    side: i.side ?? "T", strap: i.strap, layer: pixels(src.layer, W, H), yarn: pixels(src.yarnPart, W, H),
    W, H, scale: at.w / W, span, edge, corner,
  });
  if (!v) return null;
  const pad = Math.ceil(0.03 * span);
  const box: Box = { x: v.x - pad, y: v.y - pad, w: v.w + 2 * pad, h: v.h + 2 * pad };
  const [layer, lx] = make(box.w, box.h);
  const [core, cx] = make(box.w, box.h);
  const [yarnPart, yx] = make(box.w, box.h);
  lx.putImageData(new ImageData(v.layer, v.w, v.h), pad, pad);
  yx.putImageData(new ImageData(v.yarn, v.w, v.h), pad, pad);
  cx.drawImage(layer, 0, 0);
  cx.globalCompositeOperation = "destination-out";
  cx.drawImage(yarnPart, 0, 0);
  for (const l of v.loops) {
    // ilmek, çantanın kendi dokusundan
    const w = l.width, h = l.bottom[1] - l.top[1];
    const path = new Path2D();
    path.roundRect(-w / 2, 0, w, h, w * 0.45);
    const turn = Math.atan2(l.top[0] - l.bottom[0], h);
    for (const x of [lx, cx, yx]) {
      x.save();
      x.translate(l.top[0] - box.x, l.top[1] - box.y);
      x.rotate(turn);
    }
    lx.clip(path);
    const px = (corner[0][0] + corner[1][0]) / 2, py = lipAt(lip, px) + 0.2 * span;
    lx.drawImage(i.photo, px, py, w * 1.3, h * 1.3, -w / 2, 0, w, h);
    const g = lx.createLinearGradient(-w / 2, 0, w / 2, 0);
    g.addColorStop(0, "rgba(0,0,0,.26)");
    g.addColorStop(0.4, "rgba(0,0,0,0)");
    g.addColorStop(1, "rgba(0,0,0,.26)");
    lx.fillStyle = g;
    lx.fillRect(-w / 2, 0, w, h);
    cx.fill(path);
    yx.fillStyle = "#fff";
    yx.fill(path);
    for (const x of [lx, cx, yx]) x.restore();
  }
  return { at: box, layers: { layer, core, yarnPart }, tips: v.tips };
}

/** Kulbu ya da askıyı seçilen takılışa göre dizer. */
export function mountLayers(i: MountInput): Mounted | null {
  if (i.mode === "yan") return mountSide(i);
  const { lip, src, at } = i;
  const [W, H] = sizeOf(src.layer);
  const L = pixels(src.layer, W, H);
  const C = pixels(src.core, W, H);
  const Y = pixels(src.yarnPart, W, H);
  const span = lip[lip.length - 1][0] - lip[0][0];
  const scale = at.w / W;
  const [eL, eR] = endPoints(L, W, H);

  // Uçların varacağı yer
  let inset = 0.07 * span;
  const own = (eR[0] - eL[0]) * scale;
  if (i.rigid) inset = (span - own) / 2;
  else if (!i.strap) {
    // Kısa kulp köşeye yetişmez: büyütülmez, uçları ağızda biraz ortaya gelir.
    const len = pathLength(L, W, H) * scale;
    if (len) inset = Math.max(inset, (span - len / 1.28) / 2);
  }
  const depth = i.hide * H * scale;
  const tL: Pt = [lip[0][0] + inset, 0], tR: Pt = [lip[lip.length - 1][0] - inset, 0];
  tL[1] = lipAt(lip, tL[0]) + depth;
  tR[1] = lipAt(lip, tR[0]) + depth;

  // Katmanı oraya taşı
  let box: Box;
  let lay: Canvas, core: Canvas, yarn: Canvas;
  if (i.strap || i.rigid) {
    const s = i.rigid ? scale : (tR[0] - tL[0]) / (eR[0] - eL[0]);
    const px = (tL[0] + tR[0]) / 2 - ((eL[0] + eR[0]) / 2) * s;
    const py = (tL[1] + tR[1]) / 2 - ((eL[1] + eR[1]) / 2 + 1) * s;
    const x0 = Math.floor(px), y0 = Math.floor(py);
    box = { x: x0, y: y0, w: Math.ceil(W * s) + 2, h: Math.ceil(H * s) + 2 };
    const put = (im: CanvasImageSource) => {
      const [c, x] = make(box.w, box.h);
      x.imageSmoothingQuality = "high";
      x.drawImage(im, px - x0, py - y0, W * s, H * s);
      return c;
    };
    [lay, core, yarn] = [put(src.layer), put(src.core), put(src.yarnPart)];
  } else {
    const e = edgeWarp(L, W, H, scale, tL, tR, i.stiff ?? 0.085);
    if (!e) return null;
    box = { x: e.x, y: e.y, w: e.w, h: e.h };
    const put = (d: Uint8ClampedArray) => {
      const [c, x] = make(e.w, e.h);
      x.putImageData(new ImageData(applyWarp(d, W, H, e), e.w, e.h), 0, 0);
      return c;
    };
    [lay, core, yarn] = [put(L), put(C), put(Y)];
  }

  // Ön kenarın altında kalan kısım görünmez; tam kenarda hafif gölge olur.
  const [cut, k] = make(box.w, box.h);
  k.beginPath();
  k.moveTo(-9, -9);
  k.lineTo(box.w + 9, -9);
  for (let x = box.w + 9; x >= -9; x -= 3) k.lineTo(x, lipAt(lip, x + box.x) - box.y + 1.5);
  k.closePath();
  k.filter = "blur(0.6px)";
  k.fill();
  for (const c of [lay, core, yarn]) {
    const x = c.getContext("2d")!;
    x.globalCompositeOperation = "destination-in";
    x.drawImage(cut, 0, 0);
    x.globalCompositeOperation = "source-over";
  }
  const lx = lay.getContext("2d")!;
  lx.globalCompositeOperation = "source-atop";
  lx.lineWidth = 0.012 * span;
  lx.strokeStyle = "rgba(0,0,0,.4)";
  lx.filter = `blur(${0.004 * span}px)`;
  lx.beginPath();
  for (let x = -9; x <= box.w + 9; x += 3) lx.lineTo(x, lipAt(lip, x + box.x) - box.y + 2);
  lx.stroke();
  lx.filter = "none";
  lx.globalCompositeOperation = "source-over";
  const tips: [Pt, Pt] = [[tL[0], lipAt(lip, tL[0])], [tR[0], lipAt(lip, tR[0])]];
  return { at: box, layers: { layer: lay, core, yarnPart: yarn }, tips };
}

/**
 * Süs: kulp ya da askı varsa onun dibindeki halkadan, yoksa ağız kenarından
 * sarkar; ortada ağız kenarının ortasından, kapak ya da kilit varsa onun altından (`middle`).
 * `tips` takılı kulbun uçları; `own` süsün katmandaki üst tutturma noktası.
 */
export function hangCharm(src: Layers, at: Box, lip: Pt[], side: "sol" | "orta" | "sag", tips?: [Pt, Pt], middle?: Pt): Mounted {
  const [W, H] = sizeOf(src.layer);
  const d = pixels(src.layer, W, H);
  let sx = 0, n = 0, top = 0;
  for (let y = 0; y < H && n < 12; y++)
    for (let x = 0; x < W; x++)
      if (d[(y * W + x) * 4 + 3] > 127) {
        if (!n) top = y;
        sx += x;
        n++;
      }
  const s = at.w / W;
  const span = lip[lip.length - 1][0] - lip[0][0];
  const free = side === "sol" ? lip[0][0] + 0.15 * span : lip[lip.length - 1][0] - 0.15 * span;
  const cx = (lip[0][0] + lip[lip.length - 1][0]) / 2;
  const p: Pt = side === "orta" ? (middle ?? [cx, lipAt(lip, cx)]) : tips ? tips[side === "sol" ? 0 : 1] : [free, lipAt(lip, free)];
  // süsün halkası takıldığı yeri biraz geçer
  return { at: { x: p[0] - (n ? sx / n : W / 2) * s, y: p[1] - top * s - 0.008 * span, w: at.w, h: at.h }, layers: src };
}

/**
 * Kilit ve mıknatıs tek başına durmaz: çantanın kendi dokusundan bir dil arka
 * kenardan öne katlanır, kilit dilin ucuna gelir.
 */
export function addTongue(src: Layers, at: Box, photo: CanvasImageSource, lip: Pt[], back: number): Mounted {
  const span = lip[lip.length - 1][0] - lip[0][0];
  const cx = at.x + at.w / 2;
  const w = Math.max(at.w * 1.45, 0.1 * span);
  const top = back - 0.006 * span;
  const drop = 0.035 * span;
  const bottom = at.y + drop + at.h + 0.022 * span;
  const pad = Math.ceil(0.03 * span);
  const box: Box = { x: Math.floor(cx - w / 2 - pad), y: Math.floor(top - pad), w: 0, h: 0 };
  box.w = Math.ceil(w + 2 * pad);
  box.h = Math.ceil(bottom - top + 2 * pad);
  const [ol, ox] = make(box.w, box.h);
  const [oc, kx] = make(box.w, box.h);
  const [oy, yx] = make(box.w, box.h);
  const l = cx - w / 2 - box.x, t = top - box.y, h = bottom - top;
  const r = Math.min(w / 2, h * 0.45);
  const path = new Path2D();
  path.roundRect(l, t, w, h, [0.008 * span, 0.008 * span, r, r]);
  ox.save();
  ox.shadowColor = "rgba(0,0,0,.5)";
  ox.shadowBlur = 0.012 * span;
  ox.shadowOffsetY = 0.005 * span;
  ox.fillStyle = "#888";
  ox.fill(path);
  ox.shadowColor = "transparent";
  ox.clip(path);
  ox.drawImage(photo, cx - w / 2, lipAt(lip, cx) + 0.06 * span, w, h, l, t, w, h);
  const g = ox.createLinearGradient(0, t, 0, t + h);
  g.addColorStop(0, "rgba(0,0,0,.35)");
  g.addColorStop(0.09, "rgba(255,255,255,.12)");
  g.addColorStop(0.25, "rgba(0,0,0,0)");
  g.addColorStop(0.85, "rgba(0,0,0,0)");
  g.addColorStop(1, "rgba(0,0,0,.18)");
  ox.fillStyle = g;
  ox.fillRect(l, t, w, h);
  ox.filter = "blur(1.2px)";
  ox.lineWidth = 0.008 * span;
  ox.strokeStyle = "rgba(0,0,0,.28)";
  ox.stroke(path);
  ox.restore();
  const put = [at.x - box.x, at.y + drop - box.y, at.w, at.h] as const;
  ox.save();
  ox.shadowColor = "rgba(0,0,0,.4)";
  ox.shadowBlur = 0.005 * span;
  ox.shadowOffsetY = 0.002 * span;
  ox.drawImage(src.layer, ...put);
  ox.restore();
  yx.fillStyle = "#fff";
  yx.fill(path);
  yx.globalCompositeOperation = "destination-out";
  yx.drawImage(src.core, ...put);
  yx.globalCompositeOperation = "source-over";
  yx.drawImage(src.yarnPart, ...put);
  kx.drawImage(src.core, ...put);
  return { at: box, layers: { layer: ol, core: oc, yarnPart: oy } };
}

/** Kulbun boyu (katman pikseli): tepeden geçen orta çizgi. */
function pathLength(d: Uint8ClampedArray, w: number, h: number): number {
  const c = centerline(d, w, h);
  return c ? c.len : 0;
}

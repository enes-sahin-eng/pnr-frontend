import { apply, compose, triangleAffine, type Mat } from "./engine/geometry";
import { applyMaterial } from "./engine/material";
import { assetFrame, bottomView, flexiblePoint, placeAccessory, placementBounds, pxPerCm, type BottomView, type Placement } from "./engine/mounting";
import type { AccessoryAsset, AccessoryKind, BagBody, BodyMaterial, Box, Vec } from "./engine/types";
import type { Pixels } from "./vision/alpha";

/*
 * Atölye sahnesini canvas'a çizer (yalnızca tarayıcıda). Geometri motoru
 * (engine/) yerleşimi hesaplar; bu dosya sadece piksel basar.
 */

export interface SceneItem {
  asset: AccessoryAsset;
  image: CanvasImageSource;
}

export interface RenderOptions {
  /** Sahnenin ekranda kaplayacağı en büyük genişlik (CSS pikseli). */
  maxWidth: number;
  /** Cihaz piksel oranı (keskin çizim için); 1–2 arası kullanılır. */
  pixelRatio?: number;
  /** Aksesuarların altına yumuşak gölge. */
  shadow?: boolean;
  /** Gövde malzemesi (çanta ipi): verilirse gövde o iple örülmüş gibi çizilir. */
  material?: BodyMaterial | null;
}

/** Görseli yükler. Aynı köken (/uploads, /workshop) olduğu için canvas kirlenmez. */
export function loadImage(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.decoding = "async";
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(`Görsel yüklenemedi: ${url}`));
    img.src = url;
  });
}

/** Görselin piksellerini okur (alfa analizi için). Büyük görseller küçültülür. */
export function readPixels(img: HTMLImageElement, maxSide = 900): Pixels {
  const scale = Math.min(1, maxSide / Math.max(img.naturalWidth, img.naturalHeight));
  const w = Math.max(1, Math.round(img.naturalWidth * scale));
  const h = Math.max(1, Math.round(img.naturalHeight * scale));
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) throw new Error("Canvas desteklenmiyor");
  ctx.drawImage(img, 0, 0, w, h);
  const { data } = ctx.getImageData(0, 0, w, h);
  return { data, width: w, height: h };
}

/** Gövde pikselinden tuval pikseline: önce kaydır (sahne kutusunun köşesi), sonra ölçekle. */
const viewMat = (k: number, origin: { x: number; y: number }): Mat => ({
  a: k,
  b: 0,
  c: 0,
  d: k,
  e: -origin.x * k,
  f: -origin.y * k,
});

function drawRigid(ctx: CanvasRenderingContext2D, image: CanvasImageSource, asset: AccessoryAsset, m: Mat, view: Mat) {
  ctx.save();
  ctx.setTransform(...matArgs(compose(view, m)));
  ctx.drawImage(image, 0, 0, asset.imageWidth, asset.imageHeight);
  ctx.restore();
}

/**
 * Esnek kulbu kemer boyunca büker (üçgen ağ ile). Kaynak görsel, uçları
 * birleştiren eksene göre bir ızgaraya bölünür (u: boy, w: en); her köşe
 * flexiblePoint ile kemere taşınır ve her üçgen kendi afin dönüşümüyle
 * basılır. Komşu üçgenler kenar paylaştığı için bükümde boşluk açılmaz;
 * kayışın dış kenarı doğal olarak uzar, iç kenarı kısalır.
 */
function drawFlexible(
  ctx: CanvasRenderingContext2D,
  image: CanvasImageSource,
  asset: AccessoryAsset,
  placement: Extract<Placement, { kind: "flexible" }>,
  view: Mat,
) {
  const f = assetFrame(asset);
  const wMin = f.wMin - 1;
  const wMax = f.wMax + 1;
  const length = f.uMax - f.uMin;
  const cols = Math.min(160, Math.max(24, Math.ceil(placement.arch.length / 6)));
  const cell = length / cols;
  const rows = Math.min(8, Math.max(1, Math.ceil((wMax - wMin) / cell)));
  // Kenar dikişlerinde saç teli kadar boşluk kalmasın diye üçgen hafifçe şişirilir (≈0,5 px).
  const inflate = 0.5 / Math.max(1e-6, placement.scale * Math.hypot(view.a, view.b));

  const src = (i: number, j: number): Vec => {
    const u = f.uMin + (length * i) / cols;
    const w = wMin + ((wMax - wMin) * j) / rows;
    return { x: f.e0.x + f.dir.x * u + f.nrm.x * w, y: f.e0.y + f.dir.y * u + f.nrm.y * w };
  };
  const dstCache: Vec[] = [];
  for (let i = 0; i <= cols; i++) {
    for (let j = 0; j <= rows; j++) {
      const u = f.uMin + (length * i) / cols;
      const w = wMin + ((wMax - wMin) * j) / rows;
      dstCache.push(flexiblePoint(placement, u, w));
    }
  }
  const dst = (i: number, j: number) => dstCache[i * (rows + 1) + j];

  const drawTriangle = (s: [Vec, Vec, Vec], d: [Vec, Vec, Vec]) => {
    const m = triangleAffine(s, d);
    if (!m) return;
    const cx = (s[0].x + s[1].x + s[2].x) / 3;
    const cy = (s[0].y + s[1].y + s[2].y) / 3;
    const grow = (p: Vec): Vec => {
      const dx = p.x - cx;
      const dy = p.y - cy;
      const l = Math.hypot(dx, dy) || 1;
      return { x: p.x + (dx / l) * inflate, y: p.y + (dy / l) * inflate };
    };
    const [a, b, c] = s.map(grow);
    ctx.save();
    ctx.setTransform(...matArgs(compose(view, m)));
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.lineTo(c.x, c.y);
    ctx.closePath();
    ctx.clip();
    ctx.drawImage(image, 0, 0, asset.imageWidth, asset.imageHeight);
    ctx.restore();
  };

  for (let i = 0; i < cols; i++) {
    for (let j = 0; j < rows; j++) {
      const s00 = src(i, j);
      const s10 = src(i + 1, j);
      const s01 = src(i, j + 1);
      const s11 = src(i + 1, j + 1);
      drawTriangle([s00, s10, s11], [dst(i, j), dst(i + 1, j), dst(i + 1, j + 1)]);
      drawTriangle([s00, s11, s01], [dst(i, j), dst(i + 1, j + 1), dst(i, j + 1)]);
    }
  }
}

/** drawImage 0 boyutlu kaynakta hata fırlatır; çizmeden önce denetlenir. */
function hasSize(image: CanvasImageSource): boolean {
  if (typeof HTMLImageElement !== "undefined" && image instanceof HTMLImageElement) {
    return image.complete && image.naturalWidth > 0 && image.naturalHeight > 0;
  }
  if ("width" in image && "height" in image) {
    const w = typeof image.width === "number" ? image.width : image.width.baseVal.value;
    const h = typeof image.height === "number" ? image.height : image.height.baseVal.value;
    return w > 0 && h > 0;
  }
  return true;
}

// --- Gövde malzemesi (çanta ipi) ------------------------------------------------

/** Malzemeli gövdenin en büyük kenarı (piksel); hesap pahalı, üstü ölçeklenir. */
const MATERIAL_MAX_SIDE = 640;
/** Son hesaplanan malzemeli gövdeler (aynı seçimle yeniden çizimde tekrar hesaplanmaz). */
const materialCache = new Map<string, { image: CanvasImageSource; canvas: HTMLCanvasElement }>();

/**
 * Gövdeyi seçilen iple örülmüş gibi boyar (engine/material.ts) ve sonucu
 * gövde görseli yerine kullanılacak bir tuval olarak döndürür. k: gövde
 * pikselinden tuval pikseline ölçek.
 */
function materialBody(bag: BagBody, bagImage: CanvasImageSource, material: BodyMaterial, k: number): HTMLCanvasElement | null {
  const kk = Math.min(k, MATERIAL_MAX_SIDE / Math.max(bag.imageWidth, bag.imageHeight));
  const w = Math.max(1, Math.round(bag.imageWidth * kk));
  const h = Math.max(1, Math.round(bag.imageHeight * kk));
  const { x, y, w: bw, h: bh } = bag.bodyBox;
  const key = [bag.id, bag.imageUrl, material.yarn, material.hex, w, h, x, y, bw, bh, bag.widthCm].join("|");
  const cached = materialCache.get(key);
  if (cached && cached.image === bagImage) return cached.canvas;
  try {
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    if (!ctx) return null;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(bagImage, 0, 0, w, h);
    const img = ctx.getImageData(0, 0, w, h);
    const out = applyMaterial(img, {
      yarn: material.yarn,
      color: material.hex,
      pxPerCm: pxPerCm(bag) * (w / bag.imageWidth),
      box: { x: x * w, y: y * h, w: bw * w, h: bh * h },
    });
    img.data.set(out);
    ctx.putImageData(img, 0, 0);
    materialCache.set(key, { image: bagImage, canvas });
    while (materialCache.size > 8) materialCache.delete(materialCache.keys().next().value as string);
    return canvas;
  } catch {
    // Kirlenmiş tuval (başka kökenden görsel) vb.: gövde olduğu gibi çizilir.
    return null;
  }
}

/** Gövdenin önündeki çizim sırası. Taban önden görünmez (renderBottom çizer). */
const LAYER: Record<AccessoryKind, number> = { BASE: -1, ZIPPER: 0, FLAP: 1, HANDLE: 2, STRAP: 3 };

const matArgs = (m: Mat): [number, number, number, number, number, number] => [m.a, m.b, m.c, m.d, m.e, m.f];

/**
 * Gövdeyi ve aksesuarları çizer. Aksesuarlar önce ayrı bir katmana basılır,
 * sonra katman tek seferde gölgeli olarak eklenir (şerit sınırlarında gölge
 * birikmesin diye). Yerleşimler döndürülür (uyum bilgisi için).
 */
export interface SceneResult {
  placements: Placement[];
  /** Çizilen sahnenin gövde pikselindeki kutusu (gövde + taşan aksesuarlar). */
  bounds: Box;
  /** CSS genişliği (tuval genişliği / piksel oranı). */
  cssWidth: number;
}

/** Gövde görseli ile aksesuar kutularının birleşimi; kenarda küçük pay bırakır. */
function sceneBounds(bag: BagBody, items: SceneItem[], placements: Placement[]): Box {
  let x0 = 0;
  let y0 = 0;
  let x1 = bag.imageWidth;
  let y1 = bag.imageHeight;
  placements.forEach((p, i) => {
    const b = placementBounds(items[i].asset, p);
    if (!b) return;
    x0 = Math.min(x0, b.x);
    y0 = Math.min(y0, b.y);
    x1 = Math.max(x1, b.x + b.w);
    y1 = Math.max(y1, b.y + b.h);
  });
  // Aksesuar taştıysa gölgeye yer kalsın diye pay ekle.
  const margin = Math.max(bag.imageWidth, bag.imageHeight) * 0.02;
  if (x0 < 0) x0 -= margin;
  if (y0 < 0) y0 -= margin;
  if (x1 > bag.imageWidth) x1 += margin;
  if (y1 > bag.imageHeight) y1 += margin;
  return { x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
}

/**
 * Gövdeyi ve aksesuarları çizer; tuvalin boyutunu da sahneye göre ayarlar
 * (gövdeden taşan uzun askılar kesilmez). Aksesuarlar önce ayrı bir katmana
 * basılır, sonra katman tek seferde gölgeli eklenir (şerit sınırlarında gölge
 * birikmesin diye). Yerleşimler uyum bilgisi için döndürülür.
 */
export function renderScene(
  ctx: CanvasRenderingContext2D,
  bag: BagBody,
  bagImage: CanvasImageSource,
  items: SceneItem[],
  { maxWidth, pixelRatio = 1, shadow = true, material = null }: RenderOptions,
): SceneResult {
  const placements = items.map(({ asset }) => placeAccessory(bag, asset));
  const bounds = sceneBounds(bag, items, placements);
  const dpr = Math.min(2, Math.max(1, pixelRatio));
  const cssScale = Math.min(1, maxWidth / bounds.w);
  const k = cssScale * dpr;
  const width = Math.max(1, Math.round(bounds.w * k));
  const height = Math.max(1, Math.round(bounds.h * k));
  const canvas = ctx.canvas;
  if (canvas.width !== width) canvas.width = width;
  if (canvas.height !== height) canvas.height = height;

  const view = viewMat(k, bounds);
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, width, height);
  ctx.imageSmoothingQuality = "high";
  ctx.setTransform(...matArgs(view));
  // Malzeme seçiliyse gövde o iple örülmüş haliyle çizilir (aksesuarlardan önce).
  const dressed = material && hasSize(bagImage) ? materialBody(bag, bagImage, material, k) : null;
  if (dressed) ctx.drawImage(dressed, 0, 0, bag.imageWidth, bag.imageHeight);
  else if (hasSize(bagImage)) ctx.drawImage(bagImage, 0, 0, bag.imageWidth, bag.imageHeight);
  ctx.setTransform(1, 0, 0, 1, 0, 0);

  const layer = document.createElement("canvas");
  layer.width = width;
  layer.height = height;
  const lctx = layer.getContext("2d");
  if (lctx) {
    lctx.imageSmoothingQuality = "high";
    // Çizim sırası: fermuar ağza, kapak onun üstüne gövdeye yaslanır, sonra kulp ve askılar.
    const order = placements
      .map((_, i) => i)
      .filter((i) => items[i].asset.kind !== "BASE")
      .sort((a, b) => LAYER[items[a].asset.kind] - LAYER[items[b].asset.kind] || a - b);
    for (const i of order) {
      const placement = placements[i];
      const { asset, image } = items[i];
      // Yüklenmemiş/bozuk görsel sahneyi düşürmesin: o aksesuarı atla.
      if (!hasSize(image)) continue;
      if (placement.kind === "rigid" || placement.kind === "flap" || placement.kind === "line") drawRigid(lctx, image, asset, placement.transform, view);
      if (placement.kind === "flexible") drawFlexible(lctx, image, asset, placement, view);
    }
    ctx.save();
    if (shadow) {
      ctx.shadowColor = "rgba(0, 0, 0, 0.32)";
      ctx.shadowBlur = Math.max(2, 10 * k);
      ctx.shadowOffsetY = Math.max(1, 4 * k);
    }
    ctx.drawImage(layer, 0, 0);
    ctx.restore();
  }
  return { placements, bounds, cssWidth: width / dpr };
}

// --- Alttan görünüm (taban) ------------------------------------------------------

export interface BottomOptions {
  maxWidth: number;
  pixelRatio?: number;
  /** Gövdede derinlik girilmemişse kullanılacak derinlik (cm, tür varsayılanı). */
  fallbackDepthCm: number;
  /** Taban görselinin eksene dik yayılımı (görsel pikseli), axisSpread ile. */
  spread: { min: number; max: number } | null;
}

export interface BottomResult {
  view: BottomView;
  /** Kullanılan iz derinliği ve tahmin mi olduğu. */
  footDepthCm: number;
  depthGuessed: boolean;
  /** Tabanın ölçülen derinliği (cm). */
  baseDepthCm: number | null;
  cssWidth: number;
}

/** Gövde görselinin alt kısmının ortalama rengi (taban izini boyamak için). */
function bottomColor(bag: BagBody, bagImage: CanvasImageSource): string {
  try {
    const c = document.createElement("canvas");
    const W = 64;
    const H = Math.max(1, Math.round((64 * bag.imageHeight) / bag.imageWidth));
    c.width = W;
    c.height = H;
    const ctx = c.getContext("2d", { willReadFrequently: true });
    if (!ctx || !hasSize(bagImage)) return "#8b6b4a";
    ctx.drawImage(bagImage, 0, 0, W, H);
    const { x, y, w, h } = bag.bodyBox;
    const x0 = Math.floor((x + w * 0.2) * W);
    const x1 = Math.ceil((x + w * 0.8) * W);
    const y0 = Math.floor((y + h * 0.82) * H);
    const y1 = Math.ceil((y + h * 0.97) * H);
    const d = ctx.getImageData(x0, y0, Math.max(1, x1 - x0), Math.max(1, y1 - y0)).data;
    let r = 0, g = 0, b = 0, n = 0;
    for (let i = 0; i < d.length; i += 4) {
      if (d[i + 3] < 128) continue;
      r += d[i]; g += d[i + 1]; b += d[i + 2]; n++;
    }
    if (!n) return "#8b6b4a";
    // Alt yüz gölgede kalır: biraz koyulaştır.
    const k = 0.78 / n;
    return `rgb(${Math.round(r * k)}, ${Math.round(g * k)}, ${Math.round(b * k)})`;
  } catch {
    return "#8b6b4a";
  }
}

/**
 * Çantanın alttan görünümü: gövdenin taban izi (en × derinlik, gerçek cm) ve
 * üstüne oturan taban. İz gövdenin alt rengiyle boyanır; kesikli çizgi izin
 * sınırıdır, taban ondan taşıyorsa ya da kısa kalıyorsa görünür.
 */
export function renderBottom(
  ctx: CanvasRenderingContext2D,
  bag: BagBody,
  bagImage: CanvasImageSource,
  item: SceneItem,
  { maxWidth, pixelRatio = 1, fallbackDepthCm, spread }: BottomOptions,
): BottomResult {
  const { asset, image } = item;
  const view = bottomView(bag, asset);
  const footW = view.widthCm;
  const footD = view.depthCm ?? fallbackDepthCm;

  // Tabanın derinlik ortası izin ortasına gelsin (çanta tabanın ortasına oturur).
  let shift = 0;
  let baseDepthCm: number | null = null;
  let baseYs: [number, number] = [0, 0];
  if (spread) {
    const f = assetFrame(asset);
    const at = (w: number) => apply(view.transform, { x: f.e0.x + f.nrm.x * w, y: f.e0.y + f.nrm.y * w });
    const ya = at(spread.min).y;
    const yb = at(spread.max).y;
    baseYs = [Math.min(ya, yb), Math.max(ya, yb)];
    baseDepthCm = baseYs[1] - baseYs[0];
    shift = -(baseYs[0] + baseYs[1]) / 2;
  }
  const baseHalfW = asset.lengthCm / 2;
  const halfW = Math.max(footW / 2, baseHalfW) + 2;
  const halfH = Math.max(footD / 2, baseDepthCm != null ? baseDepthCm / 2 : footD / 2) + 2;

  const dpr = Math.min(2, Math.max(1, pixelRatio));
  const cssScale = maxWidth / (2 * halfW);
  const k = cssScale * dpr;
  const width = Math.max(1, Math.round(2 * halfW * k));
  const height = Math.max(1, Math.round(2 * halfH * k));
  const canvas = ctx.canvas;
  if (canvas.width !== width) canvas.width = width;
  if (canvas.height !== height) canvas.height = height;
  // cm → tuval pikseli; orijin ortada.
  const cmView: Mat = { a: k, b: 0, c: 0, d: k, e: halfW * k, f: halfH * k };
  const base: Mat = compose(cmView, compose({ a: 1, b: 0, c: 0, d: 1, e: 0, f: shift }, view.transform));

  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, width, height);
  const footPath = () => {
    ctx.beginPath();
    const x = (halfW - footW / 2) * k;
    const y = (halfH - footD / 2) * k;
    if (bag.kind === "bucket") ctx.ellipse(halfW * k, halfH * k, (footW / 2) * k, (footD / 2) * k, 0, 0, Math.PI * 2);
    else ctx.roundRect(x, y, footW * k, footD * k, Math.min(footD * 0.25, 3) * k);
  };
  footPath();
  ctx.fillStyle = bottomColor(bag, bagImage);
  ctx.fill();

  if (hasSize(image)) {
    ctx.save();
    ctx.shadowColor = "rgba(0, 0, 0, 0.3)";
    ctx.shadowBlur = 6 * dpr;
    ctx.shadowOffsetY = 2 * dpr;
    ctx.setTransform(...matArgs(base));
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(image, 0, 0, asset.imageWidth, asset.imageHeight);
    ctx.restore();
  }

  // İzin sınırı tabanın üstünde kesikli: taşma / eksik kalma görünsün.
  ctx.save();
  footPath();
  ctx.setLineDash([6 * dpr, 4 * dpr]);
  ctx.lineWidth = 1.5 * dpr;
  ctx.strokeStyle = "rgba(255, 255, 255, 0.9)";
  ctx.stroke();
  ctx.lineDashOffset = 5 * dpr;
  ctx.strokeStyle = "rgba(17, 24, 39, 0.7)";
  ctx.stroke();
  ctx.restore();

  return { view, footDepthCm: footD, depthGuessed: view.depthCm == null, baseDepthCm, cssWidth: width / dpr };
}

/** Herhangi bir görsel kaynağın pikselleri (en büyük kenar maxSide). */
export function sourcePixels(image: CanvasImageSource, w: number, h: number, maxSide = 900): Pixels | null {
  if (!hasSize(image) || w < 1 || h < 1) return null;
  const scale = Math.min(1, maxSide / Math.max(w, h));
  const c = document.createElement("canvas");
  c.width = Math.max(1, Math.round(w * scale));
  c.height = Math.max(1, Math.round(h * scale));
  const ctx = c.getContext("2d", { willReadFrequently: true });
  if (!ctx) return null;
  ctx.drawImage(image, 0, 0, c.width, c.height);
  return { data: ctx.getImageData(0, 0, c.width, c.height).data, width: c.width, height: c.height };
}

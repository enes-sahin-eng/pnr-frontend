/*
 * Fotoğraflı tasarım atölyesi.
 *
 * Her çantanın (ve ip çeşidinin) kulpsuz, kapaksız bir fotoğrafı ("gövde") ve
 * her aksesuarın kendi katmanı vardır (Gemini ile bir gövdeye takılı üretilen
 * fotoğraftan, çıplak gövdeyle farkı alınarak çıkarılır; gölgesi ve tutturma
 * parçalarıyla birlikte). Tarayıcı seçilen gövdenin üstüne katmanları gerçek boy
 * oranıyla takar, sonra gövdeyi (ve katmandaki örgü parçalarını) seçilen ip
 * rengine boyar. Böylece her çanta her aksesuarla gösterilebilir; yeni bir çanta
 * ya da aksesuar eklemek tek bir fotoğraf ister.
 *
 * Katalog `public/workshop/manifest.json` dosyasındadır ve betiklerle üretilir
 * (atolye-pilot-kaynak/bag.mjs, acc.mjs). Görsel yolları kuraldan çıkar:
 *   bags/<çanta>/<ip>.jpg, <ip>.mask.png, thumb.jpg
 *   acc/<aksesuar>.png, .core.png, .yarn.png, .thumb.jpg
 */

import { YARN_INFO } from "./bagKinds";
import { addTongue, hangCharm, lipAt, mountLayers, type Layers, type Mount, type Mounted } from "./mount";
import type { YarnType } from "./engine/types";

export type AccKind = "STRAP" | "HANDLE" | "FRAME" | "BASE" | "FLAP" | "LOCK" | "CHARM";

/** Kategori sekmeleri. */
export const ACC_KINDS: { kind: AccKind; label: string }[] = [
  { kind: "HANDLE", label: "Kulp" },
  { kind: "STRAP", label: "Askı" },
  { kind: "FLAP", label: "Kapak" },
  { kind: "LOCK", label: "Kilit / Mıknatıs" },
  { kind: "FRAME", label: "Burs" },
  { kind: "BASE", label: "Taban" },
  { kind: "CHARM", label: "Süs" },
];
/** Çizim sırası (alttan üste). */
const DRAW_ORDER: AccKind[] = ["STRAP", "BASE", "FRAME", "FLAP", "HANDLE", "LOCK", "CHARM"];

export const YARN_TYPES = (Object.keys(YARN_INFO) as YarnType[]).map((id) => ({ id, label: YARN_INFO[id].label }));

/** Örgü dışındaki gövde malzemeleri (deri, kumaş, şeffaf…). */
export type FabricType = "deri" | "suet" | "kanvas" | "kot" | "puf" | "naylon" | "seffaf" | "hasir";
/** Gövde yüzeyi: ip çeşidi ya da kumaş; fotoğraf dosyası bu adla durur (bags/<çanta>/<yüzey>.jpg). */
export type Surface = YarnType | FabricType;

/** Çantanın ağız kenarı (fotoğraf pikseli): katmanlar buna göre yerleşir. */
export interface Rim {
  /** Ağız açıklığının arka (üst) kenarı. */
  y: number;
  left: number;
  right: number;
  /**
   * Ön kenarın y'den ne kadar aşağıda olduğu (ortada, piksel). Yukarıdan
   * görünen ağızlarda (kova, kare) büyük: kulp buraya, ön duvara tutturulur.
   */
  front?: number;
}

/** Alttan görünüm fotoğrafında tabanın sınırları (piksel). */
export interface Under {
  left: number;
  right: number;
  top: number;
  bottom: number;
}

export interface BagPhoto {
  id: string;
  name: string;
  hint: string;
  /** Ağız kenarının gerçek eni (cm): katmanların ölçeği. */
  widthCm: number;
  rim: Rim;
  /** Gövdenin fotoğraftaki sınırları. */
  box?: { x0: number; x1: number; y0: number; y1: number };
  /** Ön ağız kenarının üst çizgisi (fotoğraf pikseli, soldan sağa): içten takılan parça bunun arkasında kalır. */
  lip?: [number, number][];
  /** Ters çevrilmiş çantanın tabandan fotoğrafı (alt.jpg) varsa tabanın sınırları. */
  under?: Under;
  /** Fotoğrafı hazır ip çeşitleri (aynı çerçeve, aynı ağız çizgisi). */
  yarns: YarnType[];
  /** Fotoğrafı hazır örgü dışı malzemeler. */
  fabrics?: FabricType[];
  /** Bu gövdeye takılmayan türler (ör. burslu: kapak ve kilit; bursun kendi kilidi var). */
  noKinds?: AccKind[];
}

export interface AccessoryLayer {
  id: string;
  name: string;
  kind: AccKind;
  /** Kategori içi süzgeç (malzeme). */
  material: string;
  note?: string;
  /** Sitedeki ürün (sepete eklenir). */
  productRef?: string;
  /** Mağazadaki ürün sayfası ve fiyatı (sitede karşılığı yoksa gösterilir). */
  storeUrl?: string;
  price?: number;
  /** Katmanın kaynak fotoğraftaki yeri ve kaynak çantanın ağzı. */
  box: { x: number; y: number; w: number; h: number };
  src: Rim & { widthCm: number; under?: Under };
  /** physical: gerçek boy oranı (kulp, kapak); rim: uçlar ağız kenarının iki ucuna (askı, burs). */
  fit: "physical" | "rim";
  /** Yalnız bu çantalarda seçilebilir (ör. burs → burslu gövde). */
  bags?: string[];
  /** Bu parça bu türlerin yerini de tutar (ör. kulplu/zincirli burs → kulp ve askı); birlikte takılmaz. */
  covers?: AccKind[];
  /** Kilit, mıknatıs: çantanın dokusundan bir dilin ucunda gösterilir (tek başına ön yüzde durmaz). */
  tongue?: boolean;
  /** Süs yerleşimi: varsayılan ağzın sol ucundan sarkar; "center": ön yüz ortası (etiket). */
  pin?: "center";
  /** Takılabildiği yerler (mount.ts); ilki varsayılan. Yoksa yalnız fotoğraftaki yer. */
  mounts?: Mount[];
  /** Sert kulp: takılışa göre bükülmez. */
  rigid?: boolean;
  /** İçten takılırken ön kenarın arkasında kalan pay (katman boyuna oranı). */
  hide?: number;
  /** Uçta eğilmeyen kısım (kulp boyuna oranı); verilmezse 0,085. */
  stiff?: number;
  /** Yandan görünüş tarifi (sideView.ts). */
  side?: string;
  /** Çantaya örgü şeritle bağlanır (ahşap halka gibi): deri, kumaş gövdelerde gösterilmez. */
  knit?: boolean;
  /**
   * Görseller başka bir aksesuarın katmanından gelir (aynı biçim, başka ürün ya
   * da renk): acc/<layer>.png… Yoksa kendi adıyla.
   */
  layer?: string;
  /**
   * Mağazadaki renk seçenekleri. Seçilen renk katmanın boyanabilir kısmına
   * (acc/<katman>.tint.png maskesi) tarayıcıda boyanır.
   */
  colors?: AccColor[];
  /** Küçük resim adresi (mağaza ürün fotoğrafı); yoksa acc/<id>.thumb.jpg. */
  thumbUrl?: string;
}

export interface AccColor {
  name: string;
  hex: string;
  /** true: katmanın kendi rengi zaten bu (ör. beyaz inci); boyanmaz, parlaklığı korunur. */
  asli?: boolean;
  /** false: mağazada şu an stokta yok. */
  stok?: boolean;
}

/** Aksesuarın ilk gösterilecek rengi: stoktaki ilk renk, yoksa ilk renk. */
export const defaultAccColor = (a: AccessoryLayer): AccColor | undefined =>
  a.colors?.find((c) => c.stok !== false) ?? a.colors?.[0];

export interface Manifest {
  /**
   * Dış depodaki dosyaların içerik özeti (göreli yol → 8 hane). Uzak dosyalar
   * "ad-<özet>.uzantı" adıyla durur: değişen görsel yeni adrese gider, önbellek eskiyi göstermez.
   */
  files?: Record<string, string>;
  bags: BagPhoto[];
  accessories: AccessoryLayer[];
}

/**
 * Görsellerin kökü: File Garden'daki herkese açık "workshop" klasörü (siteye
 * gömülmez; yükleme: atolye-pilot-kaynak/fgstage.mjs + filegarden-uploader.js).
 * Katalog sitenin kendisinde: public/workshop-manifest.json (anında güncel).
 * Yerelde yüklemeden denemek için NEXT_PUBLIC_WORKSHOP_BASE=/workshop
 * (public/workshop/ ve oradaki manifest.json, özetsiz adlar).
 */
const ROOT = (process.env.NEXT_PUBLIC_WORKSHOP_BASE || "https://file.garden/ayKkJNV91R9nUbb8/workshop").replace(/\/+$/, "");
const LOCAL = ROOT.startsWith("/");
let FILES: Record<string, string> = {};
/** Dış adres → sitenin kendi klasöründeki yedek (public/workshop, özetsiz ad). */
const BACKUP = new Map<string, string>();
const asset = (rel: string) => {
  if (LOCAL) return `${ROOT}/${rel}`;
  const h = FILES[rel];
  const url = `${ROOT}/${h ? rel.replace(/(\.[^./]+)$/, `-${h}$1`) : rel}`;
  BACKUP.set(url, `/workshop/${rel}`);
  return url;
};
/** Dış depo cevap vermezse denenecek yerel adres; yoksa undefined. */
export const backupOf = (src: string) => BACKUP.get(src);
export const bagThumb = (b: BagPhoto, f?: FabricType | null) => asset(`bags/${b.id}/${f ? `${f}.` : ""}thumb.jpg`);
const bagPhoto = (b: BagPhoto, y: Surface) => asset(`bags/${b.id}/${y}.jpg`);
const bagMask = (b: BagPhoto, y: Surface) => asset(`bags/${b.id}/${y}.mask.png`);
export const accThumb = (a: AccessoryLayer) => a.thumbUrl ?? asset(`acc/${a.id}.thumb.jpg`);
const underPhoto = (b: BagPhoto) => asset(`bags/${b.id}/alt.jpg`);
const underMask = (b: BagPhoto) => asset(`bags/${b.id}/alt.mask.png`);
/** Katman, çekirdek, örgü ve (renkli aksesuarda) boya maskesi. */
const accFiles = (a: AccessoryLayer) =>
  [".png", ".core.png", ".yarn.png", ...(a.colors?.length ? [".tint.png"] : [])].map((e) =>
    asset(`acc/${a.layer ?? a.id}${e}`),
  );

export async function fetchManifest(): Promise<Manifest> {
  const r = await fetch(LOCAL ? `${ROOT}/manifest.json` : "/workshop-manifest.json", { cache: "no-cache" });
  if (!r.ok) throw new Error("Atölye kataloğu yüklenemedi");
  const m = (await r.json()) as Manifest;
  FILES = m.files ?? {};
  return m;
}

/**
 * Aksesuar bu çantaya takılabilir mi? Örgü dışı gövdede örgüyle bağlanan parçalar
 * ve (alttan fotoğrafı yalnız örgülü olan) tabanlar gösterilmez.
 */
export const fits = (a: AccessoryLayer, bag: BagPhoto, fabric?: FabricType | null) =>
  (!a.bags || a.bags.includes(bag.id)) &&
  !bag.noKinds?.includes(a.kind) &&
  !(fabric && (a.knit || a.kind === "BASE"));

export interface YarnColor {
  name: string;
  /** null: fotoğraftaki asıl renk (açık gri). */
  hex: string | null;
}

/** Yönetimde ip rengi girilmemişse gösterilecek renkler. */
export const DEFAULT_COLORS: YarnColor[] = [
  { name: "Açık gri", hex: null },
  { name: "Ekru", hex: "#efe8da" },
  { name: "Kraft", hex: "#c8a676" },
  { name: "Hardal", hex: "#c9962b" },
  { name: "Pudra", hex: "#e0b4aa" },
  { name: "Bordo", hex: "#8e0606" },
  { name: "Haki", hex: "#6b6b3f" },
  { name: "Lacivert", hex: "#1f2a44" },
  { name: "Siyah", hex: "#1f1f1f" },
];

const TABA: YarnColor = { name: "Taba", hex: "#9c5a2e" };
const KAHVE: YarnColor = { name: "Kahve", hex: "#4a2f22" };
const KIRMIZI: YarnColor = { name: "Kırmızı", hex: "#b3141c" };
const named = (...names: string[]) => DEFAULT_COLORS.filter((c) => names.includes(c.name));

/** Örgü dışı malzemeler ve renkleri (ilk renk açılışta gösterilir; null: fotoğraftaki asıl renk). */
export const FABRICS: { id: FabricType; label: string; colors: YarnColor[] }[] = [
  { id: "deri", label: "Deri", colors: [TABA, ...named("Siyah"), KAHVE, ...named("Bordo", "Lacivert", "Haki", "Pudra", "Ekru"), KIRMIZI, ...named("Açık gri")] },
  { id: "suet", label: "Süet", colors: [TABA, KAHVE, ...named("Siyah", "Bordo", "Haki", "Lacivert", "Pudra", "Kraft", "Açık gri")] },
  { id: "kanvas", label: "Kanvas", colors: named("Ekru", "Kraft", "Hardal", "Pudra", "Bordo", "Haki", "Lacivert", "Siyah", "Açık gri") },
  {
    id: "kot",
    label: "Kot",
    colors: [{ name: "Mavi kot", hex: null }, { name: "Açık mavi", hex: "#8fb0cc" }, ...named("Lacivert", "Siyah", "Ekru")],
  },
  { id: "puf", label: "Puf (dolgulu)", colors: [...named("Siyah", "Ekru", "Pudra", "Haki", "Lacivert", "Bordo", "Hardal"), KIRMIZI, ...named("Açık gri")] },
  { id: "naylon", label: "Naylon (poşet)", colors: [...named("Siyah", "Lacivert", "Haki", "Hardal", "Bordo", "Pudra"), KIRMIZI, ...named("Ekru", "Açık gri")] },
  {
    id: "seffaf",
    label: "Şeffaf",
    colors: [{ name: "Şeffaf", hex: null }, { name: "Füme", hex: "#3a3a3a" }, { name: "Pembe", hex: "#e58aa8" }, { name: "Buz mavisi", hex: "#7fb4d8" }, { name: "Amber", hex: "#c98a2b" }],
  },
  { id: "hasir", label: "Hasır", colors: [{ name: "Doğal", hex: null }, TABA, KAHVE, ...named("Siyah", "Ekru")] },
];

/** Açık tonlara eklenen beyaz parıltı: mat kumaşta az; yoksa koyu renkte pudra gibi leke yapar. */
const SHEEN: Partial<Record<Surface, number>> = { suet: 0.03, kanvas: 0.03, naylon: 0.04 };
/** Asıl rengi gri olmayan malzemede, katmanlardaki bağlama ipinin boyanacağı ton. */
const THREAD: Partial<Record<Surface, string>> = { kot: "#34506d", hasir: "#c4a566" };

/* ---------------------------- görseller ---------------------------- */

const imageCache = new Map<string, Promise<HTMLImageElement>>();

export function loadImg(src: string): Promise<HTMLImageElement> {
  let p = imageCache.get(src);
  if (!p) {
    p = new Promise((resolve, reject) => {
      const img = new Image();
      img.decoding = "async";
      // Dış depodan gelen görseller tuvalde okunacak (renk boyama): CORS ile iste.
      if (/^https?:/.test(src)) img.crossOrigin = "anonymous";
      img.onload = () => resolve(img);
      img.onerror = () => {
        const fail = () => reject(new Error(`Görsel yüklenemedi: ${src}`));
        const local = backupOf(src);
        if (!local) return fail();
        img.onerror = fail;
        img.src = local;
      };
      img.src = src;
    });
    imageCache.set(src, p);
    p.catch(() => imageCache.delete(src));
  }
  return p;
}

/** Bir sonraki seçimler beklemesin diye görselleri önceden indirir. */
export function preload(urls: string[]) {
  for (const u of urls) void loadImg(u).catch(() => {});
}

export function sceneAssets(bag: BagPhoto, yarn: Surface, accessories: AccessoryLayer[]): string[] {
  const under = bag.under && accessories.some((a) => a.kind === "BASE") ? [underPhoto(bag), underMask(bag)] : [];
  return [bagPhoto(bag, yarn), bagMask(bag, yarn), ...under, ...accessories.flatMap(accFiles)];
}

/* ---------------------------- boyama ---------------------------- */

const TO_LIN = new Float32Array(256);
for (let i = 0; i < 256; i++) TO_LIN[i] = Math.pow(i / 255, 2.2);
const LUT_N = 4096;
const TO_SRGB = new Uint8ClampedArray(LUT_N + 1);
for (let i = 0; i <= LUT_N; i++) TO_SRGB[i] = Math.round(255 * Math.pow(i / LUT_N, 1 / 2.2));
const srgb = (v: number) => TO_SRGB[Math.max(0, Math.min(LUT_N, Math.round(v * LUT_N)))];

/**
 * Maskeli pikselleri ip rengine boyar: parlaklık oranı korunur (örgü dokusu,
 * ışık, gölge fotoğraftaki gibi kalır), renk hedef renge oturur.
 */
function recolor(img: ImageData, mask: Uint8ClampedArray, hex: string, soften = false, sheen = 0.25) {
  const d = img.data;
  const N = img.width * img.height;
  const sample: number[] = [];
  for (let i = 0; i < N; i += 7) {
    if (mask[i * 4 + 3] > 200) {
      const o = i * 4;
      sample.push((TO_LIN[d[o]] + TO_LIN[d[o + 1]] + TO_LIN[d[o + 2]]) / 3);
    }
  }
  sample.sort((a, b) => a - b);
  const ref = sample.length ? sample[Math.floor(sample.length * 0.6)] : 0.5;
  // Koyu malzeme (siyah deri) açık renge boyanırken ışık farkı abartılmasın: oran yumuşatılır.
  const t = [1, 3, 5].map((k) => TO_LIN[parseInt(hex.slice(k, k + 2), 16)]);
  // Beyaz, krem gibi hedeflerde (light → 1) kontrast daha da yumuşar; yoksa deri cam gibi görünür.
  const light = soften ? Math.max(0, Math.min(1, ((t[0] + t[1] + t[2]) / 3 - 0.3) / 0.4)) : 0;
  const p = soften ? Math.max(0.45, Math.min(1, Math.sqrt(ref / 0.2))) * (1 - 0.55 * light) : 1;
  for (let i = 0; i < N; i++) {
    const o = i * 4;
    const a = mask[o + 3] / 255;
    if (a <= 0) continue;
    let k = Math.pow((TO_LIN[d[o]] + TO_LIN[d[o + 1]] + TO_LIN[d[o + 2]]) / 3 / ref, p);
    // Parlayan yerler beyaza patlamasın.
    if (soften && k > 1) k = 1 + (k - 1) * (0.55 - 0.35 * light);
    k *= 1 - 0.08 * light;
    for (let ch = 0; ch < 3; ch++) {
      let v = t[ch] * k;
      if (k > 1) v += (k - 1) * sheen * (1 - t[ch]);
      d[o + ch] = srgb(TO_LIN[d[o + ch]] * (1 - a) + v * a);
    }
  }
}

const tintCache = new Map<string, HTMLCanvasElement>();

/** Aksesuar katmanını seçilen renge boyar (boya maskesi .tint.png); katman boyutunda tuval döner. */
function tintLayer(key: string, layer: HTMLImageElement, tint: HTMLImageElement, hex: string): HTMLCanvasElement {
  const hit = tintCache.get(key);
  if (hit) return hit;
  const w = layer.naturalWidth, h = layer.naturalHeight;
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const x = c.getContext("2d", { willReadFrequently: true })!;
  x.drawImage(tint, 0, 0, w, h);
  const mask = x.getImageData(0, 0, w, h).data;
  x.clearRect(0, 0, w, h);
  x.drawImage(layer, 0, 0);
  const img = x.getImageData(0, 0, w, h);
  recolor(img, mask, hex, true);
  x.putImageData(img, 0, 0);
  if (tintCache.size > 40) tintCache.clear();
  tintCache.set(key, c);
  return c;
}

/** Aksesuarın dosyaları (katman, çekirdek, örgü), seçilen renge boyanmış katmanla. */
async function loadAcc(a: AccessoryLayer, accHex?: Record<string, string>) {
  const [layer, core, yarnPart, tint] = await Promise.all(accFiles(a).map(loadImg));
  const hex = accHex?.[a.id] ?? defaultAccColor(a)?.hex;
  const own = a.colors?.some((c) => c.asli && c.hex === hex);
  const drawn: CanvasImageSource = tint && hex && !own ? tintLayer(`${a.layer ?? a.id}|${hex}`, layer, tint, hex) : layer;
  return { layer: drawn, core, yarnPart };
}

/* --------------------------- birleştirme --------------------------- */

export interface Scene {
  bag: BagPhoto;
  /** İp çeşidi ya da örgü dışı malzeme. */
  yarn: Surface;
  accessories: AccessoryLayer[];
  /** null: fotoğraftaki asıl renk. */
  hex: string | null;
  /** Aksesuar renkleri (aksesuar id → hex); yoksa aksesuarın ilk rengi. */
  accHex?: Record<string, string>;
  /** Müşterinin seçtiği takılışlar (aksesuar id → yer). */
  mounts?: Record<string, Mount>;
}

export const SIZE = 1024;

interface Placed {
  x: number;
  y: number;
  w: number;
  h: number;
}

function place(bag: BagPhoto, a: AccessoryLayer): Placed {
  const tW = bag.rim.right - bag.rim.left;
  const sW = a.src.right - a.src.left;
  let s = a.fit === "rim" ? tW / sW : tW / bag.widthCm / (sW / a.src.widthCm);
  // Kulp tutturma yerleri gövdenin dışına taşmasın.
  if (a.kind === "HANDLE" && a.box.w * s > tW * 0.94) s = (tW * 0.94) / a.box.w;
  // Süs ağzın sol ucundan sarkar: yatayda sol uca, diğerleri ortaya göre.
  // Etiket gibi "center" sabitli süsler ön yüzün ortasına oturur.
  const fromLeft = a.kind === "CHARM" && a.pin !== "center";
  const tC = fromLeft ? bag.rim.left : (bag.rim.left + bag.rim.right) / 2;
  const sC = fromLeft ? a.src.left : (a.src.left + a.src.right) / 2;
  // Dikey çapa: kulp, kapak, kilit ve süs ön kenara oturur; askı halkaları
  // ağzın iki ucunda, ön ile arka kenarın ortasında.
  const k = a.kind === "STRAP" || a.kind === "FRAME" ? 0.5 : 1;
  const tY = bag.rim.y + (bag.rim.front ?? 0) * k;
  const sY = a.src.y + (a.src.front ?? 0) * k;
  return {
    x: tC + (a.box.x - sC) * s,
    y: tY + (a.box.y - sY) * s,
    w: a.box.w * s,
    h: a.box.h * s,
  };
}

const mountCache = new Map<string, Mounted | null>();

/** Parçanın takılışı: müşterinin seçtiği (parçaya uygunsa), yoksa varsayılan. */
export const mountOf = (a: AccessoryLayer, picked?: Record<string, Mount>): Mount => {
  const own = picked?.[a.id];
  return own && a.mounts?.includes(own) ? own : (a.mounts?.[0] ?? "on");
};

/** Etiket: üst ortada, ya da ön yüzün sağ/sol alt köşesinde. */
function labelAt(bag: BagPhoto, p: Placed, mode: Mount): Placed {
  if (mode !== "sag" && mode !== "sol") return p;
  const span = bag.rim.right - bag.rim.left;
  const x = mode === "sag" ? bag.rim.right - 0.17 * span : bag.rim.left + 0.17 * span;
  const y = bag.rim.y + 0.72 * ((bag.box?.y1 ?? bag.rim.y + 0.7 * span) - bag.rim.y);
  return { ...p, x: x - p.w / 2, y: y - p.h / 2 };
}

/** Taban, alttan görünümde tabanın sınırlarına oturur (en ve boy ayrı ölçeklenir). */
function placeUnder(u: Under, a: AccessoryLayer): Placed | null {
  const su = a.src.under;
  if (!su) return null;
  const sx = (u.right - u.left) / (su.right - su.left);
  const sy = (u.bottom - u.top) / (su.bottom - su.top);
  return {
    x: u.left + (a.box.x - su.left) * sx,
    y: u.top + (a.box.y - su.top) * sy,
    w: a.box.w * sx,
    h: a.box.h * sy,
  };
}

/** Siyah-beyaz maskeyi alfa kanalına çevirir (beyaz = boyanır). */
function maskToAlpha(ctx: CanvasRenderingContext2D) {
  const md = ctx.getImageData(0, 0, SIZE, SIZE);
  for (let i = 0; i < md.data.length; i += 4) {
    md.data[i + 3] = md.data[i];
    md.data[i] = md.data[i + 1] = md.data[i + 2] = 255;
  }
  ctx.putImageData(md, 0, 0);
}

/** Sahneyi tuvale çizer (1024 × 1024). */
export async function renderScene(canvas: HTMLCanvasElement, scene: Scene): Promise<void> {
  const { bag, yarn } = scene;
  if (![...bag.yarns, ...(bag.fabrics ?? [])].includes(yarn)) throw new Error("Bu çanta bu malzemeyle henüz hazır değil");
  const fitting = scene.accessories.filter((a) => fits(a, bag));
  // Taban önden görünmez: ayrı "alttan" görünümde çizilir.
  const base = bag.under ? fitting.find((a) => a.kind === "BASE") : undefined;
  const accs = fitting
    .filter((a) => a.kind !== "BASE")
    .sort((a, b) => DRAW_ORDER.indexOf(a.kind) - DRAW_ORDER.indexOf(b.kind));

  const [[photo, mask], loaded] = await Promise.all([
    Promise.all([bagPhoto(bag, yarn), bagMask(bag, yarn)].map(loadImg)),
    Promise.all(accs.map((a) => loadAcc(a, scene.accHex))),
  ]);

  // Katmanlar fotoğrafın dışına taşarsa (uzun askı) çerçeve büyür, sonra kareye sığar.
  const placed = accs.map((a) => place(bag, a));
  const lip = bag.lip;
  /** Kulbun ya da askının uçları: süs oradan sarkar. */
  let tips: Mounted["tips"];
  const layers: Layers[] = loaded.map((src, i) => {
    const a = accs[i];
    const mode = mountOf(a, scene.mounts);
    if (!lip) return src;
    let hung: Mounted | null = null;
    if (a.kind === "CHARM") {
      if (a.pin === "center") placed[i] = labelAt(bag, placed[i], mode);
      else {
        // Ortadaki süs, kapak ya da kilit varsa onun alt ucundan sarkar.
        const front = placed.findLast((_, k) => accs[k].kind === "LOCK" || accs[k].kind === "FLAP");
        const middle: [number, number] | undefined = front && [front.x + front.w / 2, front.y + front.h * 0.97];
        hung = hangCharm(src, placed[i], lip, mode === "sag" || mode === "orta" ? mode : "sol", tips, middle);
      }
    } else if (a.kind === "LOCK" && a.tongue) {
      hung = addTongue(src, placed[i], photo, lip, bag.rim.y);
    } else if (mode === "ic" || mode === "yan") {
      const color = scene.accHex?.[a.id] ?? defaultAccColor(a)?.hex ?? "";
      const key = `${bag.id}|${yarn}|${a.id}|${color}|${mode}`;
      hung =
        mountCache.get(key) ??
        mountLayers({ mode, lip, strap: a.kind === "STRAP", rigid: !!a.rigid, hide: a.hide ?? 0.05, stiff: a.stiff, side: a.side, at: placed[i], src, photo, mask, size: SIZE });
      if (mountCache.size > 24) mountCache.clear();
      mountCache.set(key, hung);
      tips = hung?.tips;
    } else if (a.kind === "HANDLE" || a.kind === "STRAP") {
      // önden takılı kulp: süs sol ve sağ ayağın ağız hizasından sarkar
      const [l, r] = [placed[i].x + placed[i].w * 0.07, placed[i].x + placed[i].w * 0.93];
      tips = [[l, lipAt(lip, l)], [r, lipAt(lip, r)]];
    }
    if (!hung) return src;
    placed[i] = hung.at;
    return hung.layers;
  });
  let x0 = 0, y0 = 0, x1 = SIZE, y1 = SIZE;
  // Alttan görünüm sağa açılır: sahne küçülür, yer açılır.
  const UW = 440;
  if (base) x1 = Math.max(x1, SIZE + UW);
  for (const p of placed) {
    x0 = Math.min(x0, p.x - 24);
    y0 = Math.min(y0, p.y - 24);
    x1 = Math.max(x1, p.x + p.w + 24);
    y1 = Math.max(y1, p.y + p.h + 24);
  }
  const k = SIZE / Math.max(x1 - x0, y1 - y0);
  const ox = (SIZE - (x1 - x0) * k) / 2 - x0 * k;
  const oy = (SIZE - (y1 - y0) * k) / 2 - y0 * k;

  canvas.width = SIZE;
  canvas.height = SIZE;
  const ctx = canvas.getContext("2d", { willReadFrequently: true })!;
  // Fon: fotoğrafın kenar satır/sütunları dışarı uzatılır (dikiş görünmesin).
  const pw = SIZE * k;
  ctx.drawImage(photo, 0, 0, SIZE, 1, ox, 0, pw, oy + 1);
  ctx.drawImage(photo, 0, SIZE - 1, SIZE, 1, ox, oy + pw - 1, pw, SIZE - (oy + pw) + 1);
  ctx.drawImage(photo, 0, 0, 1, SIZE, 0, 0, ox + 1, SIZE);
  ctx.drawImage(photo, SIZE - 1, 0, 1, SIZE, ox + pw - 1, 0, SIZE - (ox + pw) + 1, SIZE);
  ctx.drawImage(photo, ox, oy, pw, pw);

  // Boya maskesi: gövde maskesi; her katmanın çekirdeği (deri, ahşap, metal)
  // altındaki gövdeyi örter, katmandaki örgü parçaları (şerit, ilmek) eklenir.
  const mc = document.createElement("canvas");
  mc.width = SIZE;
  mc.height = SIZE;
  const m = mc.getContext("2d", { willReadFrequently: true })!;
  // Kot, hasır asıl renginde gösterilirken gövde boyanmaz, yalnız bağlama ipi malzemenin tonunu alır.
  const thread = scene.hex ? undefined : THREAD[yarn];
  m.filter = "blur(0.8px)";
  if (!thread) m.drawImage(mask, ox, oy, pw, pw);
  m.filter = "none";
  maskToAlpha(m);

  // Kapak, üstüne çizilen katmanların (kulp) örgü parçalarını örter: o katmanlar kapağın
  // üstünde yalnızca çekirdekleriyle (deri, metal) görünür, örgüleri kapağın altında kalır.
  const flapAt = accs.findIndex((a) => a.kind === "FLAP");
  let flapCover: HTMLCanvasElement | null = null;
  placed.forEach((p, i) => {
    const { layer, core, yarnPart } = layers[i];
    const r = [ox + p.x * k, oy + p.y * k, p.w * k, p.h * k] as const;
    if (flapCover && i > flapAt) {
      // katmanın kapak üstüne düşen örgü pikselleri çizilmez
      const t = document.createElement("canvas");
      t.width = SIZE;
      t.height = SIZE;
      const tc = t.getContext("2d")!;
      tc.drawImage(layer, ...r);
      tc.globalCompositeOperation = "destination-out";
      tc.drawImage(flapCover, 0, 0);
      tc.globalCompositeOperation = "source-over";
      const cc = document.createElement("canvas");
      cc.width = SIZE;
      cc.height = SIZE;
      const c2 = cc.getContext("2d")!;
      c2.drawImage(layer, ...r);
      c2.globalCompositeOperation = "destination-in";
      c2.drawImage(core, ...r);
      tc.drawImage(cc, 0, 0);
      ctx.drawImage(t, 0, 0);
      m.globalCompositeOperation = "destination-out";
      m.drawImage(core, ...r);
      m.globalCompositeOperation = "source-over";
      const y2 = document.createElement("canvas");
      y2.width = SIZE;
      y2.height = SIZE;
      const yc = y2.getContext("2d")!;
      yc.drawImage(yarnPart, ...r);
      yc.globalCompositeOperation = "destination-out";
      yc.drawImage(flapCover, 0, 0);
      m.drawImage(y2, 0, 0);
      return;
    }
    ctx.drawImage(layer, ...r);
    m.globalCompositeOperation = "destination-out";
    m.drawImage(core, ...r);
    m.globalCompositeOperation = "source-over";
    m.drawImage(yarnPart, ...r);
    if (i === flapAt) {
      flapCover = document.createElement("canvas");
      flapCover.width = SIZE;
      flapCover.height = SIZE;
      flapCover.getContext("2d")!.drawImage(core, ...r);
    }
  });

  const paint = scene.hex ?? thread;
  if (paint) {
    const img = ctx.getImageData(0, 0, SIZE, SIZE);
    recolor(img, m.getImageData(0, 0, SIZE, SIZE).data, paint, false, SHEEN[yarn]);
    ctx.putImageData(img, 0, 0);
  }
  if (base && bag.under) {
    const u = await renderUnder(bag, bag.under, base, scene.hex, scene.accHex);
    const s = (UW - 40) * k;
    const ux = ox + (SIZE + 10) * k;
    const uy = oy + (SIZE / 2) * k - s / 2;
    ctx.save();
    ctx.shadowColor = "rgba(0,0,0,0.18)";
    ctx.shadowBlur = 12 * k;
    ctx.fillStyle = "#fff";
    ctx.beginPath();
    ctx.roundRect(ux, uy, s, s, 14 * k);
    ctx.fill();
    ctx.restore();
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(ux, uy, s, s, 14 * k);
    ctx.clip();
    // tabanın çevresi (kare, %8 pay) kutuya sığar
    const ub = bag.under;
    const side = Math.max(ub.right - ub.left, ub.bottom - ub.top) * 1.16;
    const cx = (ub.left + ub.right) / 2 - side / 2;
    const cy = (ub.top + ub.bottom) / 2 - side / 2;
    ctx.drawImage(u, cx, cy, side, side, ux, uy, s, s);
    ctx.restore();
    ctx.fillStyle = "#555";
    ctx.font = `600 ${Math.round(30 * k)}px system-ui, sans-serif`;
    ctx.textAlign = "center";
    ctx.fillText("Alttan görünüm", ux + s / 2, uy + s + 40 * k);
  }
}

/** Ters çevrilmiş çantanın tabandan görünümü, seçilen taban ve ip rengiyle. */
async function renderUnder(
  bag: BagPhoto,
  u: Under,
  base: AccessoryLayer,
  hex: string | null,
  accHex?: Record<string, string>,
) {
  const [[photo, mask], { layer, core, yarnPart }] = await Promise.all([
    Promise.all([underPhoto(bag), underMask(bag)].map(loadImg)),
    loadAcc(base, accHex),
  ]);
  const c = document.createElement("canvas");
  c.width = SIZE;
  c.height = SIZE;
  const ctx = c.getContext("2d", { willReadFrequently: true })!;
  ctx.drawImage(photo, 0, 0, SIZE, SIZE);
  const p = placeUnder(u, base);
  const r = p ? ([p.x, p.y, p.w, p.h] as const) : null;
  if (r) ctx.drawImage(layer, ...r);
  if (!hex) return c;
  const mc = document.createElement("canvas");
  mc.width = SIZE;
  mc.height = SIZE;
  const m = mc.getContext("2d", { willReadFrequently: true })!;
  m.filter = "blur(0.8px)";
  m.drawImage(mask, 0, 0, SIZE, SIZE);
  m.filter = "none";
  maskToAlpha(m);
  if (r) {
    m.globalCompositeOperation = "destination-out";
    m.drawImage(core, ...r);
    m.globalCompositeOperation = "source-over";
    m.drawImage(yarnPart, ...r);
  }
  const img = ctx.getImageData(0, 0, SIZE, SIZE);
  recolor(img, m.getImageData(0, 0, SIZE, SIZE).data, hex);
  ctx.putImageData(img, 0, 0);
  return c;
}

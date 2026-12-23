import { removeBackground as removeUniformBackground } from "@/app/workshop/vision/background";
import { composeCutout, refineCutout, type Cutout } from "@/app/workshop/vision/refine";

/**
 * Yönetim panelinde, yüklemeden önce tarayıcıda çalışır:
 *  1. Görseli en fazla MAX_SIDE pikselliğe küçültür.
 *  2. (İsteğe bağlı) Fonu kaldırır:
 *     - Önce sinir ağı ön plan maskesi verir (tarayıcıda; yerelde geliştirirken
 *       vision-service de olabilir); maske tam çözünürlükte inceltilir (refine.ts).
 *     - Ağ çalışmazsa klasik yöntem (workshop/vision/background.ts).
 *  3. İsteğe bağlı gözden geçirme: delikler tek tıkla doldurulabilir (CutoutReview).
 *  4. Boş kenarlar kırpılır; PNG (gerekirse WEBP) olarak döner.
 */

const MAX_SIDE = 1600;
const MAX_BYTES = 4 * 1024 * 1024;

export type CutoutMethod = "none" | "network" | "classic";

/**
 * Ağ maskesini veren işlev: görselle aynı boyutta 0-255 maske. `encoded`,
 * görselin JPEG hali (sunucuya gönderen segmentleyici için); `label` notlarda
 * görünen yöntem adı ("tarayıcı", "servis").
 */
export type Segmenter = (
  image: { data: Uint8ClampedArray; width: number; height: number },
  encoded: Blob,
) => Promise<{ mask: Uint8Array; label: string }>;

export interface PreparedImage {
  width: number;
  height: number;
  method: CutoutMethod;
  cutout: Cutout;
  /** Kullanıcıya gösterilecek not (ör. klasik yönteme düşüldü). */
  note?: string;
  /** Maskeyi veren ağın yeri ("tarayıcı" / "servis"). */
  networkLabel?: string;
  /** Ağa gönderilen görsel (eğitim verisi için saklanır). */
  networkInput?: Blob;
  /** Ağın ham maskesi (eğitim verisinde düzeltme farkını ölçmek için). */
  networkMask?: Uint8Array;
}

export interface ProcessedImage {
  blob: Blob;
  width: number;
  height: number;
  removedRatio: number;
}

function toBlob(canvas: HTMLCanvasElement, type: string, quality?: number) {
  return new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, type, quality));
}

function canvas2d(width: number, height: number) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) throw new Error("Tarayıcı görsel işlemeyi desteklemiyor.");
  return { canvas, ctx };
}

function opaqueBounds(data: Uint8ClampedArray, width: number, height: number) {
  let minX = width;
  let minY = height;
  let maxX = -1;
  let maxY = -1;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (data[(y * width + x) * 4 + 3] > 8) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }
  return maxX < 0 ? null : { minX, minY, maxX, maxY };
}

/** Delik içermeyen "düz" kesim (klasik yöntem ya da fon kaldırılmadan). */
function plainCutout(source: Uint8ClampedArray, result: Uint8ClampedArray, width: number, height: number): Cutout {
  return {
    width,
    height,
    source,
    refined: result,
    holeLabels: new Int32Array(width * height).fill(-1),
    holes: [],
  };
}

export async function decodeMask(blob: Blob, width: number, height: number): Promise<Uint8Array> {
  const bitmap = await createImageBitmap(blob);
  try {
    if (bitmap.width !== width || bitmap.height !== height) {
      throw new Error(`Maske boyutu beklenmedik (${bitmap.width}×${bitmap.height})`);
    }
    const { ctx } = canvas2d(width, height);
    ctx.drawImage(bitmap, 0, 0);
    const { data } = ctx.getImageData(0, 0, width, height);
    const mask = new Uint8Array(width * height);
    for (let i = 0; i < mask.length; i++) mask[i] = data[i * 4];
    return mask;
  } finally {
    bitmap.close();
  }
}

/** Küçültür ve (istenirse) fonu kaldırır; henüz kırpmaz, kodlamaz. */
export async function prepareImage(
  file: Blob,
  { removeBackground, segment }: { removeBackground: boolean; segment?: Segmenter },
): Promise<PreparedImage> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
  const width = Math.max(1, Math.round(bitmap.width * scale));
  const height = Math.max(1, Math.round(bitmap.height * scale));
  const { canvas, ctx } = canvas2d(width, height);
  ctx.drawImage(bitmap, 0, 0, width, height);
  bitmap.close();
  const image = ctx.getImageData(0, 0, width, height);
  const source = new Uint8ClampedArray(image.data);

  if (!removeBackground) {
    return { width, height, method: "none", cutout: plainCutout(source, image.data, width, height) };
  }

  let note: string | undefined;
  if (segment) {
    try {
      // Maske için JPEG yeterli (ağ zaten 1024'e küçültüyor); yük küçük kalır.
      const networkInput = await toBlob(canvas, "image/jpeg", 0.92);
      if (!networkInput) throw new Error("Görsel kodlanamadı");
      const { mask, label } = await segment({ data: source, width, height }, networkInput);
      if (mask.length !== width * height) throw new Error("Maske boyutu beklenmedik");
      const cutout = refineCutout({ data: image.data, width, height }, mask);
      return { width, height, method: "network", cutout, networkInput, networkMask: mask, networkLabel: label };
    } catch (err) {
      note = `Sinir ağı kullanılamadı (${(err as Error).message}); klasik yöntem uygulandı.`;
    }
  }

  removeUniformBackground({ data: image.data, width, height });
  return { width, height, method: "classic", cutout: plainCutout(source, image.data, width, height), note };
}

/** Doldurulan deliklerle son RGBA'yı kurar, boş kenarı kırpar, PNG/WEBP'ye kodlar. */
export async function finalizeImage(prepared: PreparedImage, filled: ReadonlySet<number> = new Set()): Promise<ProcessedImage> {
  const { width, height, method, cutout } = prepared;
  const rgba = composeCutout(cutout, filled);
  let { canvas } = (() => {
    const c = canvas2d(width, height);
    c.ctx.putImageData(new ImageData(rgba, width, height), 0, 0);
    return c;
  })();

  let transparent = 0;
  for (let i = 3; i < rgba.length; i += 4) if (rgba[i] < 16) transparent++;
  const removedRatio = transparent / (width * height);

  if (method !== "none") {
    const bounds = opaqueBounds(rgba, width, height);
    if (bounds) {
      const pad = Math.round(Math.max(width, height) * 0.02);
      const x = Math.max(0, bounds.minX - pad);
      const y = Math.max(0, bounds.minY - pad);
      const w = Math.min(width, bounds.maxX + pad + 1) - x;
      const h = Math.min(height, bounds.maxY + pad + 1) - y;
      const cropped = canvas2d(w, h);
      cropped.ctx.drawImage(canvas, x, y, w, h, 0, 0, w, h);
      canvas = cropped.canvas;
    }
  }

  let blob = await toBlob(canvas, "image/png");
  if (!blob || blob.size > MAX_BYTES) blob = await toBlob(canvas, "image/webp", 0.9);
  if (!blob || blob.size > MAX_BYTES) throw new Error("Görsel küçültüldükten sonra bile 4 MB'tan büyük.");
  return { blob, width: canvas.width, height: canvas.height, removedRatio };
}

/** Gözden geçirmesiz tek adım (ürün görselleri gibi). */
export async function processImage(
  file: Blob,
  opts: { removeBackground: boolean; segment?: Segmenter },
): Promise<ProcessedImage & { method: CutoutMethod; note?: string }> {
  const prepared = await prepareImage(file, opts);
  const done = await finalizeImage(prepared);
  return { ...done, method: prepared.method, note: prepared.note };
}

/** Tek kanallı maskeyi gri PNG'ye kodlar. */
async function maskPng(values: ArrayLike<number>, width: number, height: number, stride = 1, offset = 0): Promise<Blob> {
  const { canvas, ctx } = canvas2d(width, height);
  const image = ctx.createImageData(width, height);
  for (let i = 0; i < width * height; i++) {
    const v = values[i * stride + offset];
    image.data[i * 4] = image.data[i * 4 + 1] = image.data[i * 4 + 2] = v;
    image.data[i * 4 + 3] = 255;
  }
  ctx.putImageData(image, 0, 0);
  const blob = await toBlob(canvas, "image/png");
  if (!blob) throw new Error("Maske kodlanamadı");
  return blob;
}

export type SampleKind = "accessory" | "body" | "product";

/**
 * Onaylanan kesimden eğitim örneği: ağın gördüğü fotoğraf + son maske
 * (inceltme ve doldurulan deliklerle) + ağın ham maskesi. Yalnızca sinir ağı
 * yolunda anlamlı; klasik yöntemde null döner.
 */
export async function trainingSample(
  prepared: PreparedImage,
  filled: ReadonlySet<number>,
  kind: SampleKind,
): Promise<FormData | null> {
  const { width, height, method, cutout, networkInput, networkMask } = prepared;
  if (method !== "network" || !networkInput || !networkMask) return null;
  const rgba = composeCutout(cutout, filled);
  const form = new FormData();
  form.append("image", networkInput, "image.jpg");
  form.append("mask", await maskPng(rgba, width, height, 4, 3), "mask.png");
  form.append("net", await maskPng(networkMask, width, height), "net.png");
  form.append("meta", JSON.stringify({ kind, holes: cutout.holes.length, filledHoles: filled.size }));
  return form;
}

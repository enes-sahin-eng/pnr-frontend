import { MODEL_SIZE } from "@/app/workshop/vision/segmentModel";

/*
 * Fon temizleme ağını tarayıcıda çalıştırır (segment.worker.ts). Sunucuya
 * (Render ücretsiz planı) yük bindirmez. İki dosya (Colab: browser_model.ipynb):
 *   ekran kartı (WebGPU): fp16, NEXT_PUBLIC_SEGMENT_MODEL_URL
 *   işlemci (WASM):       fp32, NEXT_PUBLIC_SEGMENT_MODEL_CPU_URL
 * Boşsa public/models altındaki kopyalar kullanılır.
 */
export const SEGMENT_MODEL_URL = process.env.NEXT_PUBLIC_SEGMENT_MODEL_URL || "/models/segment-512-fp16.onnx";
export const SEGMENT_MODEL_CPU_URL = process.env.NEXT_PUBLIC_SEGMENT_MODEL_CPU_URL || "/models/segment-512.onnx";

/** Test için: localStorage "pnr-segment-backend" = "wasm" ise ekran kartı denenmez. */
function forceCpu(): boolean {
  try {
    return localStorage.getItem("pnr-segment-backend") === "wasm";
  } catch {
    return false;
  }
}

export interface BrowserMask {
  mask: Uint8Array;
  ms: number;
  backend: string;
}

let worker: Worker | null = null;
let nextId = 1;
const waiting = new Map<number, { resolve: (r: BrowserMask) => void; reject: (e: Error) => void }>();

function getWorker(): Worker {
  if (worker) return worker;
  worker = new Worker(new URL("../workshop/vision/segment.worker.ts", import.meta.url), { type: "module" });
  worker.onmessage = (e: MessageEvent<{ id: number; ok: boolean; mask?: Uint8Array; ms?: number; backend?: string; error?: string }>) => {
    const w = waiting.get(e.data.id);
    if (!w) return;
    waiting.delete(e.data.id);
    if (e.data.ok && e.data.mask) w.resolve({ mask: e.data.mask, ms: e.data.ms ?? 0, backend: e.data.backend ?? "" });
    else w.reject(new Error(e.data.error || "Tarayıcı modeli çalışmadı"));
  };
  worker.onerror = (e) => {
    for (const w of waiting.values()) w.reject(new Error(e.message || "Tarayıcı modeli çalışmadı"));
    waiting.clear();
    worker?.terminate();
    worker = null;
  };
  return worker;
}

function canvas2d(width: number, height: number) {
  const c = document.createElement("canvas");
  c.width = width;
  c.height = height;
  const ctx = c.getContext("2d", { willReadFrequently: true });
  if (!ctx) throw new Error("Tarayıcı görsel işlemeyi desteklemiyor.");
  return { c, ctx };
}

/**
 * Görselle aynı boyutta 0-255 ön plan maskesi. Görsel ağın girişine (MODEL_SIZE²)
 * esnetilir, maske geri esnetilir (bilinear): sunucu sürümüyle aynı hat.
 */
export async function segmentInBrowser(image: { data: Uint8ClampedArray; width: number; height: number }): Promise<BrowserMask> {
  if (typeof Worker === "undefined") throw new Error("Tarayıcı Web Worker desteklemiyor");
  const src = canvas2d(image.width, image.height);
  src.ctx.putImageData(new ImageData(new Uint8ClampedArray(image.data), image.width, image.height), 0, 0);
  const small = canvas2d(MODEL_SIZE, MODEL_SIZE);
  small.ctx.imageSmoothingQuality = "high";
  small.ctx.drawImage(src.c, 0, 0, MODEL_SIZE, MODEL_SIZE);
  const pixels = small.ctx.getImageData(0, 0, MODEL_SIZE, MODEL_SIZE).data;

  const id = nextId++;
  const result = await new Promise<BrowserMask>((resolve, reject) => {
    waiting.set(id, { resolve, reject });
    getWorker().postMessage({ id, type: "run", modelUrl: SEGMENT_MODEL_URL, cpuModelUrl: SEGMENT_MODEL_CPU_URL, forceCpu: forceCpu(), pixels }, [pixels.buffer]);
  });

  // MODEL_SIZE² maske → görsel boyutu.
  const m = canvas2d(MODEL_SIZE, MODEL_SIZE);
  const img = m.ctx.createImageData(MODEL_SIZE, MODEL_SIZE);
  for (let i = 0; i < result.mask.length; i++) {
    const v = result.mask[i];
    img.data[i * 4] = v;
    img.data[i * 4 + 1] = v;
    img.data[i * 4 + 2] = v;
    img.data[i * 4 + 3] = 255;
  }
  m.ctx.putImageData(img, 0, 0);
  const out = canvas2d(image.width, image.height);
  out.ctx.imageSmoothingQuality = "high";
  out.ctx.drawImage(m.c, 0, 0, image.width, image.height);
  const d = out.ctx.getImageData(0, 0, image.width, image.height).data;
  const mask = new Uint8Array(image.width * image.height);
  for (let i = 0; i < mask.length; i++) mask[i] = d[i * 4];
  return { mask, ms: result.ms, backend: result.backend };
}

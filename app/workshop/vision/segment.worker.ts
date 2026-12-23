/// <reference lib="webworker" />
/*
 * Fon temizleme ağını tarayıcıda çalıştıran Web Worker (onnxruntime-web).
 * Ekran kartı varsa WebGPU, yoksa WASM (CPU). Arayüz donmasın diye ayrı
 * iş parçacığında çalışır. Model dosyası bir kez indirilir, tarayıcının
 * Cache Storage'ında saklanır; sonraki açılışlarda ağdan çekilmez.
 *
 * İleti: { id, type: "run", modelUrl (fp16, ekran kartı), cpuModelUrl (fp32, işlemci),
 *         pixels (S×S RGBA) } → { id, ok, mask (S×S), ms, backend }
 */
import * as ort from "onnxruntime-web/webgpu";
import { logitsToMask, MODEL_SIZE, toInputTensor } from "./segmentModel";

ort.env.wasm.wasmPaths = "/ort/";
// Çok iş parçacığı yalnızca cross-origin isolated sayfada çalışır.
ort.env.wasm.numThreads = self.crossOriginIsolated ? Math.min(4, navigator.hardwareConcurrency || 1) : 1;

const CACHE = "pnr-models-v1";

let session: Promise<{ s: ort.InferenceSession; backend: string }> | null = null;
let sessionKey = "";

async function modelBytes(url: string): Promise<ArrayBuffer> {
  const absolute = new URL(url, self.location.origin).toString();
  try {
    const cache = await caches.open(CACHE);
    const hit = await cache.match(absolute);
    if (hit) return hit.arrayBuffer();
    const res = await fetch(absolute);
    if (!res.ok) throw new Error(`Model indirilemedi (${res.status})`);
    await cache.put(absolute, res.clone());
    return res.arrayBuffer();
  } catch (err) {
    // Cache Storage yoksa (ör. gizli pencere) doğrudan indir.
    if (err instanceof Error && err.message.startsWith("Model indirilemedi")) throw err;
    const res = await fetch(absolute);
    if (!res.ok) throw new Error(`Model indirilemedi (${res.status})`);
    return res.arrayBuffer();
  }
}

/** Bu modelde WebGPU bir kez çöktüyse (ör. kartın tampon sınırı) bir daha denenmez. */
let gpuFailed = false;

async function open(url: string, cpuUrl: string, forceCpu: boolean) {
  const gpu = (navigator as Navigator & { gpu?: { requestAdapter(): Promise<unknown> } }).gpu;
  const hasGpu = !forceCpu && !gpuFailed && !!gpu && !!(await gpu.requestAdapter().catch(() => null));
  if (hasGpu) {
    try {
      const bytes = new Uint8Array(await modelBytes(url));
      return { s: await ort.InferenceSession.create(bytes, { executionProviders: ["webgpu"] }), backend: "webgpu" };
    } catch {
      // WebGPU oturumu kurulamadı: CPU'ya düş.
    }
  }
  // İşlemcide fp16 çekirdekleri eksik/çok bellekli: ayrı fp32 dosya.
  const bytes = new Uint8Array(await modelBytes(cpuUrl));
  return { s: await ort.InferenceSession.create(bytes, { executionProviders: ["wasm"] }), backend: "wasm" };
}

function getSession(url: string, cpuUrl: string, forceCpu = false) {
  const key = `${url} ${cpuUrl} ${forceCpu}`;
  if (!session || sessionKey !== key) {
    sessionKey = key;
    session = open(url, cpuUrl, forceCpu);
    session.catch(() => {
      session = null;
    });
  }
  return session;
}

async function infer(s: ort.InferenceSession, pixels: Uint8ClampedArray): Promise<Uint8Array> {
  const input = new ort.Tensor("float32", toInputTensor(pixels), [1, 3, MODEL_SIZE, MODEL_SIZE]);
  try {
    const out = await s.run({ [s.inputNames[0]]: input });
    try {
      const data = (await out[s.outputNames[0]].getData()) as Float32Array;
      // Çıktı 1×1×S×S; başka çözünürlük gelirse reddet.
      if (data.length !== MODEL_SIZE * MODEL_SIZE) throw new Error(`Beklenmedik çıktı boyutu (${data.length})`);
      return logitsToMask(data);
    } finally {
      for (const t of Object.values(out)) t.dispose();
    }
  } finally {
    input.dispose();
  }
}

self.onmessage = async (e: MessageEvent<{ id: number; type: "run"; modelUrl: string; cpuModelUrl: string; forceCpu?: boolean; pixels: Uint8ClampedArray }>) => {
  const { id, modelUrl, cpuModelUrl, forceCpu = false, pixels } = e.data;
  try {
    let { s, backend } = await getSession(modelUrl, cpuModelUrl, forceCpu);
    const started = performance.now();
    let mask: Uint8Array;
    try {
      mask = await infer(s, pixels);
    } catch (err) {
      if (backend !== "webgpu") throw err;
      // Bazı kartlar modelin bir katmanını çalıştıramıyor (ör. "Too many
      // storage buffers"): oturumu CPU'da yeniden kur, bu çalışmayı tekrarla.
      console.warn("WebGPU çalışmadı, CPU'ya geçiliyor:", err);
      gpuFailed = true;
      session = null;
      ({ s, backend } = await getSession(modelUrl, cpuModelUrl));
      mask = await infer(s, pixels);
    }
    self.postMessage({ id, ok: true, mask, ms: Math.round(performance.now() - started), backend }, [mask.buffer]);
  } catch (err) {
    self.postMessage({ id, ok: false, error: (err as Error).message || String(err) });
  }
};

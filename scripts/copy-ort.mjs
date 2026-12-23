// onnxruntime-web'in WASM çalışma dosyalarını public/ort altına kopyalar:
// tarayıcı modeli bunları sitenin kendisinden yükler (dış CDN yok).
// predev / prebuild ile kendiliğinden çalışır; public/ort git'e girmez.
import { cpSync, mkdirSync, readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const dist = join(root, "node_modules", "onnxruntime-web", "dist");
const out = join(root, "public", "ort");
mkdirSync(out, { recursive: true });
const files = readdirSync(dist).filter((f) => /^ort-wasm-simd-threaded.*\.(wasm|mjs)$/.test(f));
for (const f of files) cpSync(join(dist, f), join(out, f));
console.log(`[copy-ort] ${files.length} dosya → public/ort`);

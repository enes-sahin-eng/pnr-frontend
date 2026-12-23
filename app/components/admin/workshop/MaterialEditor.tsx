"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { Product } from "@/app/lib/types";
import { BAG_KIND_INFO, guessYarn, YARN_INFO } from "@/app/workshop/bagKinds";
import { deleteYarn, saveYarn } from "@/app/workshop/api";
import { dominantColors, parseHex, toHex } from "@/app/workshop/engine/material";
import { YARN_TYPES, type BagBody, type BodyMaterial, type YarnMaterial, type YarnSwatch, type YarnType } from "@/app/workshop/engine/types";
import { loadImage, readPixels, type SceneItem } from "@/app/workshop/render";
import ScenePreview from "./ScenePreview";

/*
 * Çanta ipi (gövde malzemesi) düzenleyici. İpin fotoğrafı yumak ya da renk
 * kartelasıdır: gövdeye yapıştırılmaz. Yönetici ip türünü ve renkleri seçer;
 * renkler fotoğraftan otomatik önerilir (k-ortalamalar), fotoğrafa tıklayarak
 * da renk eklenebilir. Önizlemede seçilen gövde o iple örülmüş gibi çizilir.
 */

interface MaterialEditorProps {
  product: Product;
  initial: YarnMaterial | null;
  bodies: BagBody[];
  onSaved: () => void;
  onDeleted: () => void;
  onCancel: () => void;
}

const input =
  "px-3 py-2 bg-white border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#d4af37]";
const NO_ITEMS: SceneItem[] = [];
/** "Renk ekle" ile gelen başlangıç renkleri (kraft, ekru, siyah, bordo, lacivert, haki). */
const NEW_COLORS = ["#c8a676", "#efe8da", "#1f1f1f", "#8e0606", "#2f4a7a", "#6b7a4a"];

/** Ürün fotoğrafının aynı kökenden (canvas kirlenmeden) okunabilen adresi. */
function photoUrl(url: string | null | undefined): string | null {
  if (!url) return null;
  if (url.startsWith("/")) return url;
  if (!/^https?:\/\//i.test(url)) return null;
  return `/_next/image?url=${encodeURIComponent(url)}&w=640&q=75`;
}

/** Örgü gövdelerinden biri varsa önizleme onunla başlasın. */
function defaultBody(bodies: BagBody[]): string {
  const knit = bodies.find((b) => b.kind === "knit" || b.kind === "macrame" || b.kind === "basket");
  return (knit ?? bodies[0])?.id ?? "";
}

export default function MaterialEditor({ product, initial, bodies, onSaved, onDeleted, onCancel }: MaterialEditorProps) {
  const [yarn, setYarn] = useState<YarnType>(initial?.yarn ?? guessYarn(product.name) ?? "kagit_ip");
  const [swatches, setSwatches] = useState<YarnSwatch[]>(initial?.swatches ?? []);
  const [active, setActive] = useState(0);
  const [published, setPublished] = useState(initial?.published ?? false);
  const [bodyId, setBodyId] = useState(() => defaultBody(bodies));
  const [count, setCount] = useState(6);
  const [photo, setPhoto] = useState<HTMLImageElement | null>(null);
  const [photoError, setPhotoError] = useState<string | null>(null);
  const [suggested, setSuggested] = useState<{ hex: string; share: number }[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const src = photoUrl(product.imageUrl);
  const body = bodies.find((b) => b.id === bodyId) ?? null;
  const current = swatches[Math.min(active, swatches.length - 1)];
  const material = useMemo<BodyMaterial | null>(() => (current ? { yarn, hex: current.hex } : null), [yarn, current]);

  // Ürün fotoğrafını yükle; kayıt yoksa renkleri hemen öner.
  useEffect(() => {
    if (!src) return;
    let cancelled = false;
    loadImage(src).then(
      (img) => {
        if (cancelled) return;
        setPhoto(img);
        const colors = dominantColors(readPixels(img, 320), 6);
        setSuggested(colors);
        if (!initial) setSwatches(colors.map((c) => ({ hex: c.hex })));
      },
      () => !cancelled && setPhotoError("Ürün fotoğrafı okunamadı; renkleri elle ekleyin."),
    );
    return () => {
      cancelled = true;
    };
  }, [src, initial]);

  // Fotoğrafı tıklanabilir tuvale çiz (damlalık).
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !photo) return;
    const scale = Math.min(1, 320 / Math.max(photo.naturalWidth, photo.naturalHeight));
    canvas.width = Math.round(photo.naturalWidth * scale);
    canvas.height = Math.round(photo.naturalHeight * scale);
    canvas.getContext("2d", { willReadFrequently: true })?.drawImage(photo, 0, 0, canvas.width, canvas.height);
  }, [photo]);

  function suggest() {
    if (!photo) return;
    const colors = dominantColors(readPixels(photo, 320), count);
    setSuggested(colors);
    setSwatches(colors.map((c) => ({ hex: c.hex })));
    setActive(0);
  }

  /** Fotoğrafta tıklanan noktanın (5×5 ortalama) rengini ekler. */
  function pick(e: React.MouseEvent<HTMLCanvasElement>) {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d", { willReadFrequently: true });
    if (!canvas || !ctx) return;
    const rect = canvas.getBoundingClientRect();
    const x = Math.round(((e.clientX - rect.left) / rect.width) * canvas.width);
    const y = Math.round(((e.clientY - rect.top) / rect.height) * canvas.height);
    const d = ctx.getImageData(Math.max(0, x - 2), Math.max(0, y - 2), 5, 5).data;
    let r = 0, g = 0, b = 0, n = 0;
    for (let i = 0; i < d.length; i += 4) {
      if (d[i + 3] < 128) continue;
      r += d[i]; g += d[i + 1]; b += d[i + 2]; n++;
    }
    if (!n) return;
    addSwatch(toHex({ r: r / n, g: g / n, b: b / n }));
  }

  function addSwatch(hex: string) {
    const i = swatches.findIndex((s) => s.hex === hex);
    if (i >= 0) {
      setActive(i);
      return;
    }
    setSwatches([...swatches, { hex }]);
    setActive(swatches.length);
  }

  const update = (i: number, patch: Partial<YarnSwatch>) =>
    setSwatches((list) => list.map((s, j) => (j === i ? { ...s, ...patch } : s)));

  const remove = (i: number) => {
    setSwatches((list) => list.filter((_, j) => j !== i));
    setActive((a) => (a > i ? a - 1 : Math.min(a, swatches.length - 2)));
  };

  async function save() {
    if (!swatches.length) {
      setError("En az bir renk ekleyin.");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await saveYarn({
        catalogRef: product.id,
        yarn,
        swatches: swatches.map((s) => ({ hex: s.hex, ...(s.name?.trim() ? { name: s.name.trim() } : {}) })),
        published,
      });
      onSaved();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  async function removeRecord() {
    if (!window.confirm(`"${product.name}" ip kaydı silinsin mi? Ürün katalogda kalır.`)) return;
    setBusy(true);
    try {
      await deleteYarn(product.id);
      onDeleted();
    } catch (err) {
      setError((err as Error).message);
      setBusy(false);
    }
  }

  return (
    <div className="bg-white rounded-xl border border-gray-200 p-4 space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h3 className="font-semibold text-gray-900">{product.name}</h3>
          <p className="text-sm text-gray-600">
            İp gövdeye yapıştırılmaz: seçilen gövde bu iple örülmüş gibi yeniden çizilir (gövdenin ışığı korunur).
          </p>
        </div>
        <button type="button" onClick={onCancel} className="text-sm text-gray-600 hover:underline">
          ← Listeye dön
        </button>
      </div>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,340px)_minmax(0,1fr)]">
        <div className="space-y-4">
          <label className="block space-y-1">
            <span className="text-sm font-semibold text-gray-800">İp türü</span>
            <select value={yarn} onChange={(e) => setYarn(e.target.value as YarnType)} className={`${input} w-full`}>
              {YARN_TYPES.map((t) => (
                <option key={t} value={t}>
                  {YARN_INFO[t].label}
                </option>
              ))}
            </select>
            <span className="block text-xs text-gray-500">{YARN_INFO[yarn].hint}</span>
          </label>

          <div className="space-y-2">
            <p className="text-sm font-semibold text-gray-800">Ürün fotoğrafı</p>
            {src && !photoError ? (
              <canvas
                ref={canvasRef}
                onClick={pick}
                title="Renk eklemek için tıklayın"
                aria-label="Ürün fotoğrafı: renk eklemek için tıklayın"
                className="max-w-full h-auto rounded-lg border border-gray-200 cursor-crosshair"
              />
            ) : (
              <p className="text-sm text-amber-700">{photoError ?? "Ürünün fotoğrafı yok; renkleri elle ekleyin."}</p>
            )}
            {photo && (
              <div className="flex flex-wrap items-center gap-2 text-sm">
                <button type="button" onClick={suggest} className="px-3 py-1.5 rounded-lg border border-gray-200 hover:bg-gray-50">
                  Fotoğraftan renk öner
                </button>
                <label className="flex items-center gap-1 text-gray-600">
                  en çok
                  <select value={count} onChange={(e) => setCount(Number(e.target.value))} className="px-2 py-1 border border-gray-200 rounded">
                    {[2, 3, 4, 6, 8, 10, 12].map((n) => (
                      <option key={n} value={n}>
                        {n}
                      </option>
                    ))}
                  </select>
                  renk
                </label>
              </div>
            )}
            {photo && <p className="text-xs text-gray-500">Fotoğrafa tıklayarak o noktanın rengini ekleyebilirsiniz.</p>}
            {suggested.length > 0 && (
              <p className="text-xs text-gray-500">
                Öneri: {suggested.map((c) => `${c.hex} (%${Math.round(c.share * 100)})`).join(", ")}
              </p>
            )}
          </div>

          <div className="space-y-2">
            <p className="text-sm font-semibold text-gray-800">Renkler ({swatches.length})</p>
            <ul className="space-y-1">
              {swatches.map((s, i) => (
                <li
                  key={i}
                  className={`flex items-center gap-2 rounded-lg p-1 ${i === active ? "bg-[#d4af37]/15 ring-1 ring-[#d4af37]" : ""}`}
                >
                  <input
                    type="color"
                    value={s.hex}
                    onChange={(e) => update(i, { hex: e.target.value })}
                    onFocus={() => setActive(i)}
                    aria-label={`Renk ${i + 1}`}
                    className="w-9 h-9 rounded cursor-pointer border border-gray-200 bg-white"
                  />
                  <input
                    value={s.hex}
                    onChange={(e) => {
                      const c = parseHex(e.target.value);
                      if (c) update(i, { hex: toHex(c) });
                    }}
                    onFocus={() => setActive(i)}
                    aria-label={`Renk ${i + 1} kodu`}
                    className="w-20 px-2 py-1 text-xs font-mono border border-gray-200 rounded"
                  />
                  <input
                    value={s.name ?? ""}
                    onChange={(e) => update(i, { name: e.target.value })}
                    onFocus={() => setActive(i)}
                    placeholder="Renk adı (isteğe bağlı)"
                    maxLength={60}
                    className="flex-1 min-w-0 px-2 py-1 text-sm border border-gray-200 rounded"
                  />
                  <button type="button" onClick={() => setActive(i)} className="text-xs px-2 py-1 rounded hover:bg-gray-100">
                    Önizle
                  </button>
                  <button
                    type="button"
                    onClick={() => remove(i)}
                    aria-label={`Renk ${i + 1} sil`}
                    className="text-xs px-2 py-1 rounded text-red-700 hover:bg-red-50"
                  >
                    Sil
                  </button>
                </li>
              ))}
            </ul>
            <button type="button" onClick={() => addSwatch(NEW_COLORS.find((c) => !swatches.some((s) => s.hex === c)) ?? "#808080")} className="text-sm px-3 py-1.5 rounded-lg border border-dashed border-gray-300">
              + Renk ekle
            </button>
          </div>

          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={published} onChange={(e) => setPublished(e.target.checked)} />
            Yayında (müşteri atölyesinde görünsün)
          </label>
          {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
          <div className="flex flex-wrap gap-2">
            <button type="button" disabled={busy} onClick={() => void save()} className="btn-primary px-4 py-2 rounded-full disabled:opacity-50">
              Kaydet
            </button>
            {initial && (
              <button
                type="button"
                disabled={busy}
                onClick={() => void removeRecord()}
                className="px-4 py-2 rounded-full border border-red-200 text-red-700 hover:bg-red-50 disabled:opacity-50"
              >
                İp kaydını sil
              </button>
            )}
            <button type="button" onClick={onCancel} className="px-4 py-2 rounded-full border border-gray-200">
              Vazgeç
            </button>
          </div>
        </div>

        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-2 text-sm">
            <span className="font-semibold text-gray-800">Önizleme gövdesi</span>
            <select value={bodyId} onChange={(e) => setBodyId(e.target.value)} className={input}>
              {bodies.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name} ({BAG_KIND_INFO[b.kind]?.label ?? b.kind})
                </option>
              ))}
            </select>
          </div>
          {swatches.length > 1 && (
            <div className="flex flex-wrap gap-1.5" role="radiogroup" aria-label="Önizleme rengi">
              {swatches.map((s, i) => (
                <button
                  key={i}
                  type="button"
                  role="radio"
                  aria-checked={i === active}
                  title={s.name || s.hex}
                  onClick={() => setActive(i)}
                  className={`w-8 h-8 rounded-full border-2 ${i === active ? "border-[#8e0606] scale-110" : "border-white shadow"}`}
                  style={{ background: s.hex }}
                />
              ))}
            </div>
          )}
          {body ? (
            <ScenePreview bag={body} items={NO_ITEMS} material={material} maxWidth={520} />
          ) : (
            <p className="text-sm text-gray-500">Önizleme için önce bir gövde ekleyin.</p>
          )}
          {body && current && (
            <p className="text-xs text-gray-500">
              {YARN_INFO[yarn].label} · {current.name || current.hex} · ilmekler gerçek ölçekte ({body.widthCm} cm en)
            </p>
          )}
        </div>
      </div>
    </div>
  );
}

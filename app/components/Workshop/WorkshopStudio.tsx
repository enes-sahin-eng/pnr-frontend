"use client";

import { formatPrice } from "../../lib/price";
import { useCallback, useEffect, useMemo, useState } from "react";
import ScenePreview from "@/app/components/admin/workshop/ScenePreview";
import { FitLine } from "@/app/components/admin/workshop/BodyEditor";
import type { Product } from "@/app/lib/types";
import { useStore } from "@/store/useStore";
import { ACCESSORY_KIND_INFO, BAG_KIND_INFO, YARN_INFO } from "@/app/workshop/bagKinds";
import { fetchPublishedAssets, fetchPublishedBodies, fetchPublishedYarns } from "@/app/workshop/api";
import { canPlace, type Placement } from "@/app/workshop/engine/mounting";
import {
  ACCESSORY_KINDS,
  type AccessoryAsset,
  type AccessoryKind,
  type BagBody,
  type BodyMaterial,
  type YarnMaterial,
} from "@/app/workshop/engine/types";
import { loadImage, type SceneItem } from "@/app/workshop/render";

/*
 * Müşterinin tasarım atölyesi. Gövde seçilir, her parça türünden (kulp,
 * askı, kapak, fermuar, taban) en fazla bir aksesuar eklenir; sahne atölye
 * motoruyla çizilir (yönetimdeki önizlemeyle aynı). Yalnız seçilen gövdeye
 * takılabilen aksesuarlar listelenir; uymayanların nedeni yazılır.
 */

const OUR_BRAND = "pnrcantaksesuar";

const assetKey = (a: AccessoryAsset) => `${a.catalogRef}:${a.part}`;


/** Sekme sırası: önce çantanın karakterini belirleyen parçalar. */
const KIND_ORDER: AccessoryKind[] = ["HANDLE", "STRAP", "FLAP", "ZIPPER", "BASE"];

export default function WorkshopStudio() {
  const [bodies, setBodies] = useState<BagBody[] | null>(null);
  const [assets, setAssets] = useState<AccessoryAsset[]>([]);
  const [yarns, setYarns] = useState<YarnMaterial[]>([]);
  /** Seçili ip ve rengi: gövde o iple örülmüş gibi çizilir. */
  const [yarnPick, setYarnPick] = useState<{ ref: string; hex: string } | null>(null);
  const [products, setProducts] = useState<Map<string, Product>>(new Map());
  const [bodyId, setBodyId] = useState<string>("");
  const [tab, setTab] = useState<AccessoryKind>("HANDLE");
  const [chosen, setChosen] = useState<Partial<Record<AccessoryKind, string>>>({});
  const [images, setImages] = useState<Map<string, HTMLImageElement>>(new Map());
  const [placements, setPlacements] = useState<Placement[]>([]);
  const [added, setAdded] = useState(false);
  const addToCart = useStore((s) => s.addToCart);
  const setDesign = useStore((s) => s.setDesign);

  useEffect(() => {
    let cancelled = false;
    void Promise.all([
      fetchPublishedBodies(),
      fetchPublishedAssets(),
      fetchPublishedYarns(),
      fetch("/api/products?limit=1000", { cache: "no-store" })
        .then((r) => (r.ok ? r.json() : []))
        .catch(() => []),
    ]).then(([b, a, y, p]) => {
      if (cancelled) return;
      const list: Product[] = Array.isArray(p) ? p : (p?.products ?? p?.data ?? []);
      setBodies(b);
      setAssets(a);
      setYarns(y);
      setProducts(new Map(list.map((x) => [x.id, x])));
      setBodyId((cur) => cur || b[0]?.id || "");
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const body = bodies?.find((b) => b.id === bodyId) ?? null;

  /** Seçili gövdeye takılabilenler, türe göre. */
  const byKind = useMemo(() => {
    const out = new Map<AccessoryKind, AccessoryAsset[]>();
    for (const k of ACCESSORY_KINDS) out.set(k, []);
    if (!body) return out;
    for (const a of assets) if (canPlace(body, a)) out.get(a.kind)?.push(a);
    return out;
  }, [assets, body]);

  // Gövde değişince ona takılamayan seçimler düşer.
  const selected = useMemo(() => {
    const list: AccessoryAsset[] = [];
    for (const k of KIND_ORDER) {
      const key = chosen[k];
      const a = key ? byKind.get(k)?.find((x) => assetKey(x) === key) : undefined;
      if (a) list.push(a);
    }
    return list;
  }, [byKind, chosen]);

  // Seçilen aksesuarların görselleri.
  useEffect(() => {
    let cancelled = false;
    for (const a of selected) {
      if (images.has(a.imageUrl)) continue;
      loadImage(a.imageUrl).then(
        (img) => !cancelled && setImages((m) => new Map(m).set(a.imageUrl, img)),
        () => {},
      );
    }
    return () => {
      cancelled = true;
    };
  }, [selected, images]);

  const items: SceneItem[] = useMemo(
    () =>
      selected
        .filter((a) => images.has(a.imageUrl))
        .map((a) => ({ asset: a, image: images.get(a.imageUrl)! })),
    [selected, images],
  );

  const onPlaced = useCallback((p: Placement[]) => setPlacements(p), []);

  const product = (id?: string | null) => (id ? products.get(id) : undefined);
  const priceOf = (id?: string | null) => {
    const p = product(id);
    return p && (p.marka ?? OUR_BRAND) === OUR_BRAND ? p.price || 0 : 0;
  };
  // Set ürünün birden çok parçası seçilse de ürün bir kez sayılır.
  const accessoryRefs = [...new Set(selected.map((a) => a.catalogRef))];
  const yarn = yarnPick ? yarns.find((y) => y.catalogRef === yarnPick.ref) : undefined;
  const material: BodyMaterial | null = useMemo(
    () => (yarn && yarnPick ? { yarn: yarn.yarn, hex: yarnPick.hex } : null),
    [yarn, yarnPick],
  );
  const total =
    priceOf(body?.catalogRef) + accessoryRefs.reduce((s, id) => s + priceOf(id), 0) + (yarn ? priceOf(yarn.catalogRef) : 0);

  function toggle(a: AccessoryAsset) {
    setAdded(false);
    setChosen((c) => ({ ...c, [a.kind]: c[a.kind] === assetKey(a) ? undefined : assetKey(a) }));
  }

  function addDesignToCart() {
    if (!body) return;
    const bag = product(body.catalogRef);
    setDesign({
      baseBag: { productId: body.catalogRef ?? body.id, name: bag?.name ?? body.name, imageUrl: bag?.imageUrl ?? body.imageUrl },
      accessories: selected.map((a) => ({
        productId: a.catalogRef,
        name: product(a.catalogRef)?.name ?? ACCESSORY_KIND_INFO[a.kind].label,
        imageUrl: a.imageUrl,
        x: 0,
        y: 0,
      })),
    });
    const put = (id: string) => {
      const p = product(id);
      if (!p || (p.marka ?? OUR_BRAND) !== OUR_BRAND) return;
      addToCart({ id: p.id, name: p.name, price: p.price, quantity: 1, imageUrl: p.imageUrl ?? undefined });
    };
    if (body.catalogRef) put(body.catalogRef);
    accessoryRefs.forEach(put);
    if (yarn) put(yarn.catalogRef);
    setAdded(true);
  }

  if (bodies === null) return <p className="text-gray-600 p-8">Atölye yükleniyor...</p>;
  if (!bodies.length)
    return <p className="text-gray-600 p-8">Atölyede henüz çanta yok. Yakında burada kendi çantanızı tasarlayabileceksiniz.</p>;

  const list = byKind.get(tab) ?? [];
  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_380px]">
      {/* Sahne */}
      <section aria-label="Tasarım önizlemesi" className="glass-panel rounded-xl p-4 flex flex-col items-center gap-3">
        {body && <ScenePreview bag={body} items={items} maxWidth={560} onPlaced={onPlaced} material={material} />}
        <div className="w-full max-w-[620px] space-y-1">
          {placements.map((p, i) =>
            items[i] ? (
              <div key={assetKey(items[i].asset)} className="flex gap-2 items-baseline">
                <span className="text-xs font-semibold text-gray-600 shrink-0">
                  {ACCESSORY_KIND_INFO[items[i].asset.kind].label.split(" (")[0]}:
                </span>
                <FitLine placement={p} />
              </div>
            ) : null,
          )}
        </div>
      </section>

      {/* Seçenekler */}
      <aside aria-label="Tasarım seçenekleri" className="glass-panel rounded-xl p-4 space-y-5">
        <div>
          <h2 className="text-sm font-bold text-[#8e0606] mb-2">1. Çanta</h2>
          <div className="grid grid-cols-3 gap-2">
            {bodies.map((b) => (
              <button
                key={b.id}
                type="button"
                onClick={() => {
                  setBodyId(b.id);
                  setAdded(false);
                }}
                aria-pressed={b.id === bodyId}
                className={`rounded-lg border p-1 text-[11px] leading-tight text-center transition ${
                  b.id === bodyId ? "border-[#8e0606] ring-2 ring-[#d4af37]" : "border-gray-200 hover:border-[#d4af37]"
                }`}
              >
                {/* eslint-disable-next-line @next/next/no-img-element -- şeffaf gövde çizimi, boyut önemsiz */}
                <img src={b.imageUrl} alt="" className="w-full h-16 object-contain" />
                <span className="block mt-1 text-gray-700">{product(b.catalogRef)?.name ?? BAG_KIND_INFO[b.kind].label}</span>
              </button>
            ))}
          </div>
          {body && (
            <p className="text-xs text-gray-500 mt-2">
              {body.widthCm} × {body.heightCm}
              {body.depthCm ? ` × ${body.depthCm}` : ""} cm
              {body.material ? ` · ${body.material}` : ""}
              {body.color ? ` · ${body.color}` : ""}
            </p>
          )}
        </div>

        <div>
          <h2 className="text-sm font-bold text-[#8e0606] mb-2">2. Aksesuarlar</h2>
          <div role="tablist" className="flex flex-wrap gap-1 mb-3">
            {KIND_ORDER.map((k) => {
              const n = byKind.get(k)?.length ?? 0;
              return (
                <button
                  key={k}
                  role="tab"
                  type="button"
                  aria-selected={tab === k}
                  onClick={() => setTab(k)}
                  className={`px-3 py-1 rounded-full text-xs font-semibold border transition ${
                    tab === k ? "bg-[#8e0606] text-white border-[#8e0606]" : "text-[#8e0606] border-[#d4af37]/60 hover:bg-[#8e0606]/10"
                  }`}
                >
                  {ACCESSORY_KIND_INFO[k].label.split(" (")[0]}
                  {chosen[k] && selected.some((a) => a.kind === k) ? " ✓" : ""}
                  <span className="opacity-60"> ({n})</span>
                </button>
              );
            })}
          </div>
          {list.length === 0 ? (
            <p className="text-sm text-gray-500">Bu çantaya takılabilen {ACCESSORY_KIND_INFO[tab].label.split(" (")[0].toLocaleLowerCase("tr")} henüz yok.</p>
          ) : (
            <ul className="grid grid-cols-2 gap-2 max-h-[340px] overflow-auto pr-1">
              {list.map((a) => {
                const p = product(a.catalogRef);
                const on = chosen[a.kind] === assetKey(a);
                return (
                  <li key={assetKey(a)}>
                    <button
                      type="button"
                      onClick={() => toggle(a)}
                      aria-pressed={on}
                      className={`w-full rounded-lg border p-2 text-left transition ${
                        on ? "border-[#8e0606] ring-2 ring-[#d4af37] bg-white" : "border-gray-200 bg-white/70 hover:border-[#d4af37]"
                      }`}
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element -- şeffaf atölye görseli */}
                      <img src={a.imageUrl} alt="" className="w-full h-16 object-contain" />
                      <span className="block mt-1 text-xs font-medium text-gray-800 line-clamp-2">{p?.name ?? "Aksesuar"}</span>
                      <span className="block text-xs text-[#8e0606] font-semibold">
                        {p ? formatPrice(p.price) : ""} · {a.lengthCm} cm
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        {yarns.length > 0 && (
          <div>
            <h2 className="text-sm font-bold text-[#8e0606] mb-1">3. İp (gövde malzemesi)</h2>
            <p className="text-xs text-gray-500 mb-2">Çantanın gövdesi seçtiğiniz iple örülmüş gibi görünür.</p>
            <div className="space-y-2 max-h-[260px] overflow-auto pr-1">
              {yarns.map((y) => {
                const p = product(y.catalogRef);
                return (
                  <div key={y.catalogRef} className="rounded-lg border border-gray-200 bg-white/70 p-2">
                    <p className="text-xs font-medium text-gray-800">
                      {p?.name ?? YARN_INFO[y.yarn].label}
                      {p ? <span className="text-[#8e0606] font-semibold"> · {formatPrice(p.price)}</span> : null}
                    </p>
                    <div className="flex flex-wrap gap-1.5 mt-1">
                      {y.swatches.map((sw) => {
                        const on = yarnPick?.ref === y.catalogRef && yarnPick.hex === sw.hex;
                        return (
                          <button
                            key={sw.hex}
                            type="button"
                            title={sw.name ?? sw.hex}
                            aria-label={`${p?.name ?? YARN_INFO[y.yarn].label}: ${sw.name ?? sw.hex}`}
                            aria-pressed={on}
                            onClick={() => {
                              setAdded(false);
                              setYarnPick(on ? null : { ref: y.catalogRef, hex: sw.hex });
                            }}
                            className={`w-7 h-7 rounded-full border-2 transition ${on ? "border-[#8e0606] ring-2 ring-[#d4af37]" : "border-white shadow"}`}
                            style={{ backgroundColor: sw.hex }}
                          />
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
            {yarnPick && (
              <button type="button" onClick={() => setYarnPick(null)} className="mt-1 text-xs text-[#8e0606] hover:underline">
                Gövdenin kendi malzemesine dön
              </button>
            )}
          </div>
        )}

        <div className="border-t border-[#d4af37]/40 pt-4 space-y-2">
          <div className="flex justify-between font-semibold">
            <span>Toplam:</span>
            <span className="text-[#8e0606]">{formatPrice(total)}</span>
          </div>
          <button type="button" onClick={addDesignToCart} disabled={!body} className="btn-primary w-full py-3 rounded-full disabled:opacity-50">
            Sepete Ekle
          </button>
          {added && <p className="text-sm text-green-700">Tasarımınız sepete eklendi.</p>}
        </div>
      </aside>
    </div>
  );
}

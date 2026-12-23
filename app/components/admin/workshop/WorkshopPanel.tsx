"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import type { Product } from "@/app/lib/types";
import { ACCESSORY_KIND_INFO, BAG_KIND_INFO, guessYarn, MOUNT_INFO, SIZE_LABEL_TEXT, YARN_INFO } from "@/app/workshop/bagKinds";
import { deleteBody, fetchAllAssets, fetchAllBodies, fetchAllYarns, updateBody } from "@/app/workshop/api";
import type { AccessoryAsset, BagBody, YarnMaterial } from "@/app/workshop/engine/types";
import { loadImage, type SceneItem } from "@/app/workshop/render";
import AccessoryEditor from "./AccessoryEditor";
import BodyEditor from "./BodyEditor";
import MaterialEditor from "./MaterialEditor";

type View =
  | { type: "bodies" }
  | { type: "body"; body: BagBody | null }
  | { type: "accessories" }
  | { type: "accessory"; product: Product; part: number }
  | { type: "yarns" }
  | { type: "yarn"; product: Product };

type AssetFilter = "all" | "todo" | "draft" | "published";
type YarnFilter = "all" | "saved" | "named";

const checker = "bg-[repeating-conic-gradient(#e5e7eb_0%_25%,#fff_0%_50%)] bg-[length:14px_14px]";

export default function WorkshopPanel({ products }: { products: Product[] }) {
  const [view, setView] = useState<View>({ type: "yarns" });
  const [bodies, setBodies] = useState<BagBody[]>([]);
  const [assets, setAssets] = useState<AccessoryAsset[]>([]);
  const [assetItems, setAssetItems] = useState<(SceneItem & { id: string; label: string })[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<AssetFilter>("all");
  const [yarns, setYarns] = useState<YarnMaterial[]>([]);
  const [yarnFilter, setYarnFilter] = useState<YarnFilter>("all");

  const reload = useCallback(async () => {
    try {
      const [b, a, y] = await Promise.all([fetchAllBodies(), fetchAllAssets(), fetchAllYarns()]);
      setBodies(b);
      setAssets(a);
      setYarns(y);
      setError(null);
    } catch (err) {
      setError((err as Error).message);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    Promise.all([fetchAllBodies(), fetchAllAssets(), fetchAllYarns()]).then(
      ([b, a, y]) => {
        if (cancelled) return;
        setBodies(b);
        setAssets(a);
        setYarns(y);
      },
      (err: Error) => !cancelled && setError(err.message),
    );
    return () => {
      cancelled = true;
    };
  }, []);

  // İşaretlenmiş kulpları gövde önizlemesinde seçilebilsin diye yükle.
  useEffect(() => {
    let cancelled = false;
    const names = new Map(products.map((p) => [p.id, p.name]));
    Promise.all(
      assets.map(async (asset) => {
        try {
          const image = await loadImage(asset.imageUrl);
          const name = names.get(asset.catalogRef) ?? asset.catalogRef;
          return {
            id: `asset-${asset.catalogRef}-${asset.part}`,
            label: `${name} · ${ACCESSORY_KIND_INFO[asset.kind].label}`,
            asset,
            image,
          };
        } catch {
          return null;
        }
      }),
    ).then((list) => !cancelled && setAssetItems(list.filter((x): x is NonNullable<typeof x> => x !== null)));
    return () => {
      cancelled = true;
    };
  }, [assets, products]);

  // Bir ürünün parçaları (set ürünlerde birden çok), parça sırasıyla.
  const partsByRef = useMemo(() => {
    const map = new Map<string, AccessoryAsset[]>();
    for (const a of assets) map.set(a.catalogRef, [...(map.get(a.catalogRef) ?? []), a]);
    for (const list of map.values()) list.sort((x, y) => x.part - y.part);
    return map;
  }, [assets]);
  // Ürün düzeyinde durum: tüm parçaları yayındaysa "yayında".
  const stateOf = (id: string) => {
    const parts = partsByRef.get(id);
    if (!parts?.length) return "todo" as const;
    return parts.every((a) => a.published) ? ("published" as const) : ("draft" as const);
  };
  const counts = {
    all: products.length,
    todo: products.filter((p) => stateOf(p.id) === "todo").length,
    draft: products.filter((p) => stateOf(p.id) === "draft").length,
    published: products.filter((p) => stateOf(p.id) === "published").length,
  };
  const visibleProducts = products.filter((p) => {
    if (filter !== "all" && stateOf(p.id) !== filter) return false;
    const needle = query.trim().toLocaleLowerCase("tr");
    return !needle || p.name.toLocaleLowerCase("tr").includes(needle);
  });

  // İpler (gövde malzemesi): ürün başına tek kayıt.
  const yarnByRef = useMemo(() => new Map(yarns.map((y) => [y.catalogRef, y])), [yarns]);
  const yarnMatches = (p: Product, f: YarnFilter) =>
    f === "all" || (f === "saved" ? yarnByRef.has(p.id) : guessYarn(p.name) !== null || yarnByRef.has(p.id));
  const yarnCounts = {
    all: products.length,
    saved: products.filter((p) => yarnMatches(p, "saved")).length,
    named: products.filter((p) => yarnMatches(p, "named")).length,
  };
  const visibleYarnProducts = products
    .filter((p) => {
      if (!yarnMatches(p, yarnFilter)) return false;
      const needle = query.trim().toLocaleLowerCase("tr");
      return !needle || p.name.toLocaleLowerCase("tr").includes(needle);
    })
    // Kaydı olanlar ve adı ipe benzeyenler üstte.
    .sort((a, b) => rankYarn(b) - rankYarn(a));
  function rankYarn(p: Product) {
    return (yarnByRef.has(p.id) ? 2 : 0) + (guessYarn(p.name) ? 1 : 0);
  }

  async function togglePublish(body: BagBody) {
    try {
      const updated = await updateBody(body.id, { published: !body.published });
      setBodies((list) => list.map((b) => (b.id === updated.id ? updated : b)));
    } catch (err) {
      setError((err as Error).message);
    }
  }

  async function removeBody(body: BagBody) {
    if (!window.confirm(`"${body.name}" gövdesi silinsin mi?`)) return;
    try {
      await deleteBody(body.id);
      setBodies((list) => list.filter((b) => b.id !== body.id));
    } catch (err) {
      setError((err as Error).message);
    }
  }

  const subTab = (id: "bodies" | "accessories" | "yarns", label: string) => {
    const detail = { bodies: "body", accessories: "accessory", yarns: "yarn" }[id];
    const active = view.type === id || view.type === detail;
    return (
      <button
        type="button"
        onClick={() => setView({ type: id })}
        className={`px-3 py-1.5 rounded-lg text-sm font-semibold ${active ? "bg-[#d4af37]/20 text-[#8e0606]" : "text-gray-600 hover:bg-gray-100"}`}
      >
        {label}
      </button>
    );
  };

  return (
    <div className="space-y-4">
      <div className="flex gap-2">
        {subTab("yarns", `İp renkleri (${yarns.length})`)}
        {subTab("bodies", `Çanta gövdeleri (${bodies.length})`)}
        {subTab("accessories", `Kulplar ve aksesuarlar (${partsByRef.size}/${products.length})`)}
      </div>
      {!view.type.startsWith("yarn") && (
        <p className="rounded-yuzey bg-pudra/50 px-4 py-3">
          Bu bölüm eski atölyeye ait. Burada eklenen çanta ve aksesuarlar müşterinin kullandığı yeni atölyede görünmez.
        </p>
      )}
      {error && <p role="alert" className="text-sm text-red-700">{error}</p>}

      {view.type === "body" && (
        <BodyEditor
          initial={view.body}
          extraItems={assetItems}
          onCancel={() => setView({ type: "bodies" })}
          onSaved={() => {
            void reload();
            setView({ type: "bodies" });
          }}
        />
      )}

      {view.type === "accessory" && (
        <PartTabs
          parts={partsByRef.get(view.product.id) ?? []}
          current={view.part}
          onPick={(part) => setView({ type: "accessory", product: view.product, part })}
        />
      )}
      {view.type === "accessory" && (
        <AccessoryEditor
          key={`${view.product.id}-${view.part}`}
          product={view.product}
          part={view.part}
          initial={partsByRef.get(view.product.id)?.find((a) => a.part === view.part) ?? null}
          bodies={bodies}
          onCancel={() => setView({ type: "accessories" })}
          onSaved={() => {
            void reload();
            setView({ type: "accessories" });
          }}
          onDeleted={() => {
            void reload();
            setView({ type: "accessories" });
          }}
        />
      )}

      {view.type === "yarn" && (
        <MaterialEditor
          key={view.product.id}
          product={view.product}
          initial={yarnByRef.get(view.product.id) ?? null}
          bodies={bodies}
          onCancel={() => setView({ type: "yarns" })}
          onSaved={() => {
            void reload();
            setView({ type: "yarns" });
          }}
          onDeleted={() => {
            void reload();
            setView({ type: "yarns" });
          }}
        />
      )}

      {view.type === "yarns" && (
        <div className="space-y-3">
          <p className="text-sm text-gray-600">
            Bir ip ürünü seçip türünü ve renklerini işaretleyin. Kaydettiğiniz renkler Tasarım Atölyesi&apos;nde müşterinin
            renk seçeneklerine eklenir.
          </p>
          <div className="flex flex-wrap items-center gap-2">
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Ürün ara"
              className="px-3 py-2 border border-gray-200 rounded-lg bg-white"
            />
            {(
              [
                ["all", "Tümü"],
                ["named", "Adı ipe benzeyen"],
                ["saved", "İp kaydı olan"],
              ] as [YarnFilter, string][]
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => setYarnFilter(id)}
                className={`px-3 py-1.5 rounded-full text-sm border ${yarnFilter === id ? "bg-[#8e0606] text-white border-[#8e0606]" : "bg-white border-gray-200"}`}
              >
                {label} ({yarnCounts[id]})
              </button>
            ))}
          </div>
          <div className="bg-white rounded-xl border border-gray-200 divide-y divide-gray-100">
            {visibleYarnProducts.map((p) => {
              const y = yarnByRef.get(p.id);
              const guess = guessYarn(p.name);
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setView({ type: "yarn", product: p })}
                  className="w-full flex items-center gap-3 px-4 py-2 text-left hover:bg-gray-50"
                >
                  <span className={`w-12 h-12 flex-shrink-0 rounded ${checker} overflow-hidden`}>
                    {p.imageUrl && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={`/_next/image?url=${encodeURIComponent(p.imageUrl)}&w=96&q=75`}
                        alt=""
                        className="w-full h-full object-contain"
                      />
                    )}
                  </span>
                  <span className="flex-1 min-w-0">
                    <span className="block font-medium text-gray-900 truncate">{p.name}</span>
                    <span className="flex items-center gap-1 text-xs text-gray-500">
                      {y ? (
                        <>
                          {YARN_INFO[y.yarn]?.label ?? y.yarn} · {y.swatches.length} renk
                          {y.swatches.slice(0, 8).map((s) => (
                            <span key={s.hex} className="inline-block w-3 h-3 rounded-full border border-gray-300" style={{ background: s.hex }} />
                          ))}
                        </>
                      ) : guess ? (
                        `İp kaydı yok · ${YARN_INFO[guess].label} olabilir`
                      ) : (
                        "İp kaydı yok"
                      )}
                    </span>
                  </span>
                  {y && (
                    <span className={`px-2 py-0.5 rounded-full text-xs ${y.published ? "bg-green-100 text-green-800" : "bg-amber-100 text-amber-800"}`}>
                      {y.published ? "Yayında" : "Taslak"}
                    </span>
                  )}
                </button>
              );
            })}
            {visibleYarnProducts.length === 0 && <p className="px-4 py-3 text-gray-600">Eşleşen ürün yok.</p>}
          </div>
        </div>
      )}

      {view.type === "bodies" && (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-gray-600">
              Sapsız, tam önden çekilmiş gövdeler. &quot;Test çizimi&quot; olanlar gerçek fotoğraflar gelene kadar kullanılır.
            </p>
            <button type="button" onClick={() => setView({ type: "body", body: null })} className="btn-primary px-4 py-2 rounded-full">
              Yeni gövde
            </button>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {bodies.map((b) => (
              <div key={b.id} className="bg-white rounded-xl border border-gray-200 overflow-hidden flex flex-col">
                <button type="button" onClick={() => setView({ type: "body", body: b })} className={`aspect-[4/3] ${checker} p-3`}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={b.imageUrl} alt={b.name} className="w-full h-full object-contain" />
                </button>
                <div className="p-3 space-y-1 text-sm flex-1">
                  <p className="font-semibold text-gray-900">{b.name}</p>
                  <p className="text-gray-600">
                    {BAG_KIND_INFO[b.kind]?.label ?? b.kind} · {b.widthCm} × {b.heightCm} cm
                    {b.sizeLabel ? ` · ${SIZE_LABEL_TEXT[b.sizeLabel]}` : ""}
                  </p>
                  <p className="text-gray-500">{b.anchors.length} takma noktası</p>
                  <div className="flex flex-wrap gap-1 pt-1">
                    <span className={`px-2 py-0.5 rounded-full text-xs ${b.published ? "bg-green-100 text-green-800" : "bg-gray-100 text-gray-700"}`}>
                      {b.published ? "Yayında" : "Taslak"}
                    </span>
                    {b.isTest && <span className="px-2 py-0.5 rounded-full text-xs bg-amber-100 text-amber-800">Test çizimi</span>}
                  </div>
                </div>
                <div className="flex border-t border-gray-100 text-sm">
                  <button type="button" onClick={() => setView({ type: "body", body: b })} className="flex-1 py-2 hover:bg-gray-50">
                    Düzenle
                  </button>
                  <button type="button" onClick={() => void togglePublish(b)} className="flex-1 py-2 hover:bg-gray-50">
                    {b.published ? "Yayından al" : "Yayınla"}
                  </button>
                  <button type="button" onClick={() => void removeBody(b)} className="flex-1 py-2 text-red-700 hover:bg-red-50">
                    Sil
                  </button>
                </div>
              </div>
            ))}
          </div>
          {bodies.length === 0 && !error && <p className="text-gray-600">Henüz gövde yok.</p>}
        </div>
      )}

      {view.type === "accessories" && (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Ürün ara"
              className="px-3 py-2 border border-gray-200 rounded-lg bg-white"
            />
            {(
              [
                ["all", "Tümü"],
                ["todo", "İşaretlenmemiş"],
                ["draft", "Taslak"],
                ["published", "Yayında"],
              ] as [AssetFilter, string][]
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => setFilter(id)}
                className={`px-3 py-1.5 rounded-full text-sm border ${filter === id ? "bg-[#8e0606] text-white border-[#8e0606]" : "bg-white border-gray-200"}`}
              >
                {label} ({counts[id]})
              </button>
            ))}
          </div>
          <div className="bg-white rounded-xl border border-gray-200 divide-y divide-gray-100">
            {visibleProducts.map((p) => {
              const parts = partsByRef.get(p.id) ?? [];
              const a = parts[0];
              const state = stateOf(p.id);
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setView({ type: "accessory", product: p, part: 0 })}
                  className="w-full flex items-center gap-3 px-4 py-2 text-left hover:bg-gray-50"
                >
                  <span className={`w-12 h-12 flex-shrink-0 rounded ${checker} overflow-hidden`}>
                    {(a?.imageUrl || p.imageUrl) && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={a?.imageUrl || `/_next/image?url=${encodeURIComponent(p.imageUrl ?? "")}&w=96&q=70`}
                        alt=""
                        className="w-full h-full object-contain"
                      />
                    )}
                  </span>
                  <span className="flex-1 min-w-0">
                    <span className="block font-medium text-gray-900 truncate">{p.name}</span>
                    <span className="block text-xs text-gray-500">
                      {!a
                        ? "Atölye verisi yok"
                        : parts.length > 1
                          ? `${parts.length} parça: ${parts.map((x) => ACCESSORY_KIND_INFO[x.kind].label.toLocaleLowerCase("tr")).join(", ")}`
                          : a.kind !== "HANDLE" && a.kind !== "STRAP"
                            ? `${ACCESSORY_KIND_INFO[a.kind].label} · ${a.lengthCm} cm`
                            : `${ACCESSORY_KIND_INFO[a.kind].label} · ${MOUNT_INFO[a.mount].label} · ${a.rigidity === "RIGID" ? "sert" : "esnek"} · ${a.lengthCm} cm`}
                    </span>
                  </span>
                  <span
                    className={`px-2 py-0.5 rounded-full text-xs ${
                      state === "todo" ? "bg-gray-100 text-gray-700" : state === "published" ? "bg-green-100 text-green-800" : "bg-amber-100 text-amber-800"
                    }`}
                  >
                    {state === "todo" ? "İşaretlenmemiş" : state === "published" ? "Yayında" : "Taslak"}
                  </span>
                </button>
              );
            })}
            {visibleProducts.length === 0 && <p className="px-4 py-3 text-gray-600">Eşleşen ürün yok.</p>}
          </div>
        </div>
      )}
    </div>
  );
}

/** Set ürünlerde parça seçimi: her parça ayrı kayıt (kulp, askı, kapak...). */
function PartTabs({ parts, current, onPick }: { parts: AccessoryAsset[]; current: number; onPick: (part: number) => void }) {
  const numbers = parts.map((p) => p.part);
  if (!numbers.includes(current)) numbers.push(current);
  numbers.sort((a, b) => a - b);
  const next = Math.max(-1, ...numbers) + 1;
  return (
    <div className="flex flex-wrap items-center gap-2 text-sm">
      <span className="text-gray-600">Parçalar:</span>
      {numbers.map((n) => {
        const saved = parts.find((p) => p.part === n);
        return (
          <button
            key={n}
            type="button"
            onClick={() => onPick(n)}
            className={`px-3 py-1 rounded-full border ${n === current ? "bg-[#8e0606] text-white border-[#8e0606]" : "bg-white border-gray-200"}`}
          >
            {n + 1}. {saved ? ACCESSORY_KIND_INFO[saved.kind].label : "yeni"}
          </button>
        );
      })}
      {next < 8 && (
        <button type="button" onClick={() => onPick(next)} className="px-3 py-1 rounded-full border border-dashed border-gray-300 text-gray-700">
          + Parça ekle (set ürün)
        </button>
      )}
    </div>
  );
}

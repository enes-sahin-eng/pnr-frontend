"use client";

import { formatPrice } from "../../../lib/price";
import { useEffect, useMemo, useState } from "react";
import ImageUpload from "@/app/components/admin/ImageUpload";
import type { Product } from "@/app/lib/types";
import { ACCESSORY_KIND_INFO, MOUNT_INFO } from "@/app/workshop/bagKinds";
import { deleteAsset, saveAsset } from "@/app/workshop/api";
import { canPlace, type Placement } from "@/app/workshop/engine/mounting";
import {
  ACCESSORY_KINDS,
  MOUNTS,
  type AccessoryAsset,
  type AccessoryKind,
  type BagBody,
  type Mount,
  type Rigidity,
  type Vec,
} from "@/app/workshop/engine/types";
import { loadImage, readPixels } from "@/app/workshop/render";
import {
  opaqueRatio,
  suggestAxisEnds,
  suggestEnds,
  suggestFlapEnds,
} from "@/app/workshop/vision/alpha";
import { findPieces } from "@/app/workshop/vision/pieces";
import PieceCutter from "./PieceCutter";
import PointEditor from "./PointEditor";
import ScenePreview from "./ScenePreview";
import StrapEditor from "./StrapEditor";
import { autoStrand, isStrip } from "./strandUpload";
import { capStyleFor } from "@/app/workshop/vision/strand";
import { FitLine } from "./BodyEditor";

/*
 * Ürün adından ilk tahminler. Yalnızca ÖNERİDİR, formda değiştirilebilir.
 * Sıra önemli: "Akrilik Zincirli" önce zincir (esnek) sayılmalı.
 */
const has = (name: string, re: RegExp) => re.test(name.toLocaleLowerCase("tr"));

export function suggestMount(name: string): Mount {
  if (has(name, /burs/)) return "FRAME";
  if (has(name, /trok|halkal/)) return "RING";
  if (has(name, /kovan|çivi|metal ayak/)) return "RIVET";
  if (has(name, /vidal/)) return "SCREW";
  if (has(name, /kanca|karabina/)) return "HOOK";
  if (has(name, /\bd model|yuvarlak/)) return "LOOP_THROUGH";
  return "SEWN";
}

/** Addan yapı tahmini; ad bir şey söylemiyorsa null. */
function rigidityFrom(text: string): Rigidity | null {
  if (has(text, /zincir|inci|boncuk/)) return "FLEXIBLE";
  // "Pelikan" deri kulp modelidir (tab biçimi), sert değil.
  if (has(text, /akrilik|bambu|ahşa[pf]|masif|plastik|d model|silikon/)) return "RIGID";
  if (has(text, /deri|süet|örgü|ip\b|askı|kayış|pelikan|pelican|nubuk/)) return "FLEXIBLE";
  return null;
}

/** Yapı tahmini: önce ürün adı, sonra kategorisi, en son takılma biçiminin varsayılanı. */
export function suggestRigidity(name: string, mount: Mount, category?: string | null): Rigidity {
  if (mount === "FRAME") return "RIGID";
  return rigidityFrom(name) ?? (category ? rigidityFrom(category) : null) ?? MOUNT_INFO[mount].defaultRigidity;
}

/**
 * Ürün adında geçen parça türleri, addaki sırayla. "Kulplu Askı Kapak Set"
 * → kulp, askı, kapak. Set ürünlerde parça numarası bu sırayı izler.
 */
export function suggestKinds(name: string): AccessoryKind[] {
  const lower = name.toLocaleLowerCase("tr");
  const found: { kind: AccessoryKind; at: number }[] = [];
  const at = (re: RegExp) => lower.search(re);
  const add = (kind: AccessoryKind, i: number) =>
    i >= 0 && found.push({ kind, at: i });
  add("HANDLE", at(/kulp/));
  add("STRAP", at(/askı|askısı|kolon|omuz/));
  add("FLAP", at(/kapak/));
  add("ZIPPER", at(/fermuar/));
  add("BASE", at(/taban/));
  return found.sort((a, b) => a.at - b.at).map((f) => f.kind);
}

export function suggestKind(name: string, part: number, category?: string | null): AccessoryKind {
  // Ad türü söylemiyorsa ("Zincir Set") kategori söyler ("Kolon Askılar", "Fermuarlar").
  const fromName = suggestKinds(name);
  const kinds = fromName.length || !category ? fromName : suggestKinds(category);
  // "Ön Kulp Çanta Askısı" gibi adlarda asıl ürün sondaki addır.
  if (kinds.length > 1 && !/set|kit/i.test(name))
    return kinds[kinds.length - 1];
  return kinds[part] ?? kinds[0] ?? "HANDLE";
}

export function suggestLength(name: string): number | null {
  const m = name.match(/(\d+(?:[.,]\d+)?)\s*cm/i);
  return m ? Number(m[1].replace(",", ".")) : null;
}

interface AccessoryEditorProps {
  product: Product;
  /** Set ürünlerde düzenlenen parça (0'dan). */
  part: number;
  initial: AccessoryAsset | null;
  bodies: BagBody[];
  onSaved: (asset: AccessoryAsset) => void;
  onDeleted: (catalogRef: string, part: number) => void;
  onCancel: () => void;
}

const input =
  "w-full px-3 py-2 bg-white border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#d4af37]";

/** Türün zorunlu kıldığı sertlik (askı esnek, kapak/fermuar/taban sert); kulpta serbest. */
const forcedRigidity = (kind: AccessoryKind): Rigidity | null =>
  kind === "HANDLE" ? null : kind === "STRAP" ? "FLEXIBLE" : "RIGID";

/** Takılma biçimi sorulmayan türler: yerleri gövdedeki kendi çizgileri/noktaları. */
const ownSpot = (kind: AccessoryKind) =>
  kind === "FLAP" || kind === "ZIPPER" || kind === "BASE";

/** Uç noktalarının adları ve yönergesi. */
const END_TEXT: Record<AccessoryKind, { a: string; b: string; help: string }> =
  {
    HANDLE: {
      a: "Sol uç",
      b: "Sağ uç",
      help: "Uçları gövdeye takıldığı yerlere koyun (sol → sağ).",
    },
    STRAP: {
      a: "Sol uç",
      b: "Sağ uç",
      help: "Uçları gövdeye takıldığı yerlere koyun (sol → sağ).",
    },
    FLAP: {
      a: "Dikiş ortası",
      b: "Kilit ucu",
      help: "Kırmızıyı kapağın dikiş çizgisinin ortasına, maviyi kilit ucuna koyun.",
    },
    ZIPPER: {
      a: "Sol uç",
      b: "Sağ uç",
      help: "Uçları fermuar dişlerinin başına ve sonuna koyun (çekecek dahil değil).",
    },
    BASE: {
      a: "Sol uç",
      b: "Sağ uç",
      help: "Üstten çekilmiş tabanın uzun ekseninin iki ucuna koyun.",
    },
  };

/** Boy alanının etiketi ve açıklaması (kulpta sertliğe göre). */
function lengthText(
  kind: AccessoryKind,
  rigidity: Rigidity,
): { label: string; help: string } {
  if (kind === "FLAP")
    return {
      label: "Kapak boyu (cm): dikişten kilide",
      help: "Kapağın dikiş çizgisinden kilit ucuna kadar gerçek boyu; ölçek bundan hesaplanır.",
    };
  if (kind === "ZIPPER")
    return {
      label: "Fermuar boyu (cm)",
      help: "Dişli kısmın uçtan uca boyu; ağız genişliğiyle karşılaştırılır.",
    };
  if (kind === "BASE")
    return {
      label: "Taban uzunluğu (cm)",
      help: "Tabanın uzun kenarı; gövdenin alt genişliğiyle karşılaştırılır. Derinlik görselin oranından gelir.",
    };
  return rigidity === "RIGID"
    ? {
        label: "İki uç arası mesafe (cm)",
        help: "İşaretlediğiniz iki uç noktası arasındaki gerçek mesafe.",
      }
    : {
        label: "Uçtan uca toplam boy (cm)",
        help: "Kulbun düz uzatılmış haldeki boyu; ölçek ve kemer yüksekliği bundan hesaplanır.",
      };
}

export default function AccessoryEditor({
  product,
  part,
  initial,
  bodies,
  onSaved,
  onDeleted,
  onCancel,
}: AccessoryEditorProps) {
  const [kind, setKind] = useState<AccessoryKind>(
    initial?.kind ?? suggestKind(product.name, part, product.category?.name),
  );
  const guessedMount =
    initial?.mount ?? (kind === "STRAP" ? "HOOK" : suggestMount(product.name));
  const [mount, setMount] = useState<Mount>(guessedMount);
  const [rigidityChoice, setRigidity] = useState<Rigidity>(
    initial?.rigidity ?? suggestRigidity(product.name, guessedMount, product.category?.name),
  );
  const rigidity = forcedRigidity(kind) ?? rigidityChoice;
  const [lengthCm, setLengthCm] = useState(
    String(
      initial?.lengthCm ??
        (kind === "FLAP" ? "" : (suggestLength(product.name) ?? "")),
    ),
  );
  const [published, setPublished] = useState(initial?.published ?? false);
  const [imageUrl, setImageUrl] = useState(initial?.imageUrl ?? "");
  const [imageSize, setImageSize] = useState(
    initial ? { w: initial.imageWidth, h: initial.imageHeight } : null,
  );
  const [ends, setEnds] = useState<[Vec, Vec] | null>(initial?.ends ?? null);
  const [suggested, setSuggested] = useState<[Vec, Vec] | null>(null);
  const [opaque, setOpaque] = useState(0);
  const [selected, setSelected] = useState<string | null>(null);
  const [imageBusy, setImageBusy] = useState(false);
  const [image, setImage] = useState<HTMLImageElement | null>(null);
  const [placements, setPlacements] = useState<Placement[]>([]);
  const [saving, setSaving] = useState(false);
  const [straightening, setStraightening] = useState(false);
  /** Esnek kulpta şeride çevrilmeden önceki (fon temizlenmiş) fotoğraf. */
  const [sourceUrl, setSourceUrl] = useState<string | null>(null);
  const [strandNote, setStrandNote] = useState<string | null>(null);
  const [cutting, setCutting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const compatible = useMemo(
    () => bodies.filter((b) => canPlace(b, { kind, mount })),
    [bodies, kind, mount],
  );
  const [bodyId, setBodyId] = useState<string>("");
  // Set fotoğrafı mı? Birden çok ayrık parça varsa "Parçayı ayır" önerilir.
  const pieceCount = useMemo(() => {
    if (!image) return 0;
    const px = readPixels(image, 400);
    return findPieces(px, 2).pieces.length;
  }, [image]);
  const previewBody =
    compatible.find((b) => b.id === bodyId) ?? compatible[0] ?? null;

  // Mevcut kaydın görselini önizleme için yükle.
  const initialUrl = initial?.imageUrl;
  useEffect(() => {
    if (!initialUrl) return;
    let cancelled = false;
    loadImage(initialUrl).then(
      (img) => !cancelled && setImage(img),
      () => !cancelled && setError("Kayıtlı görsel yüklenemedi."),
    );
    return () => {
      cancelled = true;
    };
  }, [initialUrl]);

  /** presetEnds: görsel düzleştirilmiş şeritse uçları zaten bilinir. */
  async function applyImage(url: string, presetEnds?: [Vec, Vec]) {
    setImageUrl(url);
    setError(null);
    setImage(null);
    if (!url) {
      setImageSize(null);
      setEnds(null);
      return;
    }
    setImageBusy(true);
    try {
      const img = await loadImage(url);
      const pixels = readPixels(img);
      const guess = presetEnds ?? guessEnds(kind, pixels);
      setImage(img);
      setImageSize({ w: img.naturalWidth, h: img.naturalHeight });
      setOpaque(opaqueRatio(pixels));
      setSuggested(guess);
      setEnds(
        guess ??
          (kind === "FLAP"
            ? [
                { x: 0.5, y: 0.05 },
                { x: 0.5, y: 0.95 },
              ]
            : [
                { x: 0.1, y: 0.9 },
                { x: 0.9, y: 0.9 },
              ]),
      );
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setImageBusy(false);
    }
  }

  function guessEnds(
    next: AccessoryKind,
    pixels: ReturnType<typeof readPixels>,
  ) {
    return next === "FLAP"
      ? suggestFlapEnds(pixels)
      : ownSpot(next)
        ? suggestAxisEnds(pixels)
        : suggestEnds(pixels);
  }

  /** Tür değişince uç önerisi de o türün kuralına göre yenilenir. */
  /**
   * Yeni görsel: esnek kulp/askıysa önce otomatik olarak temiz düz şeride
   * çevrilir (fotoğrafın kıvrımı, üst üste binen ikinci kulp atılır); sert
   * parçalar olduğu gibi kullanılır.
   */
  async function takeImage(url: string, flexible = rigidity === "FLEXIBLE", nextKind = kind) {
    setStrandNote(null);
    // Hat boyunca çizilenler: esnek kulp/askı ve fermuar (dişler ağız boyunca dizilir).
    const zipper = nextKind === "ZIPPER";
    if (!url || !(flexible || zipper)) {
      setSourceUrl(null);
      return applyImage(url);
    }
    setImageBusy(true);
    setStrandNote(zipper ? "Fermuar düz şeride çevriliyor..." : "Kulp düz şeride çevriliyor...");
    try {
      const r = await autoStrand(url, { mirror: !zipper, capStyle: zipper ? "plain" : capStyleFor(mount) });
      if (!r) {
        setSourceUrl(null);
        setStrandNote("Kulp otomatik düzleştirilemedi; “Kulbu düzleştir” ile elle yapın.");
        return applyImage(url);
      }
      setSourceUrl(url);
      setStrandNote(
        r.strip.synthesized
          ? "Kulp düz şeride çevrildi; fotoğraftaki uçlar karışık olduğu için uçlar takılma biçimine göre çizildi."
          : r.strip.mirrored
          ? "Kulp düz şeride çevrildi; bozuk uç, öbür ucun aynasıyla değiştirildi."
          : "Kulp düz şeride çevrildi.",
      );
      return applyImage(r.url, r.ends);
    } catch (err) {
      setStrandNote(null);
      setError((err as Error).message);
      return applyImage(url);
    }
  }

  /** Yapı değişince görsel de uyar: esnekte şerit, sertte özgün fotoğraf. */
  function changeRigidity(next: Rigidity) {
    setRigidity(next);
    if (!imageUrl || imageBusy) return;
    if (next === "FLEXIBLE" && image && !isStrip(image.naturalWidth, image.naturalHeight)) void takeImage(imageUrl, true);
    if (next === "RIGID" && sourceUrl) void takeImage(sourceUrl, false);
  }

  function changeKind(next: AccessoryKind) {
    setKind(next);
    const notStrip = !!image && !isStrip(image.naturalWidth, image.naturalHeight);
    if ((next === "STRAP" || next === "ZIPPER") && notStrip && imageUrl && !imageBusy) {
      void takeImage(imageUrl, next === "STRAP", next);
      return;
    }
    if (!image) return;
    const guess = guessEnds(next, readPixels(image));
    setSuggested(guess);
    if (guess) setEnds(guess);
  }

  function changeMount(next: Mount) {
    setMount(next);
    if (!initial) setRigidity(suggestRigidity(product.name, next, product.category?.name));
  }

  const length = Number(lengthCm.replace(",", "."));
  // Memo şart: önizleme her yeni nesnede yeniden çizer ve sonucu state'e yazar.
  const draft: AccessoryAsset | null = useMemo(
    () =>
      imageUrl && imageSize && ends && length > 0
        ? {
            catalogRef: product.id,
            part,
            kind,
            imageUrl,
            imageWidth: imageSize.w,
            imageHeight: imageSize.h,
            mount,
            rigidity,
            lengthCm: length,
            ends,
            published,
          }
        : null,
    [
      imageUrl,
      imageSize,
      ends,
      length,
      product.id,
      part,
      kind,
      mount,
      rigidity,
      published,
    ],
  );

  const items = useMemo(
    () => (draft && image ? [{ asset: draft, image }] : []),
    [draft, image],
  );

  async function save() {
    setError(null);
    if (!draft)
      return setError("Görsel, iki nokta ve geçerli bir boy (cm) gerekli.");
    setSaving(true);
    try {
      onSaved(await saveAsset(draft));
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSaving(false);
    }
  }

  async function remove() {
    const what = part > 0 ? `${part + 1}. parçanın` : "atölye verisi";
    if (
      !initial ||
      !window.confirm(
        `"${product.name}" için ${what} silinsin mi? Ürünün kendisi silinmez.`,
      )
    )
      return;
    try {
      await deleteAsset(product.id, part);
      onDeleted(product.id, part);
    } catch (err) {
      setError((err as Error).message);
    }
  }

  return (
    <div className="bg-white rounded-xl border border-[#d4af37]/30 p-5 space-y-5">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h3 className="text-xl font-bold text-[#8e0606]">{product.name}</h3>
          <p className="text-sm text-gray-600">
            {formatPrice(product.price)} · stok{" "}
            {product.stock ?? "—"}
          </p>
        </div>
        <button
          type="button"
          onClick={onCancel}
          className="text-sm text-gray-600 hover:underline"
        >
          Listeye dön
        </button>
      </div>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,340px)_minmax(0,1fr)]">
        <div className="space-y-3">
          <div>
            <p className="text-sm font-semibold text-gray-700 mb-1">
              Atölye görseli
            </p>
            <ImageUpload
              value={imageUrl}
              onChange={(url) => void takeImage(url)}
              sourceImageUrl={product.imageUrl}
              review
              sampleKind="accessory"
            />
            {imageBusy && !strandNote && (
              <p className="text-sm text-gray-600">Görsel inceleniyor...</p>
            )}
            {strandNote && <p className="text-sm text-gray-600">{strandNote}</p>}
            {imageUrl &&
              image &&
              (pieceCount > 1 ||
                part > 0 ||
                suggestKinds(product.name).length > 1) && (
                <div className="mt-2 space-y-1">
                  <button
                    type="button"
                    disabled={imageBusy}
                    onClick={() => setCutting(true)}
                    className="px-3 py-1.5 rounded-lg border border-[#d4af37] text-sm text-[#8e0606] font-semibold hover:bg-[#d4af37]/10 disabled:opacity-50"
                  >
                    Parçayı ayır
                  </button>
                  <p className="text-xs text-gray-500">
                    {pieceCount > 1
                      ? `Fotoğrafta ${pieceCount} ayrı parça var; bu parçayı (${ACCESSORY_KIND_INFO[kind].label.split(" (")[0].toLocaleLowerCase("tr")}) kesip ayırın.`
                      : "Set fotoğrafından yalnız bu parçayı kesin."}
                  </p>
                </div>
              )}
            {cutting && (
              <PieceCutter
                key={imageUrl}
                imageUrl={imageUrl}
                onCancel={() => setCutting(false)}
                onApply={(url) => {
                  setCutting(false);
                  void takeImage(url);
                }}
              />
            )}
            {rigidity === "FLEXIBLE" && imageUrl && (
              <div className="mt-2 space-y-1">
                <button
                  type="button"
                  disabled={imageBusy}
                  onClick={() => setStraightening(true)}
                  className="px-3 py-1.5 rounded-lg border border-[#d4af37] text-sm text-[#8e0606] font-semibold hover:bg-[#d4af37]/10 disabled:opacity-50"
                >
                  Şeridi elle düzelt
                </button>
                <p className="text-xs text-gray-500">
                  Kulp otomatik olarak düz şeride çevrilir; yanlış kulbu
                  seçtiyse orta çizgiyi buradan elle düzeltin.
                </p>
              </div>
            )}
            {straightening && (
              <StrapEditor
                key={sourceUrl ?? imageUrl}
                imageUrl={sourceUrl ?? imageUrl}
                onCancel={() => setStraightening(false)}
                onApply={(url, stripEnds) => {
                  setStraightening(false);
                  void applyImage(url, stripEnds);
                }}
              />
            )}
            {opaque > 0.97 && (
              <p className="text-sm text-amber-700">
                ⚠ Fon temizlenmemiş görünüyor; atölyede kare bir resim gibi
                görünür.
              </p>
            )}
          </div>

          <label className="block text-sm font-semibold text-gray-700">
            Tür
            <select
              className={input}
              value={kind}
              onChange={(e) => changeKind(e.target.value as AccessoryKind)}
            >
              {ACCESSORY_KINDS.map((k) => (
                <option key={k} value={k}>
                  {ACCESSORY_KIND_INFO[k].label}
                </option>
              ))}
            </select>
            <span className="block text-xs font-normal text-gray-500 mt-1">
              {ACCESSORY_KIND_INFO[kind].hint}
            </span>
          </label>

          {!ownSpot(kind) && (
            <label className="block text-sm font-semibold text-gray-700">
              Takılma biçimi
              <select
                className={input}
                value={mount}
                onChange={(e) => changeMount(e.target.value as Mount)}
              >
                {MOUNTS.map((m) => (
                  <option key={m} value={m}>
                    {MOUNT_INFO[m].label}
                  </option>
                ))}
              </select>
              <span className="block text-xs font-normal text-gray-500 mt-1">
                {MOUNT_INFO[mount].hint}
              </span>
            </label>
          )}

          {kind === "HANDLE" && (
            <fieldset>
              <legend className="text-sm font-semibold text-gray-700">
                Yapı
              </legend>
              <label className="flex items-center gap-2 text-sm">
                <input
                  type="radio"
                  checked={rigidity === "RIGID"}
                  onChange={() => changeRigidity("RIGID")}
                />
                Sert (akrilik, bambu, ahşap): şekli değişmez
              </label>
              <label className="flex items-center gap-2 text-sm">
                <input
                  type="radio"
                  checked={rigidity === "FLEXIBLE"}
                  onChange={() => changeRigidity("FLEXIBLE")}
                />
                Esnek (deri, zincir, inci): iki nokta arasında kemer yapar
              </label>
            </fieldset>
          )}

          <label className="block text-sm font-semibold text-gray-700">
            {lengthText(kind, rigidity).label}
            <input
              className={input}
              inputMode="decimal"
              value={lengthCm}
              onChange={(e) => setLengthCm(e.target.value)}
            />
            <span className="block text-xs font-normal text-gray-500 mt-1">
              {lengthText(kind, rigidity).help}
            </span>
          </label>

          <label className="flex items-center gap-2 text-sm font-semibold text-gray-700">
            <input
              type="checkbox"
              checked={published}
              onChange={(e) => setPublished(e.target.checked)}
            />
            Atölyede yayınla
          </label>
        </div>

        <div className="space-y-4 min-w-0">
          {imageUrl && imageSize && ends ? (
            <>
              <PointEditor
                imageUrl={imageUrl}
                imageWidth={imageSize.w}
                imageHeight={imageSize.h}
                points={[
                  {
                    id: "0",
                    x: ends[0].x,
                    y: ends[0].y,
                    label: END_TEXT[kind].a,
                    color: "#dc2626",
                  },
                  {
                    id: "1",
                    x: ends[1].x,
                    y: ends[1].y,
                    label: END_TEXT[kind].b,
                    color: "#2563eb",
                  },
                ]}
                selectedId={selected}
                onSelect={setSelected}
                onMove={(id, x, y) =>
                  setEnds((prev) => {
                    if (!prev) return prev;
                    const next: [Vec, Vec] = [{ ...prev[0] }, { ...prev[1] }];
                    next[Number(id)] = { x, y };
                    return next;
                  })
                }
                maxWidth={520}
              />
              <div className="flex flex-wrap gap-3 text-sm">
                <span className="text-gray-600">{END_TEXT[kind].help}</span>
                {suggested && (
                  <button
                    type="button"
                    className="text-[#8e0606] hover:underline"
                    onClick={() => setEnds(suggested)}
                  >
                    Otomatik öneriye dön
                  </button>
                )}
              </div>

              <div className="space-y-2">
                <label className="flex items-center gap-2 text-sm font-semibold text-gray-700">
                  Önizleme gövdesi:
                  <select
                    className="px-2 py-1 border border-gray-200 rounded"
                    value={previewBody?.id ?? ""}
                    onChange={(e) => setBodyId(e.target.value)}
                  >
                    {compatible.map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.name}
                      </option>
                    ))}
                  </select>
                </label>
                {previewBody ? (
                  <>
                    <ScenePreview
                      bag={previewBody}
                      items={items}
                      onPlaced={setPlacements}
                    />
                    {placements[0] && <FitLine placement={placements[0]} />}
                  </>
                ) : (
                  <p className="text-sm text-amber-700">
                    {kind === "FLAP"
                      ? '"Kapak ortası" noktası işaretli bir gövde yok. Önce bir gövdede (ör. postacı) bu noktayı işaretleyin.'
                      : "Bu takılma biçimine uygun noktası olan bir gövde yok. Önce gövdelere ilgili noktaları işaretleyin."}
                  </p>
                )}
              </div>
            </>
          ) : (
            <p className="text-gray-600">
              Görsel yükleyin ya da &quot;Ürün fotoğrafından başla&quot; ile
              mevcut fotoğrafı kullanın. Fon temizlenir, iki uç otomatik
              önerilir, sonra sürükleyerek düzeltirsiniz.
            </p>
          )}
        </div>
      </div>

      {error && (
        <p role="alert" className="text-sm text-red-700">
          {error}
        </p>
      )}
      <div className="flex flex-wrap gap-3">
        <button
          type="button"
          onClick={() => void save()}
          disabled={saving}
          className="btn-primary px-6 py-2 rounded-full disabled:opacity-50"
        >
          {saving ? "Kaydediliyor..." : "Kaydet"}
        </button>
        <button
          type="button"
          onClick={onCancel}
          className="px-6 py-2 rounded-full border border-gray-300"
        >
          Vazgeç
        </button>
        {initial && (
          <button
            type="button"
            onClick={() => void remove()}
            className="ml-auto px-4 py-2 text-sm text-red-700 hover:underline"
          >
            Atölye verisini sil
          </button>
        )}
      </div>
    </div>
  );
}

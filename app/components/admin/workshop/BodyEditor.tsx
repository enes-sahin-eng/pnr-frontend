"use client";

import { useMemo, useState } from "react";
import ImageUpload from "@/app/components/admin/ImageUpload";
import { ANCHOR_ROLE_TEXT, BAG_KIND_INFO, SIZE_LABEL_TEXT, templateAnchors } from "@/app/workshop/bagKinds";
import { createBody, updateBody, type BagBodyInput } from "@/app/workshop/api";
import { pxPerCm, scaleConsistency } from "@/app/workshop/engine/mounting";
import {
  ANCHOR_PAIRS,
  BAG_KINDS,
  SIZE_LABELS,
  type Anchor,
  type AnchorRole,
  type BagBody,
  type BagKind,
  type Box,
  type SizeLabel,
} from "@/app/workshop/engine/types";
import { loadImage, readPixels, type SceneItem } from "@/app/workshop/render";
import { sampleItems } from "@/app/workshop/samples";
import { alphaBounds, opaqueRatio } from "@/app/workshop/vision/alpha";
import PointEditor from "./PointEditor";
import ScenePreview, { describeFit } from "./ScenePreview";
import type { Placement } from "@/app/workshop/engine/mounting";

type Group = "handle" | "back_handle" | "ring" | "mouth" | "flap" | "base";
const GROUPS: { id: Group; label: string; roles: AnchorRole[]; color: string }[] = [
  { id: "handle", label: "Sap noktaları", roles: [...ANCHOR_PAIRS.handle], color: "#dc2626" },
  { id: "back_handle", label: "Arka sap noktaları", roles: [...ANCHOR_PAIRS.back_handle], color: "#9333ea" },
  { id: "ring", label: "Yan halkalar (askı)", roles: [...ANCHOR_PAIRS.ring], color: "#16a34a" },
  { id: "mouth", label: "Ağız kenarı (burs, fermuar, halkadan geçme)", roles: [...ANCHOR_PAIRS.mouth], color: "#ea580c" },
  { id: "flap", label: "Kapak ortası", roles: ["flap_center"], color: "#0891b2" },
  { id: "base", label: "Taban köşeleri (yoksa gövde alt kenarı)", roles: [...ANCHOR_PAIRS.base], color: "#78716c" },
];
/** Dikey eksene göre ayna yönü, (-180, 180] aralığında. Ör. -100° → -80°. */
const mirrorAngle = (angle: number) => {
  let a = 180 - angle;
  while (a > 180) a -= 360;
  while (a <= -180) a += 360;
  return a;
};
const colorOf = (role: AnchorRole) => GROUPS.find((g) => g.roles.includes(role))?.color ?? "#111";

/** Şablonda olmayan bir grup eklenirse kullanılacak makul başlangıç konumu. */
function defaultAnchor(role: AnchorRole, box: Box): Anchor {
  const left = role.endsWith("_left");
  const side = (dx: number) => box.x + (left ? 0.5 - dx : 0.5 + dx) * box.w;
  switch (role) {
    case "back_handle_left":
    case "back_handle_right":
      return { role, x: side(0.17), y: box.y + 0.01 * box.h, angle: -90 };
    case "ring_left":
    case "ring_right":
      return { role, x: side(0.48), y: box.y + 0.04 * box.h, angle: -90 };
    case "mouth_left":
    case "mouth_right":
      return { role, x: side(0.5), y: box.y, angle: -90 };
    case "flap_center":
      return { role, x: box.x + 0.5 * box.w, y: box.y + 0.6 * box.h, angle: 90 };
    case "base_left":
    case "base_right":
      return { role, x: side(0.5), y: box.y + box.h, angle: 90 };
    default:
      return { role, x: side(0.22), y: box.y, angle: -90 };
  }
}

interface BodyEditorProps {
  initial: BagBody | null;
  onSaved: (body: BagBody) => void;
  onCancel: () => void;
  extraItems: (SceneItem & { id: string; label: string })[];
}

const input =
  "w-full px-3 py-2 bg-white border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#d4af37]";
const num = (v: string) => (v.trim() === "" ? NaN : Number(v.replace(",", ".")));

export default function BodyEditor({ initial, onSaved, onCancel, extraItems }: BodyEditorProps) {
  const [name, setName] = useState(initial?.name ?? "");
  const [kind, setKind] = useState<BagKind>(initial?.kind ?? "tote");
  const [material, setMaterial] = useState(initial?.material ?? "");
  const [color, setColor] = useState(initial?.color ?? "");
  const [sizeLabel, setSizeLabel] = useState<SizeLabel | "">(initial?.sizeLabel ?? "");
  const [widthCm, setWidthCm] = useState(String(initial?.widthCm ?? BAG_KIND_INFO.tote.defaultCm.width));
  const [heightCm, setHeightCm] = useState(String(initial?.heightCm ?? BAG_KIND_INFO.tote.defaultCm.height));
  const [depthCm, setDepthCm] = useState(initial?.depthCm ? String(initial.depthCm) : "");
  const [published, setPublished] = useState(initial?.published ?? false);
  const [sortOrder, setSortOrder] = useState(String(initial?.sortOrder ?? 0));

  const [imageUrl, setImageUrl] = useState(initial?.imageUrl ?? "");
  const [imageSize, setImageSize] = useState(
    initial ? { w: initial.imageWidth, h: initial.imageHeight } : null,
  );
  const [bodyBox, setBodyBox] = useState<Box | null>(initial?.bodyBox ?? null);
  const [anchors, setAnchors] = useState<Anchor[]>(initial?.anchors ?? []);
  const [opaque, setOpaque] = useState(0);
  const [selected, setSelected] = useState<string | null>(null);
  const [imageBusy, setImageBusy] = useState(false);
  const [previewId, setPreviewId] = useState("sample-rigid");
  const [placements, setPlacements] = useState<Placement[]>([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const kindInfo = BAG_KIND_INFO[kind];

  /** Yeni görsel: boyutunu ölç, gövde sınırını alfa kanalından bul, noktaları şablondan yerleştir. */
  async function applyImage(url: string) {
    setImageUrl(url);
    setError(null);
    if (!url) {
      setImageSize(null);
      setBodyBox(null);
      return;
    }
    setImageBusy(true);
    try {
      const img = await loadImage(url);
      const pixels = readPixels(img);
      const bounds = alphaBounds(pixels) ?? { x: 0, y: 0, w: 1, h: 1 };
      setImageSize({ w: img.naturalWidth, h: img.naturalHeight });
      setOpaque(opaqueRatio(pixels));
      setBodyBox(bounds);
      setAnchors(templateAnchors(kind, bounds));
      setSelected(null);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setImageBusy(false);
    }
  }

  function changeKind(next: BagKind) {
    setKind(next);
    const d = BAG_KIND_INFO[next].defaultCm;
    if (!initial) {
      setWidthCm(String(d.width));
      setHeightCm(String(d.height));
      setDepthCm(d.depth ? String(d.depth) : "");
    }
    if (bodyBox && (anchors.length === 0 || window.confirm("Takma noktaları yeni türün şablonuna göre yeniden yerleştirilsin mi?"))) {
      setAnchors(templateAnchors(next, bodyBox));
    }
  }

  function toggleGroup(group: (typeof GROUPS)[number], on: boolean) {
    if (!bodyBox) return;
    if (!on) {
      setAnchors((list) => list.filter((a) => !group.roles.includes(a.role)));
      return;
    }
    const template = templateAnchors(kind, bodyBox);
    const added = group.roles.map((role) => template.find((a) => a.role === role) ?? defaultAnchor(role, bodyBox));
    setAnchors((list) => [...list.filter((a) => !group.roles.includes(a.role)), ...added]);
  }

  const moveAnchor = (role: string, x: number, y: number) =>
    setAnchors((list) => list.map((a) => (a.role === role ? { ...a, x, y } : a)));
  const setAngle = (role: string, angle: number) =>
    setAnchors((list) => list.map((a) => (a.role === role ? { ...a, angle } : a)));

  /** Sol noktayı sağa (ya da tersi) gövde ortasına göre ayna simetriğiyle eşitler. */
  function mirrorPair(role: AnchorRole) {
    if (!bodyBox) return;
    const partner = role.endsWith("_left") ? role.replace("_left", "_right") : role.replace("_right", "_left");
    const src = anchors.find((a) => a.role === role);
    if (!src || partner === role) return;
    const cx = bodyBox.x + bodyBox.w / 2;
    setAnchors((list) =>
      list.map((a) => (a.role === partner ? { ...a, x: 2 * cx - src.x, y: src.y, angle: mirrorAngle(src.angle) } : a)),
    );
  }

  const w = num(widthCm);
  const h = num(heightCm);
  const draft: BagBody | null = useMemo(() => {
    if (!imageUrl || !imageSize || !bodyBox || !(w > 0) || !(h > 0)) return null;
    return {
      id: initial?.id ?? "draft",
      name: name || "Taslak",
      kind,
      material: material || null,
      color: color || null,
      sizeLabel: sizeLabel || null,
      widthCm: w,
      heightCm: h,
      depthCm: num(depthCm) > 0 ? num(depthCm) : null,
      view: "front",
      imageUrl,
      imageWidth: imageSize.w,
      imageHeight: imageSize.h,
      bodyBox,
      anchors,
      isTest: initial?.isTest ?? false,
      published,
      sortOrder: Number.isFinite(num(sortOrder)) ? Math.round(num(sortOrder)) : 0,
      catalogRef: initial?.catalogRef ?? null,
    };
  }, [imageUrl, imageSize, bodyBox, w, h, initial, name, kind, material, color, sizeLabel, depthCm, anchors, published, sortOrder]);

  const samples = useMemo(() => [...sampleItems(), ...extraItems], [extraItems]);
  const previewItem = samples.find((s) => s.id === previewId) ?? samples[0];
  const previewItems = useMemo(() => (previewItem ? [previewItem] : []), [previewItem]);

  // --- Kalite kontrolleri ---
  const checks: { tone: "ok" | "warn" | "error"; text: string }[] = [];
  if (draft) {
    const consistency = scaleConsistency(draft);
    if (Math.abs(consistency - 1) > 0.06) {
      const implied = (draft.bodyBox.h * draft.imageHeight) / pxPerCm(draft);
      checks.push({
        tone: "warn",
        text: `Ölçüler görselle uyuşmuyor: en ${w} cm ise görselde boy ${implied.toFixed(1)} cm görünüyor (girilen ${h} cm). Fotoğraf eğik çekilmiş ya da ölçü yanlış olabilir.`,
      });
    } else {
      checks.push({ tone: "ok", text: `Ölçek tutarlı: 1 cm = ${pxPerCm(draft).toFixed(1)} piksel.` });
    }
    if (opaque > 0.97) {
      checks.push({ tone: "warn", text: "Görselin fonu temizlenmemiş görünüyor. Gövde sınırı tüm görsel sayıldı." });
    }
    for (const [pair, [l, r]] of Object.entries(ANCHOR_PAIRS)) {
      const a = anchors.find((x) => x.role === l);
      const b = anchors.find((x) => x.role === r);
      if (a && b) {
        const span = Math.hypot((b.x - a.x) * draft.imageWidth, (b.y - a.y) * draft.imageHeight) / pxPerCm(draft);
        checks.push({ tone: "ok", text: `${GROUPS.find((g) => g.id === pair)?.label}: arası ${span.toFixed(1)} cm.` });
      }
    }
    const expected = new Set(kindInfo.template.map((t) => t.role));
    const missing = GROUPS.filter((g) => g.roles.some((r) => expected.has(r)) && !g.roles.every((r) => anchors.some((a) => a.role === r)));
    for (const g of missing) checks.push({ tone: "warn", text: `${kindInfo.label} için genellikle "${g.label}" işaretlenir.` });
  }
  const previewFit = placements[0];

  async function save() {
    setError(null);
    if (!name.trim()) return setError("Gövde adı zorunlu.");
    if (!draft) return setError("Görsel ve geçerli en/boy ölçüleri gerekli.");
    const payload: BagBodyInput = { ...draft };
    delete (payload as Partial<BagBody>).id;
    setSaving(true);
    try {
      const saved = initial ? await updateBody(initial.id, payload) : await createBody(payload);
      onSaved(saved);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSaving(false);
    }
  }

  const selectedAnchor = anchors.find((a) => a.role === selected) ?? null;

  return (
    <div className="bg-white rounded-xl border border-[#d4af37]/30 p-5 space-y-5">
      <div className="flex items-center justify-between gap-3">
        <h3 className="text-xl font-bold text-[#8e0606]">{initial ? "Gövdeyi düzenle" : "Yeni çanta gövdesi"}</h3>
        <button type="button" onClick={onCancel} className="text-sm text-gray-600 hover:underline">
          Listeye dön
        </button>
      </div>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,340px)_minmax(0,1fr)]">
        {/* Sol: bilgiler */}
        <div className="space-y-3">
          <label className="block text-sm font-semibold text-gray-700">
            Ad
            <input className={input} value={name} onChange={(e) => setName(e.target.value)} maxLength={120} />
          </label>
          <label className="block text-sm font-semibold text-gray-700">
            Tür
            <select className={input} value={kind} onChange={(e) => changeKind(e.target.value as BagKind)}>
              {BAG_KINDS.map((k) => (
                <option key={k} value={k}>
                  {BAG_KIND_INFO[k].label}
                  {BAG_KIND_INFO[k].firstSet ? "" : " (ikinci set)"}
                </option>
              ))}
            </select>
            <span className="block text-xs font-normal text-gray-500 mt-1">{kindInfo.description}</span>
          </label>
          <div className="grid grid-cols-3 gap-2">
            {[
              ["En (cm)", widthCm, setWidthCm],
              ["Boy (cm)", heightCm, setHeightCm],
              ["Derinlik", depthCm, setDepthCm],
            ].map(([label, value, set]) => (
              <label key={label as string} className="block text-sm font-semibold text-gray-700">
                {label as string}
                <input
                  className={input}
                  inputMode="decimal"
                  value={value as string}
                  onChange={(e) => (set as (v: string) => void)(e.target.value)}
                />
              </label>
            ))}
          </div>
          <p className="text-xs text-gray-500">
            En ve boy, gövdenin görseldeki sınırına (mavi kesikli çerçeve) karşılık gelen gerçek ölçüdür. Tipik:{" "}
            {kindInfo.defaultCm.width} × {kindInfo.defaultCm.height} cm.
          </p>
          <div className="grid grid-cols-2 gap-2">
            <label className="block text-sm font-semibold text-gray-700">
              Malzeme
              <input className={input} value={material} onChange={(e) => setMaterial(e.target.value)} maxLength={100} />
            </label>
            <label className="block text-sm font-semibold text-gray-700">
              Renk
              <input className={input} value={color} onChange={(e) => setColor(e.target.value)} maxLength={100} />
            </label>
            <label className="block text-sm font-semibold text-gray-700">
              Boy etiketi
              <select className={input} value={sizeLabel} onChange={(e) => setSizeLabel(e.target.value as SizeLabel | "")}>
                <option value="">—</option>
                {SIZE_LABELS.map((s) => (
                  <option key={s} value={s}>
                    {SIZE_LABEL_TEXT[s]}
                  </option>
                ))}
              </select>
            </label>
            <label className="block text-sm font-semibold text-gray-700">
              Sıra
              <input className={input} inputMode="numeric" value={sortOrder} onChange={(e) => setSortOrder(e.target.value)} />
            </label>
          </div>

          <div>
            <p className="text-sm font-semibold text-gray-700 mb-1">Gövde görseli (sapsız, tam önden)</p>
            <ImageUpload value={imageUrl} onChange={(url) => void applyImage(url)} review sampleKind="body" />
            {imageBusy && <p className="text-sm text-gray-600">Görsel inceleniyor...</p>}
          </div>

          <fieldset className="space-y-1">
            <legend className="text-sm font-semibold text-gray-700">Takma noktaları</legend>
            {GROUPS.map((g) => {
              const on = g.roles.every((r) => anchors.some((a) => a.role === r));
              return (
                <label key={g.id} className="flex items-center gap-2 text-sm">
                  <input type="checkbox" checked={on} disabled={!bodyBox} onChange={(e) => toggleGroup(g, e.target.checked)} />
                  <span className="inline-block w-3 h-3 rounded-full" style={{ background: g.color }} />
                  {g.label}
                </label>
              );
            })}
            <button
              type="button"
              disabled={!bodyBox}
              onClick={() => bodyBox && setAnchors(templateAnchors(kind, bodyBox))}
              className="text-sm text-[#8e0606] hover:underline disabled:opacity-40"
            >
              Noktaları tür şablonuna sıfırla
            </button>
          </fieldset>

          <label className="flex items-center gap-2 text-sm font-semibold text-gray-700">
            <input type="checkbox" checked={published} onChange={(e) => setPublished(e.target.checked)} />
            Atölyede yayınla
          </label>
        </div>

        {/* Sağ: işaretleme + önizleme */}
        <div className="space-y-4 min-w-0">
          {draft ? (
            <>
              <PointEditor
                imageUrl={draft.imageUrl}
                imageWidth={draft.imageWidth}
                imageHeight={draft.imageHeight}
                box={draft.bodyBox}
                points={anchors.map((a) => ({
                  id: a.role,
                  x: a.x,
                  y: a.y,
                  angle: a.angle,
                  label: ANCHOR_ROLE_TEXT[a.role],
                  color: colorOf(a.role),
                }))}
                selectedId={selected}
                onSelect={setSelected}
                onMove={moveAnchor}
              />
              {selectedAnchor ? (
                <div className="flex flex-wrap items-center gap-3 text-sm">
                  <strong>{ANCHOR_ROLE_TEXT[selectedAnchor.role]}</strong>
                  <label className="flex items-center gap-1">
                    Yön (°)
                    <input
                      type="number"
                      className="w-20 px-2 py-1 border border-gray-200 rounded"
                      value={Math.round(selectedAnchor.angle)}
                      min={-360}
                      max={360}
                      onChange={(e) => setAngle(selectedAnchor.role, Number(e.target.value) || 0)}
                    />
                  </label>
                  <button type="button" className="px-2 py-1 border rounded" onClick={() => setAngle(selectedAnchor.role, -90)}>
                    Yukarı
                  </button>
                  {selectedAnchor.role !== "flap_center" && (
                    <button type="button" className="px-2 py-1 border rounded" onClick={() => mirrorPair(selectedAnchor.role)}>
                      Eşini simetrik yap
                    </button>
                  )}
                  <span className="text-gray-500">Ok tuşları: 1 px, Shift + ok: 10 px</span>
                </div>
              ) : (
                <p className="text-sm text-gray-500">Bir noktayı sürükleyin ya da seçip ok tuşlarıyla hassas ayarlayın.</p>
              )}

              <ul className="space-y-1 text-sm">
                {checks.map((c, i) => (
                  <li key={i} className={c.tone === "ok" ? "text-green-700" : c.tone === "warn" ? "text-amber-700" : "text-red-700"}>
                    {c.tone === "ok" ? "✓ " : "⚠ "}
                    {c.text}
                  </li>
                ))}
              </ul>

              <div className="space-y-2">
                <label className="flex items-center gap-2 text-sm font-semibold text-gray-700">
                  Önizleme:
                  <select className="px-2 py-1 border border-gray-200 rounded" value={previewItem?.id} onChange={(e) => setPreviewId(e.target.value)}>
                    {samples.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.label}
                      </option>
                    ))}
                  </select>
                </label>
                <ScenePreview bag={draft} items={previewItems} onPlaced={setPlacements} />
                {previewFit && previewItem && (
                  <FitLine placement={previewFit} />
                )}
              </div>
            </>
          ) : (
            <p className="text-gray-600">
              Önce gövde görselini yükleyin. Görsel sapsız, tam önden ve fonu temizlenmiş olmalı. Gövde sınırı ve
              takma noktaları otomatik önerilir, sonra sürükleyerek düzeltirsiniz.
            </p>
          )}
        </div>
      </div>

      {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
      <div className="flex gap-3">
        <button type="button" onClick={() => void save()} disabled={saving} className="btn-primary px-6 py-2 rounded-full disabled:opacity-50">
          {saving ? "Kaydediliyor..." : "Kaydet"}
        </button>
        <button type="button" onClick={onCancel} className="px-6 py-2 rounded-full border border-gray-300">
          Vazgeç
        </button>
      </div>
    </div>
  );
}

export function FitLine({ placement }: { placement: Placement }) {
  // Tabanın uyumu (en × derinlik) alttan görünümün altında yazılır.
  if (placement.kind === "base") return null;
  const d = describeFit(placement);
  return (
    <p className={`text-sm ${d.tone === "ok" ? "text-green-700" : d.tone === "warn" ? "text-amber-700" : "text-red-700"}`}>
      {d.tone === "ok" ? "✓ " : "⚠ "}
      {d.text}
    </p>
  );
}

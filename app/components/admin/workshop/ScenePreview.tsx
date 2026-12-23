"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { baseFit, type Placement } from "@/app/workshop/engine/mounting";
import type { BagBody, BodyMaterial } from "@/app/workshop/engine/types";
import { BAG_KIND_INFO } from "@/app/workshop/bagKinds";
import { loadImage, renderBottom, renderScene, sourcePixels, type BottomResult, type SceneItem } from "@/app/workshop/render";
import { axisSpread } from "@/app/workshop/vision/alpha";

interface ScenePreviewProps {
  bag: BagBody | null;
  items: SceneItem[];
  maxWidth?: number;
  onPlaced?: (placements: Placement[]) => void;
  /** Gövde malzemesi (çanta ipi): gövde o iple örülmüş gibi çizilir. */
  material?: BodyMaterial | null;
}

/** Gövde + aksesuarların canlı önizlemesi (motorla aynı çizim). */
export default function ScenePreview({ bag, items, maxWidth = 480, onPlaced, material = null }: ScenePreviewProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [bagImage, setBagImage] = useState<{ url: string; img: HTMLImageElement } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const imageUrl = bag?.imageUrl ?? "";

  useEffect(() => {
    if (!imageUrl) return;
    let cancelled = false;
    loadImage(imageUrl)
      .then((img) => {
        if (!cancelled) {
          setBagImage({ url: imageUrl, img });
          setError(null);
        }
      })
      .catch((err: Error) => !cancelled && setError(err.message));
    return () => {
      cancelled = true;
    };
  }, [imageUrl]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !bag || !bagImage || bagImage.url !== bag.imageUrl) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const { placements, cssWidth } = renderScene(ctx, bag, bagImage.img, items, {
      maxWidth,
      pixelRatio: window.devicePixelRatio || 1,
      material,
    });
    canvas.style.width = `${cssWidth}px`;
    onPlaced?.(placements);
  }, [bag, bagImage, items, maxWidth, onPlaced, material]);

  if (!bag?.imageUrl) return <p className="text-sm text-gray-500">Önizleme için görsel seçin.</p>;
  if (error) return <p className="text-sm text-red-700">{error}</p>;
  const base = items.find((i) => i.asset.kind === "BASE");
  const front = (
    <canvas
      ref={canvasRef}
      className="max-w-full h-auto rounded-lg border border-gray-200 bg-[repeating-conic-gradient(#f3f4f6_0%_25%,#fff_0%_50%)] bg-[length:16px_16px]"
      style={{ maxWidth }}
    />
  );
  if (!base) return front;
  return (
    <div className="space-y-3">
      {front}
      {bagImage && bagImage.url === bag.imageUrl && <BottomPreview bag={bag} bagImage={bagImage.img} item={base} maxWidth={maxWidth} />}
    </div>
  );
}

/**
 * Tabanın yeri çantanın altı olduğu için önden görünmez: alttan görünümde,
 * gerçek cm ölçeğinde gövdenin taban izi ve üstüne oturan taban çizilir.
 */
function BottomPreview({
  bag,
  bagImage,
  item,
  maxWidth,
}: {
  bag: BagBody;
  bagImage: HTMLImageElement;
  item: SceneItem;
  maxWidth: number;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [result, setResult] = useState<BottomResult | null>(null);
  const { asset, image } = item;
  // Tabanın derinliği görselden ölçülür (uzun eksene dik opak yayılım).
  const spread = useMemo(() => {
    const px = sourcePixels(image, asset.imageWidth, asset.imageHeight, 600);
    if (!px) return null;
    const s = axisSpread(px, asset.ends);
    const k = asset.imageWidth / px.width;
    return s && { min: s.min * k, max: s.max * k };
  }, [image, asset.imageWidth, asset.imageHeight, asset.ends]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    const r = renderBottom(ctx, bag, bagImage, item, {
      maxWidth,
      pixelRatio: window.devicePixelRatio || 1,
      fallbackDepthCm: BAG_KIND_INFO[bag.kind].defaultCm.depth,
      spread,
    });
    canvas.style.width = `${r.cssWidth}px`;
    setResult(r);
  }, [bag, bagImage, item, maxWidth, spread]);

  const fit = result && baseFit(result.view, asset.lengthCm, result.baseDepthCm);
  const foot = result && `${cm(result.view.widthCm)} × ${cm(result.footDepthCm)}`;
  return (
    <div className="space-y-1">
      <p className="text-xs font-semibold text-gray-700">Alttan görünüm (gerçek ölçek)</p>
      <canvas
        ref={canvasRef}
        className="max-w-full h-auto rounded-lg border border-gray-200 bg-[repeating-conic-gradient(#f3f4f6_0%_25%,#fff_0%_50%)] bg-[length:16px_16px]"
        aria-label="Çantanın altı ve taban"
      />
      {result && fit && (
        <p className={`text-sm ${fit.status === "ok" ? "text-green-700" : "text-amber-700"}`}>
          {fit.status === "ok" ? "✓ Uyumlu: " : "⚠ "}
          taban {cm(asset.lengthCm)}
          {result.baseDepthCm != null ? ` × ${cm(result.baseDepthCm)}` : ""}, çanta altı {foot}.
          {fit.status !== "ok" && fit.widthDeltaCm !== 0 && ` En ${sizeDiff(fit.widthDeltaCm)}.`}
          {fit.status !== "ok" && fit.depthDeltaCm != null && ` Derinlik ${sizeDiff(fit.depthDeltaCm)}.`}
          {!result.view.widthFromMarks && " En gövdenin alt kenarından; daralan gövdede taban köşelerini işaretleyin."}
          {result.depthGuessed && " Gövde derinliği girilmemiş, tür varsayılanı kullanıldı."}
        </p>
      )}
    </div>
  );
}

const sizeDiff = (d: number) =>
  Math.abs(d) < 0.05 ? "aynı" : d > 0 ? `${cm(d)} büyük (taşar)` : `${cm(-d)} küçük (kalır)`;


const cm = (v: number) => `${v.toLocaleString("tr-TR", { maximumFractionDigits: 1 })} cm`;

/** Yerleşimin kullanıcıya okunur açıklaması. */
export function describeFit(placement: Placement): { tone: "ok" | "warn" | "error"; text: string } {
  const { fit } = placement;
  if (placement.kind === "flap") {
    switch (fit.status) {
      case "wide":
        return {
          tone: "warn",
          text: `Kapak ${cm(fit.accessoryCm)} boyunda, dikişten kilit noktasına ${cm(fit.anchorSpanCm)}: ${cm(fit.deltaCm)} uzun, noktayı geçiyor.`,
        };
      case "narrow":
        return {
          tone: "warn",
          text: `Kapak ${cm(fit.accessoryCm)} boyunda, dikişten kilit noktasına ${cm(fit.anchorSpanCm)}: ${cm(-fit.deltaCm)} kısa, noktaya yetişmiyor.`,
        };
      default:
        return { tone: "ok", text: `Uyumlu: kapak ${cm(fit.accessoryCm)}, dikişten kilit noktasına ${cm(fit.anchorSpanCm)}.` };
    }
  }
  if (placement.kind === "line" || placement.kind === "base") {
    const zip = placement.kind === "line";
    const what = zip ? "Fermuar" : "Taban";
    const where = zip ? "ağız" : "gövde altı";
    const fallback = zip ? placement.fallback : !placement.view.widthFromMarks;
    const note = fallback
      ? zip
        ? " (ağız noktaları işaretli değil, gövdenin üst kenarı alındı)"
        : " (taban noktaları işaretli değil, gövdenin alt kenarı alındı)"
      : "";
    switch (fit.status) {
      case "wide":
        return { tone: "warn", text: `${what} ${cm(fit.accessoryCm)}, ${where} ${cm(fit.anchorSpanCm)}: ${cm(fit.deltaCm)} uzun.${note}` };
      case "narrow":
        return { tone: "warn", text: `${what} ${cm(fit.accessoryCm)}, ${where} ${cm(fit.anchorSpanCm)}: ${cm(-fit.deltaCm)} kısa.${note}` };
      default:
        return { tone: "ok", text: `Uyumlu: ${what.toLocaleLowerCase("tr")} ${cm(fit.accessoryCm)}, ${where} ${cm(fit.anchorSpanCm)}.${note}` };
    }
  }
  const rigid = placement.kind === "rigid";
  switch (fit.status) {
    case "no_anchor":
      return { tone: "error", text: "Bu gövdede bu aksesuara uygun nokta yok." };
    case "short":
      return {
        tone: "warn",
        text: `Boy (${cm(fit.accessoryCm)}) iki nokta arasındaki mesafeden (${cm(fit.anchorSpanCm)}) kısa; gergin ve düz çizildi.`,
      };
    case "wide":
      return {
        tone: "warn",
        text: `Uçlar arası ${cm(fit.accessoryCm)}, gövdedeki noktalar arası ${cm(fit.anchorSpanCm)}: ${cm(fit.deltaCm)} geniş.`,
      };
    case "narrow":
      return {
        tone: "warn",
        text: `Uçlar arası ${cm(fit.accessoryCm)}, gövdedeki noktalar arası ${cm(fit.anchorSpanCm)}: ${cm(-fit.deltaCm)} dar.`,
      };
    default:
      return {
        tone: "ok",
        text: rigid
          ? `Uyumlu: uçlar arası ${cm(fit.accessoryCm)}, noktalar arası ${cm(fit.anchorSpanCm)}.`
          : `Uyumlu: ${cm(fit.accessoryCm)} boyunda, gövdeden ${cm(fit.riseCm ?? 0)} yükseliyor.`,
      };
  }
}

"use client";

import { useRef, useState } from "react";
import type { Box } from "@/app/workshop/engine/types";

export interface EditablePoint {
  id: string;
  x: number;
  y: number;
  label: string;
  color: string;
  /** Varsa noktadan bu yöne (derece) ok çizilir. */
  angle?: number;
}

interface PointEditorProps {
  imageUrl: string;
  imageWidth: number;
  imageHeight: number;
  points: EditablePoint[];
  selectedId: string | null;
  onSelect: (id: string | null) => void;
  onMove: (id: string, x: number, y: number) => void;
  /** Gövde sınırı (kesikli çerçeve). */
  box?: Box | null;
  /** Gösterim genişliği sınırı (px). */
  maxWidth?: number;
}

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

/**
 * Görsel üstünde sürüklenebilir noktalar. Seçili nokta klavyeyle de
 * oynatılabilir: ok tuşları 1 piksel, Shift + ok 10 piksel (görsel pikseli).
 */
export default function PointEditor({
  imageUrl,
  imageWidth,
  imageHeight,
  points,
  selectedId,
  onSelect,
  onMove,
  box,
  maxWidth = 560,
}: PointEditorProps) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const [dragging, setDragging] = useState<string | null>(null);
  const r = Math.max(imageWidth, imageHeight) / 90;

  const toImage = (clientX: number, clientY: number) => {
    const rect = wrapRef.current?.getBoundingClientRect();
    if (!rect || rect.width === 0) return null;
    return { x: clamp01((clientX - rect.left) / rect.width), y: clamp01((clientY - rect.top) / rect.height) };
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    const p = points.find((pt) => pt.id === selectedId);
    if (!p) return;
    const step = e.shiftKey ? 10 : 1;
    const dx = e.key === "ArrowLeft" ? -step : e.key === "ArrowRight" ? step : 0;
    const dy = e.key === "ArrowUp" ? -step : e.key === "ArrowDown" ? step : 0;
    if (!dx && !dy) return;
    e.preventDefault();
    onMove(p.id, clamp01(p.x + dx / imageWidth), clamp01(p.y + dy / imageHeight));
  };

  return (
    <div
      ref={wrapRef}
      tabIndex={0}
      onKeyDown={onKeyDown}
      aria-label="Nokta düzenleyici. Bir noktayı sürükleyin ya da seçip ok tuşlarıyla oynatın."
      className="relative select-none touch-none rounded-lg border border-gray-200 overflow-hidden outline-none focus-visible:ring-2 focus-visible:ring-[#d4af37] bg-[repeating-conic-gradient(#e5e7eb_0%_25%,#fff_0%_50%)] bg-[length:16px_16px]"
      style={{ maxWidth, aspectRatio: `${imageWidth} / ${imageHeight}` }}
      onPointerMove={(e) => {
        if (!dragging) return;
        const p = toImage(e.clientX, e.clientY);
        if (p) onMove(dragging, p.x, p.y);
      }}
      onPointerUp={() => setDragging(null)}
      onPointerLeave={() => setDragging(null)}
    >
      {/* Ölçülen görselin kendisi; next/image burada piksel hizasını bozabilir. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={imageUrl} alt="" draggable={false} className="absolute inset-0 w-full h-full" />
      <svg
        viewBox={`0 0 ${imageWidth} ${imageHeight}`}
        className="absolute inset-0 w-full h-full"
        onPointerDown={(e) => {
          if (e.target === e.currentTarget) onSelect(null);
        }}
      >
        {box && (
          <rect
            x={box.x * imageWidth}
            y={box.y * imageHeight}
            width={box.w * imageWidth}
            height={box.h * imageHeight}
            fill="none"
            stroke="#0284c7"
            strokeWidth={r / 4}
            strokeDasharray={`${r} ${r / 1.5}`}
            pointerEvents="none"
          />
        )}
        {points.map((p) => {
          const cx = p.x * imageWidth;
          const cy = p.y * imageHeight;
          const selected = p.id === selectedId;
          const arrow =
            p.angle === undefined
              ? null
              : { x: cx + Math.cos((p.angle * Math.PI) / 180) * r * 3.2, y: cy + Math.sin((p.angle * Math.PI) / 180) * r * 3.2 };
          return (
            <g key={p.id}>
              {arrow && (
                <line x1={cx} y1={cy} x2={arrow.x} y2={arrow.y} stroke={p.color} strokeWidth={r / 3} pointerEvents="none" />
              )}
              <circle
                cx={cx}
                cy={cy}
                r={selected ? r * 1.35 : r}
                fill={p.color}
                fillOpacity={0.85}
                stroke="#fff"
                strokeWidth={r / 3}
                className="cursor-grab active:cursor-grabbing"
                onPointerDown={(e) => {
                  e.stopPropagation();
                  (e.currentTarget as Element).setPointerCapture?.(e.pointerId);
                  wrapRef.current?.focus();
                  onSelect(p.id);
                  setDragging(p.id);
                }}
              >
                <title>{p.label}</title>
              </circle>
              {selected && (
                <text
                  x={cx + r * 1.8}
                  y={cy - r * 1.6}
                  fontSize={r * 2.2}
                  fill="#111"
                  stroke="#fff"
                  strokeWidth={r / 2.5}
                  paintOrder="stroke"
                  pointerEvents="none"
                >
                  {p.label}
                </text>
              )}
            </g>
          );
        })}
      </svg>
    </div>
  );
}

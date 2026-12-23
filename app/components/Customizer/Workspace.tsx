"use client";

import React, { useRef, useState } from 'react';
import { useCustomizerStore } from '../../../store/customizerStore';
import Image from 'next/image';
import { productImage } from '../../lib/image';
import type { CustomizerDictionary } from '../../lib/types';

export default function Workspace({ dict = {} }: { dict?: CustomizerDictionary }) {
  const { baseBag, accessories, updateAccessoryPosition, removeAccessory } = useCustomizerStore();
  const workspaceRef = useRef<HTMLDivElement>(null);
  const [draggingId, setDraggingId] = useState<string | null>(null);

  const handlePointerDown = (e: React.PointerEvent, id: string) => {
    e.preventDefault(); // prevent default image drag
    setDraggingId(id);
    (e.target as HTMLElement).setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (!draggingId || !workspaceRef.current) return;
    
    const rect = workspaceRef.current.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return;

    // Konum yüzde olarak tutulur; piksel tutulduğunda ekran boyutu
    // değişince (mobil/masaüstü) aksesuarlar çantadan kayıyordu.
    const x = ((e.clientX - rect.left) / rect.width) * 100;
    const y = ((e.clientY - rect.top) / rect.height) * 100;

    updateAccessoryPosition(
      draggingId,
      Math.max(0, Math.min(x, 100)),
      Math.max(0, Math.min(y, 100)),
    );
  };

  const handlePointerUp = (e: React.PointerEvent) => {
    if (draggingId) {
      (e.target as HTMLElement).releasePointerCapture(e.pointerId);
      setDraggingId(null);
    }
  };

  if (!baseBag) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center border-2 border-dashed border-[#d4af37] rounded-xl bg-white/50 min-h-[600px]">
        <h2 className="text-2xl font-bold text-[#8e0606] mb-4">{dict.select_bag || "Bir Çanta Seçin"}</h2>
        <p className="text-gray-600">{dict.select_bag_desc || "Tasarıma başlamak için sağ taraftan bir taban çanta seçin."}</p>
      </div>
    );
  }

  return (
    <div className="flex-1 flex flex-col relative min-h-[600px] max-h-[800px]">
      {/* 3D Canvas / Positioning Area */}
      <div 
        ref={workspaceRef}
        className="w-full h-full relative overflow-hidden rounded-xl shadow-lg border border-[#d4af37]/30 bg-white"
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
      >
        {/* Base Bag */}
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
          <Image 
            src={productImage(baseBag.imageUrl, baseBag.name, 400)}
            
            alt={`Seçilen Taban Çanta - ${baseBag.name}`}
            title={`Seçilen Taban Çanta - ${baseBag.name}`}
            width={400}
            height={400}
            className="w-3/4 h-3/4 object-contain opacity-90"
            draggable={false}
          />
        </div>

        {/* Accessories */}
        {accessories.map((acc) => (
          <div
            key={acc.id}
            className={`absolute transform -translate-x-1/2 -translate-y-1/2 cursor-grab active:cursor-grabbing ${draggingId === acc.id ? 'z-50' : 'z-10'}`}
            style={{ left: `${acc.x}%`, top: `${acc.y}%`, touchAction: 'none' }}
            onPointerDown={(e) => handlePointerDown(e, acc.id)}
          >
            <div className="relative group">
              <Image 
                src={productImage(acc.imageUrl, acc.name, 100, 'd4af37')}
                
                alt={`Eklenen Aksesuar - ${acc.name}`}
                title={`Aksesuar - ${acc.name}`}
                width={96}
                height={96}
                className="w-24 h-24 object-contain drop-shadow-md"
                draggable={false}
              />
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  removeAccessory(acc.id);
                }}
                className="absolute -top-3 -right-3 bg-[#8e0606] text-white rounded-full w-6 h-6 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
              >
                ✕
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

"use client";
import Image from "next/image";
import { useState } from "react";
import { fullSizeImage } from "../lib/image";

/**
 * Ürün sayfasındaki ana fotoğraf: orijinal boy, bulunamazsa kayıtlı küçük sürüm.
 * Çerçeve fotoğrafın kendi oranını alır (çoğu 3:4); kırpma ve boş bant olmaz.
 */
export default function ProductPhoto({ src, alt, sizes }: { src: string; alt: string; sizes: string }) {
  const [failed, setFailed] = useState(false);
  const [ratio, setRatio] = useState(3 / 4);
  return (
    <div className="relative overflow-hidden rounded-yuzey bg-white" style={{ aspectRatio: ratio }}>
      <Image
        src={failed ? src : fullSizeImage(src)}
        alt={alt}
        fill
        loading="eager"
        fetchPriority="high"
        sizes={sizes}
        className="object-cover"
        onError={() => setFailed(true)}
        onLoad={(e) => {
          const { naturalWidth: w, naturalHeight: h } = e.currentTarget;
          if (w && h) setRatio(Math.min(1.5, Math.max(0.66, w / h)));
        }}
      />
    </div>
  );
}

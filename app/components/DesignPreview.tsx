import Image from "next/image";
import { productImage } from "../lib/image";

interface PreviewPiece {
  key: string;
  name: string;
  imageUrl?: string | null;
  x: number;
  y: number;
}

interface DesignPreviewProps {
  baseBag: { name: string; imageUrl?: string | null };
  accessories: PreviewPiece[];
  className?: string;
}

/**
 * Atölye tasarımının salt okunur görünümü. Konumlar yüzde olduğu için
 * önizleme hangi boyutta çizilirse çizilsin atölyedeki yerleşimle aynıdır.
 */
export default function DesignPreview({
  baseBag,
  accessories,
  className = "",
}: DesignPreviewProps) {
  // Fotoğraflı atölye tasarımı: önizleme tarayıcıda boyanmış hazır fotoğraf.
  const photo = baseBag.imageUrl?.startsWith("data:image/")
    ? baseBag.imageUrl
    : null;
  return (
    <div
      className={`relative aspect-square w-full overflow-hidden rounded-[10px] bg-white ${className}`}
    >
      {photo ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={photo}
          alt={baseBag.name}
          className="absolute inset-0 h-full w-full object-contain"
        />
      ) : (
        <div className="absolute inset-0 flex items-center justify-center">
          <Image
            src={productImage(baseBag.imageUrl, baseBag.name, 400)}
            alt={baseBag.name}
            width={400}
            height={400}
            className="h-3/4 w-3/4 object-contain opacity-90"
          />
        </div>
      )}
      {accessories.map((acc) => (
        <div
          key={acc.key}
          className="absolute -translate-x-1/2 -translate-y-1/2"
          style={{ left: `${acc.x}%`, top: `${acc.y}%`, width: "24%" }}
        >
          <Image
            src={productImage(acc.imageUrl, acc.name, 100, "d4af37")}
            alt={acc.name}
            width={96}
            height={96}
            className="h-auto w-full object-contain drop-shadow-md"
          />
        </div>
      ))}
    </div>
  );
}

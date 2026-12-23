"use client";

import { useEffect, useState } from "react";
import { useStore } from "@/store/useStore";

interface AddToCartButtonProps {
  product: {
    id: string;
    name: string;
    price: number;
    imageUrl?: string;
  };
  label: string;
  addedLabel: string;
}

export default function AddToCartButton({
  product,
  label,
  addedLabel,
}: AddToCartButtonProps) {
  const addToCart = useStore((state) => state.addToCart);
  const [added, setAdded] = useState(false);

  // Onay rozetini iki saniye sonra gizle. Engelleyici alert() yerine
  // sayfa akışını bozmayan bir geri bildirim.
  useEffect(() => {
    if (!added) return;
    const timer = setTimeout(() => setAdded(false), 2000);
    return () => clearTimeout(timer);
  }, [added]);

  const handleAdd = () => {
    addToCart({
      id: product.id,
      name: product.name,
      price: product.price,
      quantity: 1,
      imageUrl: product.imageUrl,
    });
    setAdded(true);
  };

  return (
    <div className="mt-8 flex items-center gap-4 flex-wrap">
      <button
        type="button"
        onClick={handleAdd}
        className="btn-primary max-sm:w-full"
      >
        {label}
      </button>
      <span
        role="status"
        aria-live="polite"
        className={`font-medium text-nar transition-opacity duration-300 ${
          added ? "opacity-100" : "opacity-0"
        }`}
      >
        {added ? addedLabel : ""}
      </span>
    </div>
  );
}

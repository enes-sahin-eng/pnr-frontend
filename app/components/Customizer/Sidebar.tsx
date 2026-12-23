"use client";

import { formatPrice } from "../../lib/price";
import { useEffect, useMemo, useState } from "react";
import Image from "next/image";
import {
  useCustomizerStore,
  BaseBag,
  Accessory,
} from "../../../store/customizerStore";
import { useStore } from "../../../store/useStore";
import { fetchList } from "../../lib/api";
import { productImage } from "../../lib/image";
import type { CustomizerDictionary, Product } from "../../lib/types";

const OUR_BRAND = "pnrcantaksesuar";

export default function Sidebar({
  dict = {},
}: {
  dict?: CustomizerDictionary;
}) {
  const { baseBag, setBaseBag, addAccessory, accessories, clearCustomizer } =
    useCustomizerStore();
  const addToCart = useStore((state) => state.addToCart);
  const setDesign = useStore((state) => state.setDesign);
  const [addedNotice, setAddedNotice] = useState(false);

  const [activeTab, setActiveTab] = useState<"bags" | "accessories">("bags");
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [query, setQuery] = useState("");

  /**
   * Backend `?p=` parametresini yok sayıyor ve her istekte bütün listeyi
   * döndürüyordu. Eski "Daha Fazla Yükle" bu yüzden aynı ürünleri tekrar
   * tekrar ekliyor, React'te "duplicate key" hatasına yol açıyor ve hiç
   * bitmiyordu. Tek seferde çekip yerelde filtreliyoruz.
   */
  useEffect(() => {
    let cancelled = false;

    (async () => {
      const data = await fetchList<Product>("/api/products");
      if (cancelled) return;
      setProducts(data);
      setFailed(data.length === 0);
      setLoading(false);
    })();

    return () => {
      cancelled = true;
    };
  }, []);

  const { bags, accs } = useMemo(() => {
    const needle = query.trim().toLocaleLowerCase("tr");
    const visible = needle
      ? products.filter((p) =>
          p.name.toLocaleLowerCase("tr").includes(needle),
        )
      : products;

    return {
      bags: visible.filter((p) => p.type === "BASE_BAG"),
      accs: visible.filter((p) => p.type === "ACCESSORY"),
    };
  }, [products, query]);

  // Yalnızca kendi markamızın ürünleri fiyata dahil edilir.
  const bagPrice = baseBag?.marka === OUR_BRAND ? baseBag.price || 0 : 0;
  const totalPrice =
    bagPrice +
    accessories.reduce(
      (sum, acc) => sum + (acc.marka === OUR_BRAND ? acc.price : 0),
      0,
    );

  const handleAddToCart = () => {
    if (!baseBag) return;

    // Tasarımın kendisi (hangi aksesuar nereye) siparişle birlikte gider;
    // mağaza müşterinin ne tasarladığını görebilsin.
    setDesign({
      baseBag: {
        productId: baseBag.id,
        name: baseBag.name,
        imageUrl: baseBag.imageUrl,
      },
      accessories: accessories.map((acc) => ({
        productId: acc.productId,
        name: acc.name,
        imageUrl: acc.imageUrl,
        x: acc.x,
        y: acc.y,
      })),
    });
    setAddedNotice(true);

    if (baseBag.marka === OUR_BRAND) {
      addToCart({
        id: baseBag.id,
        name: baseBag.name,
        price: baseBag.price,
        quantity: 1,
        imageUrl: productImage(baseBag.imageUrl, baseBag.name, 200),
      });
    }

    for (const acc of accessories) {
      if (acc.marka !== OUR_BRAND) continue;
      addToCart({
        id: acc.productId,
        name: acc.name,
        price: acc.price,
        quantity: 1,
        imageUrl: productImage(acc.imageUrl, acc.name, 200),
      });
    }

    clearCustomizer();
  };

  return (
    <div className="w-full md:w-96 glass-panel rounded-xl flex flex-col h-[600px] max-h-[800px] overflow-hidden">
      {/* Tabs */}
      <div className="flex border-b border-[#d4af37]/30">
        <button
          type="button"
          className={`flex-1 py-4 font-semibold transition-colors ${activeTab === "bags" ? "bg-[#8e0606] text-white" : "text-[#8e0606] hover:bg-[#8e0606]/10"}`}
          onClick={() => setActiveTab("bags")}
        >
          {dict.tabs_bags || "Taban Çantalar"}
        </button>
        <button
          type="button"
          className={`flex-1 py-4 font-semibold transition-colors ${activeTab === "accessories" ? "bg-[#8e0606] text-white" : "text-[#8e0606] hover:bg-[#8e0606]/10"}`}
          onClick={() => setActiveTab("accessories")}
        >
          {dict.tabs_accs || "Aksesuarlar"}
        </button>
      </div>

      {/* Arama */}
      <div className="px-4 pt-4">
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Ara..."
          aria-label="Ürün ara"
          className="w-full px-3 py-2 text-sm bg-white border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#d4af37] focus:border-transparent text-gray-800 placeholder-gray-400"
        />
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {loading && (
          <p className="text-sm text-gray-500 text-center py-8">
            Yükleniyor...
          </p>
        )}

        {!loading && failed && (
          <p className="text-sm text-gray-500 text-center py-8">
            Ürünler yüklenemedi. Lütfen sayfayı yenileyin.
          </p>
        )}

        {!loading && !failed && activeTab === "bags" && (
          <div className="grid grid-cols-2 gap-4">
            {bags.map((bag) => {
              const isOurs = bag.marka === OUR_BRAND;
              return (
                <button
                  type="button"
                  key={bag.id}
                  onClick={() =>
                    setBaseBag({
                      id: bag.id,
                      name: bag.name,
                      price: bag.price,
                      imageUrl: productImage(bag.imageUrl, bag.name, 400),
                      marka: bag.marka ?? undefined,
                    } satisfies BaseBag)
                  }
                  className={`cursor-pointer rounded-lg border-2 p-2 transition-all micro-hover flex flex-col items-center bg-white ${baseBag?.id === bag.id ? "border-[#8e0606] shadow-md" : "border-transparent hover:border-[#d4af37]"}`}
                >
                  <div className="relative w-full h-24 mb-2">
                    <Image
                      src={productImage(bag.imageUrl, bag.name, 400)}
                      alt={`PNR Çanta - ${bag.name}`}
                      title={`PNR Çanta - ${bag.name}`}
                      fill
                      sizes="150px"
                      className="object-contain"
                    />
                  </div>
                  <span className="text-sm text-center font-medium line-clamp-2">
                    {bag.name}
                  </span>
                  {isOurs ? (
                    <span className="text-xs font-bold text-[#8e0606]">
                      {formatPrice(bag.price)}
                    </span>
                  ) : (
                    <span className="text-[10px] text-center font-bold text-gray-500 mt-1">
                      Bu çanta bizde mevcut değil
                    </span>
                  )}
                </button>
              );
            })}

            {bags.length === 0 && (
              <p className="text-sm text-gray-500 col-span-2 text-center py-4">
                {query
                  ? "Aramanla eşleşen taban çanta yok."
                  : "Katalogda henüz taban çanta bulunmuyor."}
              </p>
            )}
          </div>
        )}

        {!loading && !failed && activeTab === "accessories" && (
          <div className="grid grid-cols-3 gap-3">
            {accs.map((acc) => {
              const isOurs = acc.marka === OUR_BRAND;
              return (
                <button
                  type="button"
                  key={acc.id}
                  onClick={() =>
                    addAccessory({
                      productId: acc.id,
                      name: acc.name,
                      price: acc.price,
                      imageUrl: productImage(acc.imageUrl, acc.name, 100),
                      marka: acc.marka ?? undefined,
                      // Çalışma alanının ortası (yüzde).
                      x: 50,
                      y: 50,
                    } satisfies Omit<Accessory, "id">)
                  }
                  className="cursor-pointer rounded-lg border border-[#d4af37]/30 p-2 transition-all hover:shadow-md bg-white flex flex-col items-center micro-hover"
                >
                  <div className="relative w-full h-16 mb-1">
                    <Image
                      src={productImage(acc.imageUrl, acc.name, 100, "d4af37")}
                      alt={`PNR Aksesuar - ${acc.name}`}
                      title={`PNR Aksesuar - ${acc.name}`}
                      fill
                      sizes="80px"
                      className="object-contain"
                    />
                  </div>
                  <span className="text-[10px] text-center font-medium leading-tight">
                    {acc.name}
                  </span>
                  {isOurs ? (
                    <span className="text-[10px] font-bold text-[#8e0606]">
                      {formatPrice(acc.price)}
                    </span>
                  ) : (
                    <span className="text-[8px] text-center font-bold text-gray-500 mt-1">
                      Bizde mevcut değil
                    </span>
                  )}
                </button>
              );
            })}

            {accs.length === 0 && (
              <p className="text-sm text-gray-500 col-span-3 text-center py-4">
                {query
                  ? "Aramanla eşleşen aksesuar yok."
                  : dict.empty_accs || "Henüz aksesuar bulunmuyor."}
              </p>
            )}
          </div>
        )}
      </div>

      {/* Total & Checkout */}
      <div className="p-4 bg-white/80 border-t border-[#d4af37]/30">
        <div className="flex justify-between items-center mb-4">
          <span className="font-bold text-gray-700">
            {dict.total || "Toplam"}:
          </span>
          <span className="text-xl font-bold text-[#8e0606]">
            {formatPrice(totalPrice)}
          </span>
        </div>
        <button
          type="button"
          onClick={handleAddToCart}
          disabled={!baseBag}
          className="w-full btn-primary disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {dict.add_to_cart || "Sepete Ekle"}
        </button>
        {addedNotice && !baseBag && (
          <p role="status" className="mt-3 text-sm text-center text-green-700 font-semibold">
            ✓ Tasarımınız sepete eklendi. Sipariş talebini sepetten gönderebilirsiniz.
          </p>
        )}
      </div>
    </div>
  );
}

"use client";

import { useEffect, useRef, useState } from "react";
import type { Category, Product } from "@/app/lib/types";
import PhotoField from "./PhotoField";
import { adminRequest, jsonBody } from "./adminApi";

export const OUR_BRAND = "pnrcantaksesuar";

/** "1.250,50", "149,90" ya da "149.90" yazılabilir. Geçersizse null. */
export function parsePrice(text: string): number | null {
  const t = text.replace(/\s|TL|₺/gi, "");
  const plain = t.includes(",") ? t.replace(/\./g, "").replace(",", ".") : t.replace(/\.(?=\d{3}(\D|$))/g, "");
  return /^\d+(\.\d{1,2})?$/.test(plain) ? Number(plain) : null;
}

export const parseStock = (text: string): number | null => (/^\d{1,6}$/.test(text.trim()) ? Number(text) : null);

export const priceText = (n: number) => (Number.isInteger(n) ? String(n) : n.toFixed(2)).replace(".", ",");

const start = (p: Product | null) => ({
  name: p?.name ?? "",
  description: p?.description ?? "",
  price: p ? priceText(p.price) : "",
  stock: String(p?.stock ?? 1),
  type: p?.type ?? ("ACCESSORY" as Product["type"]),
  marka: p?.marka ?? OUR_BRAND,
  categoryId: p?.categoryId ?? "",
  imageUrl: p?.imageUrl ?? "",
});

interface ProductFormProps {
  /** null: yeni ürün. */
  product: Product | null;
  categories: Category[];
  onClose: () => void;
  onSaved: (saved: Product, isNew: boolean) => Promise<void>;
}

/** Ürün ekleme / düzenleme penceresi; liste nerede olursa olsun üstte açılır. */
export default function ProductForm({ product, categories, onClose, onSaved }: ProductFormProps) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [initial] = useState(() => start(product));
  const [form, setForm] = useState(initial);
  const [photoBusy, setPhotoBusy] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const d = dialog.current;
    d?.showModal();
    return () => d?.close();
  }, []);

  const set = <K extends keyof typeof form>(key: K, value: (typeof form)[K]) => setForm((f) => ({ ...f, [key]: value }));

  function close() {
    if (saving) return;
    const dirty = photoBusy || JSON.stringify(form) !== JSON.stringify(initial);
    if (!dirty || window.confirm("Kaydetmediğiniz değişiklikler silinsin mi?")) onClose();
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (photoBusy || saving) return;
    const price = parsePrice(form.price);
    const stock = parseStock(form.stock);
    if (price === null) return setError("Fiyatı rakamla yazın, örneğin 149,90.");
    if (stock === null) return setError("Stok adedini rakamla yazın, örneğin 10.");
    const body = {
      name: form.name.trim(),
      description: form.description.trim() || null,
      price,
      stock,
      type: form.type,
      marka: form.marka.trim(),
      categoryId: form.categoryId || null,
      imageUrl: form.imageUrl || null,
    };
    setSaving(true);
    setError(null);
    try {
      const saved = await adminRequest<Product>(
        product ? `/api/products/${product.id}` : "/api/products",
        jsonBody(product ? "PATCH" : "POST", body),
      );
      await onSaved(saved, !product);
    } catch (err) {
      setError((err as Error).message);
      setSaving(false);
    }
  }

  return (
    <dialog
      ref={dialog}
      className="yonetim-pencere"
      aria-label={product ? "Ürünü düzenle" : "Yeni ürün"}
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
    >
      <form onSubmit={save}>
        <h2 className="yonetim-pencere-baslik">{product ? "Ürünü düzenle" : "Yeni ürün"}</h2>
        <div className="yonetim-pencere-govde">
          <PhotoField value={form.imageUrl} onChange={(url) => set("imageUrl", url)} busy={photoBusy} onBusy={setPhotoBusy} />

          <div className="grid content-start gap-4 sm:grid-cols-2">
            <label className="sm:col-span-2">
              <span className="etiket">Ürün adı</span>
              <input required maxLength={200} value={form.name} onChange={(e) => set("name", e.target.value)} className="girdi" />
            </label>
            <label>
              <span className="etiket">Fiyat (TL)</span>
              <input required inputMode="decimal" placeholder="149,90" value={form.price} onChange={(e) => set("price", e.target.value)} className="girdi" />
            </label>
            <label>
              <span className="etiket">Stok adedi</span>
              <input required inputMode="numeric" value={form.stock} onChange={(e) => set("stock", e.target.value)} className="girdi" />
            </label>
            <label className="sm:col-span-2">
              <span className="etiket">Kategori</span>
              <select value={form.categoryId} onChange={(e) => set("categoryId", e.target.value)} className="girdi">
                <option value="">Kategori seçilmedi</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
            </label>
            <label className="sm:col-span-2">
              <span className="etiket">Açıklama (isteğe bağlı)</span>
              <textarea rows={3} maxLength={5000} value={form.description} onChange={(e) => set("description", e.target.value)} className="girdi" />
            </label>
            <details className="sm:col-span-2">
              <summary className="cursor-pointer text-sm font-medium text-soluk">Diğer ayarlar</summary>
              <div className="mt-3 grid gap-4 sm:grid-cols-2">
                <label>
                  <span className="etiket">Tür</span>
                  <select value={form.type} onChange={(e) => set("type", e.target.value as Product["type"])} className="girdi">
                    <option value="ACCESSORY">Aksesuar</option>
                    <option value="BASE_BAG">Hazır çanta</option>
                  </select>
                </label>
                <label>
                  <span className="etiket">Marka</span>
                  <input required maxLength={100} value={form.marka} onChange={(e) => set("marka", e.target.value)} className="girdi" />
                </label>
                <p className="text-sm text-soluk sm:col-span-2">
                  Marka &quot;{OUR_BRAND}&quot; kalırsa ürünün fiyatı Tasarım Atölyesi&apos;nde de görünür.
                </p>
              </div>
            </details>
          </div>
        </div>
        <div className="yonetim-pencere-alt">
          {error && <p role="alert" className="mr-auto font-medium text-nar">{error}</p>}
          <button type="button" onClick={close} className="dugme dugme-cizgi">Vazgeç</button>
          <button type="submit" disabled={saving || photoBusy} className="dugme dugme-nar">
            {photoBusy ? "Fotoğraf bekleniyor…" : saving ? "Kaydediliyor…" : "Kaydet"}
          </button>
        </div>
      </form>
    </dialog>
  );
}

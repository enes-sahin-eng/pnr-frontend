"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import type { Category, Product } from "@/app/lib/types";
import { productImage } from "@/app/lib/image";
import ProductForm, { OUR_BRAND, parsePrice, parseStock, priceText } from "./ProductForm";
import { adminRequest, jsonBody } from "./adminApi";

const PAGE = 40;

const STATES = {
  ALL: { label: "Bütün ürünler", test: () => true },
  NO_STOCK: { label: "Stoğu bitenler", test: (p: Product) => (p.stock ?? 0) === 0 },
  NO_PHOTO: { label: "Fotoğrafı olmayanlar", test: (p: Product) => !p.imageUrl },
  NO_CATEGORY: { label: "Kategorisi olmayanlar", test: (p: Product) => !p.categoryId },
} as const;

interface ProductsPanelProps {
  lang: string;
  products: Product[];
  categories: Category[];
  /** Listeyi sunucudan yeniden okur ve mağazayı tazeler. */
  onChange: () => Promise<void>;
  /** Listede tek alanı değişen ürün (yeniden okumadan). */
  onPatched: (id: string, change: Partial<Product>) => void;
}

export default function ProductsPanel({ lang, products, categories, onChange, onPatched }: ProductsPanelProps) {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("");
  const [state, setState] = useState<keyof typeof STATES>("ALL");
  const [shown, setShown] = useState(PAGE);
  const [editing, setEditing] = useState<Product | "new" | null>(null);
  const [message, setMessage] = useState<{ error?: boolean; text: string; id?: string } | null>(null);

  const visible = useMemo(() => {
    const words = query.toLocaleLowerCase("tr").split(/\s+/).filter(Boolean);
    return products.filter((p) => {
      const name = p.name.toLocaleLowerCase("tr");
      return STATES[state].test(p) && (!category || p.categoryId === category) && words.every((w) => name.includes(w));
    });
  }, [products, query, category, state]);

  async function patch(p: Product, change: { price?: number; stock?: number }) {
    try {
      await adminRequest(`/api/products/${p.id}`, jsonBody("PATCH", change));
      onPatched(p.id, change);
      setMessage({ text: `${p.name}: ${change.price !== undefined ? "fiyat" : "stok"} güncellendi.`, id: p.id });
      return true;
    } catch (err) {
      setMessage({ error: true, text: (err as Error).message });
      return false;
    }
  }

  async function remove(p: Product) {
    if (!window.confirm(`"${p.name}" silinsin mi? Bu işlem geri alınamaz.`)) return;
    try {
      await adminRequest(`/api/products/${p.id}`, { method: "DELETE" });
      await onChange();
      setMessage({ text: `${p.name} silindi.` });
    } catch (err) {
      setMessage({ error: true, text: (err as Error).message });
    }
  }

  return (
    <section>
      <div className="yonetim-arac">
        <input
          type="search"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setShown(PAGE);
          }}
          placeholder="Ürün ara"
          aria-label="Ürün ara"
          className="girdi"
        />
        <select
          value={category}
          onChange={(e) => {
            setCategory(e.target.value);
            setShown(PAGE);
          }}
          aria-label="Kategoriye göre süz"
          className="girdi"
        >
          <option value="">Bütün kategoriler</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>{c.name}</option>
          ))}
        </select>
        <select
          value={state}
          onChange={(e) => {
            setState(e.target.value as keyof typeof STATES);
            setShown(PAGE);
          }}
          aria-label="Duruma göre süz"
          className="girdi"
        >
          {Object.entries(STATES).map(([id, s]) => (
            <option key={id} value={id}>{s.label}</option>
          ))}
        </select>
        <button type="button" onClick={() => setEditing("new")} className="dugme dugme-nar">Yeni ürün</button>
      </div>

      <p className="my-4 text-sm text-soluk">
        {`${visible.length} ürün. Fiyatı ve stoğu doğrudan listede değiştirebilirsiniz.`}
      </p>

      <ul className="yuzey divide-y divide-cizgi">
        {visible.slice(0, shown).map((p) => (
          <li key={p.id} className="yonetim-urun">
            <button type="button" onClick={() => setEditing(p)} className="yonetim-foto" aria-label={`${p.name}, düzenle`}>
              {p.imageUrl ? <Image src={productImage(p.imageUrl, p.name, 160)} alt="" fill sizes="72px" className="object-cover" /> : "Fotoğraf yok"}
            </button>
            <div className="yonetim-ad">
              <p className="font-medium">{p.name}</p>
              <p className="text-sm text-soluk">
                {p.category?.name ?? "Kategorisi yok"}
                {p.marka !== OUR_BRAND && `, ${p.marka || "markası yok"}`}
              </p>
            </div>
            <QuickNumber label="Fiyat (TL)" value={priceText(p.price)} parse={parsePrice} onSave={(price) => patch(p, { price })} />
            <QuickNumber label="Stok" value={String(p.stock ?? 0)} parse={parseStock} onSave={(stock) => patch(p, { stock })} warn={(p.stock ?? 0) === 0} />
            <div className="yonetim-islem">
              <button type="button" onClick={() => setEditing(p)} className="alt-cizgi font-semibold text-nar">Düzenle</button>
              <button type="button" onClick={() => void remove(p)} className="alt-cizgi text-soluk">Sil</button>
            </div>
          </li>
        ))}
        {visible.length === 0 && <li className="p-8 text-center text-soluk">Bu aramaya uyan ürün yok.</li>}
      </ul>

      {visible.length > shown && (
        <div className="mt-6 text-center">
          <button type="button" onClick={() => setShown((n) => n + PAGE)} className="dugme dugme-cizgi">
            Devamını göster ({visible.length - shown})
          </button>
        </div>
      )}

      {message && (
        <div role={message.error ? "alert" : "status"} className="yonetim-bildirim" data-hata={message.error}>
          <span>{message.text}</span>
          {message.id && <Link href={`/${lang}/products/${message.id}`} target="_blank" className="alt-cizgi">Mağazada gör</Link>}
          <button type="button" onClick={() => setMessage(null)} className="alt-cizgi">Kapat</button>
        </div>
      )}

      {editing && (
        <ProductForm
          product={editing === "new" ? null : editing}
          categories={categories}
          onClose={() => setEditing(null)}
          onSaved={async (saved, isNew) => {
            await onChange();
            setEditing(null);
            setMessage({ text: `${saved.name} ${isNew ? "eklendi" : "kaydedildi"}.`, id: saved.id });
          }}
        />
      )}
    </section>
  );
}

interface QuickNumberProps {
  label: string;
  value: string;
  parse: (text: string) => number | null;
  onSave: (value: number) => Promise<boolean>;
  warn?: boolean;
}

/** Listede yerinde değişen sayı: Enter ya da alandan çıkınca kaydeder, Esc geri alır. */
function QuickNumber({ label, value, parse, onSave, warn }: QuickNumberProps) {
  const [draft, setDraft] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const bad = draft !== null && parse(draft) === null;

  async function commit() {
    if (draft === null || saving) return;
    const next = parse(draft);
    if (next === null || next === parse(value)) return setDraft(null);
    setSaving(true);
    await onSave(next);
    setSaving(false);
    setDraft(null);
  }

  return (
    <label className="yonetim-sayi" data-uyari={warn}>
      <span>{label}</span>
      <input
        inputMode="decimal"
        value={draft ?? value}
        readOnly={saving}
        aria-invalid={bad}
        onFocus={(e) => e.currentTarget.select()}
        onChange={(e) => setDraft(e.target.value)}
        onBlur={() => void commit()}
        onKeyDown={(e) => {
          if (e.key === "Enter") e.currentTarget.blur();
          if (e.key === "Escape") setDraft(null);
        }}
      />
    </label>
  );
}

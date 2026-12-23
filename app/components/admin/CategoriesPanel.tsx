"use client";

import { useState } from "react";
import type { Category } from "@/app/lib/types";
import { adminRequest, jsonBody } from "./adminApi";

interface CategoriesPanelProps {
  categories: Category[];
  onChange: () => Promise<void>;
}

export default function CategoriesPanel({ categories, onChange }: CategoriesPanelProps) {
  const [newName, setNewName] = useState("");
  const [newDesc, setNewDesc] = useState("");
  const [editing, setEditing] = useState<{ id: string; name: string; description: string } | null>(null);
  const [message, setMessage] = useState<{ kind: "ok" | "error"; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  async function run(action: () => Promise<unknown>, success: string) {
    setBusy(true);
    setMessage(null);
    try {
      await action();
      await onChange();
      setMessage({ kind: "ok", text: success });
      return true;
    } catch (err) {
      setMessage({ kind: "error", text: (err as Error).message });
      return false;
    } finally {
      setBusy(false);
    }
  }

  async function add(e: React.FormEvent) {
    e.preventDefault();
    const ok = await run(
      () => adminRequest("/api/categories", jsonBody("POST", { name: newName.trim(), description: newDesc.trim() || null })),
      "Kategori eklendi.",
    );
    if (ok) {
      setNewName("");
      setNewDesc("");
    }
  }

  async function saveEdit(e: React.FormEvent) {
    e.preventDefault();
    if (!editing) return;
    const ok = await run(
      () =>
        adminRequest(
          `/api/categories/${editing.id}`,
          jsonBody("PATCH", { name: editing.name.trim(), description: editing.description.trim() || null }),
        ),
      "Kategori güncellendi.",
    );
    if (ok) setEditing(null);
  }

  async function remove(c: Category) {
    if (!window.confirm(`"${c.name}" kategorisi silinsin mi? İçindeki ürünler silinmez, kategorisiz kalır.`)) return;
    await run(() => adminRequest(`/api/categories/${c.id}`, { method: "DELETE" }), "Kategori silindi.");
  }

  return (
    <section className="space-y-4 max-w-3xl">
      <form onSubmit={add} className="yuzey p-5 grid gap-3 sm:grid-cols-[1fr_1fr_auto] items-end">
        <label className="block">
          <span className="etiket">Yeni kategori adı</span>
          <input required maxLength={100} value={newName} onChange={(e) => setNewName(e.target.value)} className="girdi" />
        </label>
        <label className="block">
          <span className="etiket">Açıklama (isteğe bağlı)</span>
          <input maxLength={2000} value={newDesc} onChange={(e) => setNewDesc(e.target.value)} className="girdi" />
        </label>
        <button type="submit" disabled={busy} className="dugme dugme-nar">
          Ekle
        </button>
      </form>

      {message && (
        <p
          role={message.kind === "error" ? "alert" : "status"}
          className={`rounded-yuzey px-4 py-3 font-medium ${message.kind === "error" ? "bg-nar text-[#fff5f1]" : "bg-koyu text-[#fff5f1]"}`}
        >
          {message.text}
        </p>
      )}

      <ul className="yuzey divide-y divide-cizgi">
        {categories.map((c) =>
          editing?.id === c.id ? (
            <li key={c.id} className="p-4">
              <form onSubmit={saveEdit} className="grid gap-3 sm:grid-cols-[1fr_1fr_auto_auto] items-end">
                <input
                  required
                  maxLength={100}
                  value={editing.name}
                  onChange={(e) => setEditing({ ...editing, name: e.target.value })}
                  aria-label="Kategori adı"
                  className="girdi"
                />
                <input
                  maxLength={2000}
                  value={editing.description}
                  onChange={(e) => setEditing({ ...editing, description: e.target.value })}
                  aria-label="Açıklama"
                  className="girdi"
                />
                <button type="submit" disabled={busy} className="dugme dugme-nar">
                  Kaydet
                </button>
                <button type="button" onClick={() => setEditing(null)} className="dugme dugme-cizgi">
                  Vazgeç
                </button>
              </form>
            </li>
          ) : (
            <li key={c.id} className="p-4 flex items-center gap-4">
              <div className="flex-1">
                <p className="font-medium">{c.name}</p>
                {c.description && <p className="text-sm text-soluk">{c.description}</p>}
              </div>
              <button
                type="button"
                onClick={() => setEditing({ id: c.id, name: c.name, description: c.description ?? "" })}
                className="alt-cizgi min-h-10 font-semibold text-nar"
              >
                Düzenle
              </button>
              <button type="button" onClick={() => remove(c)} className="alt-cizgi min-h-10 text-soluk">
                Sil
              </button>
            </li>
          ),
        )}
        {categories.length === 0 && <li className="p-6 text-center text-soluk">Henüz kategori yok.</li>}
      </ul>
    </section>
  );
}

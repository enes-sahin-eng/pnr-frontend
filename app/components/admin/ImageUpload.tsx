"use client";

import { useState } from "react";
import Image from "next/image";
import { authFetch } from "@/app/lib/authFetch";
import { productImage } from "@/app/lib/image";
import { segmentInBrowser } from "@/app/lib/browserSegmenter";
import {
  decodeMask,
  finalizeImage,
  prepareImage,
  type PreparedImage,
  trainingSample,
  type ProcessedImage,
  type SampleKind,
  type Segmenter,
} from "@/app/lib/processImage";
import CutoutReview from "./CutoutReview";

const ACCEPTED = ["image/png", "image/jpeg", "image/webp"];
// Telefon fotoğrafları büyük olabilir; tarayıcıda küçültüldüğü için giriş sınırı geniş.
const MAX_INPUT_BYTES = 30 * 1024 * 1024;

interface ImageUploadProps {
  value: string;
  onChange: (url: string) => void;
  /** Verilirse "Ürün fotoğrafından başla" düğmesi çıkar (ör. katalogdaki mevcut fotoğraf). */
  sourceImageUrl?: string | null;
  /** Yüklemeden önce fon temizleme sonucunu gösterir; delikler tek tıkla doldurulur (atölye). */
  review?: boolean;
  /** Onaylanan kesim sinir ağı için eğitim örneği olarak saklanırken kullanılan tür. */
  sampleKind?: SampleKind;
}

/**
 * Sinir ağı maskesi. Önce tarayıcıda (canlıda tek yol: Render'ın ücretsiz
 * planı ağı çalıştıramaz). Tarayıcı modeli yoksa/çalışmazsa yerel geliştirme
 * için vision-service denenir (backend üzerinden); o da yoksa hata fırlar ve
 * prepareImage klasik yönteme düşer.
 */
const segment: Segmenter = async (image, encoded) => {
  let browserError = "";
  try {
    const r = await segmentInBrowser(image);
    return { mask: r.mask, label: `tarayıcı, ${r.backend === "webgpu" ? "ekran kartı" : "işlemci"}, ${(r.ms / 1000).toFixed(1)} sn` };
  } catch (err) {
    browserError = (err as Error).message;
  }
  const res = await authFetch("/api/vision/segment", {
    method: "POST",
    headers: { "Content-Type": encoded.type },
    body: encoded,
  }).catch(() => null);
  if (!res?.ok) throw new Error(browserError || "sinir ağı çalışmadı");
  return { mask: await decodeMask(await res.blob(), image.width, image.height), label: "servis" };
};

/**
 * Onaylanan kesimi eğitim verisine ekler. Yüklemeyi bekletmez; başarısız olursa
 * yalnızca not düşer (görsel zaten yüklendi).
 */
async function saveSample(prepared: PreparedImage, filled: Set<number>, kind: SampleKind): Promise<boolean> {
  try {
    const form = await trainingSample(prepared, filled, kind);
    if (!form) return false;
    const res = await authFetch("/api/vision/samples", { method: "POST", body: form });
    return res.ok;
  } catch {
    return false;
  }
}

/**
 * Görseli tarayıcıda hazırlar (küçültme, isteğe bağlı fon temizleme) ve
 * backend'e yükler. Fon önce sinir ağıyla, servis yoksa klasik yöntemle
 * temizlenir. `review` açıksa sonuç yüklenmeden önce gösterilir.
 */
export default function ImageUpload({ value, onChange, sourceImageUrl, review, sampleKind = "product" }: ImageUploadProps) {
  const [removeBackground, setRemoveBackground] = useState(true);
  const [status, setStatus] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [pending, setPending] = useState<PreparedImage | null>(null);

  /**
   * Mevcut ürün fotoğrafını Next görsel optimizasyonu üzerinden (aynı köken)
   * indirip aynı işleme hattından geçirir: küçültme, fon temizleme, yükleme.
   */
  async function startFromSource() {
    if (!sourceImageUrl) return;
    setError(null);
    setStatus("Ürün fotoğrafı indiriliyor...");
    try {
      const url = sourceImageUrl.startsWith("/")
        ? sourceImageUrl
        : `/_next/image?url=${encodeURIComponent(sourceImageUrl)}&w=1920&q=95`;
      const res = await fetch(url);
      if (!res.ok) throw new Error(`Fotoğraf indirilemedi (${res.status}).`);
      const blob = await res.blob();
      await handleFile(new File([blob], "urun", { type: blob.type }));
    } catch (err) {
      setError((err as Error).message || "Fotoğraf indirilemedi.");
      setStatus(null);
    }
  }

  async function handleFile(file: File | undefined) {
    if (!file) return;
    setError(null);
    setStatus(null);
    if (!ACCEPTED.includes(file.type)) {
      setError("Yalnızca PNG, JPEG veya WEBP yükleyebilirsiniz.");
      return;
    }
    if (file.size > MAX_INPUT_BYTES) {
      setError("Dosya çok büyük (en fazla 30 MB).");
      return;
    }

    setBusy(true);
    setPending(null);
    try {
      setStatus(removeBackground ? "Arka plan temizleniyor (sinir ağı, birkaç saniye)..." : "Görsel hazırlanıyor...");
      const prepared = await prepareImage(file, { removeBackground, segment });
      if (review && prepared.method !== "none") {
        setPending(prepared);
        setStatus(null);
        return;
      }
      await upload(await finalizeImage(prepared), prepared);
    } catch (err) {
      setError((err as Error).message || "Görsel işlenemedi.");
      setStatus(null);
    } finally {
      setBusy(false);
    }
  }

  async function confirmReview(filled: Set<number>) {
    if (!pending) return;
    setBusy(true);
    setError(null);
    try {
      const uploaded = await upload(await finalizeImage(pending, filled), pending);
      setPending(null);
      if (uploaded && pending.method === "network") {
        const saved = await saveSample(pending, filled, sampleKind);
        setStatus((s) => s && `${s} ${saved ? "Eğitim verisine eklendi." : "Eğitim verisine eklenemedi."}`);
      }
    } catch (err) {
      setError((err as Error).message || "Görsel işlenemedi.");
    } finally {
      setBusy(false);
    }
  }

  async function upload(processed: ProcessedImage, prepared: PreparedImage): Promise<boolean> {
    setStatus("Yükleniyor...");
    const res = await authFetch("/api/uploads/image", {
      method: "POST",
      headers: { "Content-Type": processed.blob.type },
      body: processed.blob,
    });
    const data = await res.json().catch(() => null);
    if (!res.ok || typeof data?.url !== "string") {
      setError(data?.msg || "Görsel yüklenemedi.");
      setStatus(null);
      return false;
    }
    onChange(data.url);
    const how = prepared.method === "network" ? `sinir ağı (${prepared.networkLabel ?? "?"})` : prepared.method === "classic" ? "klasik yöntem" : null;
    if (prepared.method !== "none" && processed.removedRatio < 0.05) {
      setStatus("Yüklendi, ancak fon neredeyse hiç temizlenmedi; sonucu kontrol edin.");
    } else {
      setStatus(
        `Yüklendi (${processed.width}×${processed.height}${how ? `, fon: ${how}` : ""}).${prepared.note ? ` ${prepared.note}` : ""}`,
      );
    }
    return true;
  }

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center gap-4">
        {/* Dama deseni: şeffaf alanlar görünsün diye. */}
        <div className="relative w-24 h-24 rounded-lg border border-gray-200 bg-[repeating-conic-gradient(#e5e7eb_0%_25%,#fff_0%_50%)] bg-[length:16px_16px] overflow-hidden flex-shrink-0">
          <Image
            src={productImage(value, "Görsel yok", 200)}
            alt="Ürün görseli önizleme"
            fill
            sizes="96px"
            className="object-contain p-1"
          />
        </div>
        <div className="space-y-2">
          <label className="inline-block cursor-pointer px-4 py-2 rounded-lg border border-[#d4af37] text-[#8e0606] font-semibold hover:bg-[#d4af37]/10">
            {busy ? "Lütfen bekleyin..." : "Görsel seç ve yükle"}
            <input
              type="file"
              accept={ACCEPTED.join(",")}
              className="sr-only"
              disabled={busy}
              onChange={(e) => {
                void handleFile(e.target.files?.[0]);
                e.target.value = "";
              }}
            />
          </label>
          {sourceImageUrl && (
            <button
              type="button"
              disabled={busy}
              onClick={() => void startFromSource()}
              className="block text-sm text-[#8e0606] font-semibold hover:underline disabled:opacity-50"
            >
              Ürün fotoğrafından başla
            </button>
          )}
          <label className="flex items-center gap-2 text-sm text-gray-700">
            <input
              type="checkbox"
              checked={removeBackground}
              onChange={(e) => setRemoveBackground(e.target.checked)}
              disabled={busy}
            />
            Arka planı kaldır (şeffaf PNG yap)
          </label>
        </div>
      </div>
      <input
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder="ya da görsel adresi (https://... veya /uploads/...)"
        className="w-full px-3 py-2 text-sm bg-white border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#d4af37]"
      />
      <p className="text-xs text-gray-500">
        Fon sinir ağıyla otomatik temizlenir; zemin, gölge ya da flaş sorun olmaz. Atölyede
        çantanın üstüne oturabilmesi için arka plan şeffaf olmalı.
      </p>
      {pending && (
        <CutoutReview
          prepared={pending}
          busy={busy}
          onConfirm={(filled) => void confirmReview(filled)}
          onCancel={() => {
            setPending(null);
            setStatus(null);
          }}
        />
      )}
      {status && <p role="status" className="text-sm text-green-700">{status}</p>}
      {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
    </div>
  );
}

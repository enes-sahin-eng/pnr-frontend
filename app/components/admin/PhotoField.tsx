"use client";

import { useRef, useState } from "react";
import Image from "next/image";
import { authFetch } from "@/app/lib/authFetch";
import { segmentInBrowser } from "@/app/lib/browserSegmenter";
import { productImage } from "@/app/lib/image";
import { finalizeImage, prepareImage } from "@/app/lib/processImage";

const ACCEPTED = ["image/png", "image/jpeg", "image/webp"];
const MAX_INPUT_BYTES = 30 * 1024 * 1024;

const encode = (canvas: HTMLCanvasElement) =>
  new Promise<Blob>((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("Fotoğraf hazırlanamadı."))), "image/jpeg", 0.9),
  );

/** Fotoğrafı olduğu gibi (en fazla 1600 px) ya da ürünü kesip beyaz karenin ortasında hazırlar. */
async function preparePhoto(file: File, whiteBackground: boolean): Promise<Blob> {
  const prepared = await prepareImage(file, {
    removeBackground: whiteBackground,
    segment: async (image) => ({ mask: (await segmentInBrowser(image)).mask, label: "" }),
  });
  const done = await finalizeImage(prepared);
  const bitmap = await createImageBitmap(done.blob);
  const side = Math.round(Math.max(done.width, done.height) * 1.16);
  const canvas = document.createElement("canvas");
  canvas.width = whiteBackground ? side : done.width;
  canvas.height = whiteBackground ? side : done.height;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#fff";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(bitmap, (canvas.width - done.width) / 2, (canvas.height - done.height) / 2);
  bitmap.close();
  return encode(canvas);
}

async function uploadPhoto(blob: Blob): Promise<string> {
  const res = await authFetch("/api/uploads/image", {
    method: "POST",
    headers: { "Content-Type": blob.type },
    body: blob,
  }).catch(() => null);
  const data = await res?.json().catch(() => null);
  if (!res?.ok || typeof data?.url !== "string") throw new Error(data?.msg || "Fotoğraf yüklenemedi, tekrar deneyin.");
  return data.url;
}

interface PhotoFieldProps {
  value: string;
  onChange: (url: string) => void;
  busy: boolean;
  onBusy: (busy: boolean) => void;
}

/** Ürün fotoğrafı: tıklayarak, sürükleyerek ya da telefonda çekerek eklenir. */
export default function PhotoField({ value, onChange, busy, onBusy }: PhotoFieldProps) {
  const [file, setFile] = useState<File | null>(null);
  const [white, setWhite] = useState(false);
  const [over, setOver] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const input = useRef<HTMLInputElement>(null);

  async function take(next: File | undefined, whiteBackground: boolean) {
    if (!next || busy) return;
    setError(null);
    if (!ACCEPTED.includes(next.type)) return setError("Bu dosya açılamıyor. JPG, PNG ya da WEBP fotoğraf seçin.");
    if (next.size > MAX_INPUT_BYTES) return setError("Fotoğraf çok büyük (en fazla 30 MB).");
    onBusy(true);
    try {
      onChange(await uploadPhoto(await preparePhoto(next, whiteBackground)));
      setFile(next);
      setWhite(whiteBackground);
    } catch (err) {
      setError((err as Error).message || "Fotoğraf hazırlanamadı.");
    } finally {
      onBusy(false);
    }
  }

  return (
    <div>
      <button
        type="button"
        className="foto-alani"
        data-over={over}
        aria-busy={busy}
        aria-label={value ? "Fotoğrafı değiştir" : "Fotoğraf ekle"}
        onClick={() => !busy && input.current?.click()}
        onDragOver={(e) => {
          e.preventDefault();
          setOver(true);
        }}
        onDragLeave={() => setOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setOver(false);
          void take(e.dataTransfer.files[0], white);
        }}
      >
        {value && (
          <Image src={productImage(value, "Fotoğraf", 600)} alt="" fill sizes="380px" className="object-contain" />
        )}
        {!value && !busy && (
          <span className="px-6 text-center">
            <strong className="block text-lg">Fotoğraf ekle</strong>
            <span className="text-soluk">Tıklayıp seçin ya da buraya sürükleyin</span>
          </span>
        )}
        {busy && <span className="foto-bekle">Fotoğraf hazırlanıyor…</span>}
      </button>
      <input
        ref={input}
        type="file"
        accept={ACCEPTED.join(",")}
        className="hidden"
        disabled={busy}
        onChange={(e) => {
          void take(e.target.files?.[0], white);
          e.target.value = "";
        }}
      />
      {value && (
        <div className="mt-3 flex flex-wrap gap-x-5 gap-y-2 text-sm font-medium">
          <button type="button" className="alt-cizgi" disabled={busy} onClick={() => input.current?.click()}>
            Değiştir
          </button>
          {file && (
            <button type="button" className="alt-cizgi" disabled={busy} onClick={() => void take(file, !white)}>
              {white ? "Kendi arka planına dön" : "Arka planı beyaz yap"}
            </button>
          )}
          <button
            type="button"
            className="alt-cizgi"
            disabled={busy}
            onClick={() => {
              onChange("");
              setFile(null);
              setWhite(false);
            }}
          >
            Kaldır
          </button>
        </div>
      )}
      {error && <p role="alert" className="mt-2 text-sm font-medium text-nar">{error}</p>}
    </div>
  );
}

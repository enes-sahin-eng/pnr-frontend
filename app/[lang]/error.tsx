"use client";

import Link from "next/link";
import { useEffect } from "react";

/**
 * [lang] segmentinin altındaki sayfa hatalarını yakalar. Burada olması
 * önemli: app/ kökündeki bir error.tsx, globals.css'i içe aktaran
 * [lang]/layout.tsx'in dışında kaldığı için stilsiz render ediliyordu.
 */
export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <main className="sayfa grid content-center min-h-[70svh]">
      <h1 className="sayfa-baslik max-w-[16ch]">Sayfa açılamadı.</h1>
      <p className="mt-5 max-w-[52ch] text-lg">
        Sunucu kısa süreliğine yanıt vermiyor olabilir. Tekrar denemek çoğu zaman yeterli olur.
      </p>
      <p className="mt-8 flex flex-wrap gap-3">
        <button type="button" className="dugme dugme-nar" onClick={() => reset()}>Tekrar dene</button>
        <Link href="/tr" className="dugme dugme-cizgi text-nar">Ana sayfa</Link>
      </p>
      {error.digest && <p className="mt-8 text-sm text-soluk">Hata kodu: {error.digest}</p>}
    </main>
  );
}

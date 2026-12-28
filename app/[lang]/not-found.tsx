import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "Sayfa bulunamadı" };

export default function NotFound() {
  return (
    <main className="sayfa grid content-center min-h-[70svh]">
      <h1 className="sayfa-baslik max-w-[14ch]">Bu ilmek kaçmış.</h1>
      <p className="mt-5 max-w-[46ch] text-lg">
        Aradığın sayfa yok. Ürün kaldırılmış ya da adres değişmiş olabilir.
      </p>
      <p className="mt-8 flex flex-wrap gap-3">
        <Link href="/tr/products" className="dugme dugme-nar">Ürünlere bak</Link>
        <Link href="/tr" className="dugme dugme-cizgi text-nar">Ana sayfa</Link>
      </p>
    </main>
  );
}

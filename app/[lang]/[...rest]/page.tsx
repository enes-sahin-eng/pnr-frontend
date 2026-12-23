import { notFound } from "next/navigation";

/** Hiçbir sayfayla eşleşmeyen adresler sitenin kendi 404 sayfasına düşer. */
export default function Unmatched() {
  notFound();
}

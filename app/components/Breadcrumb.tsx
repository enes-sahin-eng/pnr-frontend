import Link from "next/link";
import { breadcrumbJsonLd } from "../lib/seo";
import JsonLd from "./JsonLd";

/** Üst sayfalara dönüş yolu; son öğe bulunulan sayfadır. */
export default function Breadcrumb({ lang, items, here }: { lang: string; items: [href: string, label: string][]; here: string }) {
  return (
    <nav aria-label={lang === "tr" ? "Sayfa yolu" : "Breadcrumb"} className="mb-8 text-[0.95rem] text-soluk">
      <ol className="flex flex-wrap items-center gap-x-2 gap-y-1">
        {items.map(([href, label]) => (
          <li key={href} className="flex items-center gap-2">
            <Link href={href} className="alt-cizgi hover:text-nar">{label}</Link>
            <span aria-hidden>/</span>
          </li>
        ))}
        <li aria-current="page" className="text-koyu">{here}</li>
      </ol>
      <JsonLd data={breadcrumbJsonLd(items, here)} />
    </nav>
  );
}

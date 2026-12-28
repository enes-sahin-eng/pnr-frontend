import Link from "next/link";
import type { ReactNode } from "react";
import { DESIGNS, type Block } from "../lib/blog";
import BlogDrawing from "./BlogDrawing";

/** Metindeki [yazı](/yol) bağlantıya, **yazı** kalın yazıya döner. */
function rich(text: string, lang: string): ReactNode[] {
  return text.split(/(\[[^\]]+\]\([^)]+\)|\*\*[^*]+\*\*)/).map((part, i) => {
    const link = part.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
    if (link) {
      const [, label, href] = link;
      return href.startsWith("/") ? (
        <Link key={i} href={`/${lang}${href}`} className="alt-cizgi text-nar">{label}</Link>
      ) : (
        <a key={i} href={href} target="_blank" rel="noopener" className="alt-cizgi text-nar">{label}</a>
      );
    }
    return part.startsWith("**") ? <strong key={i} className="font-semibold">{part.slice(2, -2)}</strong> : part;
  });
}

export default function BlogBody({ lang, blocks }: { lang: string; blocks: Block[] }) {
  const tr = lang === "tr";
  return blocks.map((b, i) => {
    if ("h" in b) return <h2 key={i} className="ara-baslik !text-4xl text-nar">{b.h}</h2>;
    if ("p" in b) return <p key={i}>{rich(b.p, lang)}</p>;
    if ("ul" in b) return <ul key={i}>{b.ul.map((t) => <li key={t}>{rich(t, lang)}</li>)}</ul>;
    if ("ol" in b) return <ol key={i}>{b.ol.map((t) => <li key={t}>{rich(t, lang)}</li>)}</ol>;
    if ("drawing" in b) return <BlogDrawing key={i} id={b.drawing} alt={b.alt} legend={b.legend} />;
    if ("table" in b)
      return (
        <div key={i} className="yazi-tablo" tabIndex={0} role="region" aria-label={b.table.head.join(", ")}>
          <table>
            <thead><tr>{b.table.head.map((h) => <th key={h} scope="col">{h}</th>)}</tr></thead>
            <tbody>
              {b.table.rows.map(([first, ...rest]) => (
                <tr key={first}>
                  <th scope="row">{rich(first, lang)}</th>
                  {rest.map((c, j) => <td key={j}>{rich(c, lang)}</td>)}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
    return (
      <ul key={i} className="yazi-resimler">
        {b.figures.map((f) => (
          <li key={f.id}>
            <Link href={`/${lang}/customizer?${DESIGNS[f.id]}`} rel="nofollow">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={`/home/blog/${f.id}.webp`} width={640} height={/^[it]-/.test(f.id) ? 480 : 640} alt={`${f.name}: ${f.note}`} loading="lazy" decoding="async" />
              <span className="yazi-ad">{f.name}</span>
              <span className="yazi-not">{f.note}</span>
              <span className="alt-cizgi">{tr ? "Atölyede aç" : "Open in the workshop"}</span>
            </Link>
          </li>
        ))}
      </ul>
    );
  });
}

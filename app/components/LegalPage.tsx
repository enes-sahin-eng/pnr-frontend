import type { LegalSection } from "../lib/legal";
import { BUSINESS } from "../lib/legal";

interface LegalPageProps {
  lang: string;
  title: string;
  sections: LegalSection[];
}

export default function LegalPage({ lang, title, sections }: LegalPageProps) {
  return (
    <main className="sayfa">
      <article className="max-w-[72ch]">
        <h1 className="sayfa-baslik mb-4">{title}</h1>
        <p className="text-soluk mb-12">
          {lang === "tr" ? "Son güncelleme: " : "Last updated: "}
          {BUSINESS.lastUpdated}
          {lang !== "tr" && " This document is available in Turkish only."}
        </p>

        {sections.map((section) => (
          <section key={section.title} className="mb-10">
            <h2 className="ara-baslik mb-3">{section.title}</h2>
            {section.paragraphs?.map((p) => (
              <p key={p} className="leading-relaxed mb-3">
                {p}
              </p>
            ))}
            {section.items && (
              <ul className="list-disc pl-6 space-y-2 leading-relaxed">
                {section.items.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            )}
          </section>
        ))}
      </article>
    </main>
  );
}

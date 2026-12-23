"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";

export interface PartKind {
  kind: string;
  label: string;
  count: number;
  image: string;
}

/** Parça türleri: iri yazı listesi; üstüne gelinen (dokunmatikte ekranın ortasındaki) türün fotoğrafı yanda açılır. */
export default function PartsIndex({ lang, kinds }: { lang: string; kinds: PartKind[] }) {
  const [[on, prev], setShown] = useState([0, 0]);
  const setOn = (i: number) => setShown((s) => (s[0] === i ? s : [i, s[0]]));
  const list = useRef<HTMLUListElement>(null);

  useEffect(() => {
    if (!list.current || matchMedia("(hover: hover) and (min-width: 861px)").matches) return;
    const rows = [...list.current.children];
    const seen = new IntersectionObserver(
      (es) => {
        const hit = es.find((e) => e.isIntersecting);
        if (!hit) return;
        const i = rows.indexOf(hit.target);
        setShown((s) => (s[0] === i ? s : [i, s[0]]));
      },
      { rootMargin: "-49% 0px -50%" },
    );
    rows.forEach((r) => seen.observe(r));
    return () => seen.disconnect();
  }, []);

  return (
    <div className="parca">
      <ul ref={list} className="parca-liste">
        {kinds.map((k, i) => (
          <li key={k.kind}>
            <Link
              href={`/${lang}/customizer?tur=${k.kind}`}
              className="parca-satir"
              data-on={i === on}
              onMouseEnter={() => setOn(i)}
              onFocus={() => setOn(i)}
            >
              <span className="parca-ad">{k.label}</span>
              <span className="parca-sayi">{k.count}</span>
            </Link>
          </li>
        ))}
      </ul>
      <div className="parca-sahne" aria-hidden>
        {kinds.map((k, i) => (
          <Image key={k.kind} src={k.image} alt="" fill sizes="(max-width: 860px) 46vw, 460px" data-sira={i === on ? "on" : i === prev ? "once" : undefined} />
        ))}
      </div>
    </div>
  );
}

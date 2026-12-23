"use client";

import { useEffect, useState } from "react";
import type { Lang } from "./types";

type Translate = (s: string) => string;
const same: Translate = (s) => s;

/** Ürün ve renk adlarını sayfa diline çevirir. İngilizce sözlük yalnız gerekince iner; o ana kadar null. */
export function useNames(lang: Lang): Translate | null {
  const [english, setEnglish] = useState<Translate | null>(null);
  useEffect(() => {
    if (lang !== "en") return;
    let cancelled = false;
    import("./names")
      .then((m) => !cancelled && setEnglish(() => m.toEnglish))
      .catch(() => !cancelled && setEnglish(() => same));
    return () => {
      cancelled = true;
    };
  }, [lang]);
  return lang === "en" ? english : same;
}

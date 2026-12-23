import names from "../dictionaries/names.en.json";
import type { Lang } from "./types";

/*
 * Mağazadan Türkçe gelen adların (ürün, kategori, malzeme, renk, not) İngilizcesi.
 * Sözlükte olmayan ad olduğu gibi kalır; yeni ürün eklenince
 * app/dictionaries/names.en.json'a satır eklenir (anahtar küçük harfle).
 */
const EN = names as Record<string, string>;

export const toEnglish = (s: string) => EN[s.trim().replace(/\s+/g, " ").toLocaleLowerCase("tr")] ?? s;

/** Atölye parçalarının açıklaması kalıptır: "Malzeme: … . <not> Renkler: …, … . Tasarım Atölyesi'nde …" */
function descriptionInEnglish(text: string) {
  const m = text
    .replace(/\s+/g, " ")
    .trim()
    .match(/^Malzeme: ([^.]+)\. ?(.*?) ?(?:Renkler: ([^.]+)\. ?)?(Tasarım Atölyesi'nde çanta üzerinde deneyebilirsiniz\.)?$/);
  if (!m) return text;
  const [, material, note, colors, workshop] = m;
  return [
    `Material: ${toEnglish(material)}.`,
    note && toEnglish(note),
    colors && `Colours: ${colors.split(",").map(toEnglish).join(", ")}.`,
    workshop && "You can try it on a bag in the Design Workshop.",
  ]
    .filter(Boolean)
    .join(" ");
}

export function inLang<T extends { name: string; description?: string | null }>(item: T, lang: Lang): T {
  if (lang !== "en") return item;
  return { ...item, name: toEnglish(item.name), ...(item.description && { description: descriptionInEnglish(item.description) }) };
}

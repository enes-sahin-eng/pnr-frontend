import { readFile } from "node:fs/promises";
import path from "node:path";
import { cache } from "react";

interface Catalogue {
  bags: { id: string; name: string; widthCm: number; yarns: string[]; fabrics?: string[] }[];
  accessories: { kind: string }[];
}

/** Atölye kataloğundan (public/workshop-manifest.json) ana sayfada yazılan gerçek sayılar. */
export const workshopStats = cache(async () => {
  const m = JSON.parse(await readFile(path.join(process.cwd(), "public", "workshop-manifest.json"), "utf8")) as Catalogue;
  const kinds: Record<string, number> = {};
  for (const a of m.accessories) kinds[a.kind] = (kinds[a.kind] ?? 0) + 1;
  const yarns = new Set(m.bags.flatMap((b) => b.yarns)).size;
  const fabrics = new Set(m.bags.flatMap((b) => b.fabrics ?? [])).size;
  return {
    bags: m.bags.map(({ id, name, widthCm }) => ({ id, name, widthCm })),
    kinds,
    yarns,
    materials: yarns + fabrics,
    parts: m.accessories.length,
  };
});

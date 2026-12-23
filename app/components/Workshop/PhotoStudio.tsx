"use client";

import { formatPrice } from "../../lib/price";
import { useEffect, useMemo, useRef, useState, type SyntheticEvent } from "react";
import Loupe from "./Loupe";
import type { Lang, Product } from "@/app/lib/types";
import { useNames } from "@/app/lib/useNames";
import type { YarnType } from "@/app/workshop/engine/types";
import { useStore } from "@/store/useStore";
import { fetchPublishedYarns } from "@/app/workshop/api";
import {
  ACC_KINDS,
  accThumb,
  backupOf,
  bagThumb,
  DEFAULT_COLORS,
  defaultAccColor,
  FABRICS,
  fetchManifest,
  fits,
  preload,
  renderScene,
  sceneAssets,
  YARN_TYPES,
  type AccColor,
  type AccessoryLayer,
  type AccKind,
  type BagPhoto,
  type FabricType,
  type Manifest,
  type YarnColor,
} from "@/app/workshop/photoStudio";

/*
 * Müşterinin tasarım atölyesi: çanta, aksesuarlar (kategoriye göre, her
 * türden bir tane), malzeme (ip, deri, kumaş…) ve rengi seçilir; önizleme gerçek fotoğraflardan
 * tarayıcıda birleştirilir. Katalog public/workshop/manifest.json'dan gelir.
 */

const OUR_BRAND = "pnrcantaksesuar";
const ALL = "Hepsi";
/** Küçük resim dış depodan gelmezse sitedeki yedeğine geçer (bir kez). */
const toBackup = (e: SyntheticEvent<HTMLImageElement>) => {
  const img = e.currentTarget;
  const local = backupOf(img.getAttribute("src") ?? "");
  if (local) img.src = local;
};
/** Aynı anda takılmayan çiftler: çanta ya elde (kulp) ya omuzda (askı) taşınır. */
const EXCLUSIVE: Partial<Record<AccKind, AccKind[]>> = {
  HANDLE: ["STRAP", "FRAME"],
  STRAP: ["HANDLE"],
  FRAME: ["HANDLE"],
  FLAP: ["LOCK"],
  LOCK: ["FLAP"],
};

/** Boyanmamış (asıl) rengin düğmede gösterilen tonu. */
/** "Örgü Tote" deri seçiliyken yalnız "Tote" olur. */
const bagName = (b: BagPhoto, fabric: FabricType | null) => (fabric ? b.name.replace(/^Örgü /, "") : b.name);
const NATURAL: Record<string, string> = { kot: "#5b7793", hasir: "#d8bd86", seffaf: "#eef3f5" };


const same = (s: string) => s;
const norm = (s: string) => s.toLocaleLowerCase("tr");

export default function PhotoStudio({ lang }: { lang: Lang }) {
  const names = useNames(lang);
  /** Ad (çanta, parça, renk, not) sayfa dilinde. */
  const n = names ?? same;
  const t = (tr: string, en: string) => (lang === "en" ? en : tr);
  const [manifest, setManifest] = useState<Manifest | null>(null);
  const [bagId, setBagId] = useState("tote");
  const [chosen, setChosen] = useState<Partial<Record<AccKind, string>>>({});
  const [tab, setTab] = useState<AccKind>("HANDLE");
  const [material, setMaterial] = useState(ALL);
  const [query, setQuery] = useState("");
  const [yarn, setYarn] = useState<YarnType>("kagit_ip");
  /** Örgü dışı malzeme; null: örgü (ip). */
  const [fabric, setFabric] = useState<FabricType | null>(null);
  const [palette, setPalette] = useState<Partial<Record<YarnType, YarnColor[]>>>({});
  const [color, setColor] = useState<YarnColor>(DEFAULT_COLORS[0]);
  /** Aksesuar renkleri: aksesuar id → seçilen rengin adı. */
  const [accColor, setAccColor] = useState<Record<string, string>>({});
  const [products, setProducts] = useState<Map<string, Product>>(new Map());
  const [painted, setPainted] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [added, setAdded] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const addToCart = useStore((s) => s.addToCart);
  const setDesign = useStore((s) => s.setDesign);

  const bags = useMemo(() => manifest?.bags ?? [], [manifest]);
  const accessories = useMemo(() => manifest?.accessories ?? [], [manifest]);
  const bag = bags.find((b) => b.id === bagId) ?? bags[0];
  // Seçili ip bu çantada yoksa çantanın ilk ipi gösterilir.
  const activeYarn: YarnType = bag && !bag.yarns.includes(yarn) ? bag.yarns[0] : yarn;
  const surface = fabric ?? activeYarn;
  const fabricInfo = FABRICS.find((f) => f.id === fabric);
  const surfaceLabel = fabricInfo?.label ?? YARN_TYPES.find((y) => y.id === activeYarn)?.label ?? activeYarn;
  // "Kot Mavi kot", "Şeffaf Şeffaf" gibi tekrar yazılmasın.
  const bagsShown = fabric ? bags.filter((b) => b.fabrics?.includes(fabric)) : bags;
  const fabrics = FABRICS.filter((f) => bags.some((b) => b.fabrics?.includes(f.id)));
  const selected = useMemo(
    () =>
      bag
        ? ACC_KINDS.map(({ kind }) => accessories.find((a) => a.kind === kind && a.id === chosen[kind])).filter(
            (a): a is AccessoryLayer => !!a && fits(a, bag, fabric),
          )
        : [],
    [accessories, chosen, bag, fabric],
  );
  const colors = fabricInfo?.colors ?? palette[activeYarn] ?? DEFAULT_COLORS;
  // Linkle gelen renk yalnız koduyla bilinir, adı paletten bulunur.
  const colorName = colors.find((c) => c.hex === color.hex)?.name ?? color.name;
  const surfaceTone = colorName.toLocaleLowerCase("tr").includes(surfaceLabel.toLocaleLowerCase("tr"))
    ? colorName
    : `${surfaceLabel} ${colorName}`;
  const surfaceToneHere =
    lang === "en" ? (surfaceTone === colorName ? n(colorName) : `${n(colorName)} ${n(surfaceLabel).toLowerCase()}`) : surfaceTone;
  const colorOf = (a: AccessoryLayer): AccColor | undefined =>
    a.colors?.find((c) => c.name === accColor[a.id]) ?? defaultAccColor(a);
  const accHex = useMemo(() => {
    const out: Record<string, string> = {};
    for (const a of selected) {
      const c = a.colors?.find((x) => x.name === accColor[a.id]) ?? defaultAccColor(a);
      if (c) out[a.id] = c.hex;
    }
    return out;
  }, [selected, accColor]);
  /** Parça adı ve rengi; sepete ve mağazaya giden yazı Türkçe, ekrandaki sayfa dilinde. */
  const nameOf = (a: AccessoryLayer, tr = n) => {
    const c = colorOf(a);
    return c ? `${tr(a.name)} (${tr(c.name)})` : tr(a.name);
  };
  const sceneKey = bag
    ? `${bag.id}|${surface}|${selected.map((a) => `${a.id}:${accHex[a.id] ?? ""}`).join(",")}|${color.hex}`
    : "";

  useEffect(() => {
    let cancelled = false;
    fetchManifest()
      .then((m) => {
        if (cancelled) return;
        setManifest(m);
        // İlk açılışta kulp kategorisinin ilk ürünü takılı gelsin.
        const first = m.accessories.find((a) => a.kind === "HANDLE");
        if (first) setChosen({ HANDLE: first.id });
        // Ana sayfadan seçimle gelindiyse (?canta=kova, ?tur=BASE) oradan başlanır.
        const ask = new URLSearchParams(window.location.search);
        const wanted = m.bags.find((b) => b.id === ask.get("canta"));
        const kind = ACC_KINDS.find((k) => k.kind === ask.get("tur"))?.kind;
        const start = wanted ?? m.bags.find((b) => b.id === "tote") ?? m.bags[0];
        const has = (b: BagPhoto) => m.accessories.some((a) => a.kind === kind && fits(a, b, null));
        if (kind) setTab(kind);
        setBagId((!kind || has(start) ? start : (m.bags.find(has) ?? start)).id);
        // Gönderilen tasarım linki (?canta=…&yuzey=…&renk=…&parca=id.renk,id): çanta aynen kurulur.
        const surfaceAsk = ask.get("yuzey");
        if (wanted && surfaceAsk) {
          const f = FABRICS.find((x) => x.id === surfaceAsk && wanted.fabrics?.includes(x.id));
          const y = wanted.yarns.find((x) => x === surfaceAsk);
          if (f) setFabric(f.id);
          else if (y) setYarn(y);
          const hex = /^[0-9a-f]{6}$/i.test(ask.get("renk") ?? "") ? `#${ask.get("renk")!.toLowerCase()}` : null;
          const list = f?.colors ?? DEFAULT_COLORS;
          setColor(list.find((c) => c.hex === hex) ?? (hex ? { name: hex, hex } : list[0]));
          const worn: Partial<Record<AccKind, string>> = {};
          const tones: Record<string, string> = {};
          for (const piece of (ask.get("parca") ?? "").split(",")) {
            const [id, tone] = piece.split(".");
            const a = m.accessories.find((x) => x.id === id);
            if (!a) continue;
            worn[a.kind] = id;
            const c = a.colors?.find((x) => x.hex.slice(1).toLowerCase() === tone);
            if (c) tones[id] = c.name;
          }
          setChosen(worn);
          setAccColor(tones);
        }
        // Seçimler beklemesin: gövdeler ve katmanlar arka planda insin.
        for (const b of m.bags) preload([bagThumb(b), ...sceneAssets(b, "kagit_ip", [])]);
        preload(m.accessories.map(accThumb));
      })
      .catch((e: unknown) => !cancelled && setError(e instanceof Error ? e.message : "Atölye yüklenemedi."));
    fetch("/api/products?limit=1000", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : []))
      .catch(() => [])
      .then((p) => {
        if (cancelled) return;
        const list: Product[] = Array.isArray(p) ? p : (p?.products ?? p?.data ?? []);
        setProducts(new Map(list.map((x) => [x.id, x])));
      });
    // Yönetimde girilen ip renkleri (ip çeşidine göre) öne gelir.
    fetchPublishedYarns()
      .then((ys) => {
        if (cancelled) return;
        const out: Partial<Record<YarnType, YarnColor[]>> = {};
        for (const y of ys) {
          const list = (out[y.yarn] ??= [DEFAULT_COLORS[0]]);
          for (const s of y.swatches) {
            const hex = s.hex.toLowerCase();
            if (!list.some((c) => c.hex === hex)) list.push({ name: s.name || s.hex, hex });
          }
        }
        for (const t of Object.keys(out) as YarnType[]) {
          const seen = new Set(out[t]!.map((c) => c.hex));
          out[t]!.push(...DEFAULT_COLORS.slice(1).filter((c) => !seen.has(c.hex)));
        }
        setPalette(out);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!bag) return;
    let cancelled = false;
    const cv = document.createElement("canvas");
    renderScene(cv, { bag, yarn: surface, accessories: selected, hex: color.hex, accHex })
      .then(() => {
        const out = canvasRef.current;
        if (cancelled || !out) return;
        out.width = cv.width;
        out.height = cv.height;
        out.getContext("2d")!.drawImage(cv, 0, 0);
        setError(null);
        setPainted(sceneKey);
      })
      .catch((e: unknown) => {
        if (!cancelled) setError(e instanceof Error ? e.message : "Önizleme hazırlanamadı.");
      });
    return () => {
      cancelled = true;
    };
  }, [bag, surface, selected, color, accHex, sceneKey]);

  const busy = !error && painted !== sceneKey;
  const product = (id?: string) => (id ? products.get(id) : undefined);
  const ours = (a: AccessoryLayer) => {
    const p = product(a.productRef);
    return p && (p.marka ?? OUR_BRAND) === OUR_BRAND ? p : undefined;
  };
  // Ürün listesi geldiyse yalnız mağazada duran ürünün fiyatı gösterilir; kaldırılanın eski fiyatı kalmaz.
  const priceOf = (a: AccessoryLayer) => (products.size > 0 ? ours(a)?.price : a.price);
  const cartItems = selected.map(ours).filter((p): p is Product => !!p);
  const total = selected.reduce((s, a) => s + (priceOf(a) ?? 0), 0);
  const unpriced = selected.filter((a) => priceOf(a) == null);
  const storeOnly = selected.filter((a) => !ours(a) && a.storeUrl);

  const kinds = ACC_KINDS.filter(({ kind }) => bag && accessories.some((a) => a.kind === kind && fits(a, bag, fabric)));
  const activeTab = kinds.some((k) => k.kind === tab) ? tab : (kinds[0]?.kind ?? "HANDLE");
  const inTab = bag ? accessories.filter((a) => a.kind === activeTab && fits(a, bag, fabric)) : [];
  const materials = [ALL, ...new Set(inTab.map((a) => a.material))];
  const q = norm(query.trim());
  const shown = inTab.filter((a) => (material === ALL || a.material === material) && (!q || norm(a.name).includes(q) || n(a.name).toLowerCase().includes(query.trim().toLowerCase())));

  function toggle(a: AccessoryLayer) {
    setAdded(false);
    setChosen((c) => {
      if (c[a.kind] === a.id) return { ...c, [a.kind]: undefined };
      const next = { ...c, [a.kind]: a.id };
      // Kulp ile askı, kulp ile burs, kapak ile kilit aynı anda takılmaz: birini seçince öbürü çıkar.
      for (const rival of [...(EXCLUSIVE[a.kind] ?? []), ...(a.covers ?? [])]) next[rival] = undefined;
      // Kulplu/zincirli burs kulbun ve askının yerini tutar: onlardan biri seçilince burs çıkar.
      for (const k of Object.keys(next) as AccKind[]) {
        const other = accessories.find((x) => x.id === next[k]);
        if (k !== a.kind && other?.covers?.includes(a.kind)) next[k] = undefined;
      }
      return next;
    });
  }

  function chooseFabric(f: FabricType | null) {
    if (f === fabric) return;
    setFabric(f);
    // Çanta bu malzemede yoksa malzemenin ilk çantasına geçilir.
    if (f && !bag?.fabrics?.includes(f)) setBagId(bags.find((b) => b.fabrics?.includes(f))?.id ?? bagId);
    setColor(FABRICS.find((x) => x.id === f)?.colors[0] ?? DEFAULT_COLORS[0]);
    setAdded(false);
  }

  function addDesignToCart() {
    if (!bag) return;
    let thumb = "";
    const cv = canvasRef.current;
    if (cv && cv.width) {
      const s = document.createElement("canvas");
      s.width = 320;
      s.height = 320;
      s.getContext("2d")!.drawImage(cv, 0, 0, 320, 320);
      thumb = s.toDataURL("image/jpeg", 0.8);
    }
    const label = [bagName(bag, fabric), ...selected.map((a) => nameOf(a, same)), surfaceTone].join(" · ");
    // Mağaza bu sorguyla atölyeyi açınca aynı çantayı görür (WhatsApp mesajı ve sipariş kaydı).
    const query = [
      `canta=${bag.id}`,
      `yuzey=${surface}`,
      ...(color.hex ? [`renk=${color.hex.slice(1).toLowerCase()}`] : []),
      `parca=${selected.map((a) => (accHex[a.id] ? `${a.id}.${accHex[a.id].slice(1).toLowerCase()}` : a.id)).join(",")}`,
    ].join("&");
    const labelEn = lang === "en" ? [n(bagName(bag, fabric)), ...selected.map((a) => nameOf(a)), surfaceToneHere].join(" · ") : undefined;
    setDesign({ baseBag: { productId: query, name: label, nameEn: labelEn, imageUrl: thumb }, accessories: [], query });
    for (const p of cartItems)
      addToCart({ id: p.id, name: p.name, price: p.price, quantity: 1, imageUrl: p.imageUrl ?? undefined });
    setAdded(true);
  }

  const problem = error && t(error, "The workshop could not be loaded. Please refresh the page.");
  if (!manifest || !bag || !names) {
    return (
      <div className="yuzey grid min-h-[50svh] place-items-center text-soluk" role="status">
        {problem ?? t("Atölye hazırlanıyor…", "Preparing the workshop…")}
      </div>
    );
  }

  return (
    <div className="atolye">
      {/* Önizleme */}
      <section aria-label={t("Tasarım önizlemesi", "Design preview")} className="atolye-sahne">
        <div className="atolye-tuval">
          <canvas
            ref={canvasRef}
            role="img"
            aria-label={[n(bagName(bag, fabric)), ...selected.map((a) => nameOf(a)), n(color.name)].join(", ")}
            className={`w-full h-full transition-opacity duration-200 ${busy ? "opacity-60" : "opacity-100"}`}
          />
          {busy && <span className="absolute inset-x-0 bottom-3 text-center text-sm text-soluk">{t("Hazırlanıyor…", "Preparing…")}</span>}
          {!error && <Loupe source={canvasRef} lang={lang} />}
          {error && (
            <p role="alert" className="absolute inset-x-4 top-1/2 uyari text-center">
              {problem}
            </p>
          )}
        </div>
        <p className="atolye-ozet">
          <span className="font-semibold">{n(bagName(bag, fabric))}</span>
          {selected.map((a) => (
            <span key={a.id}>, {nameOf(a)}</span>
          ))}
          ,{" "}
          <span className="inline-flex items-center gap-1.5">
            <span
              aria-hidden
              className="inline-block w-3 h-3 rounded-full border border-black/15 align-middle"
              style={{ backgroundColor: color.hex ?? NATURAL[surface] ?? "#c9c9c7" }}
            />
            {surfaceToneHere}
          </span>
        </p>
        {selected.some((a) => a.note) && (
          <p className="atolye-ozet text-soluk max-lg:!hidden">{selected.map((a) => a.note && n(a.note)).filter(Boolean).join(" ")}</p>
        )}
      </section>

      {/* Seçenekler */}
      <aside aria-label={t("Tasarım seçenekleri", "Design options")} className="space-y-10">
        <div>
          <h2 className="ara-baslik mb-4 text-nar">{t("Çanta", "Bag")}</h2>
          {fabrics.length > 0 && (
            <div className="etiketler mb-4" role="group" aria-label={t("Çanta malzemesi", "Bag material")}>
              {[{ id: null, label: "Örgü" }, ...fabrics].map((f) => {
                const on = f.id === fabric;
                return (
                  <button
                    key={f.id ?? "orgu"}
                    type="button"
                    aria-pressed={on}
                    onClick={() => chooseFabric(f.id)}
                    className="secenek"
                  >
                    {n(f.label)}
                  </button>
                );
              })}
            </div>
          )}
          <div className="grid grid-cols-3 gap-2.5">
            {bagsShown.map((b) => (
              <button
                key={b.id}
                type="button"
                onClick={() => {
                  setBagId(b.id);
                  setAdded(false);
                }}
                aria-pressed={b.id === bag.id}
                className="kart"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={bagThumb(b, fabric)} onError={toBackup} alt="" className="w-full aspect-square object-contain rounded-md" />
                <span className="kart-ad">{n(bagName(b, fabric))}</span>
                <span className="block text-[0.8rem] leading-tight text-soluk">{n(b.hint)}</span>
              </button>
            ))}
          </div>
        </div>

        <div>
          <h2 className="ara-baslik mb-4 text-nar">{t("Aksesuar", "Accessories")}</h2>
          <div role="tablist" aria-label={t("Aksesuar kategorisi", "Accessory category")} className="etiketler mb-4">
            {kinds.map(({ kind, label }) => {
              const on = kind === activeTab;
              const count = accessories.filter((a) => a.kind === kind && fits(a, bag, fabric)).length;
              return (
                <button
                  key={kind}
                  type="button"
                  role="tab"
                  aria-selected={on}
                  onClick={() => {
                    setTab(kind);
                    setMaterial(ALL);
                    setQuery("");
                  }}
                  className="secenek"
                >
                  {n(label)}
                  {chosen[kind] && selected.some((a) => a.kind === kind) && (
                    <>
                      <span aria-hidden className="size-1.5 rounded-full bg-current" />
                      <span className="sr-only">{t("seçili", "selected")}</span>
                    </>
                  )}
                  <span className="font-normal opacity-75 tabular-nums">{count}</span>
                </button>
              );
            })}
          </div>
          {(materials.length > 2 || inTab.length > 12) && (
            <div className="etiketler items-center mb-4">
              {materials.length > 2 &&
                materials.map((m) => (
                  <button
                    key={m}
                    type="button"
                    aria-pressed={m === material}
                    onClick={() => setMaterial(m)}
                    className="secenek secenek-ince"
                  >
                    {m === ALL ? t(ALL, "All") : n(m)}
                  </button>
                ))}
              {inTab.length > 12 && (
                <input
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder={t("Ara…", "Search…")}
                  aria-label={t("Aksesuar ara", "Search accessories")}
                  className="girdi order-first !w-44 shrink-0 !py-1.5"
                />
              )}
            </div>
          )}
          {(() => {
            const other = selected.find((a) => (EXCLUSIVE[activeTab] ?? []).includes(a.kind));
            const label = ACC_KINDS.find((k) => k.kind === activeTab)?.label ?? "";
            return other ? (
              <p className="mb-3 text-sm text-soluk">
                {t(
                  `Bir ${label.toLocaleLowerCase("tr")} seçersen ${other.name} çıkarılır.`,
                  `If you pick a ${n(label).toLowerCase()}, this comes off: ${n(other.name)}.`,
                )}
              </p>
            ) : null;
          })()}
          <div className="grid grid-cols-3 gap-2.5 max-h-[460px] overflow-y-auto overscroll-contain p-0.5 pr-2" role="tabpanel">
            {shown.map((a) => {
              const price = priceOf(a);
              const on = chosen[a.kind] === a.id;
              return (
                <button key={a.id} type="button" onClick={() => toggle(a)} aria-pressed={on} className="kart">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={accThumb(a)} onError={toBackup} alt="" loading="lazy" className="w-full aspect-square object-contain rounded-md" />
                  <span className="kart-ad">{n(a.name)}</span>
                  {price != null && <span className="mt-0.5 block text-[0.85rem] font-semibold text-nar tabular-nums">{formatPrice(price)}</span>}
                </button>
              );
            })}
            {shown.length === 0 && <p className="col-span-3 py-6 text-soluk">{t("Sonuç yok.", "No results.")}</p>}
          </div>
          {(() => {
            const a = selected.find((x) => x.kind === activeTab && x.colors?.length);
            if (!a) return null;
            const cur = colorOf(a);
            return (
              <div className="mt-3">
                <p className="mb-2">
                  {t(`${a.name} rengi`, `${n(a.name)} colour`)}: <span className="font-semibold">{cur && n(cur.name)}</span>
                  {cur?.stok === false && <span className="text-soluk"> {t("(şu an stokta yok)", "(currently out of stock)")}</span>}
                </p>
                <div className="flex flex-wrap gap-2.5" aria-label={t(`${a.name} rengi`, `${n(a.name)} colour`)}>
                  {a.colors!.map((c) => {
                    const on = c.name === cur?.name;
                    return (
                      <button
                        key={c.name}
                        type="button"
                        title={c.stok === false ? `${n(c.name)} ${t("(stokta yok)", "(out of stock)")}` : n(c.name)}
                        aria-label={`${t(`${a.name} rengi`, `${n(a.name)} colour`)}: ${n(c.name)}`}
                        aria-pressed={on}
                        onClick={() => {
                          setAccColor((s) => ({ ...s, [a.id]: c.name }));
                          setAdded(false);
                        }}
                        className={`renk ${c.stok === false ? "opacity-40" : ""}`}
                        style={{ backgroundColor: c.hex }}
                      />
                    );
                  })}
                </div>
              </div>
            );
          })()}
          {chosen[activeTab] && (
            <button
              type="button"
              onClick={() => {
                setChosen((c) => ({ ...c, [activeTab]: undefined }));
                setAdded(false);
              }}
              className="alt-cizgi mt-3 py-1 text-nar"
            >
              {(() => {
                const label = ACC_KINDS.find((k) => k.kind === activeTab)?.label ?? "";
                return t(`${label} istemiyorum`, `No ${n(label).toLowerCase()}`);
              })()}
            </button>
          )}
        </div>

        <div>
          <h2 className="ara-baslik mb-4 text-nar">{fabricInfo ? t("Renk", "Colour") : t("İp ve renk", "Yarn and colour")}</h2>
          <div hidden={!!fabric} className="etiketler mb-4 [&[hidden]]:hidden" aria-label={t("İp çeşidi", "Yarn type")}>
            {YARN_TYPES.filter((y) => bag.yarns.includes(y.id)).map((y) => {
              const on = y.id === activeYarn;
              return (
                <button
                  key={y.id}
                  type="button"
                  aria-pressed={on}
                  title={n(y.label)}
                  onClick={() => {
                    setYarn(y.id);
                    setColor(DEFAULT_COLORS[0]);
                    setAdded(false);
                  }}
                  className="secenek"
                >
                  {n(y.label)}
                </button>
              );
            })}
          </div>
          <div className="flex flex-wrap gap-2.5" aria-label={fabricInfo ? t("Malzeme rengi", "Material colour") : t("İp rengi", "Yarn colour")}>
            {colors.map((c) => {
              const on = c.hex === color.hex;
              return (
                <button
                  key={c.hex ?? "asil"}
                  type="button"
                  title={n(c.name)}
                  aria-label={`${t(`${surfaceLabel} rengi`, `${n(surfaceLabel)} colour`)}: ${n(c.name)}`}
                  aria-pressed={on}
                  onClick={() => {
                    setColor(c);
                    setAdded(false);
                  }}
                  className="renk"
                  style={{ backgroundColor: c.hex ?? NATURAL[surface] ?? "#c9c9c7" }}
                />
              );
            })}
          </div>
        </div>

        <div className="yuzey space-y-2 p-5">
          {selected.map((a) => {
            const price = priceOf(a);
            return (
              <p key={a.id} className="flex justify-between gap-3">
                <span>{nameOf(a)}</span>
                <span className="whitespace-nowrap tabular-nums">{price != null ? formatPrice(price) : t("Sor", "Ask")}</span>
              </p>
            );
          })}
          {selected.length > 0 && total > 0 && (
            <p className="flex justify-between border-t border-cizgi pt-3 text-xl font-semibold">
              <span>{t("Toplam", "Total")}</span>
              <span className="tabular-nums text-nar">{formatPrice(total)}</span>
            </p>
          )}
          {unpriced.length > 0 && (
            <p className="text-[0.92rem] text-soluk">
              {unpriced.map((a) => n(a.name)).join(", ")}:{" "}
              {t("fiyatı için bize yaz; tasarımın siparişinle birlikte iletilir.", "message us for the price; your design is sent along with your order.")}
            </p>
          )}
          {storeOnly.length > 0 && (
            <p className="text-[0.92rem] text-soluk">
              {t("Mağazamızda:", "In our store:")}{" "}
              {storeOnly.map((a, i) => (
                <span key={a.id}>
                  {i > 0 && ", "}
                  <a href={a.storeUrl} target="_blank" rel="noopener" className="alt-cizgi text-nar">
                    {n(a.name)}
                  </a>
                </span>
              ))}
            </p>
          )}
          <button type="button" onClick={addDesignToCart} disabled={busy} className="btn-primary mt-3 w-full">
            {busy ? t("Hazırlanıyor…", "Preparing…") : t("Sepete ekle", "Add to cart")}
          </button>
          {added && (
            <p role="status" className="text-center font-medium text-nar">
              {t("Tasarım sepete eklendi.", "Your design is in the cart.")}
            </p>
          )}
          <p className="pt-1 text-sm text-soluk">{t("Görseller temsilidir; renk tonu ekrana göre biraz değişebilir.", "Images are illustrative; colours may look slightly different on your screen.")}</p>
        </div>
      </aside>
    </div>
  );
}

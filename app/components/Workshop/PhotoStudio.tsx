"use client";

import { formatPrice } from "../../lib/price";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Arrow, PickCard, toBackup } from "./parts";
import Stage from "./Stage";
import Tour, { firstVisit, openerPressed, rememberPress } from "./Tour";
import type { Lang, Product } from "@/app/lib/types";
import { useNames } from "@/app/lib/useNames";
import type { YarnType } from "@/app/workshop/engine/types";
import { useStore } from "@/store/useStore";
import { fetchPublishedYarns } from "@/app/workshop/api";
import {
  ACC_KINDS,
  accThumb,
  bagThumb,
  DEFAULT_COLORS,
  defaultAccColor,
  FABRICS,
  fetchManifest,
  fits,
  mountOf,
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
import type { Mount } from "@/app/workshop/mount";

/*
 * Müşterinin tasarım atölyesi. Ana ekranda çanta hep durur: yanında rengi ve
 * ipi, altında çanta, kulp, süs gibi parçaların düğmeleri. Bir düğmeye basınca
 * yalnız onun seçenekleri açılır, "Tamam" ya da "Geri" seçilenle ana ekrana
 * döner. Önizleme gerçek fotoğraflardan tarayıcıda birleştirilir; katalog
 * public/workshop/manifest.json'dan gelir.
 */

const OUR_BRAND = "pnrcantaksesuar";
const ALL = "Hepsi";
/** Aynı anda takılmayan çiftler: çanta ya elde (kulp) ya omuzda (askı) taşınır. */
const EXCLUSIVE: Partial<Record<AccKind, AccKind[]>> = {
  HANDLE: ["STRAP", "FRAME"],
  STRAP: ["HANDLE"],
  FRAME: ["HANDLE"],
  FLAP: ["LOCK"],
  LOCK: ["FLAP"],
};

/** "Örgü Tote" deri seçiliyken yalnız "Tote" olur. */
const bagName = (b: BagPhoto, fabric: FabricType | null) => (fabric ? b.name.replace(/^Örgü /, "") : b.name);
/** Boyanmamış (asıl) rengin düğmede gösterilen tonu. */
const NATURAL: Record<string, string> = { kot: "#5b7793", hasir: "#d8bd86", seffaf: "#eef3f5" };

/** Çantayı taşıyan parçalar: biri seçilince öbürü çıkar. Takılış düğmeleri bunlarındır. */
const CARRY: AccKind[] = ["HANDLE", "STRAP", "FRAME"];
/** Seçim düğmelerinin sırası. */
const KINDS: AccKind[] = [...CARRY, "CHARM", "FLAP", "LOCK", "BASE"];
/** Türün resmi, adı, kısa açıklaması, düğmesi ve alt çubuktaki kısa adı: [Türkçe, İngilizce]. */
const KIND_TEXT: Record<AccKind, { image: string; name: [string, string]; info: [string, string]; ask: [string, string]; short: [string, string] }> = {
  HANDLE: { image: "/home/parca/handle.webp", name: ["Kulp", "Handle"], info: ["Elde taşınır", "Carry by hand"], ask: ["Kulp seç", "Pick a handle"], short: ["Kulp", "Handle"] },
  STRAP: { image: "/home/parca/strap.webp", name: ["Askı", "Strap"], info: ["Omuza asılır", "Wear on the shoulder"], ask: ["Askı seç", "Pick a strap"], short: ["Askı", "Strap"] },
  FRAME: { image: "/home/parca/frame.webp", name: ["Burs", "Frame"], info: ["Ağzı açılıp kapanır", "Snap-shut mouth"], ask: ["Burs seç", "Pick a frame"], short: ["Burs", "Frame"] },
  FLAP: { image: "/home/parca/flap.webp", name: ["Kapak", "Flap"], info: ["Ağzını örter", "Covers the opening"], ask: ["Kapak seç", "Pick a flap"], short: ["Kapak", "Flap"] },
  LOCK: { image: "/home/parca/lock.webp", name: ["Kilit, mıknatıs", "Lock, magnet"], info: ["Ağzını kapatır", "Keeps it closed"], ask: ["Kilit seç", "Pick a lock"], short: ["Kilit", "Lock"] },
  CHARM: { image: "/home/parca/charm.webp", name: ["Süs", "Charm"], info: ["Püskül, kiraz, fular", "Tassel, cherry, scarf"], ask: ["Süs seç", "Pick a charm"], short: ["Süs", "Charm"] },
  BASE: { image: "/home/parca/base.webp", name: ["Taban", "Base"], info: ["Altını sağlam tutar", "Firm bottom"], ask: ["Taban seç", "Pick a base"], short: ["Taban", "Base"] },
};

/** Takılış seçenekleri, ekrandaki sırasıyla [Türkçe, İngilizce]. Hangileri görüneceğini parça belirler. */
const PLACES: { mount: Mount; label: [string, string] }[] = [
  { mount: "ic", label: ["İçten", "Inside"] },
  { mount: "yan", label: ["Yandan", "Sides"] },
  { mount: "on", label: ["Önden", "Front"] },
  { mount: "sol", label: ["Solda", "Left"] },
  { mount: "orta", label: ["Ortada", "Centre"] },
  { mount: "sag", label: ["Sağda", "Right"] },
];

/** Açılan seçim listeleri; adreste #canta, #parca-LOCK gibi durur, telefonun geri tuşu ana ekrana döner. null: ana ekran. */
type Picker = "canta" | "malzeme" | "renk" | `parca-${AccKind}`;
const pickerOf = (kind: AccKind): Picker => `parca-${kind}`;
const PICKERS: string[] = ["canta", "malzeme", "renk", ...KINDS.map(pickerOf)];
const askedPicker = (): Picker | null => {
  const h = window.location.hash.slice(1);
  return PICKERS.includes(h) ? (h as Picker) : null;
};
/** Listede ilk gösterilen ürün sayısı ve her "daha fazla"da eklenen. */
const PAGE = 12;
/** Açılış rengi: doğal kâğıt ip tonu. */
const START_COLOR = DEFAULT_COLORS.find((c) => c.name === "Kraft") ?? DEFAULT_COLORS[0];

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
  const [material, setMaterial] = useState(ALL);
  const [query, setQuery] = useState("");
  const [yarn, setYarn] = useState<YarnType>("kagit_ip");
  /** Örgü dışı malzeme; null: örgü (ip). */
  const [fabric, setFabric] = useState<FabricType | null>(null);
  const [palette, setPalette] = useState<Partial<Record<YarnType, YarnColor[]>>>({});
  const [color, setColor] = useState<YarnColor>(START_COLOR);
  /** Aksesuar renkleri: aksesuar id → seçilen rengin adı. */
  const [accColor, setAccColor] = useState<Record<string, string>>({});
  /** Müşterinin seçtiği takılışlar: aksesuar id → yer; seçilmediyse parçanın gerçekte takıldığı yer. */
  const [mounts, setMounts] = useState<Record<string, Mount>>({});
  /** Takılış satırı şu an hangi parçayı gösteriyor; son seçilen parça öne geçer. */
  const [placingKind, setPlacingKind] = useState<AccKind>("HANDLE");
  const [products, setProducts] = useState<Map<string, Product>>(new Map());
  const [painted, setPainted] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [added, setAdded] = useState(false);
  const [touring, setTouring] = useState(false);
  /** Telefonda seçim düğmeleri açık mı; kapalıyken resim büyür. Bilgisayarda düğmeler hep açıktır. */
  const [panel, setPanel] = useState(false);
  /** Tanıtımdan sonra "Neyi değiştirelim?" satırını gösteren ok; müşteri satıra basana kadar durur. */
  const [pointing, setPointing] = useState(false);
  const [screen, setScreen] = useState<Picker | null>(null);
  /** Listede kaç ürün açık; listeye girerken seçili olan ürün başa alınır. */
  const [limit, setLimit] = useState(PAGE);
  const [pinned, setPinned] = useState<string>();
  const depth = useRef(0);
  /** Listeyi açan düğme; dönünce odak ona geri gelir. */
  const opener = useRef<Picker | null>(null);
  /** Tasarım ilk hâlinden değişti mi; değişmeden adres uzatılmaz. */
  const firstQuery = useRef<string | null>("");
  const root = useRef<HTMLDivElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const addDesign = useStore((s) => s.addDesign);

  const bags = useMemo(() => manifest?.bags ?? [], [manifest]);
  const accessories = useMemo(() => manifest?.accessories ?? [], [manifest]);
  const bag = bags.find((b) => b.id === bagId) ?? bags[0];
  // Seçili ip bu çantada yoksa çantanın ilk ipi gösterilir.
  const activeYarn: YarnType = bag && !bag.yarns.includes(yarn) ? bag.yarns[0] : yarn;
  const surface = fabric ?? activeYarn;
  const fabricInfo = FABRICS.find((f) => f.id === fabric);
  const surfaceLabel = fabricInfo?.label ?? YARN_TYPES.find((y) => y.id === activeYarn)?.label ?? activeYarn;
  // "Kot Mavi kot", "Şeffaf Şeffaf" gibi tekrar yazılmasın.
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
  const nameOf = (a: AccessoryLayer, tr: (s: string) => string = n) => {
    const c = colorOf(a);
    return c ? `${tr(a.name)} (${tr(c.name)})` : tr(a.name);
  };
  const sceneKey = bag
    ? `${bag.id}|${surface}|${selected.map((a) => `${a.id}:${accHex[a.id] ?? ""}:${mountOf(a, mounts)}`).join(",")}|${color.hex}`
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
        const opening = askedPicker() ?? (kind ? pickerOf(kind) : null);
        setBagId((!kind || has(start) ? start : (m.bags.find(has) ?? start)).id);
        // Gönderilen tasarım linki (?canta=…&yuzey=…&renk=…&parca=id.renk.yer,id): çanta aynen kurulur.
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
          const places: Record<string, Mount> = {};
          for (const piece of (ask.get("parca") ?? "").split(",")) {
            const [id, tone, place] = piece.split(".");
            const a = m.accessories.find((x) => x.id === id);
            if (!a) continue;
            worn[a.kind] = id;
            const c = a.colors?.find((x) => x.hex.slice(1).toLowerCase() === tone);
            if (c) tones[id] = c.name;
            const at = a.mounts?.find((m) => m === place);
            if (at) places[id] = at;
          }
          setChosen(worn);
          setAccColor(tones);
          setMounts(places);
        }
        setScreen(opening);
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
    renderScene(cv, { bag, yarn: surface, accessories: selected, hex: color.hex, accHex, mounts })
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
  }, [bag, surface, selected, color, accHex, mounts, sceneKey]);

  // Önce ekrandaki çanta iner; seçimler beklemesin diye öbür çantalar ve listelerin ilk resimleri ondan sonra.
  const ready = painted !== "";
  useEffect(() => {
    if (!manifest || !ready) return;
    preload(manifest.bags.map((b) => bagThumb(b)));
    for (const k of KINDS) preload(manifest.accessories.filter((a) => a.kind === k).slice(0, PAGE).map(accThumb));
    for (const b of manifest.bags) preload(sceneAssets(b, "kagit_ip", []));
  }, [manifest, ready]);

  // İlk girene tanıtım bir kez, çanta ekrana gelince; bir liste açıksa ana ekrana dönülünce çıkar.
  useEffect(() => {
    if (!ready || screen !== null) return;
    const timer = setTimeout(() => {
      if (!firstVisit()) return setPointing(!openerPressed());
      setPanel(false);
      setTouring(true);
    }, 500);
    return () => clearTimeout(timer);
  }, [ready, screen]);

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

  /** Açık listenin parça türü; çanta, malzeme, renk listelerinde yoktur. */
  const kindOf = (p: Picker | null) => KINDS.find((k) => pickerOf(k) === p);
  const listKind = kindOf(screen);
  const inTab = bag ? accessories.filter((a) => a.kind === listKind && fits(a, bag, fabric)) : [];
  const has = (kind: AccKind) => !!bag && accessories.some((a) => a.kind === kind && fits(a, bag, fabric));
  const materials = [...new Set(inTab.map((a) => a.material))];
  const q = norm(query.trim());
  const found = inTab.filter((a) => (material === ALL || a.material === material) && (!q || norm(a.name).includes(q) || n(a.name).toLowerCase().includes(query.trim().toLowerCase())));
  const shown = [...found.filter((a) => a.id === pinned), ...found.filter((a) => a.id !== pinned)];
  const picked = (kind: AccKind) => selected.find((a) => a.kind === kind);
  const carry = selected.find((a) => CARRY.includes(a.kind));
  // Resmin altındaki tek takılış satırı: listedeyken o parçanın, ana ekranda sırası gelenin. Oku öbür parçaya geçirir.
  const placed = [carry, picked("CHARM")].filter((a): a is AccessoryLayer => (a?.mounts?.length ?? 0) > 1 && (!screen || a?.kind === listKind));
  const placingAt = Math.max(0, placed.findIndex((a) => a.kind === placingKind));
  const placing = placed.at(placingAt);
  const nextPlacing = placed.length > 1 ? placed[(placingAt + 1) % placed.length] : undefined;

  /** Mağaza bu sorguyla atölyeyi açınca aynı çantayı görür (WhatsApp mesajı, sipariş kaydı, sayfa yenileme). */
  const designQuery = bag
    ? [
        `canta=${bag.id}`,
        `yuzey=${surface}`,
        ...(color.hex ? [`renk=${color.hex.slice(1).toLowerCase()}`] : []),
        `parca=${selected
          .map((a) => {
            const tone = accHex[a.id]?.slice(1).toLowerCase() ?? "";
            const place = a.mounts && mountOf(a, mounts) !== a.mounts[0] ? mountOf(a, mounts) : "";
            return place ? `${a.id}.${tone}.${place}` : tone ? `${a.id}.${tone}` : a.id;
          })
          .join(",")}`,
      ].join("&")
    : "";

  /** Listeyi açar ya da ana ekrana döner; çanta görünecek şekilde başa gider. */
  const arrive = useCallback((s: Picker | null) => {
    setScreen(s);
    setPanel(false);
    setMaterial(ALL);
    setQuery("");
    setLimit(PAGE);
    requestAnimationFrame(() => {
      const el = root.current;
      if (el) window.scrollTo({ top: Math.max(0, el.getBoundingClientRect().top + window.scrollY - (document.querySelector("header")?.offsetHeight ?? 0) - 8) });
      const from = document.getElementById(`ac-${opener.current}`);
      (s ? heading.current : from?.offsetParent ? from : document.getElementById("ac-dugme"))?.focus({ preventScroll: true });
    });
  }, []);
  function open(s: Picker) {
    const kind = kindOf(s);
    setPinned(kind && chosen[kind]);
    opener.current = s;
    // Bir liste açıkken yandaki düğmeye basılırsa yer değiştirirler; "Tamam" yine ana ekrana döner.
    if (screen) window.history.replaceState({ adim: depth.current }, "", `?${designQuery}#${s}`);
    else window.history.pushState({ adim: ++depth.current }, "", `?${designQuery}#${s}`);
    arrive(s);
  }
  const close = useCallback(() => {
    if (depth.current > 0) return window.history.back();
    window.history.replaceState({ adim: 0 }, "", window.location.pathname + window.location.search);
    arrive(null);
  }, [arrive]);
  useEffect(() => {
    const onPop = (e: PopStateEvent) => {
      depth.current = (e.state as { adim?: number } | null)?.adim ?? 0;
      arrive(askedPicker());
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, [arrive]);
  // Liste telefonda bütün ekranı kaplar: arkada kalan menü ve alt bilgi odak almaz. Esc kapatır.
  useEffect(() => {
    if (!screen) return;
    const esc = (e: KeyboardEvent) => e.key === "Escape" && close();
    window.addEventListener("keydown", esc);
    const behind = window.matchMedia("(max-width: 1023px)").matches
      ? [...document.querySelectorAll<HTMLElement>("header, footer")].filter((el) => !root.current?.contains(el))
      : [];
    for (const el of behind) el.inert = true;
    return () => {
      window.removeEventListener("keydown", esc);
      for (const el of behind) el.inert = false;
    };
  }, [screen, close]);
  // Sayfa yenilenirse tasarım kaybolmasın: adres hep son hâli taşır.
  useEffect(() => {
    if (!designQuery) return;
    if (firstQuery.current === "") firstQuery.current = designQuery;
    if (firstQuery.current === designQuery) return;
    firstQuery.current = null;
    if (window.location.search !== `?${designQuery}`) window.history.replaceState({ adim: depth.current }, "", `?${designQuery}${screen ? `#${screen}` : ""}`);
  }, [designQuery, screen]);

  function pick(a: AccessoryLayer) {
    setAdded(false);
    setPlacingKind(a.kind);
    setChosen((c) => {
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

  function pressOpener() {
    setPanel(!panel);
    setPointing(false);
    rememberPress();
  }

  function drop(kind: AccKind) {
    setChosen((c) => ({ ...c, [kind]: undefined }));
    setAdded(false);
  }

  function chooseBag(b: BagPhoto) {
    setBagId(b.id);
    // Yeni çanta seçili malzemede yoksa örgüye dönülür.
    if (fabric && !b.fabrics?.includes(fabric)) chooseSurface(b.yarns[0], null);
    setAdded(false);
  }

  /** Malzeme değişince renk, yeni malzemede de varsa aynı kalır. */
  function chooseSurface(y: YarnType | null, f: FabricType | null) {
    setFabric(f);
    if (y) setYarn(y);
    const list = f ? (FABRICS.find((x) => x.id === f)?.colors ?? DEFAULT_COLORS) : ((y && palette[y]) ?? DEFAULT_COLORS);
    if (!list.some((c) => c.hex === color.hex && (c.hex !== null || c.name === color.name))) setColor(f ? list[0] : (list.find((c) => c.hex === START_COLOR.hex) ?? list[0]));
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
    const labelEn = lang === "en" ? [n(bagName(bag, fabric)), ...selected.map((a) => nameOf(a)), surfaceToneHere].join(" · ") : undefined;
    addDesign(
      { baseBag: { productId: designQuery, name: label, nameEn: labelEn, imageUrl: thumb }, accessories: [], query: designQuery },
      cartItems.map((p) => ({ id: p.id, name: p.name, price: p.price, quantity: 1, imageUrl: p.imageUrl ?? undefined })),
    );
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

  const tone = color.hex ?? NATURAL[surface] ?? "#c9c9c7";
  const doku = (id: string, hex = tone): ReactNode => (
    <span className="doku" style={{ backgroundImage: `url("/home/doku/${id}.webp")`, backgroundColor: id in NATURAL ? undefined : hex }} />
  );
  // Koyu renkte örgüler birbirine benzer; listede açılış rengiyle gösterilir ki dokusu seçilsin.
  const [red, green, blue] = [1, 3, 5].map((i) => parseInt(tone.slice(i, i + 2), 16));
  const sampleTone = red * 0.3 + green * 0.59 + blue * 0.11 < 100 ? START_COLOR.hex! : tone;
  const thumb = (src: string): ReactNode => (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={src} onError={toBackup} alt="" />
  );
  const title: string =
    screen === null ? t("Neyi değiştirelim?", "What shall we change?")
    : screen === "canta" ? t("Çantanı seç", "Pick your bag")
    : screen === "malzeme" ? t("Neyden yapılsın?", "What should it be made of?")
    : screen === "renk" ? t("Ne renk olsun?", "Which colour?")
    : t(...KIND_TEXT[listKind!].ask);
  /** Listede seçili olan parçanın renkleri, "Tamam" düğmesinin üstünde durur. */
  const toned = listKind && picked(listKind);
  const tones = (toned?.colors?.length ?? 0) > 1 ? toned!.colors! : [];

  /** Çantanın kendisi: ne, ne renk, neyden. Telefonda alttaki çubuğun, bilgisayarda sağdaki alanın ilk sırası. */
  const basics: { to: Picker; label: string; value: string; image: ReactNode }[] = [
    { to: "canta", label: t("Çanta", "Bag"), value: n(bagName(bag, fabric)), image: thumb(bagThumb(bag, fabric)) },
    { to: "renk", label: t("Renk", "Colour"), value: n(colorName), image: <span className="doku" style={{ backgroundColor: tone }} /> },
    { to: "malzeme", label: bag.fabrics?.length ? t("İp, deri", "Fabric") : t("İp", "Yarn"), value: n(surfaceLabel), image: doku(surface) },
  ];
  /** Aksesuar düğmeleri: parça seçiliyse kendi resmi, değilse türün resmi ve artı işareti. */
  const tiles = KINDS.filter(has).map((k) => {
    const a = picked(k);
    return { to: pickerOf(k), label: t(...KIND_TEXT[k].ask), short: t(...KIND_TEXT[k].short), image: a ? accThumb(a) : KIND_TEXT[k].image, empty: !a };
  });

  /** Ürün listesi: ürünler ve daha fazla düğmesi. Seçili ürüne bir daha dokununca çıkar. */
  const productList = (listKind: AccKind) => {
    const rival = selected.find((a) => (EXCLUSIVE[listKind] ?? []).includes(a.kind));
    return (
      <>
        {inTab.length > PAGE && (
          <div className="suz">
            {materials.length > 1 && (
              <select
                value={material}
                onChange={(e) => {
                  setMaterial(e.target.value);
                  setLimit(PAGE);
                }}
                aria-label={t("Malzemeye göre göster", "Show by material")}
                className="girdi"
              >
                <option value={ALL}>{t("Hepsi", "All")}</option>
                {materials.map((m) => (
                  <option key={m} value={m}>
                    {n(m)}
                  </option>
                ))}
              </select>
            )}
            <input
              type="search"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setLimit(PAGE);
              }}
              placeholder={t("Adıyla ara", "Search by name")}
              aria-label={t("Adıyla ara", "Search by name")}
              className="girdi"
            />
          </div>
        )}
        {rival && (
          <p className="mb-4">
            {t(
              `Çantanda ${rival.name} var. Buradan bir şey seçersen o çıkar.`,
              `Your bag has: ${n(rival.name)}. Picking something here takes it off.`,
            )}
          </p>
        )}
        <div className="kartlar">
          {shown.slice(0, limit).map((a) => {
            const price = priceOf(a);
            return (
              <PickCard
                key={a.id}
                on={chosen[a.kind] === a.id}
                onPick={() => (chosen[a.kind] === a.id ? drop(a.kind) : pick(a))}
                image={accThumb(a)}
                lazy
                name={n(a.name)}
                info={price != null ? <span className="font-semibold text-nar">{formatPrice(price)}</span> : undefined}
              />
            );
          })}
        </div>
        {shown.length === 0 && <p className="py-6">{t("Bu adla bir şey bulamadık. Başka bir kelime dene.", "Nothing by that name. Try another word.")}</p>}
        {shown.length > limit && (
          <button type="button" onClick={() => setLimit((l) => l + PAGE)} className="btn-secondary mt-5 w-full text-nar">
            {t("Daha fazla göster", "Show more")}
          </button>
        )}
      </>
    );
  };

  return (
    <div className="atolye" ref={root} data-liste={screen ? "acik" : undefined} data-panel={panel ? "acik" : undefined} data-isaret={pointing && !touring ? "acik" : undefined}>
      <Stage
        source={canvasRef}
        lang={lang}
        label={t("Tasarım önizlemesi", "Design preview")}
        busy={screen !== null}
        picture={
          <>
            <canvas
              ref={canvasRef}
              role="img"
              aria-label={[n(bagName(bag, fabric)), ...selected.map((a) => nameOf(a)), n(color.name)].join(", ")}
              className={`transition-opacity duration-200 ${busy ? "opacity-60" : "opacity-100"}`}
            />
            {error && (
              <p role="alert" className="absolute inset-x-4 top-1/2 uyari text-center">
                {problem}
              </p>
            )}
          </>
        }
        below={
          placing && (
            <div id="ac-yer" role="group" aria-label={t(...KIND_TEXT[placing.kind].name)} className="yerler">
              {nextPlacing ? (
                <button
                  type="button"
                  className="yer-gec"
                  aria-label={`${t(...KIND_TEXT[placing.kind].name)}. ${t("Sıradaki", "Next")}: ${t(...KIND_TEXT[nextPlacing.kind].name)}`}
                  onClick={() => setPlacingKind(nextPlacing.kind)}
                >
                  {t(...KIND_TEXT[placing.kind].name)}
                  <Arrow />
                </button>
              ) : (
                <span>{t(...KIND_TEXT[placing.kind].name)}</span>
              )}
              {PLACES.filter((p) => placing.mounts!.includes(p.mount)).map((p) => (
                <button
                  key={p.mount}
                  type="button"
                  aria-pressed={mountOf(placing, mounts) === p.mount}
                  onClick={() => {
                    setMounts((s) => ({ ...s, [placing.id]: p.mount }));
                    setAdded(false);
                  }}
                >
                  {t(...p.label)}
                </button>
              ))}
            </div>
          )
        }
      />

      {screen === null ? (
        <section className="atolye-panel" aria-labelledby="atolye-soru">
          <div className="takim">
            {pointing && !touring && (
              <span aria-hidden className="bas-isaret">
                <span>{t("Buraya dokun", "Tap here")}</span>
                <svg viewBox="0 0 40 40">
                  <path d="M20 4v30M7 21l13 13 13-13" />
                </svg>
              </span>
            )}
            <div className="cubuk">
              <h2 id="atolye-soru" className="soru">
                {title}
              </h2>
              <button type="button" id="ac-dugme" aria-expanded={panel} aria-controls="ac-dugmeler" onClick={pressOpener} className="cubuk-ac">
                {title}
                <Arrow />
              </button>
              <div id="ac-dugmeler" className="cubuk-ic">
                <div className="ana-tuslar">
                  {basics.map((x) => (
                    <button key={x.to} type="button" id={`ac-${x.to}`} onClick={() => open(x.to)} className="ana-tus">
                      <span className="ana-resim">{x.image}</span>
                      <span className="ana-ad">
                        {x.label}
                        <span className="ana-secili">{x.value}</span>
                      </span>
                      <Arrow />
                    </button>
                  ))}
                </div>
                <div className="tuslar">
                  {tiles.map((x) => (
                    <button key={x.to} type="button" id={`ac-${x.to}`} onClick={() => open(x.to)} className="tus">
                      <span className="tus-resim">
                        {thumb(x.image)}
                        {x.empty && <Plus />}
                      </span>
                      <span className="max-lg:hidden">{x.label}</span>
                      <span className="lg:hidden">{x.short}</span>
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="atolye-alt">
              <div role="status" className={added ? "w-full max-lg:w-auto max-lg:flex-1" : "sr-only"}>
                {added && <p className="oldu">{t("Çantan sepete eklendi.", "Your bag is in the cart.")}</p>}
              </div>
              {total > 0 && (
                <span className="atolye-tutar">
                  <span className="block text-[0.95rem] font-normal">{t("Toplam", "Total")}</span>
                  {formatPrice(total)}
                </span>
              )}
              {added ? (
                <Link href={`/${lang}/cart`} className="btn-primary flex-1">
                  {t("Sepete git", "Go to cart")}
                </Link>
              ) : (
                <button type="button" id="ac-sepet" onClick={addDesignToCart} disabled={busy} className="btn-primary flex-1">
                  {busy ? t("Hazırlanıyor…", "Preparing…") : t("Sepete ekle", "Add to cart")}
                </button>
              )}
            </div>
          </div>

          <div className="cantanda">
            <h3 className="alt-soru">{t("Çantanda neler var?", "What is on your bag?")}</h3>
            <ul className="ozet">
              <li>
                <span className="ozet-resim">{thumb(bagThumb(bag, fabric))}</span>
                <span className="min-w-0 flex-1">
                  <span className="block font-semibold leading-snug">{n(bagName(bag, fabric))}</span>
                  <span className="block text-soluk">{surfaceToneHere}</span>
                </span>
              </li>
              {selected.map((a) => {
                const price = priceOf(a);
                const c = colorOf(a);
                return (
                  <li key={a.id}>
                    <span className="ozet-resim">{thumb(accThumb(a))}</span>
                    <span className="min-w-0 flex-1">
                      <span className="block font-semibold leading-snug">{n(a.name)}</span>
                      {c && <span className="block text-soluk">{n(c.name)}</span>}
                      <span className="block font-semibold text-nar tabular-nums">{price != null ? formatPrice(price) : t("Fiyatını sor", "Ask for the price")}</span>
                    </span>
                    <button type="button" onClick={() => drop(a.kind)} aria-label={t(`${a.name}: çıkar`, `Remove ${n(a.name)}`)} className="degistir">
                      {t("Çıkar", "Remove")}
                    </button>
                  </li>
                );
              })}
            </ul>
            <div className="mt-4 space-y-2 text-soluk">
              {unpriced.length > 0 && (
                <p>
                  {unpriced.map((a) => n(a.name)).join(", ")}: {t("fiyatı için bize yaz; tasarımın siparişinle birlikte iletilir.", "message us for the price; your design is sent along with your order.")}
                </p>
              )}
              {storeOnly.length > 0 && (
                <p>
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
              <p>{t("Görseller temsilidir; renk tonu ekrana göre biraz değişebilir.", "Images are illustrative; colours may look slightly different on your screen.")}</p>
              <button
                type="button"
                onClick={() => {
                  window.scrollTo({ top: 0, behavior: "instant" });
                  setPanel(false);
                  setTouring(true);
                }}
                className="nasil"
              >
                {t("Nasıl yapılır? Baştan göster", "How does it work? Show me again")}
              </button>
            </div>
          </div>
        </section>
      ) : (
        <section className="atolye-panel liste" aria-labelledby="atolye-soru">
          <div className="liste-ic" key={screen}>
            <h2 id="atolye-soru" ref={heading} tabIndex={-1} className="soru">
              {title}
            </h2>
            {listKind && <p className="liste-bilgi">{picked(listKind) ? t("Çıkarmak için seçtiğine bir daha dokun.", "Tap your choice again to take it off.") : t(...KIND_TEXT[listKind].info)}</p>}
            {screen === "canta" && (
              <div className="kartlar">
                {bags.map((b) => (
                  <PickCard key={b.id} on={b.id === bag.id} onPick={() => chooseBag(b)} image={bagThumb(b, fabric && b.fabrics?.includes(fabric) ? fabric : null)} name={n(bagName(b, "deri"))} info={n(b.hint)} />
                ))}
              </div>
            )}

            {screen === "malzeme" && (
              <>
                <h3 className="alt-soru">{t("Örgü ipler", "Yarns")}</h3>
                <div className="kartlar kartlar-3">
                  {YARN_TYPES.filter((y) => bag.yarns.includes(y.id)).map((y) => (
                    <PickCard key={y.id} on={!fabric && y.id === activeYarn} onPick={() => chooseSurface(y.id, null)} image={doku(y.id, sampleTone)} name={n(y.label)} />
                  ))}
                </div>
                {!!bag.fabrics?.length && (
                  <>
                    <h3 className="alt-soru mt-7">{t("Deri ve kumaşlar", "Leather and fabrics")}</h3>
                    <div className="kartlar kartlar-3">
                      {FABRICS.filter((f) => bag.fabrics!.includes(f.id)).map((f) => (
                        <PickCard key={f.id} on={f.id === fabric} onPick={() => chooseSurface(null, f.id)} image={doku(f.id, sampleTone)} name={n(f.label)} />
                      ))}
                    </div>
                  </>
                )}
              </>
            )}

            {screen === "renk" && (
              <div className="renkler" role="group" aria-label={title}>
                {colors.map((c) => (
                  <button
                    key={c.name + c.hex}
                    type="button"
                    aria-pressed={c.hex === color.hex}
                    onClick={() => {
                      setColor(c);
                      setAdded(false);
                    }}
                    className="renk-dugme"
                  >
                    <span aria-hidden className="renk" style={{ backgroundColor: c.hex ?? NATURAL[surface] ?? "#c9c9c7" }} />
                    <span>{n(c.name)}</span>
                  </button>
                ))}
              </div>
            )}

            {listKind && productList(listKind)}
          </div>

          <div className="liste-alt">
            {tones.length > 0 && (
              <div className="renk-serit" role="group" aria-labelledby="parca-renk">
                <span id="parca-renk">{t("Rengi", "Colour")}</span>
                <div>
                  {tones.map((c) => (
                    <button
                      key={c.name}
                      type="button"
                      title={n(c.name)}
                      aria-label={c.stok === false ? `${n(c.name)}, ${t("stokta yok", "out of stock")}` : n(c.name)}
                      aria-pressed={c.name === colorOf(toned!)?.name}
                      onClick={() => {
                        setAccColor((s) => ({ ...s, [toned!.id]: c.name }));
                        setAdded(false);
                      }}
                      className="serit-renk"
                    >
                      <span className={`renk ${c.stok === false ? "opacity-40" : ""}`} style={{ backgroundColor: c.hex }} />
                    </button>
                  ))}
                </div>
                <span aria-hidden className="serit-ad">{n(colorOf(toned!)?.name ?? "")}</span>
              </div>
            )}
            <div className="flex gap-3">
              <button type="button" onClick={close} className="btn-secondary text-nar">
                {t("Geri", "Back")}
              </button>
              <button type="button" onClick={close} className="btn-primary flex-1">
                {t("Tamam", "Done")}
              </button>
            </div>
          </div>
        </section>
      )}
      {touring && screen === null && (
        <Tour
          t={t}
          onPanel={setPanel}
          onEnd={() => {
            setTouring(false);
            setPanel(false);
            setPointing(true);
          }}
        />
      )}
    </div>
  );
}

function Plus() {
  return (
    <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden>
      <path d="M12 5v14M5 12h14" />
    </svg>
  );
}

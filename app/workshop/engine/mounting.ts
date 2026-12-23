import {
  add,
  alignSegment,
  catenaryArch,
  apply,
  dist,
  dot,
  fromAngle,
  normalize,
  perp,
  pointAt,
  sub,
  type Arch,
  type Mat,
} from "./geometry.ts";
import {
  ANCHOR_PAIRS,
  type AccessoryAsset,
  type Anchor,
  type AnchorPair,
  type BagBody,
  type Box,
  type Mount,
  type Vec,
} from "./types.ts";

/*
 * Bir aksesuarın (kulp, askı, burs) bir çanta gövdesine nasıl takılacağını
 * hesaplar. Tüm sonuçlar GÖVDE GÖRSELİNİN piksel koordinatlarındadır.
 * Ölçek her zaman gerçek santimetreden gelir; böylece 20 cm'lik bir kulp
 * 40 cm'lik bir tote üzerinde gerçek oranıyla görünür.
 */

/** Takılma biçimine göre denenecek nokta çiftleri (öncelik sırasıyla). */
export const MOUNT_PAIRS: Record<Mount, AnchorPair[]> = {
  SEWN: ["handle", "back_handle", "mouth"],
  RIVET: ["handle", "back_handle", "mouth"],
  SCREW: ["handle", "back_handle", "mouth"],
  RING: ["handle", "ring", "mouth"],
  HOOK: ["ring", "handle"],
  LOOP_THROUGH: ["mouth", "handle"],
  FRAME: ["mouth"],
};

export interface AnchorPairMatch {
  pair: AnchorPair;
  left: Anchor;
  right: Anchor;
}

/** Askı (STRAP) önce yan halkalara takılır; halka yoksa sap noktalarına. */
const STRAP_PAIRS: AnchorPair[] = ["ring", "handle", "back_handle"];

type MountSpec = Pick<AccessoryAsset, "kind" | "mount">;

/** Aksesuarın türüne ve takılma biçimine göre denenecek nokta çiftleri. */
export const pairsFor = (asset: MountSpec): AnchorPair[] =>
  asset.kind === "STRAP"
    ? STRAP_PAIRS
    : asset.kind === "HANDLE"
      ? MOUNT_PAIRS[asset.mount]
      : []; // kapak, fermuar ve taban kendi noktalarını kullanır

export function findAnchorPair(bag: BagBody, asset: MountSpec): AnchorPairMatch | null {
  for (const pair of pairsFor(asset)) {
    const [l, r] = ANCHOR_PAIRS[pair];
    const left = bag.anchors.find((a) => a.role === l);
    const right = bag.anchors.find((a) => a.role === r);
    if (left && right) return { pair, left, right };
  }
  return null;
}

const flapAnchor = (bag: BagBody) => bag.anchors.find((a) => a.role === "flap_center") ?? null;

/** Bu gövdeye bu aksesuar takılabilir mi (gerekli noktalar işaretli mi)? */
export function canPlace(bag: BagBody, asset: MountSpec): boolean {
  if (asset.kind === "FLAP") return flapAnchor(bag) !== null;
  // Fermuar ve taban nokta yoksa gövde sınırına oturur: her gövdede çalışır.
  if (asset.kind === "ZIPPER" || asset.kind === "BASE") return true;
  return findAnchorPair(bag, asset) !== null;
}

/**
 * Fermuar ve tabanın oturduğu çizgi (gövde pikseli, soldan sağa). Fermuar:
 * ağız noktaları, yoksa gövde sınırının üst kenarı. Taban: taban noktaları,
 * yoksa gövde sınırının alt kenarı.
 */
export function edgeLine(bag: BagBody, which: "mouth" | "base"): { from: Vec; to: Vec; marked: boolean } {
  const [l, r] = ANCHOR_PAIRS[which];
  const left = bag.anchors.find((a) => a.role === l);
  const right = bag.anchors.find((a) => a.role === r);
  if (left && right) return { from: anchorPx(bag, left), to: anchorPx(bag, right), marked: true };
  const { x, y, w, h } = bag.bodyBox;
  const yy = (which === "mouth" ? y : y + h) * bag.imageHeight;
  return { from: { x: x * bag.imageWidth, y: yy }, to: { x: (x + w) * bag.imageWidth, y: yy }, marked: false };
}

/**
 * Kapağın dikişinin gövdedeki yeri: ağız noktaları varsa ağız çizgisinin
 * kapak ortası hizasındaki noktası, yoksa gövde sınırının üst kenarı.
 */
export function flapHinge(bag: BagBody, center: Vec): Vec {
  const ml = bag.anchors.find((a) => a.role === "mouth_left");
  const mr = bag.anchors.find((a) => a.role === "mouth_right");
  const c = anchorPx(bag, center);
  if (ml && mr) {
    const l = anchorPx(bag, ml);
    const r = anchorPx(bag, mr);
    const t = r.x === l.x ? 0.5 : Math.min(1, Math.max(0, (c.x - l.x) / (r.x - l.x)));
    return { x: c.x, y: l.y + (r.y - l.y) * t };
  }
  return { x: c.x, y: bag.bodyBox.y * bag.imageHeight };
}

/** Kapakta kilit ucunun hedefe uzaklık toleransı (cm). */
export const FLAP_TOLERANCE_CM = 1.5;

/** Gövde görselinde 1 cm kaç piksel (yatay ölçüden). */
export const pxPerCm = (bag: BagBody): number => (bag.bodyBox.w * bag.imageWidth) / bag.widthCm;

/**
 * Dikey ölçeğin yatayla uyumu (1 = kusursuz). Fotoğraf eğik çekildiyse ya da
 * ölçüler yanlış girildiyse 1'den sapar; yönetim panelinde uyarı olarak gösterilir.
 */
export const scaleConsistency = (bag: BagBody): number =>
  (bag.bodyBox.h * bag.imageHeight) / bag.heightCm / pxPerCm(bag);

export const anchorPx = (bag: BagBody, a: Vec): Vec => ({ x: a.x * bag.imageWidth, y: a.y * bag.imageHeight });
export const assetPx = (asset: AccessoryAsset, p: Vec): Vec => ({
  x: p.x * asset.imageWidth,
  y: p.y * asset.imageHeight,
});

/** Fermuar ve tabanda boy farkı toleransı (cm): en az 1 cm ya da çizginin %5'i. */
export const lineTolerance = (spanCm: number): number => Math.max(1, spanCm * 0.05);


export type FitStatus = "ok" | "wide" | "narrow" | "short" | "no_anchor";

export interface Fit {
  status: FitStatus;
  /** Gövdedeki iki takma noktası arası (cm). */
  anchorSpanCm: number;
  /** Aksesuarın uçları arası (RIGID) ya da toplam boyu (FLEXIBLE), cm. */
  accessoryCm: number;
  /** RIGID: aksesuar − gövde farkı (cm). Pozitif = kulp daha geniş. */
  deltaCm: number;
  /** FLEXIBLE: kemerin gövdedeki noktalardan yüksekliği (cm). */
  riseCm?: number;
}

export type Placement =
  | { kind: "rigid"; match: AnchorPairMatch; transform: Mat; fit: Fit }
  | {
      kind: "flap";
      /** Dikiş ortası ve kilit noktası hedefi (gövde pikseli). */
      hinge: Vec;
      target: Vec;
      transform: Mat;
      fit: Fit;
    }
  | {
      /** Fermuar: ağız çizgisinin ortasına düz oturur. */
      kind: "line";
      from: Vec;
      to: Vec;
      /** Nokta işaretli değil, gövde sınırı kullanıldı. */
      fallback: boolean;
      transform: Mat;
      fit: Fit;
    }
  | {
      /** Taban: önden görünmez, alttan görünümde (cm ölçekli) çizilir. */
      kind: "base";
      view: BottomView;
      fit: Fit;
    }
  | {
      kind: "flexible";
      match: AnchorPairMatch;
      arch: Arch;
      /** Aksesuar görselinin 1 pikseli gövdede kaç piksel. */
      scale: number;
      fit: Fit;
    }
  | { kind: "none"; fit: Fit };

/**
 * Sert aksesuarda kabul edilebilir fark: burs ağza tam oturmalı (0,5 cm);
 * kulplarda gövde noktaları zaten "öneri" olduğu için %10 ya da 1,5 cm.
 */
export function rigidTolerance(mount: Mount, anchorSpanCm: number): number {
  if (mount === "FRAME") return 0.5;
  return Math.max(1.5, anchorSpanCm * 0.1);
}

/**
 * Kapak: dikiş ortası (ends[0]) gövdenin üst kenarına oturur, kapak "kapak
 * ortası" noktasına doğru iner. Boy gerçek cm'den gelir; kilit ucu (ends[1])
 * hedefe yetişmezse ya da taşarsa uyum durumu bunu söyler.
 */
function placeFlap(bag: BagBody, asset: AccessoryAsset): Placement {
  const center = flapAnchor(bag);
  if (!center) {
    return { kind: "none", fit: { status: "no_anchor", anchorSpanCm: 0, accessoryCm: asset.lengthCm, deltaCm: 0 } };
  }
  const scalePx = pxPerCm(bag);
  const hinge = flapHinge(bag, center);
  const target = anchorPx(bag, center);
  const dropPx = dist(hinge, target);
  const dir = dropPx > 1e-6 ? normalize(sub(target, hinge)) : { x: 0, y: 1 };
  const lengthPx = asset.lengthCm * scalePx;
  const e0 = assetPx(asset, asset.ends[0]);
  const e1 = assetPx(asset, asset.ends[1]);
  const tip = add(hinge, { x: dir.x * lengthPx, y: dir.y * lengthPx });
  const dropCm = dropPx / scalePx;
  const deltaCm = asset.lengthCm - dropCm;
  const status: FitStatus = Math.abs(deltaCm) <= FLAP_TOLERANCE_CM ? "ok" : deltaCm > 0 ? "wide" : "narrow";
  return {
    kind: "flap",
    hinge,
    target,
    transform: alignSegment(e0, e1, hinge, tip, lengthPx / dist(e0, e1)),
    fit: { status, anchorSpanCm: dropCm, accessoryCm: asset.lengthCm, deltaCm },
  };
}

/**
 * Fermuar: görseldeki iki uç, ağız çizgisinin ortasında gerçek boyu kadar bir
 * parçaya hizalanır (fermuar ağızdan kısaysa ortada durur).
 */
function placeLine(bag: BagBody, asset: AccessoryAsset): Placement {
  const { from, to, marked } = edgeLine(bag, "mouth");
  const scalePx = pxPerCm(bag);
  const spanPx = dist(from, to);
  const dir = spanPx > 1e-6 ? normalize(sub(to, from)) : { x: 1, y: 0 };
  const c = { x: (from.x + to.x) / 2, y: (from.y + to.y) / 2 };
  const half = (asset.lengthCm * scalePx) / 2;
  const a = { x: c.x - dir.x * half, y: c.y - dir.y * half };
  const b = { x: c.x + dir.x * half, y: c.y + dir.y * half };
  const e0 = assetPx(asset, asset.ends[0]);
  const e1 = assetPx(asset, asset.ends[1]);
  const transform = alignSegment(e0, e1, a, b, (2 * half) / dist(e0, e1));
  const spanCm = spanPx / scalePx;
  const deltaCm = asset.lengthCm - spanCm;
  const status: FitStatus = Math.abs(deltaCm) <= lineTolerance(spanCm) ? "ok" : deltaCm > 0 ? "wide" : "narrow";
  return {
    kind: "line",
    from,
    to,
    fallback: !marked,
    transform,
    fit: { status, anchorSpanCm: spanCm, accessoryCm: asset.lengthCm, deltaCm },
  };
}

/**
 * Çantanın alttan görünümü: gövdenin taban izi (en × derinlik, cm) ve tabanın
 * ona oturuşu. Koordinatlar santimetredir, orijin izin ortası, x gövdenin
 * eni boyunca. Taban fotoğrafı üstten çekilir; uzun ekseni (ends) gövdenin
 * enine hizalanır, ölçek gerçek boydan gelir, derinlik görselin oranından.
 */
export interface BottomView {
  /** Taban izinin eni: taban noktaları arası, yoksa gövde sınırının eni (cm). */
  widthCm: number;
  /** Gövde derinliği (cm); gövdede girilmemişse null. */
  depthCm: number | null;
  /** En taban noktalarından mı ölçüldü. */
  widthFromMarks: boolean;
  /** Taban görseli pikseli → cm (iz ortası orijin). */
  transform: Mat;
  /** Görselin 1 pikseli kaç cm. */
  cmPerPx: number;
}

export function bottomView(bag: BagBody, asset: AccessoryAsset): BottomView {
  const { from, to, marked } = edgeLine(bag, "base");
  const widthCm = dist(from, to) / pxPerCm(bag);
  const e0 = assetPx(asset, asset.ends[0]);
  const e1 = assetPx(asset, asset.ends[1]);
  const half = asset.lengthCm / 2;
  const cmPerPx = asset.lengthCm / dist(e0, e1);
  return {
    widthCm,
    depthCm: bag.depthCm ?? null,
    widthFromMarks: marked,
    transform: alignSegment(e0, e1, { x: -half, y: 0 }, { x: half, y: 0 }, cmPerPx),
    cmPerPx,
  };
}

export interface BaseFit {
  status: "ok" | "warn";
  /** Taban − iz farkı (cm); pozitif = taban büyük. */
  widthDeltaCm: number;
  depthDeltaCm: number | null;
}

/** Tabanın ize uyumu: en ve (biliniyorsa) derinlik farkı lineTolerance içinde mi. */
export function baseFit(view: BottomView, baseWidthCm: number, baseDepthCm: number | null): BaseFit {
  const widthDeltaCm = baseWidthCm - view.widthCm;
  const depthDeltaCm = view.depthCm != null && baseDepthCm != null ? baseDepthCm - view.depthCm : null;
  const ok =
    Math.abs(widthDeltaCm) <= lineTolerance(view.widthCm) &&
    (depthDeltaCm == null || Math.abs(depthDeltaCm) <= lineTolerance(view.depthCm ?? 0));
  return { status: ok ? "ok" : "warn", widthDeltaCm, depthDeltaCm };
}

function placeBase(bag: BagBody, asset: AccessoryAsset): Placement {
  const view = bottomView(bag, asset);
  const deltaCm = asset.lengthCm - view.widthCm;
  const status: FitStatus =
    Math.abs(deltaCm) <= lineTolerance(view.widthCm) ? "ok" : deltaCm > 0 ? "wide" : "narrow";
  return { kind: "base", view, fit: { status, anchorSpanCm: view.widthCm, accessoryCm: asset.lengthCm, deltaCm } };
}

export function placeAccessory(bag: BagBody, asset: AccessoryAsset): Placement {
  if (asset.kind === "FLAP") return placeFlap(bag, asset);
  if (asset.kind === "ZIPPER") return placeLine(bag, asset);
  if (asset.kind === "BASE") return placeBase(bag, asset);
  const match = findAnchorPair(bag, asset);
  const scalePx = pxPerCm(bag);
  if (!match) {
    return { kind: "none", fit: { status: "no_anchor", anchorSpanCm: 0, accessoryCm: asset.lengthCm, deltaCm: 0 } };
  }

  const p0 = anchorPx(bag, match.left);
  const p1 = anchorPx(bag, match.right);
  const e0 = assetPx(asset, asset.ends[0]);
  const e1 = assetPx(asset, asset.ends[1]);
  const anchorSpanCm = dist(p0, p1) / scalePx;
  const endSpanPx = dist(e0, e1);

  if (asset.rigidity === "RIGID") {
    const scale = (asset.lengthCm * scalePx) / endSpanPx;
    const deltaCm = asset.lengthCm - anchorSpanCm;
    const tol = rigidTolerance(asset.mount, anchorSpanCm);
    const status: FitStatus = Math.abs(deltaCm) <= tol ? "ok" : deltaCm > 0 ? "wide" : "narrow";
    return {
      kind: "rigid",
      match,
      transform: alignSegment(e0, e1, p0, p1, scale),
      fit: { status, anchorSpanCm, accessoryCm: asset.lengthCm, deltaCm },
    };
  }

  // Esnek: uçlar tam noktalara oturur, aradaki boy kadar kemer kalkar.
  const outward = normalize(add(fromAngle(match.left.angle), fromAngle(match.right.angle)));
  const lengthPx = asset.lengthCm * scalePx;
  const arch = catenaryArch(p0, p1, lengthPx, outward.x === 0 && outward.y === 0 ? { x: 0, y: -1 } : outward, 96);
  return {
    kind: "flexible",
    match,
    arch,
    scale: lengthPx / endSpanPx,
    fit: {
      status: arch.taut ? "short" : "ok",
      anchorSpanCm,
      accessoryCm: asset.lengthCm,
      deltaCm: asset.lengthCm - anchorSpanCm,
      riseCm: arch.rise / scalePx,
    },
  };
}

/**
 * Aksesuar görselinin uçları birleştiren eksene göre çerçevesi: u eksen
 * boyunca (e0'dan), w eksene dik mesafe. Esnek çizim ve sınır hesabı bunu
 * paylaşır.
 */
export interface AssetFrame {
  e0: Vec;
  dir: Vec;
  nrm: Vec;
  uMin: number;
  uMax: number;
  wMin: number;
  wMax: number;
}

export function assetFrame(asset: AccessoryAsset): AssetFrame {
  const e0 = assetPx(asset, asset.ends[0]);
  const e1 = assetPx(asset, asset.ends[1]);
  const dir = normalize(sub(e1, e0));
  const nrm = perp(dir);
  const corners: Vec[] = [
    { x: 0, y: 0 },
    { x: asset.imageWidth, y: 0 },
    { x: 0, y: asset.imageHeight },
    { x: asset.imageWidth, y: asset.imageHeight },
  ];
  const us = corners.map((c) => dot(sub(c, e0), dir));
  const ws = corners.map((c) => dot(sub(c, e0), nrm));
  return {
    e0,
    dir,
    nrm,
    uMin: Math.min(...us),
    uMax: Math.max(...us),
    wMin: Math.min(...ws),
    wMax: Math.max(...ws),
  };
}

/**
 * Esnek aksesuarda kaynak görsel noktasının gövdedeki yeri. Nokta, uçları
 * birleştiren eksene göre (u: eksen boyunca, w: eksene dik) ifade edilir;
 * u kemer üzerinde yay uzunluğuna, w kemerin o noktadaki normaline taşınır.
 * Böylece kayışın kalınlığı korunur, dış kenar bükümde doğal olarak uzar.
 */
export function flexiblePoint(
  placement: Extract<Placement, { kind: "flexible" }>,
  u: number,
  w: number,
): Vec {
  const k = placement.scale;
  const at = pointAt(placement.arch, u * k);
  const n = perp(at.t);
  return { x: at.p.x + n.x * w * k, y: at.p.y + n.y * w * k };
}

/** Kaynak görseldeki (x, y) noktasının çerçeve koordinatı (u, w). */
export function frameCoords(frame: AssetFrame, p: Vec): { u: number; w: number } {
  const d = sub(p, frame.e0);
  return { u: dot(d, frame.dir), w: dot(d, frame.nrm) };
}

/**
 * Yerleşen aksesuarın gövde pikselindeki kapsayan kutusu (x, y, w, h).
 * Önizleme tuvali bunu gövdeyle birleştirerek büyür; uzun askılar kesilmez.
 * Görselin saydam kenarları da dahildir, yani kutu biraz cömerttir.
 */
export function placementBounds(asset: AccessoryAsset, placement: Placement): Box | null {
  const pts: Vec[] = [];
  if (placement.kind === "rigid" || placement.kind === "flap" || placement.kind === "line") {
    const { imageWidth: W, imageHeight: H } = asset;
    for (const c of [
      { x: 0, y: 0 },
      { x: W, y: 0 },
      { x: 0, y: H },
      { x: W, y: H },
    ])
      pts.push(apply(placement.transform, c));
  } else if (placement.kind === "flexible") {
    // Çizimle aynı eşleme: çerçevenin iki uzun kenarı boyunca örnekle.
    const f = assetFrame(asset);
    const N = 64;
    for (let i = 0; i <= N; i++) {
      const u = f.uMin + ((f.uMax - f.uMin) * i) / N;
      pts.push(flexiblePoint(placement, u, f.wMin), flexiblePoint(placement, u, f.wMax));
    }
  } else {
    return null;
  }
  const xs = pts.map((p) => p.x);
  const ys = pts.map((p) => p.y);
  const x = Math.min(...xs);
  const y = Math.min(...ys);
  return { x, y, w: Math.max(...xs) - x, h: Math.max(...ys) - y };
}

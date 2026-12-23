/*
 * Atölye motorunun veri tipleri. React'ten ve tarayıcıdan bağımsızdır;
 * Node'un test koşucusunda da çalışır. Listeler backend'deki
 * backend-karargah/utils/workshop.ts ile aynı kalmalı.
 *
 * Koordinat kuralı: görsele göre normalize (0-1), x sağa, y aşağı artar.
 * Açılar derece; 0 = sağ, -90 = yukarı (ekran koordinatı).
 */

export interface Vec {
  x: number;
  y: number;
}

export interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

export const ANCHOR_ROLES = [
  "handle_left",
  "handle_right",
  "back_handle_left",
  "back_handle_right",
  "ring_left",
  "ring_right",
  "mouth_left",
  "mouth_right",
  "flap_center",
  "base_left",
  "base_right",
] as const;
export type AnchorRole = (typeof ANCHOR_ROLES)[number];

/** Çift olarak kullanılan takma noktaları (sol, sağ). */
export const ANCHOR_PAIRS = {
  handle: ["handle_left", "handle_right"],
  back_handle: ["back_handle_left", "back_handle_right"],
  ring: ["ring_left", "ring_right"],
  mouth: ["mouth_left", "mouth_right"],
  base: ["base_left", "base_right"],
} as const satisfies Record<string, readonly [AnchorRole, AnchorRole]>;
export type AnchorPair = keyof typeof ANCHOR_PAIRS;

export interface Anchor extends Vec {
  role: AnchorRole;
  /** Noktadan dışarı bakan yön (derece). Kulp bu yöne doğru kalkar. */
  angle: number;
}

export const BAG_KINDS = [
  "tote",
  "shoulder",
  "baguette",
  "hobo",
  "bucket",
  "bowling",
  "box",
  "pouch",
  "messenger",
  "crossbody",
  "clutch",
  "basket",
  "knit",
  "macrame",
  "frame",
  "canvas",
] as const;
export type BagKind = (typeof BAG_KINDS)[number];

export const SIZE_LABELS = ["mini", "small", "medium", "large"] as const;
export type SizeLabel = (typeof SIZE_LABELS)[number];

export interface BagBody {
  id: string;
  name: string;
  kind: BagKind;
  material?: string | null;
  color?: string | null;
  sizeLabel?: SizeLabel | null;
  widthCm: number;
  heightCm: number;
  depthCm?: number | null;
  view: string;
  imageUrl: string;
  imageWidth: number;
  imageHeight: number;
  /** Gövdenin görseldeki sınırı. Gerçek ölçek (px/cm) buradan hesaplanır. */
  bodyBox: Box;
  anchors: Anchor[];
  isTest: boolean;
  published: boolean;
  sortOrder: number;
  catalogRef?: string | null;
}

export const MOUNTS = ["SEWN", "RIVET", "SCREW", "RING", "HOOK", "LOOP_THROUGH", "FRAME"] as const;
export type Mount = (typeof MOUNTS)[number];

export const RIGIDITIES = ["RIGID", "FLEXIBLE"] as const;
export type Rigidity = (typeof RIGIDITIES)[number];

/**
 * Aksesuarın atölyedeki rolü. HANDLE: sap noktalarına kulp; STRAP: yan
 * halkalara uzun askı (her zaman esnek); FLAP: gövdenin önüne kapanan kapak
 * (her zaman sert; dikiş üst kenara, kilit ucu "kapak ortası" noktasına).
 * ZIPPER: ağız çizgisinin ortasına düz oturan fermuar; BASE: gövdenin altına
 * oturan taban (ikisi de sert; nokta işaretli değilse gövde sınırı kullanılır).
 */
export const ACCESSORY_KINDS = ["HANDLE", "STRAP", "FLAP", "ZIPPER", "BASE"] as const;
export type AccessoryKind = (typeof ACCESSORY_KINDS)[number];

export interface AccessoryAsset {
  id?: string;
  catalogRef: string;
  /** Set ürünlerde parça sırası (0, 1, 2...); tek parçalı üründe 0. */
  part: number;
  kind: AccessoryKind;
  imageUrl: string;
  imageWidth: number;
  imageHeight: number;
  mount: Mount;
  rigidity: Rigidity;
  /** RIGID: iki uç arası düz mesafe. FLEXIBLE: kulbun uçtan uca toplam boyu. FLAP: dikişten kilide boy. ZIPPER/BASE: uçtan uca boy. */
  lengthCm: number;
  /** Görseldeki iki takılma ucu: [sol, sağ]. Kapakta [dikiş ortası, kilit ucu]; tabanda uzun eksenin iki ucu (üstten fotoğraf). */
  ends: [Vec, Vec];
  published: boolean;
}

/**
 * Çanta ipleri (gövde malzemesi). İpin ürün fotoğrafı yumak ya da renk
 * kartelasıdır, kullanılabilir geometrisi yoktur: gövdeye yapıştırılmaz.
 * Seçilince gövde o iple örülmüş gibi yeniden çizilir (bkz. engine/material.ts).
 */
export const YARN_TYPES = [
  "kagit_ip",
  "rafya",
  "makrome",
  "kadife",
  "kuzu",
  "penye",
  "puff",
  "ribbon",
  "supra",
  "metalik",
  "kurk",
] as const;
export type YarnType = (typeof YARN_TYPES)[number];

export interface YarnSwatch {
  name?: string | null;
  /** #rrggbb */
  hex: string;
}

/** Bir katalog ürününün (ip) atölyedeki malzeme kaydı. */
export interface YarnMaterial {
  id?: string;
  catalogRef: string;
  yarn: YarnType;
  /** Renk seçenekleri (en az bir). */
  swatches: YarnSwatch[];
  published: boolean;
}

/** Gövdeye uygulanan malzeme: ip türü + seçilen renk (#rrggbb). */
export interface BodyMaterial {
  yarn: YarnType;
  hex: string;
}

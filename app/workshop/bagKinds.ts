import type { AccessoryKind, Anchor, AnchorRole, BagKind, Box, Mount, Rigidity, SizeLabel, YarnType } from "./engine/types";

/*
 * Gövde türleri sözlüğü (araştırma: ATOLYE-PLAN.md Ek A.4).
 * Şablon noktaları gövde sınırına (bodyBox) göre 0-1'dir; yeni bir gövde
 * fotoğrafı için başlangıç önerisidir, yönetim panelinde düzeltilir.
 */

type TemplateAnchor = { role: AnchorRole; x: number; y: number; angle: number };

export interface BagKindInfo {
  kind: BagKind;
  label: string;
  description: string;
  /** Tipik ölçü (cm): en × boy × derinlik. */
  defaultCm: { width: number; height: number; depth: number };
  /** İlk set: önce çekilecek / öncelikli türler. */
  firstSet: boolean;
  template: TemplateAnchor[];
}

const UP = -90;

const handles = (dx: number, y = 0): TemplateAnchor[] => [
  { role: "handle_left", x: 0.5 - dx, y, angle: UP },
  { role: "handle_right", x: 0.5 + dx, y, angle: UP },
];
const rings = (x: number, y: number, angle = UP): TemplateAnchor[] => [
  { role: "ring_left", x, y, angle },
  { role: "ring_right", x: 1 - x, y, angle: angle === UP ? UP : -180 - angle },
];
const mouth = (x: number, y = 0): TemplateAnchor[] => [
  { role: "mouth_left", x, y, angle: UP },
  { role: "mouth_right", x: 1 - x, y, angle: UP },
];

export const BAG_KIND_INFO: Record<BagKind, BagKindInfo> = {
  tote: {
    kind: "tote", label: "Tote / Shopper", description: "Geniş, açık ağızlı dikdörtgen gövde",
    defaultCm: { width: 40, height: 33, depth: 14 }, firstSet: true,
    template: [...handles(0.22), ...mouth(0)],
  },
  shoulder: {
    kind: "shoulder", label: "Omuz çantası", description: "Orta boy, yumuşak dikdörtgen gövde",
    defaultCm: { width: 30, height: 22, depth: 11 }, firstSet: true,
    template: [...handles(0.22), ...rings(0.04, 0.04)],
  },
  baguette: {
    kind: "baguette", label: "Baget", description: "Yatay uzun, küçük gövde; kısa omuz sapı uçlardan takılır",
    defaultCm: { width: 27, height: 13, depth: 7 }, firstSet: true,
    template: [...handles(0.36, 0.06), ...rings(0.03, 0.18)],
  },
  hobo: {
    kind: "hobo", label: "Hobo / Yarım ay", description: "Hilal biçimli, sarkık gövde; sap iki uçtan takılır",
    defaultCm: { width: 36, height: 28, depth: 12 }, firstSet: true,
    template: [
      { role: "handle_left", x: 0.08, y: 0, angle: -100 },
      { role: "handle_right", x: 0.92, y: 0, angle: -80 },
    ],
  },
  bucket: {
    kind: "bucket", label: "Kova", description: "Silindir gövde, büzgülü ağız",
    defaultCm: { width: 23, height: 28, depth: 23 }, firstSet: true,
    template: [...handles(0.3, 0.04), ...mouth(0.02, 0.04), ...rings(0.0, 0.06)],
  },
  bowling: {
    kind: "bowling", label: "Bowling / Doktor", description: "Kubbe üstlü gövde",
    defaultCm: { width: 30, height: 22, depth: 14 }, firstSet: false,
    template: [...handles(0.2, 0.02), ...rings(0.08, 0.3)],
  },
  box: {
    kind: "box", label: "Box / Sandık", description: "Sert kutu gövde",
    defaultCm: { width: 20, height: 15, depth: 8 }, firstSet: false,
    template: [...handles(0.2), ...rings(0.02, 0.04)],
  },
  pouch: {
    kind: "pouch", label: "Kese / Büzgü", description: "Büzgü ipli torba",
    defaultCm: { width: 22, height: 27, depth: 12 }, firstSet: false,
    template: [...handles(0.28, 0.03), ...mouth(0.05, 0.03)],
  },
  messenger: {
    kind: "messenger", label: "Postacı / Kapaklı", description: "Kapaklı dikdörtgen; uzun askı yan halkalardan",
    defaultCm: { width: 28, height: 20, depth: 9 }, firstSet: true,
    template: [...handles(0.2), ...rings(0.0, 0.05), { role: "flap_center", x: 0.5, y: 0.62, angle: 90 }],
  },
  crossbody: {
    kind: "crossbody", label: "Çapraz / Kamera", description: "Küçük gövde; askı yan halkalardan",
    defaultCm: { width: 21, height: 14, depth: 7 }, firstSet: true,
    template: [...rings(0.02, 0.06), ...handles(0.25)],
  },
  clutch: {
    kind: "clutch", label: "Clutch / Portföy / Zarf", description: "Yassı, kapaklı gövde",
    defaultCm: { width: 28, height: 16, depth: 3 }, firstSet: false,
    template: [...rings(0.0, 0.1), { role: "flap_center", x: 0.5, y: 0.55, angle: 90 }],
  },
  basket: {
    kind: "basket", label: "Hasır / Plaj sepeti", description: "Oval sepet gövde",
    defaultCm: { width: 40, height: 32, depth: 18 }, firstSet: true,
    template: [...handles(0.24, 0.02), ...mouth(0.01, 0.02)],
  },
  knit: {
    kind: "knit", label: "Örgü çanta (kağıt ip / rafya)", description: "El örgüsü yumuşak gövde",
    defaultCm: { width: 32, height: 28, depth: 10 }, firstSet: true,
    template: [...handles(0.24), ...mouth(0)],
  },
  macrame: {
    kind: "macrame", label: "Makrome çanta", description: "Düğüm ağı dokulu torba",
    defaultCm: { width: 28, height: 32, depth: 8 }, firstSet: true,
    template: [...handles(0.24), ...mouth(0.04)],
  },
  frame: {
    kind: "frame", label: "Burslu çanta", description: "Büzgülü gövde, ağzı burs (çerçeve) ile kapanır",
    defaultCm: { width: 28, height: 22, depth: 10 }, firstSet: true,
    template: [...handles(0.36), ...mouth(0.14)],
  },
  canvas: {
    kind: "canvas", label: "Kanvas çanta", description: "Düz dikdörtgen bez/kanvas gövde",
    defaultCm: { width: 38, height: 38, depth: 0 }, firstSet: false,
    template: [...handles(0.2), ...mouth(0)],
  },
};

export const SIZE_LABEL_TEXT: Record<SizeLabel, string> = {
  mini: "Mini",
  small: "Küçük",
  medium: "Orta",
  large: "Büyük",
};

export const MOUNT_INFO: Record<Mount, { label: string; hint: string; defaultRigidity: Rigidity }> = {
  SEWN: { label: "Dikmeli", hint: "Kulbun ucu gövdeye dikilir", defaultRigidity: "FLEXIBLE" },
  RIVET: { label: "Kovanlı / çivili", hint: "Çivi kovanı veya metal ayakla tutturulur", defaultRigidity: "FLEXIBLE" },
  SCREW: { label: "Vidalı", hint: "Vidayla tutturulan sert kulp", defaultRigidity: "RIGID" },
  RING: { label: "Troklu / halkalı", hint: "Trok veya halkalardan geçirilir", defaultRigidity: "FLEXIBLE" },
  HOOK: { label: "Kancalı", hint: "Kanca / karabina ile yan halkalara asılır", defaultRigidity: "FLEXIBLE" },
  LOOP_THROUGH: { label: "Halkadan geçme", hint: "Gövdenin üst kumaşı kulbun içinden geçer (D model, yuvarlak)", defaultRigidity: "RIGID" },
  FRAME: { label: "Burs (çerçeve)", hint: "Çanta ağzına oturan çerçeve", defaultRigidity: "RIGID" },
};

/** Aksesuar türleri: yönetim panelindeki ad ve açıklama. */
export const ACCESSORY_KIND_INFO: Record<AccessoryKind, { label: string; hint: string }> = {
  HANDLE: { label: "Kulp", hint: "Sap noktalarına takılır; sert ya da esnek" },
  STRAP: { label: "Askı (omuz / kolon)", hint: "Yan halkalara takılan uzun, esnek kayış; halka yoksa sap noktalarına" },
  FLAP: {
    label: "Kapak",
    hint: "Gövdenin önüne kapanır: dikiş üst kenara, kilit ucu gövdedeki \"kapak ortası\" noktasına",
  },
  ZIPPER: {
    label: "Fermuar",
    hint: "Ağız çizgisinin ortasına düz oturur; ağız noktaları yoksa gövdenin üst kenarına",
  },
  BASE: {
    label: "Taban",
    hint: "Üstten çekilmiş taban gövdenin altına oturur; önden kenarı görünür. Taban noktaları yoksa gövdenin alt kenarı",
  },
};

export const ANCHOR_ROLE_TEXT: Record<AnchorRole, string> = {
  handle_left: "Sap sol",
  handle_right: "Sap sağ",
  back_handle_left: "Arka sap sol",
  back_handle_right: "Arka sap sağ",
  ring_left: "Halka sol",
  ring_right: "Halka sağ",
  mouth_left: "Ağız sol",
  mouth_right: "Ağız sağ",
  flap_center: "Kapak ortası",
  base_left: "Taban sol",
  base_right: "Taban sağ",
};

/** Tür şablonunu gövde sınırına yerleştirip görsel koordinatlarına çevirir. */
export function templateAnchors(kind: BagKind, bodyBox: Box): Anchor[] {
  return BAG_KIND_INFO[kind].template.map((a) => ({
    role: a.role,
    angle: a.angle,
    x: bodyBox.x + a.x * bodyBox.w,
    y: bodyBox.y + a.y * bodyBox.h,
  }));
}

/** Çanta ipi türleri: ad, dokunun kısa tarifi ve ürün adında aranan sözcükler. */
export const YARN_INFO: Record<YarnType, { label: string; hint: string; words: string[] }> = {
  kagit_ip: { label: "Kağıt ip", hint: "Sık tığ işi sıraları, bükümlü mat ip", words: ["kağıt", "kagit"] },
  rafya: { label: "Rafya", hint: "Tığ işi, yassı ve hafif parlak lifli şerit", words: ["rafya", "raffia"] },
  makrome: { label: "Makrome", hint: "Çapraz kordonlar ve düğümler, aralardan arka yüz görünür", words: ["makrome", "macrame"] },
  kadife: { label: "Kadife ip", hint: "Yumuşak, tüylü örgü; hafif parlak", words: ["kadife", "velvet", "şönil", "chenille"] },
  kuzu: { label: "Kuzu (bukle) ip", hint: "Kıvırcık halkalarla kaplı yumuşak yüzey", words: ["kuzu", "bukle", "boucle", "teddy"] },
  penye: { label: "Penye ip", hint: "Kalın, mat, iri ilmekli örgü", words: ["penye", "t-shirt", "tişört"] },
  puff: { label: "Puff ip", hint: "Çok iri, kabarık ilmekler", words: ["puff", "puf", "alize puffy"] },
  ribbon: { label: "Ribbon (kurdele) ip", hint: "Yassı, parlak şerit örgü", words: ["ribbon", "kurdele", "saten"] },
  supra: { label: "Supra ip", hint: "Kalın, belirgin bükümlü kordon, tığ işi", words: ["supra", "kordon"] },
  metalik: { label: "Simli / metalik ip", hint: "Tığ işi, parlak sırtlar ve sim parıltısı", words: ["simli", "metalik", "lame"] },
  kurk: { label: "Kürk ip", hint: "Uzun tüylü, aşağı akan yumuşak yüzey", words: ["kürk", "kurk", "peluş", "tüylü"] },
};

/** Ürün adından ip türü tahmini (yönetim panelinde başlangıç önerisi). */
export function guessYarn(name: string): YarnType | null {
  const n = name.toLocaleLowerCase("tr");
  for (const [yarn, info] of Object.entries(YARN_INFO) as [YarnType, (typeof YARN_INFO)[YarnType]][]) {
    if (info.words.some((w) => n.includes(w))) return yarn;
  }
  return null;
}

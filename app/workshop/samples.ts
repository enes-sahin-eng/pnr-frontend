import type { AccessoryAsset } from "./engine/types";
import type { SceneItem } from "./render";

/*
 * Yönetim panelinde gövdeleri denemek için canvas'ta çizilen ÖRNEK aksesuarlar.
 * Gerçek ürün değildir, kaydedilmez. Gerçek kulplar işaretlenene kadar bir
 * gövdenin takma noktalarının doğru olup olmadığını görmeye yarar.
 */

export interface SampleItem extends SceneItem {
  id: string;
  label: string;
}

const PX_PER_CM = 30;

function canvas(wCm: number, hCm: number) {
  const c = document.createElement("canvas");
  c.width = Math.round(wCm * PX_PER_CM);
  c.height = Math.round(hCm * PX_PER_CM);
  const ctx = c.getContext("2d");
  if (!ctx) throw new Error("Canvas desteklenmiyor");
  return { c, ctx };
}

/** 18 cm'lik ∩ biçimli akrilik kulp (sert, dikmeli). */
function rigidHandle(): SampleItem {
  const { c, ctx } = canvas(22, 12);
  const k = PX_PER_CM;
  const grad = ctx.createLinearGradient(0, 0, c.width, c.height);
  grad.addColorStop(0, "rgba(214, 170, 96, 0.95)");
  grad.addColorStop(0.5, "rgba(244, 214, 150, 0.95)");
  grad.addColorStop(1, "rgba(160, 112, 50, 0.95)");
  ctx.strokeStyle = grad;
  ctx.lineWidth = 1.4 * k;
  ctx.lineCap = "round";
  ctx.beginPath();
  // Uçlar: (2, 11) ve (20, 11) cm → aralık 18 cm.
  ctx.moveTo(2 * k, 11 * k);
  ctx.bezierCurveTo(2 * k, -1.5 * k, 20 * k, -1.5 * k, 20 * k, 11 * k);
  ctx.stroke();
  ctx.strokeStyle = "rgba(255,255,255,0.45)";
  ctx.lineWidth = 0.3 * k;
  ctx.beginPath();
  ctx.moveTo(2.3 * k, 10 * k);
  ctx.bezierCurveTo(2.6 * k, -0.5 * k, 19.4 * k, -0.5 * k, 19.7 * k, 10 * k);
  ctx.stroke();
  const asset: AccessoryAsset = {
    catalogRef: "sample-rigid",
    part: 0,
    kind: "HANDLE",
    imageUrl: "",
    imageWidth: c.width,
    imageHeight: c.height,
    mount: "SEWN",
    rigidity: "RIGID",
    lengthCm: 18,
    ends: [
      { x: 2 / 22, y: 11 / 12 },
      { x: 20 / 22, y: 11 / 12 },
    ],
    published: false,
  };
  return { id: "sample-rigid", label: "Örnek: 18 cm akrilik kulp (sert)", asset, image: c };
}

/** 55 cm'lik deri kayış (esnek, troklu): düz yatırılmış görsel. */
function flexibleStrap(): SampleItem {
  const { c, ctx } = canvas(58, 3);
  const k = PX_PER_CM;
  const y = 1.5 * k;
  const h = 1.6 * k;
  const grad = ctx.createLinearGradient(0, y - h / 2, 0, y + h / 2);
  grad.addColorStop(0, "#5a3218");
  grad.addColorStop(0.45, "#8a5430");
  grad.addColorStop(1, "#3e2010");
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.roundRect(1.5 * k, y - h / 2, 55 * k, h, 0.5 * k);
  ctx.fill();
  ctx.setLineDash([0.25 * k, 0.15 * k]);
  ctx.strokeStyle = "rgba(240, 220, 190, 0.8)";
  ctx.lineWidth = 0.06 * k;
  for (const dy of [-0.55, 0.55]) {
    ctx.beginPath();
    ctx.moveTo(2 * k, y + dy * k);
    ctx.lineTo(56 * k, y + dy * k);
    ctx.stroke();
  }
  const asset: AccessoryAsset = {
    catalogRef: "sample-flexible",
    part: 0,
    kind: "HANDLE",
    imageUrl: "",
    imageWidth: c.width,
    imageHeight: c.height,
    mount: "RING",
    rigidity: "FLEXIBLE",
    lengthCm: 55,
    ends: [
      { x: 1.5 / 58, y: 0.5 },
      { x: 56.5 / 58, y: 0.5 },
    ],
    published: false,
  };
  return { id: "sample-flexible", label: "Örnek: 55 cm deri kayış (esnek)", asset, image: c };
}

/** 20 cm burs (çerçeve). */
function frameBar(): SampleItem {
  const { c, ctx } = canvas(24, 9);
  const k = PX_PER_CM;
  const grad = ctx.createLinearGradient(0, 0, 0, c.height);
  grad.addColorStop(0, "#f4dc8a");
  grad.addColorStop(0.5, "#c79a35");
  grad.addColorStop(1, "#8f6a1c");
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.roundRect(2 * k, 7 * k, 20 * k, 1.2 * k, 0.4 * k);
  ctx.fill();
  ctx.strokeStyle = grad;
  ctx.lineWidth = 0.9 * k;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(4 * k, 7.2 * k);
  ctx.bezierCurveTo(4 * k, 0.5 * k, 20 * k, 0.5 * k, 20 * k, 7.2 * k);
  ctx.stroke();
  const asset: AccessoryAsset = {
    catalogRef: "sample-frame",
    part: 0,
    kind: "HANDLE",
    imageUrl: "",
    imageWidth: c.width,
    imageHeight: c.height,
    mount: "FRAME",
    rigidity: "RIGID",
    lengthCm: 20,
    ends: [
      { x: 2 / 24, y: 7.6 / 9 },
      { x: 22 / 24, y: 7.6 / 9 },
    ],
    published: false,
  };
  return { id: "sample-frame", label: "Örnek: 20 cm kulplu burs", asset, image: c };
}

/** 110 cm omuz / kolon askısı: ince kayış, uçlarında metal kanca. */
function shoulderStrap(): SampleItem {
  const { c, ctx } = canvas(114, 3);
  const k = PX_PER_CM;
  const y = 1.5 * k;
  ctx.fillStyle = "#2f2a26";
  ctx.beginPath();
  ctx.roundRect(3 * k, y - 0.55 * k, 108 * k, 1.1 * k, 0.3 * k);
  ctx.fill();
  // Kancalar: uçta kısa gri parça.
  ctx.fillStyle = "#b9b4ad";
  for (const x of [1, 110]) {
    ctx.beginPath();
    ctx.roundRect(x * k, y - 0.6 * k, 3 * k, 1.2 * k, 0.5 * k);
    ctx.fill();
  }
  const asset: AccessoryAsset = {
    catalogRef: "sample-strap",
    part: 0,
    kind: "STRAP",
    imageUrl: "",
    imageWidth: c.width,
    imageHeight: c.height,
    mount: "HOOK",
    rigidity: "FLEXIBLE",
    lengthCm: 110,
    ends: [
      { x: 2 / 114, y: 0.5 },
      { x: 112 / 114, y: 0.5 },
    ],
    published: false,
  };
  return { id: "sample-strap", label: "Örnek: 110 cm omuz askısı", asset, image: c };
}

/** 24 × 12 cm deri kapak; alt ucunda kilit. */
function leatherFlap(): SampleItem {
  const { c, ctx } = canvas(26, 13);
  const k = PX_PER_CM;
  const grad = ctx.createLinearGradient(0, 0, 0, c.height);
  grad.addColorStop(0, "#6b3a1f");
  grad.addColorStop(1, "#4a2412");
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(1 * k, 0.5 * k);
  ctx.lineTo(25 * k, 0.5 * k);
  ctx.lineTo(25 * k, 8 * k);
  ctx.quadraticCurveTo(25 * k, 12.5 * k, 13 * k, 12.5 * k);
  ctx.quadraticCurveTo(1 * k, 12.5 * k, 1 * k, 8 * k);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "#d8c08a";
  ctx.beginPath();
  ctx.roundRect(11.5 * k, 10.6 * k, 3 * k, 1.4 * k, 0.3 * k);
  ctx.fill();
  const asset: AccessoryAsset = {
    catalogRef: "sample-flap",
    part: 0,
    kind: "FLAP",
    imageUrl: "",
    imageWidth: c.width,
    imageHeight: c.height,
    mount: "SEWN",
    rigidity: "RIGID",
    lengthCm: 11,
    ends: [
      { x: 0.5, y: 0.5 / 13 },
      { x: 0.5, y: 11.3 / 13 },
    ],
    published: false,
  };
  return { id: "sample-flap", label: "Örnek: deri kapak (11 cm boy)", asset, image: c };
}

/** 35 cm metal dişli fermuar; ortada çekecek sarkar. */
function zipper(): SampleItem {
  const { c, ctx } = canvas(37, 4);
  const k = PX_PER_CM;
  const y = 1 * k;
  ctx.fillStyle = "#1f2937"; // bant
  ctx.fillRect(1 * k, y - 0.5 * k, 35 * k, 1 * k);
  ctx.fillStyle = "#c9a227"; // dişler
  for (let x = 1 * k; x < 36 * k; x += 0.25 * k) ctx.fillRect(x, y - 0.18 * k, 0.15 * k, 0.36 * k);
  ctx.fillStyle = "#b08d1e"; // çekecek
  ctx.beginPath();
  ctx.roundRect(24 * k, y - 0.3 * k, 0.9 * k, 0.6 * k, 0.15 * k);
  ctx.roundRect(24.15 * k, y + 0.2 * k, 0.6 * k, 2.2 * k, 0.2 * k);
  ctx.fill();
  const asset: AccessoryAsset = {
    catalogRef: "sample-zipper",
    part: 0,
    kind: "ZIPPER",
    imageUrl: "",
    imageWidth: c.width,
    imageHeight: c.height,
    mount: "SEWN",
    rigidity: "RIGID",
    lengthCm: 35,
    ends: [
      { x: 1 / 37, y: 0.25 },
      { x: 36 / 37, y: 0.25 },
    ],
    published: false,
  };
  return { id: "sample-zipper", label: "Örnek: 35 cm fermuar", asset, image: c };
}

/** Üstten 40 × 14 cm oval deri taban (örgü çanta tabanı), kenarında delikler. */
function knitBase(): SampleItem {
  const { c, ctx } = canvas(42, 16);
  const k = PX_PER_CM;
  const cy = 8 * k;
  ctx.fillStyle = "#5b3a24";
  ctx.beginPath();
  ctx.roundRect(1 * k, 1 * k, 40 * k, 14 * k, 6 * k);
  ctx.fill();
  ctx.fillStyle = "#3f2718";
  ctx.beginPath();
  ctx.roundRect(1.6 * k, 1.6 * k, 38.8 * k, 12.8 * k, 5.5 * k);
  ctx.lineWidth = 0.12 * k;
  ctx.strokeStyle = "#8a6446";
  ctx.stroke();
  ctx.fillStyle = "#e5d3b3";
  for (let x = 4; x <= 38; x += 1.2) {
    for (const yy of [2.2, 13.8]) {
      ctx.beginPath();
      ctx.arc(x * k, yy * k, 0.18 * k, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  const asset: AccessoryAsset = {
    catalogRef: "sample-base",
    part: 0,
    kind: "BASE",
    imageUrl: "",
    imageWidth: c.width,
    imageHeight: c.height,
    mount: "SEWN",
    rigidity: "RIGID",
    lengthCm: 40,
    ends: [
      { x: 1 / 42, y: cy / c.height },
      { x: 41 / 42, y: cy / c.height },
    ],
    published: false,
  };
  return { id: "sample-base", label: "Örnek: 40 × 14 cm deri taban", asset, image: c };
}

let cache: SampleItem[] | null = null;

export function sampleItems(): SampleItem[] {
  if (!cache) cache = [rigidHandle(), flexibleStrap(), frameBar(), shoulderStrap(), leatherFlap(), zipper(), knitBase()];
  return cache;
}

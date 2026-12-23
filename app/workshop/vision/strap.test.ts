import { test } from "node:test";
import assert from "node:assert/strict";
import { samplePath, straighten, suggestPath } from "./strap.ts";
import type { Pixels } from "./alpha.ts";
import type { Vec } from "../engine/types.ts";

/*
 * Yapay "U" kulp: yarım çember kayış (genişlik 16) + iki uçta yukarı uzanan
 * daha geniş tab (30 × 50). Kayışın rengi yay boyunca değişir, böylece
 * düzleştirilmiş şeritte sıranın korunduğu denetlenebilir.
 */
const W = 420;
const H = 320;
const C = { x: 210, y: 90 };
const R = 120;
const HALF = 8;
const TAB = { half: 15, len: 50 };
const ARC = Math.PI * R + 2 * TAB.len;

function blank(): Pixels {
  return { data: new Uint8ClampedArray(W * H * 4), width: W, height: H };
}

function paintU(img: Pixels, r: number, color: (theta: number) => [number, number, number], tabs = true) {
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const dx = x + 0.5 - C.x;
      const dy = y + 0.5 - C.y;
      let rgb: [number, number, number] | null = null;
      const d = Math.hypot(dx, dy);
      if (dy >= 0 && Math.abs(d - r) <= HALF) rgb = color(Math.atan2(dy, dx));
      if (tabs && y + 0.5 >= C.y - TAB.len && y + 0.5 < C.y) {
        if (Math.abs(x + 0.5 - (C.x - r)) <= TAB.half) rgb = color(Math.PI);
        if (Math.abs(x + 0.5 - (C.x + r)) <= TAB.half) rgb = color(0);
      }
      if (!rgb) continue;
      const i = (y * W + x) * 4;
      img.data.set([...rgb, 255], i);
    }
  }
}

const hue = (theta: number): [number, number, number] => [Math.round((theta / Math.PI) * 255), 60, 40];

/** Şeridin x sütunundaki opak piksel sayısı. */
function columnWidth(p: Pixels, x: number) {
  let n = 0;
  for (let y = 0; y < p.height; y++) if (p.data[(y * p.width + x) * 4 + 3] >= 128) n++;
  return n;
}

function centerColor(strip: { pixels: Pixels; ends: [Vec, Vec] }, x: number) {
  const { pixels } = strip;
  const i = (Math.round(strip.ends[0].y) * pixels.width + x) * 4;
  return [pixels.data[i], pixels.data[i + 1], pixels.data[i + 2], pixels.data[i + 3]];
}

test("samplePath: kontrol noktalarından geçer, adım eşit", () => {
  const ctrl = [
    { x: 0, y: 0 },
    { x: 50, y: 40 },
    { x: 120, y: 10 },
  ];
  const { p, t } = samplePath(ctrl, 1);
  assert.deepEqual(p[0], ctrl[0]);
  assert.ok(Math.hypot(p.at(-1)!.x - 120, p.at(-1)!.y - 10) < 1e-6);
  assert.ok(p.some((q) => Math.hypot(q.x - 50, q.y - 40) < 1));
  for (let i = 1; i < p.length; i++) {
    const d = Math.hypot(p[i].x - p[i - 1].x, p[i].y - p[i - 1].y);
    assert.ok(d > 0.8 && d < 1.2, `adım ${d}`);
  }
  t.forEach((v) => assert.ok(Math.abs(Math.hypot(v.x, v.y) - 1) < 1e-6));
});

test("U kulp: iskelet önerisi uçtan uca gider, şerit doğru boy ve sırada", () => {
  const img = blank();
  paintU(img, R, hue);
  const s = suggestPath(img);
  assert.ok(s, "öneri yok");
  assert.ok(s.points.length >= 5);
  // Soldaki tabın tepesinden başlar, sağdakinin tepesinde biter.
  const first = s.points[0];
  const last = s.points.at(-1)!;
  assert.ok(Math.hypot(first.x - (C.x - R), first.y - (C.y - TAB.len)) < 10, `ilk ${JSON.stringify(first)}`);
  assert.ok(Math.hypot(last.x - (C.x + R), last.y - (C.y - TAB.len)) < 10, `son ${JSON.stringify(last)}`);
  assert.ok(Math.abs(s.width - 2 * HALF) <= 4, `genişlik ${s.width}`);

  const strip = straighten(img, s.points);
  const { pixels } = strip;
  assert.ok(Math.abs(pixels.width - ARC) / ARC < 0.05, `boy ${pixels.width} ≈ ${ARC}`);
  const mid = Math.round(pixels.width / 2);
  assert.ok(Math.abs(columnWidth(pixels, mid) - 2 * HALF) <= 3, `orta kalınlık ${columnWidth(pixels, mid)}`);
  assert.ok(Math.abs(columnWidth(pixels, 12) - 2 * TAB.half) <= 4, `tab ${columnWidth(pixels, 12)}`);
  // Takılma noktaları tabların ortasında (tab boyu 50 → ~25 px içeride).
  assert.ok(Math.abs(strip.ends[0].x - TAB.len / 2) <= 8, `sol uç ${strip.ends[0].x}`);
  assert.ok(Math.abs(pixels.width - 1 - strip.ends[1].x - TAB.len / 2) <= 8, `sağ uç ${strip.ends[1].x}`);
  // Renk soldan sağa azalır (sol uç θ=π → 255, sağ uç θ=0 → 0).
  let prev = 256;
  for (let x = 60; x < pixels.width - 60; x += 20) {
    const [r, , , a] = centerColor(strip, x);
    assert.ok(a > 200, `x=${x} saydam`);
    assert.ok(r <= prev + 6, `x=${x} sıra bozuk (${r} > ${prev})`);
    prev = r;
  }
});

test("değen ikinci kulp şeride karışmaz", () => {
  const img = blank();
  paintU(img, R, hue);
  // Dış kenara değen ikinci kulp (yeşil), tabsız.
  paintU(img, R + 2 * HALF, () => [20, 220, 20], false);
  // Yönetici orta çizgiyi birinci kulbun üstüne koymuş.
  const ctrl: Vec[] = [{ x: C.x - R, y: C.y - TAB.len + 2 }, { x: C.x - R, y: C.y }];
  for (let k = 1; k < 6; k++) {
    const a = Math.PI - (Math.PI * k) / 6;
    ctrl.push({ x: C.x + R * Math.cos(a), y: C.y + R * Math.sin(a) });
  }
  ctrl.push({ x: C.x + R, y: C.y }, { x: C.x + R, y: C.y - TAB.len + 2 });
  const strip = straighten(img, ctrl);
  const { pixels } = strip;
  let green = 0;
  let total = 0;
  for (let x = Math.round(pixels.width * 0.3); x < pixels.width * 0.7; x++) {
    for (let y = 0; y < pixels.height; y++) {
      const i = (y * pixels.width + x) * 4;
      if (pixels.data[i + 3] < 128) continue;
      total++;
      if (pixels.data[i + 1] > 150) green++;
    }
  }
  assert.ok(total > 0);
  assert.ok(green / total < 0.08, `yeşil oranı ${(green / total).toFixed(3)}`);
  const mid = Math.round(pixels.width / 2);
  assert.ok(columnWidth(pixels, mid) <= 2 * HALF + 8, `orta kalınlık ${columnWidth(pixels, mid)}`);
});

test("ayrı duran iki kulptan büyüğünü seçer; boş görselde null", () => {
  const img = blank();
  paintU(img, R, hue);
  // Küçük ikinci kulp sağ üstte, ayrı.
  for (let y = 10; y < 26; y++) for (let x = 330; x < 410; x++) img.data.set([20, 220, 20, 255], (y * W + x) * 4);
  const s = suggestPath(img);
  assert.ok(s);
  assert.ok(s.points.every((p) => p.y > 30), "küçük parçaya gitmemeli");
  assert.equal(suggestPath(blank()), null);
});

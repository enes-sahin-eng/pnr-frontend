// Çalıştırma: npm run test:engine
import { test } from "node:test";
import assert from "node:assert/strict";
import { alphaBounds, axisSpread, opaqueRatio, suggestAxisEnds, suggestEnds, type Pixels } from "./alpha.ts";

function canvas(width: number, height: number, paint: (x: number, y: number) => boolean): Pixels {
  const data = new Uint8ClampedArray(width * height * 4);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) if (paint(x, y)) data[(y * width + x) * 4 + 3] = 255;
  }
  return { data, width, height };
}

const near = (a: number, b: number, eps: number) => assert.ok(Math.abs(a - b) <= eps, `${a} ≈ ${b}`);

test("alphaBounds: opak alanın sınırı", () => {
  const img = canvas(100, 50, (x, y) => x >= 10 && x < 60 && y >= 5 && y < 45);
  assert.deepEqual(alphaBounds(img), { x: 0.1, y: 0.1, w: 0.5, h: 0.8 });
  assert.equal(alphaBounds(canvas(10, 10, () => false)), null);
  near(opaqueRatio(img), (50 * 40) / 5000, 1e-9);
});

test("suggestEnds: ∩ biçimli sert kulpta iki ayağın dibi", () => {
  // 200×120: kalınlığı 12 px olan yarım halka, ayaklar y=110'da bitiyor.
  const img = canvas(200, 120, (x, y) => {
    const d = Math.hypot(x - 100, y - 110);
    return y <= 110 && d >= 78 && d <= 90;
  });
  const ends = suggestEnds(img);
  assert.ok(ends);
  const [l, r] = ends.map((p) => ({ x: p.x * 200, y: p.y * 120 }));
  near(l.y, 110, 3);
  near(r.y, 110, 3);
  near(l.x, 16, 5);
  near(r.x, 184, 5);
});

test("suggestEnds: düz yatırılmış kayışta iki ucun ortası", () => {
  const img = canvas(300, 60, (x, y) => x >= 20 && x < 280 && y >= 20 && y < 40);
  const ends = suggestEnds(img);
  assert.ok(ends);
  const [l, r] = ends.map((p) => ({ x: p.x * 300, y: p.y * 60 }));
  near(l.x, 20.5, 2);
  near(r.x, 279.5, 2);
  near(l.y, 30, 2);
  near(r.y, 30, 2);
});

test("suggestAxisEnds + axisSpread: eğik dikdörtgen tabanın uzun ekseni ve derinliği", () => {
  // 300×200 içinde 30° eğik, 200×60 px dikdörtgen.
  const a = Math.PI / 6;
  const img = canvas(300, 200, (x, y) => {
    const dx = x + 0.5 - 150;
    const dy = y + 0.5 - 100;
    const u = dx * Math.cos(a) + dy * Math.sin(a);
    const w = -dx * Math.sin(a) + dy * Math.cos(a);
    return Math.abs(u) <= 100 && Math.abs(w) <= 30;
  });
  const ends = suggestAxisEnds(img);
  assert.ok(ends);
  const len = Math.hypot((ends[1].x - ends[0].x) * 300, (ends[1].y - ends[0].y) * 200);
  near(len, 200, 4);
  assert.ok(ends[0].x < ends[1].x, "sol uç önce");
  const s = axisSpread(img, ends);
  assert.ok(s);
  near(s.max - s.min, 60, 3);
});

// Çalıştırma: npm run test:engine
import { test } from "node:test";
import assert from "node:assert/strict";
import type { Pixels } from "./alpha.ts";
import { extractMasked, extractPieces, extractPolygon, extractRect, findPieces, pieceAt } from "./pieces.ts";

function canvas(width: number, height: number, paint: (x: number, y: number) => number): Pixels {
  const data = new Uint8ClampedArray(width * height * 4);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const v = paint(x, y);
      if (v) {
        const i = (y * width + x) * 4;
        data[i] = v;
        data[i + 3] = 255;
      }
    }
  }
  return { data, width, height };
}

// Set fotoğrafı: büyük kapak (1), ince uzun askı (2), arada 2 px boşluklu
// zincir gibi iki halka (3, tek parça sayılmalı) ve bir toz kırıntısı.
const set = canvas(300, 200, (x, y) => {
  if (x >= 10 && x < 110 && y >= 10 && y < 90) return 1; // kapak
  if (x >= 130 && x < 290 && y >= 20 && y < 30) return 2; // askı
  if (x >= 20 && x < 40 && y >= 130 && y < 150) return 3; // halka a
  if (x >= 42 && x < 62 && y >= 130 && y < 150) return 3; // halka b (2 px ara)
  if (x === 200 && y === 180) return 9; // kırıntı
  return 0;
});

test("findPieces: ayrık öbekler, yakın halkalar tek parça, kırıntı elenir", () => {
  const map = findPieces(set);
  assert.equal(map.pieces.length, 3);
  const [flap, strap, chain] = map.pieces;
  assert.deepEqual([flap.x0, flap.y0, flap.x1, flap.y1], [10, 10, 110, 90]);
  assert.equal(strap.area, 160 * 10);
  assert.deepEqual([chain.x0, chain.x1], [20, 62]);
  assert.equal(map.labels[180 * 300 + 200], 0);
});

test("pieceAt: piksel ya da kutu içi boşluk", () => {
  const map = findPieces(set);
  assert.equal(pieceAt(map, 300, 50, 50)?.area, 100 * 80);
  assert.equal(pieceAt(map, 300, 41, 140)?.x0, 20); // halkalar arası boşluk
  assert.equal(pieceAt(map, 300, 250, 150), null);
});

test("extractPieces: yalnız seçilen parça, komşu kutuya taşsa da silinir", () => {
  // Kapak kutusunun içine giren ama ayrı bir parça (köşede küçük kare).
  const img = canvas(120, 120, (x, y) => {
    const ring = x >= 10 && x < 110 && y >= 10 && y < 110 && (x < 20 || x >= 100 || y < 20 || y >= 100);
    if (ring) return 1;
    if (x >= 50 && x < 70 && y >= 50 && y < 70) return 2;
    return 0;
  });
  const map = findPieces(img);
  assert.equal(map.pieces.length, 2);
  const ring = map.pieces[0];
  const out = extractPieces(img, map, [ring.id], 4);
  assert.ok(out);
  assert.equal(out.width, 108);
  // Ortadaki kare (görselde 60,60 → kesitte 56,56) silinmiş olmalı.
  assert.equal(out.data[(56 * out.width + 56) * 4 + 3], 0);
  assert.equal(out.data[(6 * out.width + 6) * 4 + 3], 255);
});

test("extractRect: dikdörtgen, sınırlara kırpılır", () => {
  const out = extractRect(set, 100, 0, 400, 50);
  assert.ok(out);
  assert.deepEqual([out.width, out.height], [200, 50]);
  assert.equal(extractRect(set, 5, 5, 7, 7), null);
});

test("extractPolygon: yalnız çokgen içi, değen komşu dışarıda kalır", () => {
  // Kapağın (sol) üstüne binen askı ucu (sağa uzanan şerit): tek öbek.
  const img = canvas(200, 100, (x, y) => (x >= 10 && x < 90 && y >= 10 && y < 90) || (x >= 60 && x < 190 && y >= 45 && y < 55) ? 1 : 0);
  assert.equal(findPieces(img).pieces.length, 1);
  // Şeridin kapak dışındaki kısmını üçgen değil dörtgenle sar.
  const out = extractPolygon(img, [{ x: 95, y: 40 }, { x: 195, y: 40 }, { x: 195, y: 60 }, { x: 95, y: 60 }], 0);
  assert.ok(out);
  assert.deepEqual([out.width, out.height], [100, 20]);
  let n = 0;
  for (let i = 3; i < out.data.length; i += 4) if (out.data[i]) n++;
  assert.equal(n, 95 * 10); // x 95..189, y 45..54
  assert.equal(extractPolygon(img, [{ x: 0, y: 0 }, { x: 5, y: 0 }]), null);
});

test("extractMasked: yalnız maske içi; boş maske null", () => {
  // Kapak ve üstüne binen kulp tek öbek; maske yalnız kulbu (üst şerit) seçer.
  const img = canvas(100, 100, (x, y) => (x >= 10 && x < 90 && y >= 30 && y < 90) || (x >= 30 && x < 70 && y >= 10 && y < 35) ? 1 : 0);
  const mask = new Uint8Array(100 * 100);
  for (let y = 10; y < 35; y++) for (let x = 30; x < 70; x++) mask[y * 100 + x] = 255;
  const out = extractMasked(img, mask, 0);
  assert.ok(out);
  assert.deepEqual([out.width, out.height], [40, 25]);
  assert.equal(extractMasked(img, new Uint8Array(100 * 100)), null);
});

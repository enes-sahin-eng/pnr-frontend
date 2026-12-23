// Çalıştırma: npm run test:engine
import { test } from "node:test";
import assert from "node:assert/strict";
import type { Pixels } from "./alpha.ts";
import { removeBackground } from "./background.ts";

/** Tekrarlanabilir gürültü (JPEG benzeri ±amp). */
function rng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

type Rgb = [number, number, number];

function photo(w: number, h: number, paint: (x: number, y: number) => Rgb, noise = 3, seed = 7): Pixels {
  const rand = rng(seed);
  const data = new Uint8ClampedArray(w * h * 4);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const [r, g, b] = paint(x, y);
      const o = (y * w + x) * 4;
      const e = () => (rand() * 2 - 1) * noise;
      data[o] = r + e();
      data[o + 1] = g + e();
      data[o + 2] = b + e();
      data[o + 3] = 255;
    }
  }
  return { data, width: w, height: h };
}

const alphaAt = (img: Pixels, x: number, y: number) => img.data[(y * img.width + x) * 4 + 3];

/** Stüdyo fonu: sol üstte beyaz, sağ altta açık gri degrade (Trendyol fotoğraflarındaki gibi). */
const studio = (x: number, y: number, w: number, h: number): Rgb => {
  const t = (x / w + y / h) / 2;
  const v = 250 - 42 * t;
  return [v, v, v + 2];
};

test("fon: degrade + gürültü + yumuşak gölge temizlenir, halka kulp ve içindeki delik doğru", () => {
  const W = 240;
  const H = 200;
  const cx = 120;
  const cy = 100;
  const inside = (x: number, y: number) => {
    const d = Math.hypot(x - cx, y - cy);
    return d >= 50 && d <= 66;
  };
  const img = photo(W, H, (x, y) => {
    if (inside(x, y)) return [118, 22, 42]; // bordo deri
    const base = studio(x, y, W, H);
    // Ürünün sağ altına düşen yumuşak gölge (fona doğru kararır ama keskin kenarı yok).
    const ds = Math.hypot(x - cx - 8, y - cy - 8);
    const shade = ds > 48 && ds < 80 ? 14 * Math.exp(-(((ds - 64) / 10) ** 2)) : 0;
    return [base[0] - shade, base[1] - shade, base[2] - shade];
  });

  const res = removeBackground(img);
  assert.equal(res.skipped, undefined);

  let productKept = 0;
  let productTotal = 0;
  let bgLeft = 0;
  let bgTotal = 0;
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const d = Math.hypot(x - cx, y - cy);
      if (d >= 52 && d <= 64) {
        productTotal++;
        if (alphaAt(img, x, y) > 200) productKept++;
      } else if (d < 47 || d > 70) {
        bgTotal++;
        if (alphaAt(img, x, y) > 16) bgLeft++;
      }
    }
  }
  assert.ok(productKept / productTotal > 0.99, `ürün korunmalı: ${productKept}/${productTotal}`);
  assert.ok(bgLeft / bgTotal < 0.002, `fon kalmamalı: ${bgLeft}/${bgTotal}`);
  assert.equal(alphaAt(img, cx, cy), 0, "halkanın içi (kapalı fon) temizlenmeli");
  assert.equal(alphaAt(img, W - 1, H - 1), 0, "koyu köşe de fon");
});

test("fon: kenar pikseli yarı saydam olur ve rengi beyazdan arınır", () => {
  // Ortada 40 px bordo kare; sol kenarı yarı yarıya karışmış tek sütun.
  const img = photo(
    120,
    100,
    (x, y) => {
      const inY = y >= 30 && y < 70;
      if (inY && x > 40 && x < 80) return [118, 22, 42];
      if (inY && x === 40) return [186, 138, 148]; // %50 bordo + %50 beyaz
      return [248, 248, 248];
    },
    0,
  );
  removeBackground(img);
  const o = (50 * 120 + 40) * 4;
  const a = img.data[o + 3];
  assert.ok(a > 90 && a < 170, `α ≈ 128 beklenir, bulunan ${a}`);
  assert.ok(img.data[o + 1] < 60, `yeşil kanal arınmalı (bordo), bulunan ${img.data[o + 1]}`);
  assert.equal(alphaAt(img, 60, 50), 255);
});

test("fon: ürün kadrajı doldurursa hiçbir şey silinmez; küçük beyaz detay korunur", () => {
  // Kadrajı dolduran çizgili deri doku (yakın çekim ürün fotoğrafı).
  const full = photo(80, 60, (x, y) => ((x + y) % 12 < 6 ? [120, 72, 40] : [70, 40, 22]));
  const r1 = removeBackground(full);
  assert.equal(r1.skipped, "no_uniform_border");
  assert.equal(alphaAt(full, 40, 30), 255);

  // Koyu ürünün ortasında 4×4 beyaz logo (en küçük delik alanının altında).
  const img = photo(
    200,
    200,
    (x, y) => {
      if (x >= 98 && x < 102 && y >= 98 && y < 102) return [250, 250, 250];
      if (x >= 50 && x < 150 && y >= 50 && y < 150) return [30, 30, 35];
      return [245, 245, 245];
    },
    2,
  );
  removeBackground(img);
  assert.equal(alphaAt(img, 100, 100), 255, "ürün içindeki küçük beyaz detay silinmemeli");
  assert.equal(alphaAt(img, 10, 10), 0);
});

test("fon: kenarda kalan küçük kırıntılar silinir", () => {
  const img = photo(
    200,
    160,
    (x, y) => {
      if (x >= 60 && x < 140 && y >= 40 && y < 120) return [40, 60, 120];
      if (x >= 10 && x < 13 && y >= 10 && y < 13) return [80, 80, 80]; // toz
      return [246, 246, 246];
    },
    2,
  );
  removeBackground(img);
  assert.equal(alphaAt(img, 11, 11), 0, "toz lekesi silinmeli");
  assert.equal(alphaAt(img, 100, 80), 255);
});

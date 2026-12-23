// Çalıştırma: npm run test:engine
import { test } from "node:test";
import assert from "node:assert/strict";
import type { Pixels } from "./alpha.ts";
import { composeCutout, holeAt, refineCutout } from "./refine.ts";

type Rgb = [number, number, number];
const BROWN: Rgb = [140, 75, 35];
const PAPER: Rgb = [246, 244, 240];

/**
 * Halka biçimli ürün: piksel başına alt örneklemeyle gerçek kapsama (α) hesaplanır,
 * renk = α·ürün + (1−α)·fon (gerçek bir fotoğrafın kenarı gibi).
 */
function ringScene(w: number, h: number, cx: number, cy: number, r0: number, r1: number) {
  const data = new Uint8ClampedArray(w * h * 4);
  const truth = new Float32Array(w * h);
  const S = 4;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      let cov = 0;
      for (let sy = 0; sy < S; sy++) {
        for (let sx = 0; sx < S; sx++) {
          const d = Math.hypot(x + (sx + 0.5) / S - cx, y + (sy + 0.5) / S - cy);
          if (d >= r0 && d <= r1) cov++;
        }
      }
      const a = cov / (S * S);
      const i = y * w + x;
      truth[i] = a;
      for (let c = 0; c < 3; c++) data[i * 4 + c] = Math.round(a * BROWN[c] + (1 - a) * PAPER[c]);
      data[i * 4 + 3] = 255;
    }
  }
  return { img: { data, width: w, height: h } as Pixels, truth };
}

/** Ağ maskesini taklit: doğru maske kutu bulanıklığıyla yumuşatılır (1024→büyütme etkisi). */
function softMask(truth: Float32Array, w: number, h: number, r: number): Uint8Array {
  const out = new Uint8Array(w * h);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      let s = 0;
      let k = 0;
      for (let yy = Math.max(0, y - r); yy <= Math.min(h - 1, y + r); yy++) {
        for (let xx = Math.max(0, x - r); xx <= Math.min(w - 1, x + r); xx++) {
          s += truth[yy * w + xx];
          k++;
        }
      }
      out[y * w + x] = Math.round((s / k) * 255);
    }
  }
  return out;
}

test("inceltme: yumuşak ağ kenarı keskinleşir, beyaz saçak kalmaz", () => {
  const W = 200;
  const H = 200;
  const { img, truth } = ringScene(W, H, 100, 100, 40, 70);
  const mask = softMask(truth, W, H, 3);
  const cut = refineCutout(img, mask);

  let errNet = 0;
  let errOurs = 0;
  let count = 0;
  let fringe = 0;
  let edge = 0;
  for (let i = 0; i < W * H; i++) {
    const isEdge = mask[i] > 5 && mask[i] < 250;
    if (!isEdge) continue;
    count++;
    errNet += Math.abs(mask[i] / 255 - truth[i]);
    errOurs += Math.abs(cut.refined[i * 4 + 3] / 255 - truth[i]);
    if (cut.refined[i * 4 + 3] > 77) {
      edge++;
      // Arındırılmış kenar rengi kahveye yakın olmalı (yeşil kanal ≈ 75, beyazda 244).
      if (cut.refined[i * 4 + 1] > 120) fringe++;
    }
  }
  assert.ok(errOurs < errNet * 0.5, `kenar hatası yarıdan fazla düşmeli: ağ ${(errNet / count).toFixed(3)}, inceltilmiş ${(errOurs / count).toFixed(3)}`);
  assert.ok(fringe / edge < 0.02, `saçak oranı ${fringe}/${edge}`);
});

test("inceltme: halkanın içi delik olarak listelenir, tek tıkla doldurulur", () => {
  const W = 200;
  const H = 200;
  const { img, truth } = ringScene(W, H, 100, 100, 40, 70);
  const mask = softMask(truth, W, H, 1);
  const cut = refineCutout(img, mask);
  assert.equal(cut.holes.length, 1);
  const hole = cut.holes[0];
  const expected = Math.PI * 40 * 40;
  assert.ok(Math.abs(hole.area - expected) / expected < 0.08, `alan ${hole.area} ≈ ${expected.toFixed(0)}`);
  assert.equal(holeAt(cut, 100, 100), hole.id);
  assert.equal(holeAt(cut, 5, 5), -1, "dış fon delik değildir");

  const open = composeCutout(cut, new Set());
  assert.equal(open[(100 * W + 100) * 4 + 3], 0);
  const filled = composeCutout(cut, new Set([hole.id]));
  const o = (100 * W + 100) * 4;
  assert.equal(filled[o + 3], 255);
  assert.deepEqual([filled[o], filled[o + 1], filled[o + 2]], PAPER, "doldurulan bölge özgün renginde");
});

test("inceltme: ağın bıraktığı uzak kırıntı silinir; boyut uyuşmazlığı hata verir", () => {
  const W = 200;
  const H = 200;
  const { img, truth } = ringScene(W, H, 100, 100, 40, 70);
  const mask = softMask(truth, W, H, 1);
  for (let y = 5; y < 8; y++) for (let x = 5; x < 8; x++) mask[y * W + x] = 255;
  const cut = refineCutout(img, mask);
  assert.equal(cut.refined[(6 * W + 6) * 4 + 3], 0, "kırıntı silinmeli");
  assert.equal(cut.refined[(100 * W + 45) * 4 + 3], 255, "ana parça kalmalı (halkanın ortası)");
  assert.throws(() => refineCutout(img, new Uint8Array(10)));
});

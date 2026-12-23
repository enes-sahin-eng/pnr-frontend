// Çalıştırma: npm run test:engine
import { test } from "node:test";
import assert from "node:assert/strict";
import { logitsToMask, toInputTensor } from "./segmentModel.ts";

test("toInputTensor: NCHW, ImageNet normalize (segmenter.py ile aynı)", () => {
  const size = 2;
  const rgba = new Uint8ClampedArray([255, 0, 0, 255, 0, 255, 0, 255, 0, 0, 255, 255, 128, 128, 128, 255]);
  const t = toInputTensor(rgba, size);
  assert.equal(t.length, 3 * 4);
  const r0 = t[0]; // kırmızı kanal, 1. piksel
  assert.ok(Math.abs(r0 - (1 - 0.485) / 0.229) < 1e-6);
  const g1 = t[4 + 1]; // yeşil kanal, 2. piksel
  assert.ok(Math.abs(g1 - (1 - 0.456) / 0.224) < 1e-6);
  const b3 = t[8 + 3]; // mavi kanal, 4. piksel (gri)
  assert.ok(Math.abs(b3 - (128 / 255 - 0.406) / 0.225) < 1e-6);
  assert.throws(() => toInputTensor(new Uint8ClampedArray(4), size));
});

test("logitsToMask: sigmoid, 0-255", () => {
  assert.deepEqual([...logitsToMask([0, 20, -20])], [128, 255, 0]);
});

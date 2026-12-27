import test from "node:test";
import assert from "node:assert/strict";
import { applyWarp, archBetween, centerline, edgeWarp } from "./edgeBend.ts";

/** Ortada duran, dik ayaklı bir kulp katmanı çizer. */
function handle(W = 200, H = 260, t = 7) {
  const d = new Uint8ClampedArray(W * H * 4);
  const cx = W / 2, r = 70, top = 90;
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      const v = y < top ? Math.abs(Math.hypot(x - cx, y - top) - r) : Math.min(Math.abs(x - cx + r), Math.abs(x - cx - r));
      if (y >= top - r - t && v <= t) d.set([200, 100, 50, 255], (y * W + x) * 4);
    }
  return { d, W, H };
}
const len = (p: [number, number][]) => p.slice(1).reduce((s, q, i) => s + Math.hypot(q[0] - p[i][0], q[1] - p[i][1]), 0);

test("orta çizgi kulbun gerçek boyunu bulur", () => {
  const { d, W, H } = handle();
  const c = centerline(d, W, H)!;
  const real = Math.PI * 70 + 2 * 170;
  assert.ok(Math.abs(c.len - real) / real < 0.06, `${c.len} ~ ${real}`);
});

test("kemer uçlara oturur ve boyu korunur", () => {
  for (const L of [400, 700, 1500]) {
    const a = archBetween([100, 300], [400, 300], L);
    assert.ok(Math.hypot(a[0][0] - 100, a[0][1] - 300) < 1 && Math.hypot(a.at(-1)![0] - 400, a.at(-1)![1] - 300) < 1);
    assert.ok(Math.abs(len(a) - L) / L < 0.02, `${len(a)} ~ ${L}`);
  }
});

test("bükülen kulbun uçları iki köşede, kalınlığı aynı", () => {
  const { d, W, H } = handle();
  const e = edgeWarp(d, W, H, 1, [50, 500], [450, 500])!;
  const o = applyWarp(d, W, H, e);
  const row = (y: number) => {
    const xs: number[] = [];
    for (let x = 0; x < e.w; x++) if (o[((y - e.y) * e.w + x) * 4 + 3] > 127) xs.push(x + e.x);
    return xs;
  };
  const xs = row(490);
  assert.ok(Math.abs(xs[0] - 50) < 14 && Math.abs(xs.at(-1)! - 450) < 14, `${xs[0]} ${xs.at(-1)}`);
  // tepede dikey kalınlık = kaynak kalınlığı (15 px)
  let n = 0;
  for (let y = 0; y < e.h; y++) if (o[(y * e.w + Math.round(250 - e.x)) * 4 + 3] > 127) n++;
  assert.ok(Math.abs(n - 15) <= 2, `kalınlık ${n}`);
});

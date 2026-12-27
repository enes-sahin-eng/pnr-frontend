import test from "node:test";
import assert from "node:assert/strict";
import { parseSide, sideView } from "./sideView.ts";

/** Ortada duran, geniş yassı ayaklı kulp katmanı. */
function handle(t = 14, W = 240, H = 300) {
  const d = new Uint8ClampedArray(W * H * 4);
  const cx = W / 2, r = 80, top = 110;
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      const v = y < top ? Math.abs(Math.hypot(x - cx, y - top) - r) : Math.min(Math.abs(x - cx + r), Math.abs(x - cx - r));
      if (v <= t) d.set([200, 100, 50, 255], (y * W + x) * 4);
    }
  return { layer: d, yarn: new Uint8ClampedArray(W * H * 4), W, H };
}
const run = (side: string) =>
  sideView({ ...handle(), side, strap: false, scale: 1.2, span: 500, corner: [[100, 600], [600, 600]], edge: (_y, left) => (left ? 100 : 600) })!;
const row = (o: ReturnType<typeof run>, y: number) => {
  const xs: number[] = [];
  for (let x = 0; x < o.w; x++) if (o.layer[((y - o.y) * o.w + x) * 4 + 3] > 127) xs.push(x + o.x);
  return xs;
};

test("tarif uçtan tepeye okunur", () => {
  assert.deepEqual(parseSide("K12 H16 D"), [{ kind: "K", to: 12 }, { kind: "H", to: 16 }, { kind: "D", to: Infinity }]);
});

test("yassı kulp yanda ince çizgidir ve çantanın dışında iner", () => {
  const xs = row(run("D"), 630);
  const left = xs.filter((x) => x < 350), right = xs.filter((x) => x > 350);
  assert.ok(left.length >= 5 && left.length <= 14, `kalınlık ${left.length}`);
  assert.ok(left[0] < 100 && left.at(-1)! < 108 && right.at(-1)! > 600 && right[0] > 592, `${left} | ${right}`);
});

test("yuvarlak gövde kalınlığını korur", () => {
  const o = run("H10 T");
  let n = 0;
  for (let y = 0; y < o.h; y++) if (o.layer[(y * o.w + Math.round(350 - o.x)) * 4 + 3] > 127) n++;
  assert.ok(n > 28 && n < 60, `tepe ${n}`);
  assert.equal(o.loops.length, 2);
});

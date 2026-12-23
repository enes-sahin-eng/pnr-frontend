import { test } from "node:test";
import assert from "node:assert/strict";
import { cleanStrip, findPeriod } from "./strand.ts";
import type { Strip } from "./strap.ts";

const W = 400;
const H = 81;
const CY = 40;

function blank() {
  return new Uint8ClampedArray(W * H * 4);
}

function put(d: Uint8ClampedArray, x: number, y: number, rgb: [number, number, number]) {
  if (x < 0 || x >= W || y < 0 || y >= H) return;
  const o = (y * W + x) * 4;
  d[o] = rgb[0];
  d[o + 1] = rgb[1];
  d[o + 2] = rgb[2];
  d[o + 3] = 255;
}

function disc(d: Uint8ClampedArray, cx: number, cy: number, r: number, rgb: [number, number, number]) {
  for (let y = Math.floor(cy - r); y <= Math.ceil(cy + r); y++)
    for (let x = Math.floor(cx - r); x <= Math.ceil(cx + r); x++) if ((x - cx) ** 2 + (y - cy) ** 2 <= r * r) put(d, x, y, rgb);
}

/** Kayış: x0..x1 arası, orta satırın ±half'ı; renk sütuna göre (tekrarlıysa dönemli). */
function tube(d: Uint8ClampedArray, x0: number, x1: number, half: number, color: (x: number) => [number, number, number]) {
  for (let x = x0; x < x1; x++) for (let y = CY - half; y <= CY + half; y++) put(d, x, y, color(x));
}

function strip(d: Uint8ClampedArray, width: number): Strip {
  return {
    pixels: { data: d, width: W, height: H },
    ends: [
      { x: 20, y: CY },
      { x: W - 21, y: CY },
    ],
    width,
    path: [],
    body: [60, W - 60],
    tabs: [45, W - 45],
  };
}

const brown: [number, number, number] = [150, 70, 30];

test("findPeriod: dönemli sinyalde dönemi, düz sinyalde hiçbir şey bulmaz", () => {
  const sig = Float64Array.from({ length: 200 }, (_, i) => 128 + 60 * Math.sin((2 * Math.PI * i) / 20));
  const p = findPeriod(sig, 5, 60);
  assert.ok(p);
  assert.ok(Math.abs(p.lag - 20) <= 1, `dönem ${p.lag}`);
  assert.equal(findPeriod(new Float64Array(200).fill(120), 5, 60), null);
});

test("cleanStrip: üst üste binmiş tab öbür ucun aynasıyla değişir, kayış temizlenir", () => {
  const d = blank();
  tube(d, 40, W - 40, 8, () => brown);
  disc(d, 22, CY, 22, brown);
  // Sol uçta ikinci kulbun tabı: yukarı kaymış, birincisiyle birleşik.
  disc(d, 36, CY - 26, 18, [120, 55, 20]);
  disc(d, W - 23, CY, 22, brown);
  // Kayışa değen başka bir parça (öbür kulbun kenarı).
  tube(d, 150, 210, 3, () => [200, 200, 200]);
  for (let x = 150; x < 210; x++) for (let y = CY - 22; y < CY - 14; y++) put(d, x, y, [90, 40, 10]);

  const c = cleanStrip(strip(d, 17));
  assert.equal(c.mirrored, "left");
  assert.equal(c.mode, "continuous");
  assert.equal(c.pixels.width, W);
  const A = (x: number, y: number) => c.pixels.data[(y * W + x) * 4 + 3];
  // Kayış boyunca orta satır dolu, değen parçanın yeri boş.
  for (let x = 70; x < W - 70; x++) assert.ok(A(x, CY) > 200, `orta satır boş: ${x}`);
  for (let x = 150; x < 210; x++) assert.equal(A(x, CY - 18), 0, `değen parça kaldı: ${x}`);
  // Sol uçta yukarıdaki ikinci tab gitti.
  assert.equal(A(36, CY - 38), 0);
  // Uçlar şeridin iki yanında, simetrik.
  assert.ok(Math.abs(c.ends[0].x - (W - 1 - c.ends[1].x)) <= 2, JSON.stringify(c.ends));
});

test("cleanStrip: zincir gibi tekrarlı kayışta birim döşenir", () => {
  const d = blank();
  // 16 piksellik halkalar: açık-koyu-açık deseni.
  const link = (x: number): [number, number, number] => ((x % 16) < 8 ? [220, 190, 90] : [90, 70, 30]);
  tube(d, 40, W - 40, 8, link);
  disc(d, 22, CY, 22, brown);
  disc(d, W - 23, CY, 22, brown);
  const c = cleanStrip(strip(d, 17));
  assert.equal(c.mode, "periodic");
  assert.ok(c.period && Math.abs(c.period - 16) <= 1, `dönem ${c.period}`);
  // Döşenen kayış hâlâ dönemli: 16 piksel ötesi aynı renkte.
  const R = (x: number) => c.pixels.data[(CY * W + x) * 4];
  for (let x = 120; x < 260; x++) assert.ok(Math.abs(R(x) - R(x + c.period!)) < 4, `x=${x}`);
});

test("cleanStrip: kayış bölgesi bilinmiyorsa şerit değişmez", () => {
  const d = blank();
  tube(d, 0, W, 8, () => brown);
  const s = { ...strip(d, 17), body: undefined };
  const c = cleanStrip(s);
  assert.equal(c.pixels, s.pixels);
});

test("cleanStrip: kancalı üründe uçta metal yoksa uçlar çizilir (altın kanca)", () => {
  const d = blank();
  tube(d, 40, W - 40, 8, () => brown);
  // Uçlarda kanca yerine kayışın katlanmış hâli: kahverengi iri lekeler, metal yok.
  disc(d, 22, CY, 22, brown);
  disc(d, W - 23, CY, 22, brown);
  const gold: [number, number, number] = [212, 178, 96];
  const c = cleanStrip(strip(d, 17), { capStyle: "hook", metal: gold });
  assert.equal(c.synthesized, true);
  // Uçta altın tonlu piksel var (kovan/kanca), kahverengi leke yok.
  let goldPx = 0;
  for (let y = 0; y < H; y++)
    for (let x = 0; x < 70; x++) {
      const o = (y * c.pixels.width + x) * 4;
      const [r, g, b, a] = [c.pixels.data[o], c.pixels.data[o + 1], c.pixels.data[o + 2], c.pixels.data[o + 3]];
      if (a > 200 && g / r > 0.75 && r > 120 && b < g) goldPx++;
    }
  assert.ok(goldPx > 50, `altın piksel: ${goldPx}`);
  // Takılma noktaları şeridin içinde, simetrik.
  assert.ok(Math.abs(c.ends[0].x - (c.pixels.width - 1 - c.ends[1].x)) <= 1);
});

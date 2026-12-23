// Gövde malzemesi (çanta ipi) birim testleri. Çalıştırma: npm run test:engine
import { test } from "node:test";
import assert from "node:assert/strict";
import { applyMaterial, deltaE, dominantColors, luma, parseHex, shadeColor, toHex, yarnSample, YARN_SPECS, type RGB } from "./material.ts";
import { YARN_TYPES } from "./types.ts";

const near = (a: number, b: number, eps: number, msg?: string) =>
  assert.ok(Math.abs(a - b) <= eps, `${msg ?? ""} beklenen ${b}, bulunan ${a} (±${eps})`);

/** w×h RGBA görsel; fill her piksel için [r, g, b, a] döndürür. */
function image(w: number, h: number, fill: (x: number, y: number) => [number, number, number, number]) {
  const data = new Uint8ClampedArray(w * h * 4);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) data.set(fill(x, y), (y * w + x) * 4);
  }
  return { data, width: w, height: h };
}

/** Basit gövde: ortada yuvarlatılmış dikdörtgen, soldan sağa aydınlanan deri rengi. */
const bodyImage = () =>
  image(160, 120, (x, y) => {
    const nx = (x - 80) / 70;
    const ny = (y - 62) / 52;
    if (nx ** 4 + ny ** 4 >= 1) return [0, 0, 0, 0];
    const l = 60 + 120 * (x / 160);
    return [l, l * 0.8, l * 0.6, 255];
  });

/** Opak piksellerin ortalama rengi ve parlaklık sapması (x aralığında). */
function stats(data: Uint8ClampedArray, w: number, h: number, x0 = 0, x1 = w) {
  let r = 0, g = 0, b = 0, n = 0;
  const ls: number[] = [];
  for (let y = 0; y < h; y++) {
    for (let x = x0; x < x1; x++) {
      const i = (y * w + x) * 4;
      if (data[i + 3] < 250) continue;
      r += data[i]; g += data[i + 1]; b += data[i + 2]; n++;
      ls.push(luma(data[i], data[i + 1], data[i + 2]));
    }
  }
  const mean = ls.reduce((s, v) => s + v, 0) / ls.length;
  const sd = Math.sqrt(ls.reduce((s, v) => s + (v - mean) ** 2, 0) / ls.length);
  return { rgb: { r: r / n, g: g / n, b: b / n }, luma: mean, sd, n };
}

const hue = ({ r, g, b }: RGB) => {
  const mx = Math.max(r, g, b);
  const mn = Math.min(r, g, b);
  if (mx === mn) return 0;
  const d = mx - mn;
  const h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return (h * 60 + 360) % 360;
};

test("hex renk okuma/yazma", () => {
  assert.deepEqual(parseHex("#8e0606"), { r: 142, g: 6, b: 6 });
  assert.deepEqual(parseHex("fff"), { r: 255, g: 255, b: 255 });
  assert.equal(parseHex("#12345"), null);
  assert.equal(parseHex("kırmızı"), null);
  assert.equal(toHex({ r: 142, g: 6, b: 6 }), "#8e0606");
  assert.equal(toHex({ r: 300, g: -4, b: 15.6 }), "#ff0010");
});

test("gölgelendirme: 1 rengi korur, ışık arttıkça renk aydınlanır, doymaz", () => {
  const c = { r: 120, g: 60, b: 30 };
  assert.deepEqual(shadeColor(c, 1), c);
  const dark = shadeColor(c, 0.5);
  near(dark.r, 60, 1e-9);
  let prev = -1;
  for (const s of [0.2, 0.5, 0.8, 1, 1.3, 1.7, 3]) {
    const l = luma(...(Object.values(shadeColor(c, s)) as [number, number, number]));
    assert.ok(l > prev, `ışık ${s}: parlaklık artmalı`);
    prev = l;
    const o = shadeColor(c, s);
    assert.ok(o.r <= 255 && o.g <= 255 && o.b <= 255);
  }
});

test("baskın renkler: beyaz fon atlanır, iki ip rengi payına göre sıralı bulunur", () => {
  // Beyaz fonda iki yumak: büyük kırmızı (gölgeli) ve küçük lacivert.
  const px = image(200, 120, (x, y) => {
    const shade = 0.7 + 0.3 * Math.sin(x * 0.7) * Math.cos(y * 0.5);
    if ((x - 60) ** 2 + (y - 60) ** 2 < 45 ** 2) return [200 * shade, 30 * shade, 40 * shade, 255];
    if ((x - 150) ** 2 + (y - 60) ** 2 < 30 ** 2) return [30 * shade, 50 * shade, 120 * shade, 255];
    return [250, 250, 248, 255];
  });
  const colors = dominantColors(px, 5);
  assert.ok(colors.length >= 2 && colors.length <= 3, `renk sayısı ${colors.length}`);
  const first = parseHex(colors[0].hex)!;
  const second = parseHex(colors[1].hex)!;
  assert.ok(deltaE(first, { r: 200, g: 30, b: 40 }) < 25, `ilk renk kırmızı olmalı: ${colors[0].hex}`);
  assert.ok(deltaE(second, { r: 30, g: 50, b: 120 }) < 25, `ikinci renk lacivert olmalı: ${colors[1].hex}`);
  assert.ok(colors[0].share > colors[1].share);
  for (const c of colors) assert.ok(deltaE(parseHex(c.hex)!, { r: 250, g: 250, b: 248 }) > 20, "fon beyazı renk sayılmamalı");
});

test("baskın renkler: renkli düz fon kenarlardan tanınır, saydam pikseller atlanır", () => {
  const px = image(120, 120, (x, y) => {
    if (x < 10) return [0, 255, 0, 0]; // saydam şerit (rengi yok sayılmalı)
    if ((x - 60) ** 2 + (y - 60) ** 2 < 35 ** 2) return [230, 200, 60, 255]; // hardal ip
    return [150, 120, 90, 255]; // ahşap masa
  });
  const colors = dominantColors(px, 4);
  assert.equal(colors.length, 1, JSON.stringify(colors));
  assert.ok(deltaE(parseHex(colors[0].hex)!, { r: 230, g: 200, b: 60 }) < 15);
});

test("baskın renkler: boş ya da tamamen beyaz görselde boş liste", () => {
  assert.deepEqual(dominantColors(image(40, 40, () => [255, 255, 255, 255])), []);
  assert.deepEqual(dominantColors(image(40, 40, () => [0, 0, 0, 0])), []);
});

test("her ip türünün doku ayarı var ve örnekler sınırlı", () => {
  for (const yarn of YARN_TYPES) {
    assert.ok(YARN_SPECS[yarn], yarn);
    for (let i = 0; i < 200; i++) {
      const s = yarnSample(yarn, (i * 0.137) % 7, (i * 0.291) % 5);
      assert.ok(Number.isFinite(s.light) && s.light >= 0 && s.light < 2, `${yarn} ışık ${s.light}`);
      assert.ok(s.h >= 0 && s.h <= 1, `${yarn} yükseklik ${s.h}`);
      assert.ok(s.gloss >= 0 && s.gloss <= 1, `${yarn} parlama ${s.gloss}`);
    }
  }
});

test("malzeme: ipin rengi uygulanır, gövdenin ışığı korunur, saydamlar saydam kalır", () => {
  const src = bodyImage();
  const color = { r: 40, g: 90, b: 170 }; // mavi ip, deri renkli gövdeye
  for (const yarn of YARN_TYPES) {
    const out = applyMaterial(src, { yarn, color, pxPerCm: 8 });
    assert.equal(out.length, src.data.length);
    // Gövde dışındaki pikseller saydam.
    for (let i = 3; i < out.length; i += 4) if (src.data[i] === 0) assert.equal(out[i], 0, `${yarn}: saydam piksel boyandı`);
    const all = stats(out, src.width, src.height);
    assert.ok(all.n > 4000, `${yarn}: gövdenin çoğu opak kalmalı (${all.n})`);
    // Renk tonu ipin rengi (deri turuncusu değil).
    const dh = Math.abs(hue(all.rgb) - hue(color));
    assert.ok(Math.min(dh, 360 - dh) < 25, `${yarn}: ton ${hue(all.rgb).toFixed(0)}°, beklenen ${hue(color).toFixed(0)}°`);
    // Soldaki koyu taraf sağdakinden koyu kalır (ışık korunur).
    const left = stats(out, src.width, src.height, 15, 60);
    const right = stats(out, src.width, src.height, 100, 145);
    assert.ok(right.luma > left.luma * 1.15, `${yarn}: ışık korunmalı (sol ${left.luma.toFixed(3)}, sağ ${right.luma.toFixed(3)})`);
    // Düz boya değil: ilmek dokusu parlaklıkta belirgin dalgalanma yaratır.
    const mid = stats(out, src.width, src.height, 70, 90);
    assert.ok(mid.sd > 0.025, `${yarn}: doku yok gibi (sapma ${mid.sd.toFixed(4)})`);
  }
});

test("malzeme: tekrarlanabilir; metalik ip mat ipten daha çok parlak nokta verir", () => {
  const src = bodyImage();
  const a = applyMaterial(src, { yarn: "kagit_ip", color: "#b08a5a", pxPerCm: 8 });
  const b = applyMaterial(src, { yarn: "kagit_ip", color: "#b08a5a", pxPerCm: 8 });
  assert.deepEqual(a, b);
  const bright = (d: Uint8ClampedArray) => {
    let n = 0;
    for (let i = 0; i < d.length; i += 4) if (d[i + 3] > 250 && luma(d[i], d[i + 1], d[i + 2]) > 0.74) n++;
    return n;
  };
  const matte = bright(applyMaterial(src, { yarn: "kagit_ip", color: "#8a8a90", pxPerCm: 8 }));
  const metal = bright(applyMaterial(src, { yarn: "metalik", color: "#8a8a90", pxPerCm: 8 }));
  assert.ok(metal > matte * 3 + 20, `metalik ${metal}, mat ${matte}`);
});

test("malzeme: ilmek boyu gerçek ölçekte (cm başına piksel arttıkça doku büyür)", () => {
  // Yatay bir çizgi boyunca parlaklığın ortalamayı kesme sayısı ilmek sayısıyla orantılı.
  const src = image(300, 60, () => [128, 128, 128, 255]);
  const crossings = (ppc: number) => {
    const out = applyMaterial(src, { yarn: "penye", color: "#808080", pxPerCm: ppc });
    const y = 30;
    const ls: number[] = [];
    for (let x = 40; x < 260; x++) {
      const i = (y * 300 + x) * 4;
      ls.push(luma(out[i], out[i + 1], out[i + 2]));
    }
    const m = ls.reduce((s, v) => s + v, 0) / ls.length;
    let n = 0;
    for (let i = 1; i < ls.length; i++) if (ls[i - 1] < m !== ls[i] < m) n++;
    return n;
  };
  const small = crossings(6);
  const big = crossings(18);
  assert.ok(small > big * 1.8, `küçük ölçekte daha çok ilmek beklenir (${small} / ${big})`);
});

test("baskın renkler: fondaki yumuşak gölge fon sayılır, ürünün içindeki açık renk sayılmaz", () => {
  // Kırık beyaz fon, ürünün çevresinde koyulaşan gölge; ürün: taba renk, ortasında krem şerit.
  const px = image(160, 160, (x, y) => {
    const d = Math.hypot(x - 80, y - 80);
    if (d < 50) {
      if (Math.abs(y - 80) < 8) return [240, 228, 200, 255]; // krem şerit (ürünün parçası)
      return [160, 120, 85, 255];
    }
    const shadow = Math.max(0, 1 - (d - 50) / 25) * 0.12; // %12'ye varan gölge
    const v = 246 * (1 - shadow);
    return [v, v * 0.99, v * 0.97, 255];
  });
  const colors = dominantColors(px, 6);
  const hexes = colors.map((c) => c.hex).join(", ");
  assert.ok(colors.some((c) => deltaE(parseHex(c.hex)!, { r: 160, g: 120, b: 85 }) < 12), `taba bulunmalı: ${hexes}`);
  assert.ok(colors.some((c) => deltaE(parseHex(c.hex)!, { r: 240, g: 228, b: 200 }) < 12), `krem şerit bulunmalı: ${hexes}`);
  for (const c of colors) {
    const rgb = parseHex(c.hex)!;
    assert.ok(deltaE(rgb, { r: 230, g: 228, b: 222 }) > 8, `fon gölgesi renk sayılmamalı: ${hexes}`);
  }
});

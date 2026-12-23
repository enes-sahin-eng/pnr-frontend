// Atölye motoru birim testleri. Çalıştırma: npm run test:engine
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { apply, catenaryArch, dist, mid, pointAt, polylineLength, triangleAffine } from "./geometry.ts";
import { anchorPx, assetFrame, baseFit, bottomView, canPlace, edgeLine, findAnchorPair, flapHinge, flexiblePoint, frameCoords, placeAccessory, placementBounds, pxPerCm, scaleConsistency } from "./mounting.ts";
import type { AccessoryAsset, BagBody, Vec as Vec2 } from "./types.ts";

const near = (a: number, b: number, eps: number, msg?: string) =>
  assert.ok(Math.abs(a - b) <= eps, `${msg ?? ""} beklenen ${b}, bulunan ${a} (±${eps})`);

const manifest: BagBody[] = JSON.parse(
  readFileSync(new URL("../../../public/workshop/test-bodies/manifest.json", import.meta.url), "utf8"),
);
const body = (kind: string) => {
  const b = manifest.find((m) => m.kind === kind);
  assert.ok(b, `${kind} test gövdesi bulunamadı`);
  return b;
};

// Yatay yatırılmış, 600×200 px görselde uçları 100 ve 500. pikselde bir kulp.
const asset = (over: Partial<AccessoryAsset>): AccessoryAsset => ({
  catalogRef: "test",
  part: 0,
  kind: "HANDLE",
  imageUrl: "/x.png",
  imageWidth: 600,
  imageHeight: 200,
  mount: "SEWN",
  rigidity: "RIGID",
  lengthCm: 18,
  ends: [
    { x: 100 / 600, y: 0.9 },
    { x: 500 / 600, y: 0.9 },
  ],
  published: true,
  ...over,
});

test("katener kemeri: istenen boy, uçlar ve dışa doğru kalkış", () => {
  const p0 = { x: 0, y: 0 };
  const p1 = { x: 200, y: 0 };
  const arch = catenaryArch(p0, p1, 300, { x: 0, y: -1 }, 200);
  const pts = arch.samples.map((s) => s.p);
  near(polylineLength(pts), 300, 300 * 0.002, "eğri uzunluğu");
  assert.deepEqual(pts[0], p0);
  assert.deepEqual(pts[pts.length - 1], p1);
  const top = arch.samples[100].p;
  near(top.x, 100, 0.5, "tepe ortada");
  assert.ok(top.y < -50, "kemer yukarı (dışa) kalkmalı");
  near(-top.y, arch.rise, 0.5, "rise tepe yüksekliğine eşit");
  // Eşit aralıklı örnekler (doku eşlemesi için şart).
  const d1 = dist(arch.samples[10].p, arch.samples[11].p);
  const d2 = dist(arch.samples[100].p, arch.samples[101].p);
  near(d1, d2, 0.05 * d2, "örnek aralıkları eşit");
});

test("katener: dışa yön ters verilirse aşağı kalkar; kısa kulp gergin ve düz", () => {
  const down = catenaryArch({ x: 0, y: 0 }, { x: 100, y: 0 }, 150, { x: 0, y: 1 });
  assert.ok(down.samples[32].p.y > 0);
  const taut = catenaryArch({ x: 0, y: 0 }, { x: 100, y: 0 }, 80, { x: 0, y: -1 });
  assert.equal(taut.taut, true);
  assert.equal(taut.rise, 0);
});

test("pointAt: uçların dışına teğet boyunca uzar", () => {
  const arch = catenaryArch({ x: 0, y: 0 }, { x: 100, y: 0 }, 140, { x: 0, y: -1 });
  const before = pointAt(arch, -10);
  near(dist(before.p, arch.samples[0].p), 10, 1e-6);
  const inside = pointAt(arch, 70);
  near(inside.p.x, 50, 0.5);
});

test("test gövdeleri: ölçek tutarlı (yatay ve dikey cm aynı pikseli verir)", () => {
  for (const b of manifest) {
    near(pxPerCm(b), 20, 0.01, `${b.kind} px/cm`);
    near(scaleConsistency(b), 1, 0.01, `${b.kind} ölçek uyumu`);
  }
});

test("takma noktası seçimi: takılma biçimine göre öncelik", () => {
  assert.equal(findAnchorPair(body("shoulder"), { kind: "HANDLE", mount: "HOOK" })?.pair, "ring");
  assert.equal(findAnchorPair(body("shoulder"), { kind: "HANDLE", mount: "SEWN" })?.pair, "handle");
  assert.equal(findAnchorPair(body("tote"), { kind: "HANDLE", mount: "HOOK" })?.pair, "handle", "halkası yoksa sap noktaları");
  assert.equal(findAnchorPair(body("frame"), { kind: "HANDLE", mount: "FRAME" })?.pair, "mouth");
  assert.equal(findAnchorPair(body("hobo"), { kind: "HANDLE", mount: "FRAME" }), null, "hobo'nun ağzı burs almaz");
});

test("sert kulp: gerçek cm ile ölçeklenir ve noktaların ortasına oturur", () => {
  const tote = body("tote"); // sap noktaları arası 17,6 cm
  const placement = placeAccessory(tote, asset({ lengthCm: 18 }));
  assert.equal(placement.kind, "rigid");
  if (placement.kind !== "rigid") return;
  const e0 = apply(placement.transform, { x: 100, y: 180 });
  const e1 = apply(placement.transform, { x: 500, y: 180 });
  near(dist(e0, e1) / pxPerCm(tote), 18, 1e-6, "kulp gövdede 18 cm");
  const p = mid(
    { x: placement.match.left.x * tote.imageWidth, y: placement.match.left.y * tote.imageHeight },
    { x: placement.match.right.x * tote.imageWidth, y: placement.match.right.y * tote.imageHeight },
  );
  const m = mid(e0, e1);
  near(m.x, p.x, 1e-6);
  near(m.y, p.y, 1e-6);
  near(placement.fit.anchorSpanCm, 17.6, 0.01);
  assert.equal(placement.fit.status, "ok");
  // Kulbun gövdesi (görselde uçların üstünde) çantada da yukarıda kalmalı.
  assert.ok(apply(placement.transform, { x: 300, y: 20 }).y < m.y);
});

test("sert kulp: çok geniş / dar uyarısı; burs ağza tam oturmalı", () => {
  const tote = body("tote");
  assert.equal(placeAccessory(tote, asset({ lengthCm: 30 })).fit.status, "wide");
  assert.equal(placeAccessory(tote, asset({ lengthCm: 8 })).fit.status, "narrow");
  const frame = body("frame"); // ağız 20 cm
  assert.equal(placeAccessory(frame, asset({ mount: "FRAME", lengthCm: 20 })).fit.status, "ok");
  assert.equal(placeAccessory(frame, asset({ mount: "FRAME", lengthCm: 21 })).fit.status, "wide");
});

test("esnek kulp: uçlar noktalara oturur, boy korunur, yukarı kalkar", () => {
  const shoulder = body("shoulder");
  const placement = placeAccessory(shoulder, asset({ rigidity: "FLEXIBLE", lengthCm: 40 }));
  assert.equal(placement.kind, "flexible");
  if (placement.kind !== "flexible") return;
  const pts = placement.arch.samples.map((s) => s.p);
  near(polylineLength(pts) / pxPerCm(shoulder), 40, 0.1, "eğri 40 cm");
  assert.ok((placement.fit.riseCm ?? 0) > 5, "kemer yükselmeli");
  assert.ok(pts[48].y < pts[0].y, "kemer yukarıda");
  near(placement.scale, (40 * pxPerCm(shoulder)) / 400, 1e-9);
});

test("takma noktası olmayan gövdede yerleşim yapılmaz", () => {
  const hobo = body("hobo");
  assert.equal(placeAccessory(hobo, asset({ mount: "FRAME" })).kind, "none");
});

test("yerleşim kutusu: uzun askı gövdenin üstüne taşar, kemerin tepesini kapsar", () => {
  const tote = body("tote");
  const a = asset({ rigidity: "FLEXIBLE", mount: "RING", lengthCm: 55 });
  const p = placeAccessory(tote, a);
  assert.equal(p.kind, "flexible");
  const box = placementBounds(a, p);
  assert.ok(box);
  const top = Math.min(...(p.kind === "flexible" ? p.arch.samples.map((s) => s.p.y) : [0]));
  assert.ok(box.y < 0, "55 cm askı görselin üst kenarını aşmalı");
  assert.ok(box.y <= top, "kutu kemerin tepesini kapsamalı");
  // Sert kulp: kutu, dönüştürülmüş görsel köşelerini kapsar ve noktaların ortasını içerir.
  const r = placeAccessory(tote, asset({}));
  const rb = placementBounds(asset({}), r);
  assert.ok(rb && r.kind === "rigid");
  const m = mid(apply(r.transform, { x: 100, y: 180 }), apply(r.transform, { x: 500, y: 180 }));
  assert.ok(m.x >= rb.x && m.x <= rb.x + rb.w && m.y >= rb.y && m.y <= rb.y + rb.h);
  assert.equal(placementBounds(a, { kind: "none", fit: p.fit }), null);
});

test("üçgen afin: köşeler birebir eşlenir; dejenere üçgende null", () => {
  const src: [Vec2, Vec2, Vec2] = [{ x: 0, y: 0 }, { x: 10, y: 0 }, { x: 0, y: 5 }];
  const dst: [Vec2, Vec2, Vec2] = [{ x: 3, y: 4 }, { x: 3, y: 24 }, { x: -7, y: 4 }];
  const m = triangleAffine(src, dst);
  assert.ok(m);
  src.forEach((s, i) => {
    const p = apply(m, s);
    near(p.x, dst[i].x, 1e-9);
    near(p.y, dst[i].y, 1e-9);
  });
  assert.equal(triangleAffine([{ x: 0, y: 0 }, { x: 1, y: 1 }, { x: 2, y: 2 }], dst), null);
});

test("esnek ağ eşlemesi: uçlar noktalara, kalınlık normal boyunca korunur", () => {
  const tote = body("tote");
  const a = asset({ rigidity: "FLEXIBLE", mount: "RING", lengthCm: 55 });
  const p = placeAccessory(tote, a);
  assert.equal(p.kind, "flexible");
  if (p.kind !== "flexible") return;
  const f = assetFrame(a);
  const e1 = frameCoords(f, { x: a.ends[1].x * a.imageWidth, y: a.ends[1].y * a.imageHeight });
  near(e1.w, 0, 1e-9, "ikinci uç eksen üzerinde");
  const p0 = anchorPx(tote, p.match.left);
  const p1 = anchorPx(tote, p.match.right);
  const q0 = flexiblePoint(p, 0, 0);
  const q1 = flexiblePoint(p, e1.u, 0);
  near(dist(q0, p0), 0, 1e-6, "sol uç");
  near(dist(q1, p1), 0, 0.5, "sağ uç");
  // Ortadaki noktada 10 px kalınlık, kemer normali boyunca 10·ölçek uzağa gider.
  const mid0 = flexiblePoint(p, e1.u / 2, 0);
  const mid10 = flexiblePoint(p, e1.u / 2, 10);
  near(dist(mid0, mid10), 10 * p.scale, 1e-6, "kalınlık korunur");
});

test("askı (STRAP): takılma biçiminden bağımsız önce yan halkalar, yoksa sap noktaları", () => {
  assert.equal(findAnchorPair(body("shoulder"), { kind: "STRAP", mount: "SEWN" })?.pair, "ring");
  assert.equal(findAnchorPair(body("tote"), { kind: "STRAP", mount: "HOOK" })?.pair, "handle");
  const p = placeAccessory(body("shoulder"), asset({ kind: "STRAP", rigidity: "FLEXIBLE", lengthCm: 110 }));
  assert.equal(p.kind, "flexible");
  if (p.kind !== "flexible") return;
  near(p.arch.length / pxPerCm(body("shoulder")), 110, 0.5, "askı boyu");
  assert.ok((p.fit.riseCm ?? 0) > 30, "uzun askı belirgin yükselir");
});

test("kapak (FLAP): dikiş üst kenara, kilit ucu kapak ortasına; boy gerçek cm", () => {
  const bag = body("messenger");
  assert.ok(canPlace(bag, { kind: "FLAP", mount: "SEWN" }));
  assert.ok(!canPlace(body("tote"), { kind: "FLAP", mount: "SEWN" }), "tote'ta kapak noktası yok");
  const center = bag.anchors.find((a) => a.role === "flap_center")!;
  const hinge = flapHinge(bag, center);
  const target = anchorPx(bag, center);
  const dropCm = dist(hinge, target) / pxPerCm(bag);
  // 400×300 px kapak görseli: dikiş ortası (200, 10), kilit ucu (200, 290).
  const flap = (lengthCm: number) =>
    asset({
      kind: "FLAP",
      imageWidth: 400,
      imageHeight: 300,
      lengthCm,
      ends: [
        { x: 0.5, y: 10 / 300 },
        { x: 0.5, y: 290 / 300 },
      ],
    });
  const ok = placeAccessory(bag, flap(dropCm));
  assert.equal(ok.kind, "flap");
  if (ok.kind !== "flap") return;
  assert.equal(ok.fit.status, "ok");
  const h = apply(ok.transform, { x: 200, y: 10 });
  const t = apply(ok.transform, { x: 200, y: 290 });
  near(h.x, hinge.x, 0.01);
  near(h.y, hinge.y, 0.01);
  near(t.x, target.x, 0.01, "kilit ucu hedefte (x)");
  near(t.y, target.y, 0.01, "kilit ucu hedefte (y)");
  // Kısa kapak hedefe yetişmez: uç hedefin üstünde kalır, durum "narrow".
  const short = placeAccessory(bag, flap(dropCm - 4));
  assert.equal(short.fit.status, "narrow");
  if (short.kind === "flap") assert.ok(apply(short.transform, { x: 200, y: 290 }).y < target.y);
  assert.equal(placeAccessory(bag, flap(dropCm + 4)).fit.status, "wide");
  // Kapağın kutusu sahne sınırına girer.
  assert.ok(placementBounds(flap(dropCm), ok));
});

test("fermuar (ZIPPER): ağız çizgisinin ortasına gerçek boyla oturur; nokta yoksa üst kenar", () => {
  const tote = body("tote");
  const { from, to, marked } = edgeLine(tote, "mouth");
  assert.ok(marked, "tote'ta ağız noktaları var");
  const spanCm = dist(from, to) / pxPerCm(tote);
  const zip = (lengthCm: number) => asset({ kind: "ZIPPER", lengthCm, ends: [{ x: 100 / 600, y: 0.5 }, { x: 500 / 600, y: 0.5 }] });
  const p = placeAccessory(tote, zip(spanCm - 6));
  assert.equal(p.kind, "line");
  if (p.kind !== "line") return;
  assert.equal(p.fit.status, "narrow", "6 cm kısa fermuar");
  // Kısa fermuar ağzın ortasında durur, boyu gerçek cm.
  const a = apply(p.transform, { x: 100, y: 100 });
  const b = apply(p.transform, { x: 500, y: 100 });
  const c = mid(from, to);
  near(mid(a, b).x, c.x, 0.01);
  near(mid(a, b).y, c.y, 0.01);
  near(dist(a, b) / pxPerCm(tote), spanCm - 6, 1e-6);
  assert.equal(placeAccessory(tote, zip(spanCm + 0.5)).fit.status, "ok");
  assert.equal(placeAccessory(tote, zip(spanCm + 5)).fit.status, "wide");
  // Ağız noktası olmayan gövde: üst kenar, uyarı notu için fallback.
  const bare = { ...tote, anchors: [] };
  assert.ok(canPlace(bare, { kind: "ZIPPER", mount: "SEWN" }));
  const f = placeAccessory(bare, zip(20));
  assert.ok(f.kind === "line" && f.fallback);
  if (f.kind === "line") near(f.from.y, tote.bodyBox.y * tote.imageHeight, 1e-9);
});

test("taban (BASE): önden çizilmez; alttan görünümde gerçek cm ile izin ortasına", () => {
  const tote = body("tote");
  const { from, marked } = edgeLine(tote, "base");
  assert.ok(!marked, "test gövdesinde taban noktası yok: alt kenar");
  near(from.y, (tote.bodyBox.y + tote.bodyBox.h) * tote.imageHeight, 1e-9);
  // 600×200 tabanı üstten: uzun eksen y=100'de, 100→500 px.
  const base = asset({ kind: "BASE", lengthCm: tote.widthCm, ends: [{ x: 100 / 600, y: 0.5 }, { x: 500 / 600, y: 0.5 }] });
  const p = placeAccessory(tote, base);
  assert.equal(p.kind, "base");
  assert.equal(p.fit.status, "ok");
  assert.equal(placementBounds(base, p), null, "önden görünüşe yer kaplamaz");
  const v = bottomView(tote, base);
  near(v.widthCm, tote.widthCm, 1e-9);
  assert.equal(v.depthCm, tote.depthCm ?? null);
  // Uçlar izin iki yanına (±en/2, 0); 1 px = en/400 cm, derinlik ölçeği aynı.
  const l = apply(v.transform, { x: 100, y: 100 });
  const r = apply(v.transform, { x: 500, y: 100 });
  near(l.x, -tote.widthCm / 2, 1e-9);
  near(r.x, tote.widthCm / 2, 1e-9);
  near(l.y, 0, 1e-9);
  near(Math.abs(apply(v.transform, { x: 300, y: 200 }).y), 100 * v.cmPerPx, 1e-9);
  // Uyum: en ve derinlik ayrı ayrı.
  const view = { ...v, depthCm: 14 };
  assert.equal(baseFit(view, tote.widthCm, 14).status, "ok");
  assert.equal(baseFit(view, tote.widthCm, 10).status, "warn");
  assert.equal(baseFit(view, tote.widthCm - 5, 14).status, "warn");
  assert.equal(baseFit({ ...v, depthCm: null }, tote.widthCm, 10).depthDeltaCm, null);
  // Taban noktası işaretlenince en onlardan ölçülür.
  const marked2 = { ...tote, anchors: [...tote.anchors, { role: "base_left" as const, x: 0.2, y: 0.9, angle: 90 }, { role: "base_right" as const, x: 0.8, y: 0.9, angle: 90 }] };
  assert.ok(bottomView(marked2, base).widthFromMarks);
});

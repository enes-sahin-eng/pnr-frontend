"use client";

import Link from "next/link";
import { useEffect, useRef, type ReactNode } from "react";
import { clamp, drawFilm, FIRST_LAYERS, LATE_LAYERS, MATCH, seg, WIPES, type LayerName } from "./filmEngine";
import type { HomeCopy } from "./copy";

/** Yazıların filmdeki anları: [giriş başı, giriş sonu, çıkış başı, çıkış sonu]. */
const CUES: [number, number, number, number][] = [
  [-1, -0.5, 0.03, 0.085],
  [0.13, 0.19, 0.33, 0.375],
  [0.43, 0.485, 0.535, 0.565],
  [0.59, 0.635, 0.69, 0.72],
  [0.728, 0.76, 0.905, 0.93],
  [0.955, 0.992, 2, 3],
];

function Block({ i, className = "", children }: { i: number; className?: string; children: ReactNode }) {
  return (
    <div data-cue={i} className={`film-blok ${className}`}>
      {children}
    </div>
  );
}
/** Her satır kendi maskesinden çıkar. */
const Lines = ({ rows, from = 0 }: { rows: string[]; from?: number }) =>
  rows.map((r, i) => (
    <span key={r} className="satir" style={{ "--i": from + i } as React.CSSProperties}>
      <span>{r}</span>{" "}
    </span>
  ));

export default function Film({ lang, t }: { lang: string; t: HomeCopy["film"] }) {
  const root = useRef<HTMLElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const el = root.current, cv = canvas.current;
    if (!el || !cv) return;
    const ctx = cv.getContext("2d");
    const stage = el.querySelector<HTMLElement>(".film-sahne")!;
    const photo = el.querySelector<HTMLElement>(".film-foto")!;
    const blocks = [...el.querySelectorAll<HTMLElement>("[data-cue]")];
    const words = [...el.querySelectorAll<HTMLElement>(".film-kelime > span")];
    const doc = document.documentElement;
    if (!ctx) return;

    const still = matchMedia("(prefers-reduced-motion: reduce)");
    const small = matchMedia("(max-width: 700px)").matches;
    const img: Partial<Record<LayerName, CanvasImageSource>> = {};
    let W = 0, H = 0, cur = -1, raf = 0, last = 0, dirty = true, visible = true, dead = false;

    const load = (names: LayerName[]) =>
      Promise.all(
        names.map(async (n) => {
          const im = new Image();
          im.src = `/home/${small ? "m/" : ""}${n}.webp`;
          if (!im.complete) await new Promise((done) => (im.onload = im.onerror = done));
          if (dead || !im.naturalWidth) return;
          // Bitmap önceden çözülür; kaydırırken çizim takılmaz.
          img[n] = await createImageBitmap(im).catch(() => im);
          dirty = true;
          wake();
        }),
      );

    const measure = () => {
      W = stage.clientWidth;
      H = cv.clientHeight;
      const d = Math.min(window.devicePixelRatio || 1, small ? 2 : 1.75);
      cv.width = Math.round(W * d);
      cv.height = Math.round(H * d);
      ctx.setTransform(d, 0, 0, d, 0, 0);
      dirty = true;
      // İlk kare beklemeden çizilir.
      if (cur < 0) tick(performance.now());
      else wake();
    };
    /** Kaydırma → 0–1. Hareket istemeyen ziyaretçiye filmin son karesi gösterilir. */
    const target = () => (still.matches ? 1 : clamp(-el.getBoundingClientRect().top / Math.max(1, el.offsetHeight - H)));

    const paint = (t: number) => {
      const f = drawFilm(ctx, img, t, W, H);
      stage.style.backgroundColor = f.ground;
      stage.style.color = f.ink;
      doc.style.setProperty("--ust-ink", f.ink);
      photo.style.cssText = `left:${f.photo.x}px;top:${f.photo.y}px;width:${f.photo.w}px;height:${f.photo.h}px;opacity:${f.photo.a};visibility:${f.photo.a > 0.002 ? "visible" : "hidden"}`;
      cv.style.opacity = String(1 - seg(t, 0.972, 0.995));
      if (!still.matches)
        blocks.forEach((b) => {
          const [a, c, d, e] = CUES[Number(b.dataset.cue)];
          const g = clamp((t - a) / (c - a)), o = clamp((t - d) / (e - d));
          b.style.setProperty("--g", g.toFixed(3));
          b.style.setProperty("--c", o.toFixed(3));
          b.style.visibility = g > 0 && o < 1 ? "visible" : "hidden";
        });
      // Dev renk adları çantanın arkasından geçer.
      words.forEach((w, i) => {
        const g = i === 0 ? seg(t, 0.71, 0.745) : seg(t, ...WIPES[i - 1]);
        const o = i === words.length - 1 ? seg(t, ...WIPES[3]) : seg(t, ...WIPES[i]);
        w.style.transform = `translate3d(0,${((1 - g) * 105 - o * 105).toFixed(2)}%,0)`;
        w.style.visibility = g > 0 && o < 1 && t < MATCH[1] ? "visible" : "hidden";
      });
    };

    const tick = (now: number) => {
      raf = 0;
      const dt = Math.min(0.05, (now - last) / 1000 || 0.016);
      last = now;
      const goal = target();
      const from = cur;
      cur = cur < 0 || still.matches ? goal : cur + (goal - cur) * (1 - Math.exp(-dt * 10));
      if (Math.abs(goal - cur) < 0.00008) cur = goal;
      if (cur !== from || dirty) {
        dirty = false;
        paint(cur);
      }
      if (cur !== goal) wake();
    };
    function wake() {
      if (!raf && visible && !dead) {
        raf = requestAnimationFrame(tick);
      }
    }
    const onScroll = () => {
      if (!raf) last = performance.now();
      wake();
    };

    const seen = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      if (visible) wake();
    });
    seen.observe(el);
    const ro = new ResizeObserver(measure);
    ro.observe(stage);
    addEventListener("scroll", onScroll, { passive: true });
    still.addEventListener("change", measure);
    measure();
    load(FIRST_LAYERS).then(() => load(LATE_LAYERS));

    return () => {
      dead = true;
      cancelAnimationFrame(raf);
      removeEventListener("scroll", onScroll);
      still.removeEventListener("change", measure);
      seen.disconnect();
      ro.disconnect();
      doc.style.removeProperty("--ust-ink");
    };
  }, []);

  return (
    <section ref={root} className="film" id="film">
      <div className="film-sahne">
        <div className="film-isik" aria-hidden />
        <div className="film-kelime" aria-hidden>
          {t.colors.map((c) => (
            <span key={c}>{c}</span>
          ))}
        </div>
        <canvas ref={canvas} className="film-tuval" role="img" aria-label={t.alt} />
        <picture className="film-foto">
          <source media="(max-width: 700px)" srcSet="/home/m/kolda.webp" />
          { }
          <img src="/home/kolda.webp" alt={t.photoAlt} loading="lazy" decoding="async" />
        </picture>

        <Block i={0} className="film-sol film-ilk">
          <h1 className="film-h1">
            <Lines rows={t.hero.title} />
          </h1>
          <div className="satir" style={{ "--i": 3 } as React.CSSProperties}>
            <div>
              <p className="film-p">{t.hero.body}</p>
              <p className="film-dugmeler">
                <Link href={`/${lang}/customizer`} className="dugme dugme-acik">{t.enter}</Link>
                <Link href={`/${lang}/products`} className="dugme dugme-cizgi">{t.shop}</Link>
              </p>
            </div>
          </div>
        </Block>

        {t.acts.map((a, i) => (
          <Block key={a.title} i={i + 1} className={i === 1 ? "film-sol film-alt" : "film-sol"}>
            <h2 className="film-h2">
              <Lines rows={[a.title]} />
            </h2>
            <div className="satir" style={{ "--i": 1 } as React.CSSProperties}>
              <p className="film-p">{a.body}</p>
            </div>
          </Block>
        ))}

        <Block i={4} className="film-renk">
          <h2 className="film-h3">
            <Lines rows={[t.colorTitle]} />
          </h2>
        </Block>

        <Block i={5} className="film-sol film-son">
          <h2 className="film-h1">
            <Lines rows={t.end.title} />
          </h2>
          <div className="satir" style={{ "--i": 2 } as React.CSSProperties}>
            <div>
              <p className="film-p">{t.end.body}</p>
              <p className="film-dugmeler">
                <Link href={`/${lang}/customizer`} className="dugme dugme-acik">{t.enter}</Link>
              </p>
            </div>
          </div>
        </Block>
      </div>
    </section>
  );
}

"use client";

import { useEffect, useRef, type ReactNode } from "react";

/**
 * Yatay şerit. Sayfa aşağı kaydıkça yana akar (telefonda parmakla yana da
 * çekilir). Alçak ekranda ve hareket istemeyen ziyaretçide sıradan bir şerittir.
 */
export default function Rail({ children, head }: { children: ReactNode; head: ReactNode }) {
  const root = useRef<HTMLDivElement>(null);
  const track = useRef<HTMLUListElement>(null);

  useEffect(() => {
    const el = root.current, tr = track.current;
    if (!el || !tr) return;
    const flows = matchMedia("(min-height: 540px) and (prefers-reduced-motion: no-preference)");
    let raf = 0, cur = 0, span = 0;
    const measure = () => {
      span = flows.matches ? Math.max(0, tr.scrollWidth - el.clientWidth) : 0;
      el.classList.toggle("akar", span > 0);
      el.style.height = span ? `calc(100svh + ${span}px)` : "";
      if (!span) tr.style.transform = "";
      go();
    };
    const tick = () => {
      raf = 0;
      if (!span) return;
      const goal = Math.max(0, Math.min(span, -el.getBoundingClientRect().top));
      cur += (goal - cur) * 0.16;
      if (Math.abs(goal - cur) < 0.3) cur = goal;
      tr.style.transform = `translate3d(${-cur}px,0,0)`;
      if (cur !== goal) raf = requestAnimationFrame(tick);
    };
    const go = () => {
      if (!raf) raf = requestAnimationFrame(tick);
    };
    // Yana çekiş de sayfayı kaydırır; şerit iki yönde de parmağı izler.
    let sx = 0, sy = 0, side: boolean | null = null;
    const down = (e: TouchEvent) => {
      sx = e.touches[0].clientX;
      sy = e.touches[0].clientY;
      side = null;
    };
    const drag = (e: TouchEvent) => {
      if (!span) return;
      const { clientX: x, clientY: y } = e.touches[0];
      if (side === null && Math.hypot(x - sx, y - sy) > 8) side = Math.abs(x - sx) > Math.abs(y - sy);
      if (side) {
        scrollBy({ top: sx - x, behavior: "instant" });
        sx = x;
      }
    };
    tr.addEventListener("touchstart", down, { passive: true });
    tr.addEventListener("touchmove", drag, { passive: true });
    // Şerit yaklaşırken görseller iner; ekrana girdiğinde boş kalmaz.
    const near = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return;
        tr.querySelectorAll("img").forEach((i) => (i.loading = "eager"));
        near.disconnect();
      },
      { rootMargin: "200% 0px" },
    );
    near.observe(el);
    const ro = new ResizeObserver(measure);
    ro.observe(tr);
    addEventListener("resize", measure);
    addEventListener("scroll", go, { passive: true });
    measure();
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      near.disconnect();
      tr.removeEventListener("touchstart", down);
      tr.removeEventListener("touchmove", drag);
      removeEventListener("resize", measure);
      removeEventListener("scroll", go);
    };
  }, []);

  return (
    <div ref={root} className="serit">
      <div className="serit-ic">
        {head}
        <ul ref={track} className="serit-yol">{children}</ul>
      </div>
    </div>
  );
}

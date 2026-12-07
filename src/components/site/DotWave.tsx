"use client";

import { useEffect, useRef } from "react";
import { cn } from "@/lib/utils";

type Peak = {
  /** Horizontal centre of the mound, 0 (left) to 1 (right). */
  at: number;
  /** Height as a fraction of the canvas height. */
  height: number;
  /** Width of the mound, as a fraction of the canvas width. */
  width?: number;
};

/**
 * Decorative dotted terrain: a perspective field of particles rolling in slow
 * waves, rising into mounds at the given peaks. Sits behind a section's
 * content (pointer-events: none). Animates only while on screen; renders a
 * single still frame when the visitor prefers reduced motion.
 */
export function DotWave({
  peaks = [{ at: 0.15, height: 0.55 }],
  className,
  density = 1,
  speed = 1,
}: {
  peaks?: Peak[];
  className?: string;
  density?: number;
  speed?: number;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  const peaksKey = JSON.stringify(peaks);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const pk: Peak[] = JSON.parse(peaksKey);

    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let W = 0;
    let H = 0;
    let dpr = 1;
    let raf = 0;
    let visible = false;
    let t = Math.random() * 20;
    let last = 0;

    const resize = () => {
      const r = canvas.getBoundingClientRect();
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      W = Math.max(1, r.width);
      H = Math.max(1, r.height);
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);
      draw();
    };

    const mound = (u: number) => {
      let m = 0;
      for (const p of pk) {
        const w = p.width ?? 0.28;
        const d = (u - p.at) / w;
        m = Math.max(m, p.height * Math.exp(-d * d));
      }
      return m;
    };

    const maxPeak = Math.max(0.01, ...pk.map((p) => p.height));

    const draw = () => {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, W, H);
      const cols = Math.round(Math.min(220, Math.max(70, W / 6.5)) * density);
      const rows = Math.round(34 * density);
      ctx.fillStyle = "#fff";
      for (let r = 0; r < rows; r++) {
        const v = r / (rows - 1); // 0 far, 1 near
        const depth = 0.25 + 0.75 * v;
        const baseY = H * (0.42 + 0.58 * Math.pow(v, 1.25));
        const spread = 0.75 + 0.6 * v;
        const size = (0.55 + 1.15 * v * v) * (W < 640 ? 0.9 : 1);
        for (let c = 0; c < cols; c++) {
          const u0 = c / (cols - 1);
          const u = 0.5 + (u0 - 0.5) * spread;
          if (u < -0.02 || u > 1.02) continue;
          const wave =
            Math.sin(u0 * 9 + t * 0.55 + v * 4) * 0.55 +
            Math.sin(u0 * 4.3 - t * 0.35 + v * 7.5) * 0.45 +
            Math.sin(v * 11 + t * 0.4) * 0.25;
          const m = mound(u0);
          const env = m / maxPeak;
          const lift = m * H * 1.25 * (1 - v * 0.35);
          const y = baseY - lift - wave * H * 0.03 * depth;
          if (y < -4 || y > H + 4) continue;
          // Crests and the near rows catch the most light.
          const crest = Math.max(0, wave) * 0.35;
          const a =
            Math.min(0.95, (0.12 + 0.5 * v * v + crest * depth + env * 0.45) * (0.45 + 0.55 * depth)) *
            (0.28 + 0.72 * env);
          ctx.globalAlpha = a;
          ctx.fillRect(u * W, y, size, size);
        }
      }
      ctx.globalAlpha = 1;
    };

    const loop = (now: number) => {
      raf = 0;
      if (!visible) return;
      const dt = last ? Math.min(0.05, (now - last) / 1000) : 0;
      last = now;
      t += dt * 0.6 * speed;
      draw();
      raf = requestAnimationFrame(loop);
    };

    const start = () => {
      if (reduce || raf || !visible || document.hidden) return;
      last = 0;
      raf = requestAnimationFrame(loop);
    };
    const stop = () => {
      if (raf) cancelAnimationFrame(raf);
      raf = 0;
    };

    const ro = new ResizeObserver(resize);
    ro.observe(canvas);
    const io = new IntersectionObserver(
      ([e]) => {
        visible = e.isIntersecting;
        if (visible) start();
        else stop();
      },
      { rootMargin: "100px" },
    );
    io.observe(canvas);
    const onVis = () => (document.hidden ? stop() : start());
    document.addEventListener("visibilitychange", onVis);
    resize();

    return () => {
      stop();
      ro.disconnect();
      io.disconnect();
      document.removeEventListener("visibilitychange", onVis);
    };
  }, [peaksKey, density, speed]);

  return (
    <canvas
      ref={ref}
      aria-hidden="true"
      className={cn("pointer-events-none absolute inset-x-0 bottom-0 -z-10 h-[55%] w-full", className)}
    />
  );
}

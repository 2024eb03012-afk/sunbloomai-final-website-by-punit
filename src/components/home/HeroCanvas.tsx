"use client";

import { useEffect, useRef } from "react";
import { HERO_CLASSES, HERO_FINAL_TIME, HERO_TIMELINE as TL } from "./heroIntro";

declare global {
  interface Window {
    __sbIntroFallback?: ReturnType<typeof setTimeout>;
  }
}

/* ------------------------------------------------------------------ helpers */

const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
/** Hermite smoothstep of v between a and b. */
const smooth = (a: number, b: number, v: number) => {
  const t = clamp01((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};
/** Standard normal sample (Box–Muller). */
const gauss = () => Math.sqrt(-2 * Math.log(1 - Math.random())) * Math.cos(2 * Math.PI * Math.random());
const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
/** Cheap deterministic hash in [0, 1) for stable per-point jitter. */
const hash = (a: number, b: number) => {
  const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
  return s - Math.floor(s);
};

/** Neutral, slightly cool white: the hero is monochrome. */
const DOT_RGB = "236, 236, 240";
const BUCKETS = 24;
const BUCKET_STYLES = Array.from({ length: BUCKETS }, (_, i) => `rgba(${DOT_RGB}, ${((i + 1) / BUCKETS).toFixed(3)})`);

/**
 * Collects dots (and motion streaks) for one frame and draws them grouped by
 * alpha, so thousands of points cost two dozen style changes.
 */
class DotBatch {
  private x = new Float32Array(0);
  private y = new Float32Array(0);
  private x2 = new Float32Array(0);
  private y2 = new Float32Array(0);
  private s = new Float32Array(0);
  private b = new Uint8Array(0);
  private order = new Uint32Array(0);
  private counts = new Uint32Array(BUCKETS + 1);
  private n = 0;

  reserve(cap: number) {
    if (cap <= this.x.length) return;
    this.x = new Float32Array(cap);
    this.y = new Float32Array(cap);
    this.x2 = new Float32Array(cap);
    this.y2 = new Float32Array(cap);
    this.s = new Float32Array(cap);
    this.b = new Uint8Array(cap);
    this.order = new Uint32Array(cap);
  }

  /** A dot; pass x2/y2 to draw it as a streak from (x2,y2) to (x,y) instead. */
  push(x: number, y: number, size: number, alpha: number, x2 = NaN, y2 = NaN) {
    const bucket = Math.round(alpha * BUCKETS) - 1;
    if (bucket < 0 || this.n >= this.x.length) return;
    const i = this.n++;
    this.x[i] = x;
    this.y[i] = y;
    this.x2[i] = x2;
    this.y2[i] = y2;
    this.s[i] = size;
    this.b[i] = bucket >= BUCKETS ? BUCKETS - 1 : bucket;
  }

  flush(ctx: CanvasRenderingContext2D) {
    const { x, y, x2, y2, s, b, order, counts, n } = this;
    counts.fill(0);
    for (let i = 0; i < n; i++) counts[b[i] + 1]++;
    for (let k = 1; k <= BUCKETS; k++) counts[k] += counts[k - 1];
    const cursor = counts.slice(0, BUCKETS);
    for (let i = 0; i < n; i++) order[cursor[b[i]]++] = i;
    ctx.lineCap = "round";
    for (let k = 0; k < BUCKETS; k++) {
      const from = counts[k];
      const to = counts[k + 1];
      if (from === to) continue;
      const style = BUCKET_STYLES[k];
      ctx.fillStyle = style;
      ctx.strokeStyle = style;
      let lines = false;
      for (let j = from; j < to; j++) {
        const i = order[j];
        if (x2[i] === x2[i]) {
          lines = true;
          continue;
        }
        const r = s[i];
        ctx.fillRect(x[i] - r * 0.5, y[i] - r * 0.5, r, r);
      }
      if (lines) {
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        for (let j = from; j < to; j++) {
          const i = order[j];
          if (x2[i] !== x2[i]) continue;
          ctx.moveTo(x2[i], y2[i]);
          ctx.lineTo(x[i], y[i]);
        }
        ctx.stroke();
      }
    }
    this.n = 0;
  }
}

function ellipseGlow(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  rgb: string,
  alpha: number,
) {
  if (alpha <= 0.002 || rx <= 0 || ry <= 0) return;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(1, ry / rx);
  const g = ctx.createRadialGradient(0, 0, 0, 0, 0, rx);
  g.addColorStop(0, `rgba(${rgb}, ${alpha})`);
  g.addColorStop(0.4, `rgba(${rgb}, ${alpha * 0.4})`);
  g.addColorStop(1, `rgba(${rgb}, 0)`);
  ctx.fillStyle = g;
  ctx.fillRect(-rx, -rx, rx * 2, rx * 2);
  ctx.restore();
}

/* In React's dev double-mount the first cleanup must not end the intro. */
let mounted = 0;

/* ------------------------------------------------------------------ component */

/**
 * The hero's world: a particle cloud that streams into the headline, a
 * glowing horizon over a floor of concentric particle rings, and stars.
 * Scrolling through the hero flies the camera across the floor (points
 * streak with scroll speed) while the headline hands over to the statement.
 * One 2D canvas, no dependencies; paused off-screen and in background tabs.
 */
export function HeroCanvas() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const stage = canvas?.parentElement;
    const section = canvas?.closest("section");
    const ctx = canvas?.getContext("2d", { alpha: false });
    if (!canvas || !stage || !section || !ctx) return;

    mounted++;
    const root = document.documentElement;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const playIntro = !reduce && root.classList.contains("hero-intro");
    if (window.__sbIntroFallback) clearTimeout(window.__sbIntroFallback);
    if (!playIntro) root.classList.remove(...HERO_CLASSES);

    const titleEl = section.querySelector<HTMLElement>("[data-hero-title]");
    const statementEl = section.querySelector<HTMLElement>("[data-hero-statement]");
    const wordEls = Array.from(section.querySelectorAll<HTMLElement>("[data-word]"));
    const leadCount = wordEls.filter((w) => w.dataset.lead !== undefined).length;

    /* ---------- state ---------- */
    let W = 0;
    let H = 0;
    let mobile = false;
    let disposed = false;
    let sectionTop = 0;
    let scrollRange = 1;

    let t = playIntro ? 0 : HERO_FINAL_TIME;
    let speed = 1;
    let clockStarted = !playIntro;
    let time = 0;
    let last = performance.now();

    let p = 0; // scroll progress through the hero, 0..1
    let lastDomP = -1;
    let camZ = 0;
    let camV = 0;
    let pointerX = 0;
    let camX = 0;

    const batch = new DotBatch();

    // Ring floor.
    const RING_CENTER_Z = 5.8;
    let ringCount = 0;
    let ringDots: Uint16Array = new Uint16Array(0);
    const ringR = (u: number) => 0.42 * Math.pow(Math.max(0, u), 1.12);

    // Cloud particles.
    let N = 0;
    let P_ux = new Float32Array(0);
    let P_uy = new Float32Array(0);
    let P_uz = new Float32Array(0);
    let P_rr = new Float32Array(0);
    let P_tx = new Float32Array(0);
    let P_ty = new Float32Array(0);
    let P_d = new Float32Array(0);
    let P_wx = new Float32Array(0);
    let P_wy = new Float32Array(0);
    let P_sz = new Float32Array(0);
    let P_a = new Float32Array(0);
    let particlesBuilt = false;
    let cloudCY = 0;

    type Star = { x: number; y: number; s: number; a: number; ph: number; sp: number };
    let stars: Star[] = [];
    let bigStars: Star[] = [];
    let markers: { x: number; z: number; ph: number }[] = [];
    // Far-field dust between the horizon line and where the modelled floor ends.
    let horizonDust: { x: number; d: number; s: number; a: number; ph: number }[] = [];

    /* ---------- intro events (DOM) ---------- */
    const events: [number, () => void][] = [
      [TL.navIn, () => root.classList.add("hero-nav-in")],
      [TL.titleIn, () => root.classList.add("hero-title-in")],
      [TL.end, () => root.classList.remove(...HERO_CLASSES)],
    ];
    let nextEvent = playIntro ? 0 : events.length;
    const runEvents = () => {
      while (nextEvent < events.length && t >= events[nextEvent][0]) events[nextEvent++][1]();
    };

    /* ---------- layout ---------- */
    const relRect = (el: Element) => {
      const s = stage.getBoundingClientRect();
      const r = el.getBoundingClientRect();
      return { x: r.left - s.left, y: r.top - s.top, w: r.width, h: r.height };
    };

    function sampleText(): { pts: Float32Array; gap: number } | null {
      const lines = section!.querySelectorAll<HTMLElement>("[data-intro-line]");
      if (!lines.length || W < 1 || H < 1) return null;
      const off = document.createElement("canvas");
      off.width = Math.ceil(W);
      off.height = Math.ceil(H);
      const o = off.getContext("2d", { willReadFrequently: true });
      if (!o) return null;
      o.fillStyle = "#fff";
      o.textAlign = "center";
      o.textBaseline = "alphabetic";
      let minY = Infinity;
      let maxY = -Infinity;
      let fs = 16;
      lines.forEach((el) => {
        const r = relRect(el);
        const cs = getComputedStyle(el);
        fs = parseFloat(cs.fontSize);
        o.font = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
        const text = el.textContent ?? "";
        const m = o.measureText(text);
        const asc = m.fontBoundingBoxAscent || fs * 0.95;
        const desc = m.fontBoundingBoxDescent || fs * 0.25;
        o.fillText(text, r.x + r.w / 2, r.y + (r.h - (asc + desc)) / 2 + asc);
        minY = Math.min(minY, r.y);
        maxY = Math.max(maxY, r.y + r.h);
      });
      const y0 = Math.max(0, Math.floor(minY));
      const h = Math.min(off.height, Math.ceil(maxY)) - y0;
      if (h <= 0) return null;
      const data = o.getImageData(0, y0, off.width, h).data;
      const gap = Math.max(2, Math.round(fs / 22));
      const pts: number[] = [];
      for (let y = 0; y < h; y += gap) {
        for (let x = 0; x < off.width; x += gap) {
          if (data[(y * off.width + x) * 4 + 3] > 110) pts.push(x, y + y0);
        }
      }
      return pts.length ? { pts: new Float32Array(pts), gap } : null;
    }

    function buildParticles() {
      const sampled = sampleText();
      N = Math.round(Math.min(14000, Math.max(5000, W * 9.5)));
      P_ux = new Float32Array(N);
      P_uy = new Float32Array(N);
      P_uz = new Float32Array(N);
      P_rr = new Float32Array(N);
      P_tx = new Float32Array(N);
      P_ty = new Float32Array(N);
      P_d = new Float32Array(N);
      P_wx = new Float32Array(N);
      P_wy = new Float32Array(N);
      P_sz = new Float32Array(N);
      P_a = new Float32Array(N);

      const title = titleEl ? relRect(titleEl) : null;
      cloudCY = title ? title.y + title.h / 2 : H * 0.44;

      let order: Uint32Array | null = null;
      let minX = 0;
      let maxX = 1;
      if (sampled) {
        const count = sampled.pts.length / 2;
        order = new Uint32Array(count);
        for (let i = 0; i < count; i++) order[i] = i;
        for (let i = count - 1; i > 0; i--) {
          const j = (Math.random() * (i + 1)) | 0;
          const tmp = order[i];
          order[i] = order[j];
          order[j] = tmp;
        }
        minX = Infinity;
        maxX = -Infinity;
        for (let i = 0; i < count; i++) {
          minX = Math.min(minX, sampled.pts[i * 2]);
          maxX = Math.max(maxX, sampled.pts[i * 2]);
        }
      }

      for (let i = 0; i < N; i++) {
        // 3D gaussian: a round cloud, densest in the core, fading into a soft halo.
        const gx = gauss();
        const gy = gauss();
        const gz = gauss();
        P_ux[i] = gx;
        P_uy[i] = gy;
        P_uz[i] = gz;
        P_rr[i] = Math.min(1, Math.sqrt(gx * gx + gy * gy + gz * gz) / 2.6);
        if (sampled && order) {
          const k = order[i % order.length];
          const jitter = sampled.gap * 0.5;
          P_tx[i] = sampled.pts[k * 2] + (Math.random() - 0.5) * jitter;
          P_ty[i] = sampled.pts[k * 2 + 1] + (Math.random() - 0.5) * jitter;
          P_d[i] = 0.35 * ((P_tx[i] - minX) / Math.max(1, maxX - minX)) + Math.random() * 0.1;
        } else {
          P_tx[i] = W / 2;
          P_ty[i] = cloudCY;
          P_d[i] = Math.random() * 0.45;
        }
        const ang = Math.random() * Math.PI * 2;
        const mag = 15 + Math.random() * 60;
        P_wx[i] = Math.cos(ang) * mag;
        P_wy[i] = Math.sin(ang) * mag * 0.5;
        P_sz[i] = Math.random() < 0.03 ? 1.8 + Math.random() * 0.7 : 0.75 + Math.random() * 0.45;
        P_a[i] = 0.3 + Math.random() * 0.7;
      }
      particlesBuilt = true;
    }

    function layout() {
      const r = stage!.getBoundingClientRect();
      W = r.width;
      H = r.height;
      mobile = W < 768;
      const dpr = Math.min(window.devicePixelRatio || 1, mobile ? 1.5 : 2);
      canvas!.width = Math.max(1, Math.round(W * dpr));
      canvas!.height = Math.max(1, Math.round(H * dpr));
      ctx!.setTransform(dpr, 0, 0, dpr, 0, 0);

      sectionTop = section!.getBoundingClientRect().top + window.scrollY;
      scrollRange = Math.max(1, section!.offsetHeight - window.innerHeight);

      ringCount = mobile ? 52 : 70;
      ringDots = new Uint16Array(ringCount);
      for (let k = 0; k < ringCount; k++) {
        const rad = ringR(k + 0.5);
        const spacing = (0.16 + 0.016 * rad) * (mobile ? 1.5 : 1);
        ringDots[k] = Math.max(12, Math.ceil((Math.PI * 2 * rad) / spacing));
      }

      stars = Array.from({ length: mobile ? 130 : 280 }, () => ({
        x: Math.random() * W,
        y: Math.random() * H * 0.64,
        s: 0.6 + Math.pow(Math.random(), 4) * 1.4,
        a: 0.2 + Math.pow(Math.random(), 1.4) * 0.8,
        ph: Math.random() * Math.PI * 2,
        sp: 0.4 + Math.random() * 1.6,
      }));
      bigStars = Array.from({ length: mobile ? 18 : 34 }, () => ({
        x: Math.random() * W,
        y: H * (0.45 + Math.random() * 0.55),
        s: 2 + Math.random() * 1.8,
        a: 0.5 + Math.random() * 0.5,
        ph: Math.random() * Math.PI * 2,
        sp: 4 + Math.random() * 10,
      }));
      horizonDust = Array.from({ length: mobile ? 900 : 2400 }, () => ({
        x: Math.random(),
        d: Math.pow(Math.random(), 1.7), // denser toward the horizon, like perspective
        s: 0.6 + Math.random() * 0.7,
        a: 0.25 + Math.random() * 0.6,
        ph: Math.random() * Math.PI * 2,
      }));
      markers = Array.from({ length: mobile ? 4 : 8 }, () => ({
        x: (Math.random() - 0.5) * 9,
        z: 2.6 + Math.random() * 6,
        ph: Math.random() * Math.PI * 2,
      }));

      batch.reserve(mobile ? 20000 : 34000);
      if (particlesBuilt && t < TL.titleIn + 0.6) buildParticles();
      readScroll();
    }

    function readScroll() {
      p = clamp01((window.scrollY - sectionTop) / scrollRange);
    }

    /* ---------- DOM, driven by scroll ---------- */
    function updateDom() {
      if (Math.abs(p - lastDomP) < 0.0005) return;
      lastDomP = p;
      if (titleEl) {
        titleEl.style.opacity = String(1 - 0.62 * smooth(0, 0.07, p) - 0.38 * smooth(0.07, 0.15, p));
      }
      if (statementEl) {
        statementEl.style.opacity = String(smooth(0.16, 0.24, p) * (1 - smooth(0.74, 0.84, p)));
        const rest = wordEls.length - leadCount;
        const wp = smooth(0.2, 0.62, p) * (rest + 1);
        for (let i = leadCount; i < wordEls.length; i++) {
          wordEls[i].style.opacity = String(0.18 + 0.82 * clamp01(wp - (i - leadCount)));
        }
      }
    }

    /* ---------- drawing ---------- */
    function draw() {
      const c = ctx!;
      const cx = W / 2;
      const hy = H * (mobile ? 0.63 : 0.655);
      const f = H * 1.05;
      const endFade = 1 - smooth(0.8, 0.97, p);

      // Sky and floor base.
      c.globalCompositeOperation = "source-over";
      const sky = c.createLinearGradient(0, 0, 0, hy);
      sky.addColorStop(0, "#08080a");
      sky.addColorStop(1, "#111113");
      c.fillStyle = sky;
      c.fillRect(0, 0, W, hy);
      const floor = c.createLinearGradient(0, hy, 0, H);
      floor.addColorStop(0, "#0e0e10");
      floor.addColorStop(1, "#080808");
      c.fillStyle = floor;
      c.fillRect(0, hy, W, H - hy);

      c.globalCompositeOperation = "lighter";

      /* Atmosphere above the horizon */
      const haze = smooth(0.6, 1.4, t) * lerp(1, 0.35, smooth(0.8, 0.97, p));
      if (haze > 0) {
        c.save();
        c.beginPath();
        c.rect(0, 0, W, hy);
        c.clip();
        ellipseGlow(c, cx, hy, W * 0.62, H * 0.5, "120, 120, 128", 0.26 * haze);
        ellipseGlow(c, cx, hy, W * 0.3, H * 0.2, "170, 170, 178", 0.28 * haze);
        ellipseGlow(c, cx, hy, W * 0.14, H * 0.06, "235, 235, 240", 0.35 * haze);
        c.restore();
      }

      /* Stars */
      const starsA = smooth(0.3, 1.3, t);
      if (starsA > 0) {
        for (const s of stars) {
          const a = s.a * starsA * (0.55 + 0.45 * Math.sin(time * s.sp + s.ph));
          const x = (s.x + time * 2 * s.s - camX * 10 * s.s) % W;
          batch.push(x < 0 ? x + W : x, s.y, s.s, a);
        }
      }

      /* Floor */
      const floorIn = smooth(0.6, 0.95, t);
      const ringsA = floorIn * (1 - smooth(0.12, 0.4, p)) * endFade;
      const gridA = floorIn * smooth(0.05, 0.3, p) * endFade;
      const streak = reduce ? 0 : Math.max(-2, Math.min(4, camV * 0.07));
      const drawStreaks = Math.abs(streak) > 0.02;
      const zMin = 0.35;

      const plot = (x: number, z: number, a: number, sizeBoost: number) => {
        const zr = z - camZ;
        if (zr < zMin) return;
        const k = f / zr;
        const sy = hy + k;
        if (sy > H + 6) return;
        const sx = cx + (x - camX) * k;
        if (sx < -6 || sx > W + 6) return;
        const depth = clamp01(1 - zr / 46);
        const size = Math.min(2.8, 0.7 + 5 / zr) * sizeBoost;
        const alpha = a * (0.3 + 0.75 * depth) * (sy - hy < 1.5 ? 0.4 : 1);
        if (drawStreaks) {
          const zt = zr + streak;
          if (zt > zMin) {
            const kt = f / zt;
            batch.push(sx, sy, size, alpha, cx + (x - camX) * kt, hy + kt);
            return;
          }
        }
        batch.push(sx, sy, size, alpha);
      };

      if (ringsA > 0) {
        const reveal = 1.5 + 50 * Math.pow(smooth(0.6, 2.0, t), 1.7);
        const ripple = (time * 0.16) % 1;
        for (let k = 0; k < ringCount; k++) {
          const u = k + ripple;
          const rad = ringR(u);
          if (rad > reveal) break;
          const edge = smooth(reveal, reveal - 2.5, rad);
          const born = smooth(0, 1.2, u) * (1 - smooth(ringCount - 6, ringCount, u));
          const ra = ringsA * born * edge;
          if (ra <= 0.01) continue;
          const n = ringDots[k];
          const off = k * 0.37;
          const step = (Math.PI * 2) / n;
          for (let j = 0; j < n; j++) {
            const th = off + j * step;
            const beacon = hash(k, j) < 0.018;
            plot(rad * Math.cos(th), RING_CENTER_Z + rad * Math.sin(th), beacon ? ra * 1.8 : ra * 1.2, beacon ? 1.9 : 1);
          }
        }
      }

      if (gridA > 0) {
        const stepZ = mobile ? 0.6 : 0.45;
        const z0 = Math.ceil((camZ + zMin) / stepZ) * stepZ;
        const zMax = camZ + 40;
        const half = W / 2 / f;
        for (let z = z0; z < zMax; z += stepZ) {
          const zr = z - camZ;
          const iz = Math.round(z / stepZ);
          const hw = zr * half * 1.05;
          const c0 = Math.floor((camX - hw) / stepZ);
          const c1 = Math.ceil((camX + hw) / stepZ);
          for (let ix = c0; ix <= c1; ix++) {
            const h1 = hash(ix, iz);
            const beacon = h1 < 0.012;
            plot(
              ix * stepZ + (hash(iz, ix) - 0.5) * stepZ * 0.9,
              z + (h1 - 0.5) * stepZ * 0.9,
              beacon ? gridA * 1.9 : gridA * 1.05,
              beacon ? 2 : 1,
            );
          }
        }
      }

      /* Far floor: fill the band from the horizon down to where the floor's rows begin */
      const dustA = floorIn * endFade;
      if (dustA > 0) {
        const band = f / 34 + 6;
        for (const d of horizonDust) {
          const y = hy + 1.5 + d.d * band;
          const a = d.a * dustA * (0.35 + 0.65 * (1 - d.d)) * (0.7 + 0.3 * Math.sin(time * 1.3 + d.ph));
          batch.push(d.x * W, y, d.s, a);
        }
      }

      /* Ring markers: small circles resting on the floor near the viewer */
      if (ringsA > 0.05) {
        c.lineWidth = 1;
        for (const m of markers) {
          const zr = m.z - camZ;
          if (zr < zMin) continue;
          const k = f / zr;
          const sx = cx + (m.x - camX) * k;
          const sy = hy + k;
          if (sy > H) continue;
          const a = ringsA * (0.25 + 0.3 * Math.sin(time * 0.8 + m.ph));
          if (a <= 0) continue;
          const rad = Math.max(3.5, Math.min(10, 0.11 * k));
          c.strokeStyle = `rgba(${DOT_RGB}, ${a})`;
          c.beginPath();
          c.arc(sx, sy, rad, 0, Math.PI * 2);
          c.stroke();
          batch.push(sx, sy, 1.6, a * 1.5);
        }
      }

      /* Big drifting stars once the floor has gone */
      const endA = smooth(0.82, 0.97, p);
      if (endA > 0) {
        for (const s of bigStars) {
          const yy = (((s.y - time * s.sp) % H) + H) % H;
          batch.push(s.x, yy, s.s, s.a * endA * (0.7 + 0.3 * Math.sin(time + s.ph)));
        }
      }

      batch.flush(c);

      /* Horizon line */
      const lineA = smooth(0.5, 0.75, t) * lerp(1, 0.6, smooth(0.8, 0.97, p));
      if (lineA > 0) {
        const half = W * 0.5 * (0.15 + 0.85 * smooth(0.5, 1.1, t));
        const lg = c.createLinearGradient(cx - half, 0, cx + half, 0);
        lg.addColorStop(0, "rgba(240, 240, 245, 0)");
        lg.addColorStop(0.2, `rgba(240, 240, 245, ${0.18 * lineA})`);
        lg.addColorStop(0.5, `rgba(255, 255, 255, ${0.95 * lineA})`);
        lg.addColorStop(0.8, `rgba(240, 240, 245, ${0.18 * lineA})`);
        lg.addColorStop(1, "rgba(240, 240, 245, 0)");
        c.fillStyle = lg;
        c.fillRect(cx - half, hy - 0.6, half * 2, 1.2);
        ellipseGlow(c, cx, hy, W * 0.16, 5, "255, 255, 255", 0.55 * lineA);
        ellipseGlow(c, cx, hy, W * 0.05, 3, "255, 255, 255", 0.6 * lineA);
      }

      /* Intro particle cloud → headline */
      const fadeOut = smooth(TL.titleIn + 0.02, TL.titleIn + 0.4, t);
      if (particlesBuilt && clockStarted && fadeOut < 1) {
        const appear = smooth(0, 0.2, t);
        // Round, filling most of the screen height (σ-units → px).
        const scale = Math.min(H * 0.44, W * 0.47) / 3.1;
        const ccx = cx + W * 0.04 * smooth(0.5, 1.2, t);
        const baseRot = t * 0.45;
        for (let i = 0; i < N; i++) {
          const rr = P_rr[i];
          const rot = baseRot + (1 - rr) * 0.5 * t;
          const cr = Math.cos(rot);
          const sr = Math.sin(rot);
          const ux = P_ux[i] * cr + P_uz[i] * sr;
          const uz = -P_ux[i] * sr + P_uz[i] * cr;
          const persp = 1 + uz * 0.03;
          let x = ccx + ux * scale * persp;
          let y = cloudCY + P_uy[i] * scale * persp;
          const a2 = easeInOut(clamp01((t - 0.55 - P_d[i]) / 0.55));
          if (a2 > 0) {
            const bump = Math.sin(Math.PI * a2);
            x = lerp(x, P_tx[i], a2) + P_wx[i] * bump;
            y = lerp(y, P_ty[i], a2) + P_wy[i] * bump;
          }
          const light = lerp(0.7 + 0.3 * clamp01(uz * 0.25 + 0.5), 1, a2);
          batch.push(x, y, P_sz[i] * (1 - a2 * 0.25), P_a[i] * appear * light * (1 - fadeOut));
        }
        batch.flush(c);
      }
    }

    /* ---------- loop ---------- */
    let raf = 0;
    let visible = true;
    const shouldRun = () => !reduce && visible && !document.hidden && !disposed;

    const frame = (now: number) => {
      raf = 0;
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      time += dt;
      if (clockStarted && t < HERO_FINAL_TIME) {
        t = Math.min(HERO_FINAL_TIME, t + dt * speed);
        runEvents();
      }
      const target = p * 16;
      const prev = camZ;
      camZ += (target - camZ) * Math.min(1, dt * 5);
      camV = lerp(camV, (camZ - prev) / Math.max(dt, 1e-3), Math.min(1, dt * 10));
      camX += (pointerX * 0.25 - camX) * Math.min(1, dt * 2);
      updateDom();
      draw();
      if (shouldRun()) raf = requestAnimationFrame(frame);
    };
    const start = () => {
      if (raf || !shouldRun()) return;
      last = performance.now();
      raf = requestAnimationFrame(frame);
    };
    const drawStatic = () => {
      camZ = p * 16;
      updateDom();
      draw();
    };

    /* ---------- wiring ---------- */
    layout();
    if (reduce) drawStatic();

    let resizeRaf = 0;
    const ro = new ResizeObserver(() => {
      cancelAnimationFrame(resizeRaf);
      resizeRaf = requestAnimationFrame(() => {
        layout();
        lastDomP = -1;
        if (reduce || !raf) drawStatic();
      });
    });
    ro.observe(stage);
    ro.observe(section);

    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      start();
    });
    io.observe(section);

    const onVisibility = () => start();
    document.addEventListener("visibilitychange", onVisibility);

    const onScroll = () => {
      readScroll();
      if (reduce) drawStatic();
    };
    window.addEventListener("scroll", onScroll, { passive: true });

    const onPointer = (e: PointerEvent) => {
      if (e.pointerType === "mouse") pointerX = e.clientX / window.innerWidth - 0.5;
    };
    if (!reduce) window.addEventListener("pointermove", onPointer, { passive: true });

    // Any deliberate input fast-forwards the intro instead of making people wait.
    const skipEvents = ["wheel", "touchstart", "keydown", "pointerdown"] as const;
    const skip = () => {
      if (t < TL.end) speed = 5;
      skipEvents.forEach((ev) => window.removeEventListener(ev, skip));
    };
    if (playIntro) skipEvents.forEach((ev) => window.addEventListener(ev, skip, { passive: true }));

    if (playIntro) {
      const fontsReady = document.fonts?.ready ?? Promise.resolve();
      Promise.race([fontsReady, new Promise((r) => setTimeout(r, 1200))]).then(() => {
        if (disposed) return;
        buildParticles();
        clockStarted = true;
      });
    }
    start();

    return () => {
      disposed = true;
      mounted--;
      cancelAnimationFrame(raf);
      cancelAnimationFrame(resizeRaf);
      ro.disconnect();
      io.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("pointermove", onPointer);
      skipEvents.forEach((ev) => window.removeEventListener(ev, skip));
      // Leaving mid-intro must never strand the header hidden on other pages.
      setTimeout(() => {
        if (mounted === 0) root.classList.remove(...HERO_CLASSES);
      }, 0);
    };
  }, []);

  return <canvas ref={canvasRef} aria-hidden="true" className="absolute inset-0 h-full w-full" />;
}

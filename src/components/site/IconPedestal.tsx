import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

const RINGS = [
  { rx: 30, ry: 7, n: 26 },
  { rx: 44, ry: 10.5, n: 38 },
  { rx: 58, ry: 14, n: 50 },
  { rx: 72, ry: 17.5, n: 62 },
];

/** Dotted elliptical platform, drawn once at build time. */
const DOTS = RINGS.flatMap((ring, ri) =>
  Array.from({ length: ring.n }, (_, i) => {
    const a = (i / ring.n) * Math.PI * 2;
    const front = Math.sin(a) > 0;
    return {
      x: +(80 + Math.cos(a) * ring.rx).toFixed(2),
      y: +(24 + Math.sin(a) * ring.ry).toFixed(2),
      r: front ? 0.9 : 0.65,
      o: +((front ? 0.75 : 0.35) * (1 - ri * 0.17)).toFixed(2),
    };
  }),
);

/** A glowing line icon standing on a dotted particle platform. */
export function IconPedestal({ icon: Icon, className }: { icon: LucideIcon; className?: string }) {
  return (
    <div aria-hidden="true" className={cn("relative mx-auto h-[7.5rem] w-40", className)}>
      <div className="absolute inset-x-6 bottom-1 h-10 rounded-[50%] bg-white/[0.07] blur-xl" />
      <svg viewBox="0 0 160 48" className="absolute inset-x-0 bottom-0 w-full" fill="#fff">
        {DOTS.map((d, i) => (
          <circle key={i} cx={d.x} cy={d.y} r={d.r} opacity={d.o} />
        ))}
      </svg>
      <Icon
        strokeWidth={1.1}
        className="icon-glow absolute left-1/2 top-1 h-[4.75rem] w-[4.75rem] -translate-x-1/2 text-white"
      />
    </div>
  );
}

import { DotWave } from "./DotWave";
import { cn } from "@/lib/utils";

type Tone = "ink" | "coal" | "graphite";

type Peak = { at: number; height: number; width?: number };

/** Every band sits on the same near-black; tone is kept for call-site compatibility. */
const toneClass: Record<Tone, string> = {
  ink: "bg-[#0a0a0b]",
  coal: "bg-[#0a0a0b]",
  graphite: "bg-[#0c0c0d]",
};

const DEFAULT_WAVE: Peak[] = [
  { at: 0.06, height: 0.32, width: 0.18 },
  { at: 0.95, height: 0.38, width: 0.2 },
];

/**
 * Content band: hairline top border and, by default, a dotted particle wave
 * rolling along the bottom edge. Pass `wave={false}` to omit it or a list of
 * peaks to reshape it.
 */
export function Section({
  id,
  tone = "ink",
  className,
  innerClassName,
  children,
  bordered = true,
  labelledBy,
  wave = true,
}: {
  id?: string;
  tone?: Tone;
  className?: string;
  innerClassName?: string;
  children: React.ReactNode;
  bordered?: boolean;
  labelledBy?: string;
  wave?: boolean | Peak[];
}) {
  return (
    <section
      id={id}
      aria-labelledby={labelledBy}
      className={cn(
        "relative isolate overflow-hidden",
        toneClass[tone],
        bordered && "border-t border-white/[0.09]",
        className,
      )}
    >
      {wave ? <DotWave peaks={wave === true ? DEFAULT_WAVE : wave} className="h-[34%] max-h-[22rem]" /> : null}
      <div className={cn("shell py-24 md:py-32 lg:py-36", innerClassName)}>{children}</div>
    </section>
  );
}

/** "— OUR CAPABILITIES" style label. */
export function Eyebrow({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <p className={cn("eyebrow flex items-center gap-4", className)}>
      <span aria-hidden="true" className="h-px w-5 bg-current opacity-80" />
      {children}
    </p>
  );
}

/** Small tabular index number, e.g. 01. */
export function Index({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <span className={cn("font-sans text-xs font-medium tabular-nums tracking-[0.12em] text-mute", className)}>
      {children}
    </span>
  );
}

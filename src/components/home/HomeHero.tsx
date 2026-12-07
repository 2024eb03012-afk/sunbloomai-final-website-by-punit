import { HeroCanvas } from "@/components/home/HeroCanvas";

const LEAD = "Sunbloom AI builds the infrastructure behind enterprise AI,";
const REST =
  "powering AI training with high-quality data operations, engineering production-ready AI systems, and evaluating them for real-world performance.";

/**
 * Cinematic opening. On load, a particle cloud streams into the headline above
 * a glowing horizon and a floor of particle rings. The section is three
 * screens tall with a sticky stage: scrolling flies across the floor while
 * the headline gives way to a statement that brightens word by word.
 *
 * All copy is server-rendered; HeroCanvas only drives opacity. The headline
 * is hidden before first paint only while `html.hero-intro` is set.
 */
export function HomeHero() {
  return (
    <section aria-labelledby="hero-title" className="relative h-[300vh] bg-ink">
      <div className="sticky top-0 h-svh overflow-hidden bg-[#0a0a0b]">
        <HeroCanvas />

        <div className="hero-title pointer-events-none absolute inset-x-0 top-[44%] -translate-y-1/2 px-6 text-center">
          <h1
            id="hero-title"
            data-hero-title
            className="font-geo bg-gradient-to-b from-[#f5f5f6] to-[#a9a9ad] bg-clip-text text-[6.4vw] font-normal leading-[1.2] tracking-[-0.012em] text-transparent md:text-[clamp(2.6rem,4.3vw,4.8rem)]"
          >
            <span data-intro-line className="block whitespace-nowrap">
              Enterprise AI Infrastructure
            </span>
          </h1>
        </div>

        <p
          data-hero-statement
          className="hero-statement pointer-events-none absolute inset-x-0 top-[44%] mx-auto max-w-[54rem] -translate-y-1/2 px-6 text-center font-geo text-[clamp(1.125rem,1.75vw,1.7rem)] leading-[1.6] text-[#a1a1a6]"
        >
          {LEAD.split(" ").map((w, i) => (
            <span key={`l${i}`} data-word data-lead className="font-medium text-white">
              {w}{" "}
            </span>
          ))}
          {REST.split(" ").map((w, i) => (
            <span key={`r${i}`} data-word>
              {w}{" "}
            </span>
          ))}
        </p>
      </div>
    </section>
  );
}

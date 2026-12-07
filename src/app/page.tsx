import Link from "next/link";
import {
  ArrowRight,
  Box,
  Building2,
  ChartColumnIncreasing,
  Check,
  CodeXml,
  Cpu,
  Database,
  Infinity as InfinityIcon,
  Layers,
  Rocket,
  ShieldCheck,
  SlidersHorizontal,
  UsersRound,
} from "lucide-react";
import { HomeHero } from "@/components/home/HomeHero";
import { ClosingCta } from "@/components/site/ClosingCta";
import { DotWave } from "@/components/site/DotWave";
import { IconPedestal } from "@/components/site/IconPedestal";
import { Eyebrow, Index } from "@/components/site/Section";
import { pageMetadata } from "@/lib/metadata";
import { pillars } from "@/lib/site";
import { cn } from "@/lib/utils";

export const metadata = {
  ...pageMetadata({
    title: "Enterprise AI & Data Infrastructure",
    description:
      "Sunbloom AI builds enterprise AI systems, powers AI training through high-quality data operations, and evaluates intelligent systems for real-world performance.",
    path: "/",
  }),
  title: { absolute: "Sunbloom AI — Enterprise AI & Data Infrastructure" },
};

const pillarIcons = [Database, Cpu, ShieldCheck];

const stages = [
  { n: "01", title: "Collect", text: "Acquire and organise high-quality real-world data.", icon: Layers },
  { n: "02", title: "Prepare", text: "Process, annotate and validate structured datasets.", icon: SlidersHorizontal },
  { n: "03", title: "Build", text: "Develop and deploy intelligent AI systems.", icon: Box },
  { n: "04", title: "Evaluate", text: "Test performance, reliability and real-world capabilities.", icon: ChartColumnIncreasing },
];

const audiences = [
  {
    title: "AI Companies & Research Organisations",
    text: "Real-world data collection, annotation and quality-controlled delivery for teams training and testing advanced models.",
    items: ["AI labs", "AI training companies", "AI research organisations", "AI technology providers"],
    href: "/data-operations",
    icon: Layers,
  },
  {
    title: "Enterprise Organisations",
    text: "AI agents, automation and custom systems that integrate with existing infrastructure and solve operational problems.",
    items: [
      "Technology companies",
      "Financial services",
      "Healthcare organisations",
      "Real estate companies",
      "Education companies",
      "Growing enterprises",
    ],
    href: "/enterprise-ai",
    icon: Building2,
  },
];

const differentiators = [
  {
    title: "Integrated data and AI engineering",
    icon: Layers,
    text: "Data operations and AI engineering under one roof, so datasets and the systems built on them are designed together.",
  },
  {
    title: "Flexible contributor operations",
    icon: UsersRound,
    text: "Contributor sourcing and coordination that adapts to each project's modality, language and scope.",
  },
  {
    title: "Custom enterprise AI development",
    icon: CodeXml,
    text: "Systems designed around your workflows, data and tools rather than off-the-shelf templates.",
  },
  {
    title: "Structured quality assurance",
    icon: ShieldCheck,
    text: "Defined review and validation steps across collection, annotation, build and delivery.",
  },
  {
    title: "Reliable implementation and delivery",
    icon: Rocket,
    text: "Clear scoping, milestones and communication from the first conversation to deployment.",
  },
  {
    title: "Long-term technology partnerships",
    icon: InfinityIcon,
    text: "We work as an extension of your team and stay engaged as your requirements evolve.",
  },
];

/** Section shell shared by the homepage bands: black, hairline top, room for a dot wave. */
function Band({ labelledBy, id, children }: { labelledBy: string; id?: string; children: React.ReactNode }) {
  return (
    <section
      id={id}
      aria-labelledby={labelledBy}
      className="relative isolate overflow-hidden border-t border-white/[0.09] bg-[#0a0a0b]"
    >
      {children}
    </section>
  );
}

const h2 = "font-geo mt-6 text-[clamp(2rem,3.3vw,3.2rem)] font-normal leading-[1.1] tracking-[-0.015em]";
const lede = "text-[1.0625rem] leading-relaxed text-[#b4b4b8]";

export default function Home() {
  return (
    <>
      <HomeHero />

      {/* ---------------- Capabilities ---------------- */}
      <Band id="capabilities" labelledBy="capabilities-title">
        <DotWave peaks={[{ at: 0.12, height: 0.42, width: 0.22 }]} className="h-[42%]" />
        <div className="shell grid gap-12 py-20 md:py-24 lg:grid-cols-12 lg:gap-8">
          <div className="reveal lg:col-span-4 lg:pr-6">
            <Eyebrow>Our capabilities</Eyebrow>
            <h2 id="capabilities-title" className={h2}>
              Three pillars.
              <br />
              One ecosystem.
            </h2>
            <p className={cn(lede, "mt-7 max-w-sm")}>
              From data to deployment, we help organisations build, scale and validate intelligent systems.
            </p>
          </div>

          <ul className="grid gap-5 sm:grid-cols-3 lg:col-span-8">
            {pillars.map((p, i) => (
              <li key={p.href} className="reveal">
                <Link href={p.href} className="glass-card group flex h-full flex-col p-6 pt-5 xl:p-7 xl:pt-5">
                  <Index className="self-end text-white/70">{p.index}</Index>
                  <IconPedestal icon={pillarIcons[i]} className="mt-1" />
                  <h3 className="font-geo mt-5 text-[1.45rem] font-normal leading-[1.15]">{p.title}</h3>
                  <p className="mt-3 text-[0.9375rem] leading-relaxed text-[#a9a9ad]">{p.summary}</p>
                  <span className="link-arrow mt-auto self-start pt-6 text-[0.8125rem]">
                    Explore
                    <ArrowRight aria-hidden="true" className="h-3.5 w-3.5" strokeWidth={1.5} />
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </Band>

      {/* ---------------- How we work ---------------- */}
      <Band labelledBy="process-title">
        <DotWave
          peaks={[
            { at: 0.02, height: 0.5, width: 0.16 },
            { at: 0.98, height: 0.55, width: 0.16 },
          ]}
          className="h-[48%]"
        />
        <div className="shell py-20 md:py-24">
          <div className="grid gap-10 lg:grid-cols-12 lg:items-center">
            <div className="reveal lg:col-span-6">
              <Eyebrow>How we work</Eyebrow>
              <h2 id="process-title" className={h2}>
                From real-world data
                <br className="hidden sm:block" /> to intelligent systems.
              </h2>
            </div>
            <p
              className={cn(
                lede,
                "reveal max-w-md lg:col-span-5 lg:col-start-8 lg:border-l lg:border-white/15 lg:py-2 lg:pl-12",
              )}
            >
              One continuous chain. Each stage can be engaged on its own, or connected end to end across our three
              practices.
            </p>
          </div>

          {/* Desktop: horizontal chain */}
          <div className="reveal relative mt-20 hidden md:block">
            <div
              aria-hidden="true"
              className="absolute inset-x-[-2%] top-[2.125rem] h-px bg-gradient-to-r from-transparent via-white/30 to-transparent"
            />
            <ol className="relative grid grid-cols-4">
              {stages.map((s, i) => (
                <li key={s.n} className="relative pl-[6%] pr-6">
                  {i < stages.length - 1 && (
                    <span
                      aria-hidden="true"
                      className="absolute left-[calc(56%+2.125rem-3px)] top-[calc(2.125rem-3px)] h-1.5 w-1.5 rounded-full bg-white shadow-[0_0_10px_2px_rgba(255,255,255,0.6)]"
                    />
                  )}
                  <span className="icon-orb h-[4.25rem] w-[4.25rem]">
                    <s.icon aria-hidden="true" strokeWidth={1.25} className="icon-glow h-7 w-7 text-white" />
                  </span>
                  <h3 className="font-geo mt-7 flex items-baseline gap-3 text-[1.3rem] font-normal">
                    <Index className="text-[0.8rem] text-white/70">{s.n}</Index>
                    {s.title}
                  </h3>
                  <p className="mt-2 max-w-[15rem] text-[0.9375rem] leading-relaxed text-[#a9a9ad]">{s.text}</p>
                </li>
              ))}
            </ol>
          </div>

          {/* Mobile: vertical chain */}
          <ol className="relative mt-14 space-y-10 md:hidden">
            <span aria-hidden="true" className="absolute bottom-6 left-[1.75rem] top-6 w-px bg-white/20" />
            {stages.map((s) => (
              <li key={s.n} className="reveal relative flex gap-5">
                <span className="icon-orb h-14 w-14 shrink-0">
                  <s.icon aria-hidden="true" strokeWidth={1.25} className="icon-glow h-6 w-6 text-white" />
                </span>
                <div className="pt-2">
                  <h3 className="font-geo flex items-baseline gap-3 text-[1.25rem] font-normal">
                    <Index className="text-white/70">{s.n}</Index>
                    {s.title}
                  </h3>
                  <p className="mt-2 text-[0.9375rem] leading-relaxed text-[#a9a9ad]">{s.text}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </Band>

      {/* ---------------- Who we work with ---------------- */}
      <Band labelledBy="audience-title">
        <DotWave peaks={[{ at: 0.2, height: 0.5, width: 0.24 }]} className="h-[50%]" />
        <div className="shell grid gap-12 py-20 md:py-24 lg:grid-cols-12 lg:items-center lg:gap-8">
          <div className="reveal lg:col-span-4 lg:pr-6">
            <Eyebrow>Who we work with</Eyebrow>
            <h2 id="audience-title" className={h2}>
              Supporting the teams building the future of AI.
            </h2>
          </div>

          <div className="grid gap-5 md:grid-cols-2 lg:col-span-8">
            {audiences.map((a, i) => (
              <div key={a.title} className="reveal glass-card glass-hover flex flex-col p-7">
                <div className="flex items-start justify-between">
                  <a.icon aria-hidden="true" strokeWidth={1.25} className="icon-glow h-7 w-7 text-white" />
                  <Index className="text-white/70">{`0${i + 1}`}</Index>
                </div>
                <h3 className="font-geo mt-5 text-[1.45rem] font-normal leading-[1.2]">
                  <Link href={a.href} className="hover:underline hover:decoration-white/40 hover:underline-offset-4">
                    {a.title}
                  </Link>
                </h3>
                <p className="mt-3 text-[0.9375rem] leading-relaxed text-[#a9a9ad]">{a.text}</p>
                <ul className="mt-6 border-t border-white/10">
                  {a.items.map((item) => (
                    <li
                      key={item}
                      className="flex items-center gap-4 border-b border-white/10 py-2.5 text-[0.9375rem] text-soft last:border-b-0"
                    >
                      <Check aria-hidden="true" strokeWidth={1.75} className="h-4 w-4 shrink-0 text-white" />
                      {item}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
      </Band>

      {/* ---------------- Why Sunbloom ---------------- */}
      <Band labelledBy="why-title">
        <DotWave
          peaks={[
            { at: 0.05, height: 0.3, width: 0.2 },
            { at: 0.95, height: 0.42, width: 0.22 },
          ]}
          className="h-[38%]"
        />
        <div className="shell grid gap-12 pb-32 pt-20 md:pb-40 md:pt-24 lg:grid-cols-12 lg:items-center lg:gap-8">
          <div className="reveal lg:col-span-4 lg:pr-6">
            <Eyebrow>Why Sunbloom AI</Eyebrow>
            <h2 id="why-title" className={h2}>
              Built for real-world AI execution.
            </h2>
            <p className={cn(lede, "mt-7 max-w-sm")}>
              We combine operations and engineering, which keeps the people, data and systems behind your AI
              accountable to the same standard.
            </p>
          </div>

          <ol className="grid gap-4 sm:grid-cols-2 lg:col-span-8 lg:grid-cols-3">
            {differentiators.map((d, i) => (
              <li key={d.title} className="reveal glass-card glass-hover flex min-h-[8.5rem] flex-col p-6">
                <div className="flex items-start justify-between">
                  <d.icon aria-hidden="true" strokeWidth={1.25} className="icon-glow h-6 w-6 text-white" />
                  <Index className="text-white/70">{String(i + 1).padStart(2, "0")}</Index>
                </div>
                <h3 className="font-geo mt-auto pt-6 text-[1.15rem] font-normal leading-snug">{d.title}</h3>
              </li>
            ))}
          </ol>
        </div>
      </Band>

      <ClosingCta
        label="Start a conversation"
        title="Let's build what comes next."
        text="Whether you need high-quality data operations or intelligent enterprise AI systems, our team is ready to explore your requirements."
        cta="Talk to our team"
      />
    </>
  );
}

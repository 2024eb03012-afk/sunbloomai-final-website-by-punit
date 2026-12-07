"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowRight, ChevronDown, ChevronRight } from "lucide-react";
import { BloomMark, Logo } from "./Logo";
import { ButtonLink } from "./Button";
import { pillars, primaryNav, site } from "@/lib/site";
import { cn } from "@/lib/utils";

function isActive(pathname: string, href: string) {
  return pathname === href || pathname.startsWith(`${href}/`);
}

/**
 * Desktop: on the homepage at rest the logo sits top left and the CTA top right; once the
 * page scrolls (and on every other page) the navigation appears as a single
 * centred pill. Below xl: logo + menu toggle.
 */
export function SiteHeader() {
  const pathname = usePathname();
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [solutionsOpen, setSolutionsOpen] = useState(false);
  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Close menus whenever the route changes.
  const [lastPath, setLastPath] = useState(pathname);
  if (lastPath !== pathname) {
    setLastPath(pathname);
    setMenuOpen(false);
    setSolutionsOpen(false);
  }

  // Lock scroll behind the mobile menu; close it with Escape.
  useEffect(() => {
    document.documentElement.style.overflow = menuOpen ? "hidden" : "";
    return () => {
      document.documentElement.style.overflow = "";
    };
  }, [menuOpen]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setMenuOpen(false);
        setSolutionsOpen(false);
      }
    };
    const onClick = (e: MouseEvent) => {
      if (!(e.target as Element).closest?.("[data-solutions]")) setSolutionsOpen(false);
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("mousedown", onClick);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("mousedown", onClick);
    };
  }, []);

  const openSolutions = () => {
    if (closeTimer.current) clearTimeout(closeTimer.current);
    setSolutionsOpen(true);
  };
  const scheduleCloseSolutions = () => {
    closeTimer.current = setTimeout(() => setSolutionsOpen(false), 140);
  };

  const stacked = pathname === "/" && !scrolled;
  const mobileSolid = scrolled || menuOpen;

  const solutions = (placement: "below") => (
    <li data-solutions className="relative" onMouseEnter={openSolutions} onMouseLeave={scheduleCloseSolutions}>
      <button
        type="button"
        aria-expanded={solutionsOpen}
        aria-controls={`solutions-menu-${placement}`}
        // Mouse users already opened it on hover, so a click keeps it open;
        // keyboard activation (detail === 0) toggles.
        onClick={(e) => (e.detail === 0 ? setSolutionsOpen((v) => !v) : openSolutions())}
        className="flex items-center gap-1 text-white/90 transition-colors hover:text-white"
      >
        Solutions
        <ChevronDown
          aria-hidden="true"
          strokeWidth={1.5}
          className={cn("h-3.5 w-3.5 transition-transform duration-300", solutionsOpen && "rotate-180")}
        />
      </button>
      <div
        id={`solutions-menu-${placement}`}
        className={cn(
          "absolute z-10 w-[min(780px,70vw)] transition-[opacity,transform] duration-300",
          "left-1/2 top-full -translate-x-1/2 pt-5",
          solutionsOpen ? "visible opacity-100" : "invisible opacity-0",
        )}
      >
        <div className="grid grid-cols-3 overflow-hidden rounded-xl border border-white/10 bg-[#111112]/95 font-sans backdrop-blur-md">
          {pillars.map((p, i) => (
            <Link
              key={p.href}
              href={p.href}
              className={cn(
                "group/item flex flex-col gap-3 p-7 transition-colors hover:bg-white/[0.04]",
                i > 0 && "border-l border-white/10",
              )}
            >
              <span className="text-xs tabular-nums tracking-[0.12em] text-mute">{p.index}</span>
              <span className="font-display text-[1.35rem] leading-tight text-white">{p.title}</span>
              <span className="text-sm leading-relaxed text-mute">{p.summary}</span>
              <span className="mt-2 inline-flex items-center gap-2 text-[0.8125rem] text-white/80 group-hover/item:text-white">
                Explore
                <ArrowRight
                  aria-hidden="true"
                  strokeWidth={1.5}
                  className="h-3.5 w-3.5 transition-transform group-hover/item:translate-x-0.5"
                />
              </span>
            </Link>
          ))}
        </div>
      </div>
    </li>
  );

  const links = primaryNav.map((item) => {
    const active = isActive(pathname, item.href);
    return (
      <li key={item.href}>
        <Link
          href={item.href}
          aria-current={active ? "page" : undefined}
          className={cn("transition-colors", active ? "text-white" : "text-white/80 hover:text-white")}
        >
          {item.label}
        </Link>
      </li>
    );
  });

  return (
    <>
      <header className="site-header fixed inset-x-0 top-0 z-50 font-geo transition-[opacity,visibility] duration-700">
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:bg-bone focus:px-4 focus:py-2 focus:text-sm focus:text-ink"
        >
          Skip to content
        </a>

        {/* Desktop, at rest on the homepage: logo top left, CTA top right */}
        <div
          className={cn(
            "absolute inset-x-0 top-0 hidden items-center justify-between px-7 pt-5 transition-[opacity,visibility,translate] duration-500 xl:flex",
            stacked ? "visible opacity-100" : "invisible -translate-y-2 opacity-0",
          )}
        >
          <Logo />
          <div>
            <a
              href={site.bookingUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="group inline-flex items-center gap-3 rounded-lg bg-[#ececee] py-1 pl-3.5 pr-1 text-[0.9375rem] font-medium text-[#111] transition-colors hover:bg-white"
            >
              Book a Call
              <span className="grid h-8 w-8 place-items-center rounded-md bg-[#161618] text-white">
                <ChevronRight
                  aria-hidden="true"
                  strokeWidth={1.75}
                  className="h-4 w-4 transition-transform group-hover:translate-x-0.5"
                />
              </span>
            </a>
          </div>
        </div>

        {/* Desktop, scrolled or on inner pages: centred pill */}
        <div
          className={cn(
            "absolute inset-x-0 top-3 hidden justify-center transition-[opacity,visibility,translate] duration-500 xl:flex",
            stacked ? "invisible translate-y-1 opacity-0" : "visible opacity-100",
          )}
        >
          <div className="flex items-center gap-7 rounded-xl border border-white/10 bg-[#0d0d0e]/85 py-1.5 pl-3.5 pr-1.5 backdrop-blur-md">
            <Link href="/" aria-label="Sunbloom AI — home" className="text-white">
              <BloomMark className="h-6 w-6" />
            </Link>
            <nav aria-label="Primary (compact)">
              <ul className="flex items-center gap-6 text-[0.875rem]">
                {solutions("below")}
                {links}
              </ul>
            </nav>
            <a
              href={site.bookingUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="rounded-lg bg-[#ececee] px-3.5 py-1.5 text-[0.875rem] font-medium text-[#111] transition-colors hover:bg-white"
            >
              Book a Call
            </a>
          </div>
        </div>

        {/* Below xl */}
        <div
          className={cn(
            "border-b transition-[background-color,border-color] duration-500 xl:hidden",
            mobileSolid ? "border-line bg-ink/90 backdrop-blur-md" : "border-transparent bg-transparent",
          )}
        >
          <div className="shell flex h-[var(--header-h)] items-center justify-between gap-8">
            <Logo />
            <div className="flex items-center gap-3">
              <ButtonLink href={site.bookingUrl} size="sm" arrow={false} className="hidden rounded-lg md:inline-flex">
                Book a Call
              </ButtonLink>
              <button
                type="button"
                aria-expanded={menuOpen}
                aria-controls="mobile-menu"
                aria-label={menuOpen ? "Close menu" : "Open menu"}
                onClick={() => setMenuOpen((v) => !v)}
                className="relative -mr-2 flex h-11 w-11 items-center justify-center"
              >
                <span
                  aria-hidden="true"
                  className={cn(
                    "absolute h-px w-6 bg-white transition-transform duration-300",
                    menuOpen ? "rotate-45" : "-translate-y-[4px]",
                  )}
                />
                <span
                  aria-hidden="true"
                  className={cn(
                    "absolute h-px w-6 bg-white transition-transform duration-300",
                    menuOpen ? "-rotate-45" : "translate-y-[4px]",
                  )}
                />
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Mobile menu */}
      <div
        id="mobile-menu"
        className={cn(
          "fixed inset-x-0 bottom-0 top-[var(--header-h)] z-40 overflow-y-auto bg-ink transition-[opacity,visibility] duration-300 xl:hidden",
          menuOpen ? "visible opacity-100" : "invisible opacity-0",
        )}
      >
        <nav aria-label="Mobile" className="shell flex min-h-full flex-col pb-10 pt-6">
          <p className="eyebrow text-mute">Solutions</p>
          <ul className="mt-4 border-t border-line">
            {pillars.map((p) => (
              <li key={p.href} className="border-b border-line">
                <Link
                  href={p.href}
                  aria-current={isActive(pathname, p.href) ? "page" : undefined}
                  className="flex items-baseline gap-5 py-5"
                >
                  <span className="text-xs tabular-nums tracking-[0.12em] text-mute">{p.index}</span>
                  <span className="font-display text-[1.7rem] leading-tight text-white">{p.title}</span>
                </Link>
              </li>
            ))}
          </ul>
          <ul className="mt-10 grid grid-cols-2 gap-x-6 gap-y-4 text-lg">
            {[
              { label: "Research", href: "/research" },
              { label: "Company", href: "/company" },
              { label: "Careers", href: "/careers" },
              { label: "Contact", href: "/contact" },
            ].map((item) => (
              <li key={item.href}>
                <Link
                  href={item.href}
                  aria-current={isActive(pathname, item.href) ? "page" : undefined}
                  className={cn(isActive(pathname, item.href) ? "text-white underline underline-offset-8" : "text-soft")}
                >
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
          <div className="mt-auto pt-12">
            <ButtonLink href="/contact" className="w-full">
              Talk to our team
            </ButtonLink>
          </div>
        </nav>
      </div>
    </>
  );
}

/**
 * Timeline for the homepage's cinematic opening, shared by the canvas engine
 * (HeroCanvas) and the pre-paint script that hides the headline and header
 * before first paint, so nothing flashes in and then disappears.
 *
 * Times are seconds from the moment the intro starts.
 */
export const HERO_TIMELINE = {
  /** Navigation fades in. */
  navIn: 1.25,
  /** Crisp headline takes over from the particles that formed it. */
  titleIn: 1.45,
  /** Intro classes removed; the page is in its resting state. */
  end: 2.4,
} as const;

/** Any timeline position past every intro phase. */
export const HERO_FINAL_TIME = 4;

export const HERO_CLASSES = ["hero-intro", "hero-nav-in", "hero-title-in"] as const;

/**
 * Runs in <head> before first paint, on a full page load of "/" only.
 * It opts the page into the intro by adding `hero-intro` to <html>; without
 * it (no JS, reduced motion, client-side navigation) the hero renders fully
 * visible. A fallback timer reveals everything if the app never hydrates.
 */
export const HERO_INTRO_SCRIPT = `(function(){try{var d=document.documentElement;if(location.pathname!=="/"||matchMedia("(prefers-reduced-motion: reduce)").matches)return;d.classList.add("hero-intro");window.__sbIntroFallback=setTimeout(function(){d.classList.remove(${HERO_CLASSES.map((c) => `"${c}"`).join(",")})},12000)}catch(e){}})();`;

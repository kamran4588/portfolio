import { useEffect } from "react";

/* =========================================================
   SCROLL WARP v2 — content rolls over the top and bottom edges
   of the screen while you scroll (like the reference), softly
   • Blocks near the top / bottom of the screen tilt away and
     squash a little, as if the page bends over a drum; blocks
     in the middle stay flat
   • Only while scrolling: the faster you scroll the more it
     bends, and it relaxes back to flat a moment after you stop
   • Light on the laptop: works on a short list of blocks, runs
     only while the page is moving, and each block is its own
     GPU layer (no repainting)
   • Header and anything fixed stay put. Off for reduced motion.
   Tweak everything in WARP below.
   ========================================================= */
export const WARP = {
  band: 0.26,       // share of the screen height at the top and bottom where blocks bend
  tilt: 16,         // deg — max tilt for a block right at the edge
  squash: 0.1,      // max squash (0.1 = 10% shorter) right at the edge
  depth: 1100,      // px — perspective (smaller = stronger bend)
  speedFull: 45,    // px per frame that counts as full speed
  follow: 0.22,     // how fast it bends in while you scroll
  settle: 0.075,    // how fast it relaxes when you stop
  phone: 0.6,       // phones get 60% of the effect
  targets: [
    ".hero__stage", ".hero__controls",
    ".works__title", ".work-card",
    ".brain__title", ".brain__intro", ".brain__flow-wrap", ".brain__stages",
    ".play__title", ".play__row", ".play__ring",
    ".pghero__text", ".pghero__tabs",
    ".foot__cta", ".foot__info",
  ].join(", "),
};

export default function ScrollWarp() {
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let raf = 0, lastY = window.scrollY, v = 0, els = [], listAt = 0, live = false;

    const refresh = (now) => {
      // the page changes (tabs, lazy rows, page switch) → re-collect now and then
      els = [...document.querySelectorAll(WARP.targets)];
      els.forEach((el) => { el.style.willChange = "transform"; });
      listAt = now;
    };
    const flatten = () => els.forEach((el) => { el.style.transform = ""; });

    const tick = (now) => {
      const y = window.scrollY;
      const dy = y - lastY;
      lastY = y;
      const target = Math.min(1, Math.abs(dy) / WARP.speedFull);
      v += (target - v) * (target > v ? WARP.follow : WARP.settle);
      if (now - listAt > 800) refresh(now);
      if (v < 0.004 && target === 0) {           // settled → flat, and stop the loop until the next scroll
        v = 0; flatten(); live = false; return;
      }
      const H = window.innerHeight;
      const band = H * WARP.band;
      const k = (window.innerWidth <= 767 ? WARP.phone : 1) * v;
      for (const el of els) {
        const r = el.getBoundingClientRect();
        if (r.bottom < -40 || r.top > H + 40) { if (el.style.transform) el.style.transform = ""; continue; }
        const cy = (r.top + r.bottom) / 2;
        // 0 in the middle of the screen → 1 at (or past) the top / bottom edge
        let e = 0, side = 0;
        if (cy < band) { e = 1 - cy / band; side = -1; }
        else if (cy > H - band) { e = 1 - (H - cy) / band; side = 1; }
        e = Math.min(1, Math.max(0, e));
        e = e * e * (3 - 2 * e) * k;                  // smooth ramp × scroll speed
        if (e < 0.002) { if (el.style.transform) el.style.transform = ""; continue; }
        // top blocks tip backward over the top edge, bottom blocks over the bottom edge
        el.style.transformOrigin = side < 0 ? "50% 100%" : "50% 0%";
        el.style.transform = `perspective(${WARP.depth}px) rotateX(${(-side * e * WARP.tilt).toFixed(2)}deg) scaleY(${(1 - e * WARP.squash).toFixed(4)})`;
      }
      raf = requestAnimationFrame(tick);
    };

    const onScroll = () => {
      if (live) return;
      live = true;
      lastY = window.scrollY - 1e-6;               // first frame reads the movement that woke us
      raf = requestAnimationFrame(tick);
    };
    refresh(performance.now());
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", onScroll);
      els.forEach((el) => { el.style.transform = ""; el.style.transformOrigin = ""; el.style.willChange = ""; });
    };
  }, []);
  return null;
}

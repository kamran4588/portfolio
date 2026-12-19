/* =========================================================
   PAGE ENTER — after a page switch, the new page's content
   rises + fades in, one piece after another (top → bottom),
   timed to start as the transition pixels clear.
   Only what's on screen (or just below) animates.
   ========================================================= */
export const ENTER = {
  delay: 320,       // ms after the page swap before the first piece moves (pixels start clearing)
  stagger: 75,      // ms between pieces
  duration: 760,    // ms each piece takes
  rise: 28,         // px each piece rises
  maxItems: 14,     // at most this many pieces animate (the rest just appear)
};

// the pieces, in page order (anything else on the page simply appears)
const PIECES = [
  ".hero__heading .hero__line", ".hero__intro", ".hero__controls",
  ".works__title", ".work-card",
  ".brain__title", ".brain__intro", ".brain__flow-wrap", ".brain__stage",
  ".pghero__title", ".pghero__intro", ".pghero__tabs",
  ".play__title", ".play__intro", ".play__btn", ".play__ring",
  ".foot__cta", ".foot__info", ".bgame",
].join(", ");

export function enterPage() {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const vh = window.innerHeight;
  const els = [...document.querySelectorAll(PIECES)]
    .filter((el) => { const r = el.getBoundingClientRect(); return r.bottom > 0 && r.top < vh * 1.08 && r.height > 0; })
    .slice(0, ENTER.maxItems);
  els.forEach((el, i) => {
    el.animate(
      [{ opacity: 0, transform: `translateY(${ENTER.rise}px)` }, { opacity: 1, transform: "translateY(0)" }],
      { duration: ENTER.duration, delay: ENTER.delay + i * ENTER.stagger, easing: "cubic-bezier(.2,.7,.2,1)", fill: "backwards" },
    );
  });
}

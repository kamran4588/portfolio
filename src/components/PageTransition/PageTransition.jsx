import { useEffect, useRef } from "react";
import { registerTransition } from "../../lib/pageTransition";

/* =========================================================
   PAGE TRANSITION — the screen fades to white, the page is
   swapped underneath, and it fades back in.
   ========================================================= */
export const PT = { out: 160, in: 280 };   // ms

export default function PageTransition() {
  const ref = useRef(null);

  useEffect(() => {
    let busy = false;
    const run = async (swap) => {
      const el = ref.current;
      const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      if (busy || !el || reduce) { swap(); return; }
      busy = true;
      el.style.display = "block";
      const fade = (from, to, duration) =>
        el.animate([{ opacity: from }, { opacity: to }], { duration, easing: "ease", fill: "both" }).finished.catch(() => {});
      await fade(0, 1, PT.out);
      await swap();                      // stays white for a moment if the new page's pictures aren't in yet
      await fade(1, 0, PT.in);
      el.style.display = "none";
      busy = false;
    };
    return registerTransition(run);
  }, []);

  return <div ref={ref} aria-hidden="true" style={{ position: "fixed", inset: 0, zIndex: 10000, display: "none", background: "var(--bg)" }} />;
}

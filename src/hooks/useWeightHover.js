import { useEffect } from "react";

/* =========================================================
   WEIGHT HOVER
   Each letter's font-weight follows the cursor: letters near it
   get heavier, letters further away get lighter. When the cursor
   leaves, everything eases back to the resting weight.
   Needs a variable font (Geist 100–900) and letters wrapped in
   elements matching `charSelector`.
   ========================================================= */
const CONFIG = {
  rest: 600,      // normal weight (matches --fw-semibold)
  near: 900,      // weight right under the cursor
  far: 400,       // weight for letters far from the cursor
  spread: 1.6,    // falloff width, in multiples of the font size
  ease: 0.16,     // smoothing (smaller = softer)
  zone: 24,       // px around the title where hover still counts
};

export default function useWeightHover(ref, charSelector = ".hero__char") {
  useEffect(() => {
    const root = ref.current;
    if (!root) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    // letters are looked up fresh each frame, so re-renders / hot reload never break it
    const getChars = () => [...root.querySelectorAll(charSelector)];
    let weights = [], targets = [];
    let pointerX = 0, pointerY = 0, active = false, raf = 0, fontSize = 0;
    const onResize = () => { fontSize = 0; };
    window.addEventListener("resize", onResize, { passive: true });

    const onMove = (e) => {
      if (e.pointerType === "touch") return;               // touches handled by onTouch
      track(e.clientX, e.clientY);
    };
    const track = (x, y) => {
      const e = { clientX: x, clientY: y };
      const r = root.getBoundingClientRect();
      const inside =
        e.clientX > r.left - CONFIG.zone && e.clientX < r.right + CONFIG.zone &&
        e.clientY > r.top - CONFIG.zone && e.clientY < r.bottom + CONFIG.zone;
      if (inside !== active || inside) {
        active = inside;
        pointerX = e.clientX;
        pointerY = e.clientY;
        if (!raf) raf = requestAnimationFrame(tick);
      }
    };

    const tick = () => {
      const size = fontSize || (fontSize = parseFloat(getComputedStyle(root).fontSize) || 40);
      const spread = size * CONFIG.spread;
      let moving = false;
      const chars = getChars();
      if (weights.length !== chars.length) {
        weights = chars.map(() => CONFIG.rest);
        targets = chars.map(() => CONFIG.rest);
      }

      // perf: read every letter's position first, then write the weights — reading after each write
      // forced a full layout per letter per frame. Same result, one layout per frame.
      const rects = active ? chars.map((el) => el.getBoundingClientRect()) : null;
      chars.forEach((el, i) => {
        if (active) {
          const r = rects[i];
          // 2-D distance, so it also works when the name wraps onto two lines (phones)
          const dx = (r.left + r.width / 2 - pointerX) / spread;
          const dy = (r.top + r.height / 2 - pointerY) / spread;
          const pull = Math.exp(-(dx * dx + dy * dy));   // 1 under the cursor → 0 far away
          targets[i] = CONFIG.far + (CONFIG.near - CONFIG.far) * pull;
        } else {
          targets[i] = CONFIG.rest;
        }
        weights[i] += (targets[i] - weights[i]) * CONFIG.ease;
        if (Math.abs(targets[i] - weights[i]) > 0.5) moving = true;
        else weights[i] = targets[i];
      });
      chars.forEach((el, i) => {
        const w = String(Math.round(weights[i]));
        if (el.style.fontWeight !== w) el.style.fontWeight = w;   // only touch letters that changed
      });

      if (moving || active) raf = requestAnimationFrame(tick);
      else {
        raf = 0;
        chars.forEach((el) => (el.style.fontWeight = ""));  // back to the stylesheet weight
        weights = [];
      }
    };

    const onLeaveWindow = () => { active = false; if (!raf) raf = requestAnimationFrame(tick); };
    // phones: slide a thumb across the name
    const onTouch = (e) => { const t = e.touches[0]; if (t) track(t.clientX, t.clientY); };
    const onTouchEnd = (e) => { if (!e.touches.length) onLeaveWindow(); };

    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("touchstart", onTouch, { passive: true });
    window.addEventListener("touchmove", onTouch, { passive: true });
    window.addEventListener("touchend", onTouchEnd, { passive: true });
    window.addEventListener("touchcancel", onTouchEnd, { passive: true });
    document.addEventListener("pointerleave", onLeaveWindow);
    return () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("resize", onResize);
      window.removeEventListener("touchstart", onTouch);
      window.removeEventListener("touchmove", onTouch);
      window.removeEventListener("touchend", onTouchEnd);
      window.removeEventListener("touchcancel", onTouchEnd);
      document.removeEventListener("pointerleave", onLeaveWindow);
      cancelAnimationFrame(raf);
      getChars().forEach((el) => (el.style.fontWeight = ""));
    };
  }, [ref, charSelector]);
}

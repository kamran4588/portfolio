import { useEffect } from "react";

/* =========================================================
   MAGNETIC
   Pulls an element toward the cursor when it comes near,
   springs back when it leaves. Uses `transform` only, so it
   never changes the element's size or layout.

   useMagnetic(ref, { strength, radius, max, property })
     strength — how much of the cursor distance it follows (0–1)
     radius   — px around the element where the pull starts
     max      — px cap on how far it can travel
     property — "transform" (default) or "translate" (use this when the
                element already has its own transform, e.g. a toggle knob)
   ========================================================= */
export default function useMagnetic(ref, { strength = 0.35, radius = 60, max = 12, property = "transform" } = {}) {
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    // skip on touch screens and for reduced motion
    if (window.matchMedia("(pointer: coarse)").matches) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    let tx = 0, ty = 0;   // target offset
    let x = 0, y = 0;     // current offset
    let raf = 0;
    const write = (px, py) => {
      const none = !px && !py;
      if (property === "translate") el.style.translate = none ? "" : `${px}px ${py}px`;
      else el.style.transform = none ? "" : `translate3d(${px}px, ${py}px, 0)`;
    };

    const onMove = (e) => {
      const r = el.getBoundingClientRect();
      // undo the current offset so the "home" position is stable
      const left = r.left - x, top = r.top - y;
      const cx = left + r.width / 2, cy = top + r.height / 2;
      const inside =
        e.clientX > left - radius && e.clientX < left + r.width + radius &&
        e.clientY > top - radius && e.clientY < top + r.height + radius;

      if (inside) {
        tx = Math.max(-max, Math.min(max, (e.clientX - cx) * strength));
        ty = Math.max(-max, Math.min(max, (e.clientY - cy) * strength));
      } else {
        tx = 0; ty = 0;
      }
      if (!raf) raf = requestAnimationFrame(tick);
    };

    const onLeaveWindow = () => { tx = 0; ty = 0; if (!raf) raf = requestAnimationFrame(tick); };

    const tick = () => {
      x += (tx - x) * 0.18;
      y += (ty - y) * 0.18;
      write(x.toFixed(2), y.toFixed(2));
      if (Math.abs(tx - x) < 0.05 && Math.abs(ty - y) < 0.05) {
        x = tx; y = ty;
        write(x, y);
        raf = 0;
        return;
      }
      raf = requestAnimationFrame(tick);
    };

    window.addEventListener("pointermove", onMove, { passive: true });
    document.addEventListener("pointerleave", onLeaveWindow);
    return () => {
      window.removeEventListener("pointermove", onMove);
      document.removeEventListener("pointerleave", onLeaveWindow);
      cancelAnimationFrame(raf);
      write(0, 0);
    };
  }, [ref, strength, radius, max, property]);
}

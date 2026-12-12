import { useEffect } from "react";

/* =========================================================
   ZERO GRAVITY
   Every element with  data-float="<strength>"  inside `rootRef`
   drifts slowly on its own path (translate + rotate). The
   `cameraRef` element gets a slow cinematic dolly/drift.
   Turning it off eases everything back home (no snapping).

   Uses the individual CSS `translate` / `rotate` / `scale`
   properties, so it never fights entrance transforms.
   ========================================================= */
const CONFIG = {
  drift: 11,         // px — base travel for strength 1
  tilt: 1.6,         // deg — base rotation for strength 1
  speed: 1,          // overall tempo
  ease: 0.022,       // how slowly it fades in / out (smaller = more cinematic)
  camera: { zoom: 0.018, pan: 7, roll: 0.25 },
};

function rand(seed) {
  // small deterministic random so each element keeps its own path
  const x = Math.sin(seed * 9301 + 49297) * 233280;
  return x - Math.floor(x);
}

export default function useZeroGravity(rootRef, cameraRef, enabled) {
  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const maxAmp = reduce ? 0.3 : 1;

    const items = [...root.querySelectorAll("[data-float]")].map((el, i) => ({
      el,
      k: parseFloat(el.dataset.float) || 1,
      fx: 0.06 + rand(i + 1) * 0.07,
      fy: 0.05 + rand(i + 11) * 0.06,
      fr: 0.04 + rand(i + 21) * 0.05,
      px: rand(i + 31) * Math.PI * 2,
      py: rand(i + 41) * Math.PI * 2,
      pr: rand(i + 51) * Math.PI * 2,
    }));
    const cam = cameraRef?.current;

    // carry the current amplitude across toggles (stored on the root)
    let amp = root.__zgAmp || 0;
    const start = performance.now() - (root.__zgTime || 0);
    let raf = 0;

    const frame = (now) => {
      const t = ((now - start) / 1000) * CONFIG.speed;
      root.__zgTime = now - start;
      const goal = enabled ? maxAmp : 0;
      amp += (goal - amp) * CONFIG.ease;
      root.__zgAmp = amp;

      for (const it of items) {
        const a = amp * it.k;
        const x = a * CONFIG.drift * (Math.sin(t * 2 * Math.PI * it.fx + it.px) + 0.35 * Math.sin(t * 5.1 * it.fx + it.py));
        const y = a * CONFIG.drift * 1.3 * (Math.sin(t * 2 * Math.PI * it.fy + it.py) + 0.3 * Math.sin(t * 4.3 * it.fy + it.px));
        const r = a * CONFIG.tilt * Math.sin(t * 2 * Math.PI * it.fr + it.pr);
        it.el.style.translate = `${x.toFixed(2)}px ${y.toFixed(2)}px`;
        it.el.style.rotate = `${r.toFixed(3)}deg`;
      }

      if (cam) {
        const c = CONFIG.camera;
        cam.style.scale = String(1 + amp * c.zoom * (0.6 + 0.4 * Math.sin(t * 0.35)));
        cam.style.translate = `${(amp * c.pan * Math.sin(t * 0.21)).toFixed(2)}px ${(amp * c.pan * 0.6 * Math.sin(t * 0.17 + 1)).toFixed(2)}px`;
        cam.style.rotate = `${(amp * c.roll * Math.sin(t * 0.13)).toFixed(3)}deg`;
      }

      // fully settled back home → clean up and stop
      if (!enabled && amp < 0.002) {
        root.__zgAmp = 0;
        for (const it of items) { it.el.style.translate = ""; it.el.style.rotate = ""; }
        if (cam) { cam.style.scale = ""; cam.style.translate = ""; cam.style.rotate = ""; }
        return;
      }
      raf = requestAnimationFrame(frame);
    };

    if (enabled || amp > 0) raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [rootRef, cameraRef, enabled]);
}

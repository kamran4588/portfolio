import { useEffect, useRef } from "react";
import "./BrandTooltip.css";

/* =========================================================
   BRAND TOOLTIP — pixel speech bubble from the logo
   Open : fades in with ONE short burst of big heat-coloured
          block glitches (like the resume button), then sits still.
   Close: simple fade out.
   ========================================================= */
const CONFIG = {
  block: 12,        // px — size of the glitch blocks (big cubes)
  glitchMs: 300,    // length of the one-time glitch burst
  fps: 14,          // choppy pixel rhythm, same as the pixel button
  density: 0.22,    // share of blocks lit at the start of the burst
};
const COLOR_VARS = [["--heat-2", 30], ["--heat-4", 24], ["--heat-3", 20], ["--heat-0", 16], ["--heat-1", 10]];

export default function BrandTooltip({ open, id, lines }) {
  const wrapRef = useRef(null);
  const fxRef = useRef(null);
  const rafRef = useRef(0);

  useEffect(() => {
    const wrap = wrapRef.current, fx = fxRef.current;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    cancelAnimationFrame(rafRef.current);
    const g = fx.getContext("2d");

    if (!open) {                          // close: just fade (CSS)
      g.clearRect(0, 0, fx.width, fx.height);
      return;
    }
    if (reduce) return;

    // one-time glitch burst on open
    const W = wrap.offsetWidth, H = wrap.offsetHeight, b = CONFIG.block;
    const P = b;                                     // canvas extends one block past the bubble for strays
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    fx.width = (W + P * 2) * dpr; fx.height = (H + P * 2) * dpr;
    const cols = Math.ceil(W / b), rows = Math.ceil(H / b);
    const css = getComputedStyle(wrap);
    const palette = COLOR_VARS.flatMap(([v, w]) => Array(w).fill(css.getPropertyValue(v).trim()));

    const t0 = performance.now();
    let last = 0;
    const tick = (now) => {
      const u = (now - t0) / CONFIG.glitchMs;
      if (u >= 1) { g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, fx.width, fx.height); return; }
      if (now - last >= 1000 / CONFIG.fps) {
        last = now;
        g.setTransform(dpr, 0, 0, dpr, P * dpr, P * dpr);
        g.clearRect(-P, -P, W + P * 2, H + P * 2);
        const density = CONFIG.density * (1 - u) ** 1.5;   // dense at first, then clears
        for (let j = 0; j < rows; j++)
          for (let i = 0; i < cols; i++) {
            if (Math.random() > density) continue;
            g.fillStyle = palette[(Math.random() * palette.length) | 0];
            g.fillRect(i * b, j * b, b, b);
          }
        // a couple of strays just outside the edge
        for (let n = 0; n < 3; n++) {
          if (Math.random() > 1 - u) continue;
          g.fillStyle = palette[(Math.random() * palette.length) | 0];
          g.fillRect(((Math.random() * cols) | 0) * b, Math.random() < 0.5 ? -b * 0.5 : H - b * 0.5, b * 0.6, b * 0.6);
        }
      }
      rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafRef.current);
  }, [open]);

  return (
    <span
      ref={wrapRef}
      className={`brand-tip ${open ? "is-open" : ""}`}
      aria-hidden={!open}
      onClick={(e) => { e.preventDefault(); e.stopPropagation(); }}
    >
      <span className="brand-tip__shape" id={id} role="tooltip">
        <span className="brand-tip__tail" />
        <span className="brand-tip__body">
          <span className="brand-tip__small">{lines[0]}</span>
          <span className="brand-tip__big">{lines[1]}</span>
        </span>
      </span>
      <canvas ref={fxRef} className="brand-tip__fx" aria-hidden="true" />
    </span>
  );
}

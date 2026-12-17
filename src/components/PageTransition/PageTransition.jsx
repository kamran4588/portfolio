import { useEffect, useRef } from "react";
import { registerTransition } from "../../lib/pageTransition";

/* =========================================================
   PAGE TRANSITION — pixel sweep between pages
   1. cover: heat-coloured pixels (same drifting heat field as the
      loader) sweep in left → right, each with a little random delay
   2. the page is swapped underneath while the screen is covered
   3. reveal: the pixels clear away left → right
   The PIXELS glitch the whole time (flicker, colour swaps, rows
   slipping sideways) — the page itself never moves.
   ========================================================= */
export const PT = {
  cell: 22,          // px — pixel size (2 × the 11px page grid); phones use cellPhone
  cellPhone: 16,
  cover: 380,        // ms — how long the sweep takes to cover the screen
  hold: 110,         // ms — fully covered (the page swaps here), glitching
  reveal: 420,       // ms — how long the sweep takes to clear
  jitter: 120,       // ms — random delay per pixel (ragged edge of the sweep)
  ghost: 0.16,       // share of pixels drawn see-through
  glitch: 0.1,       // share of pixels that flicker / swap colour each frame
  slices: 3,         // rows that slip sideways at a time
};

// the loader's drifting heat field: neighbours share colours, waves roll across
function heatAt(nx, ny, t) {
  let v = 0.5
    + 0.24 * Math.sin(nx * 5.2 + t * 1.25 + Math.sin(ny * 3.1 + t * 0.4))
    + 0.18 * Math.sin(ny * 6.3 - t * 0.9 + nx * 2.0)
    + 0.1 * Math.sin((nx + ny) * 9.0 + t * 2.0);
  if (v < 0.28) return 0;
  if (v < 0.48) return 1;
  if (v < 0.68) return 2;
  if (v < 0.86) return 3;
  return 4;
}

export default function PageTransition() {
  const cvRef = useRef(null);

  useEffect(() => {
    const cv = cvRef.current, g = cv.getContext("2d");
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let busy = false;

    const run = (swap) => new Promise((done) => {
      if (busy) { swap(); return done(); }
      if (reduce) { swap(); return done(); }
      busy = true;
      const cs = getComputedStyle(document.documentElement);
      const colors = ["--heat-0", "--heat-1", "--heat-2", "--heat-3", "--heat-4"].map((v) => cs.getPropertyValue(v).trim());
      const W = window.innerWidth, H = window.innerHeight, dpr = Math.min(2, window.devicePixelRatio || 1);
      cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
      cv.style.display = "block";
      const cell = W < 768 ? PT.cellPhone : PT.cell, gap = 2, sz = cell - gap;
      const cols = Math.ceil(W / cell) + 1, rows = Math.ceil(H / cell) + 1;
      const seed = Math.random() * 10;
      const px = [];
      for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
        const nx = x / cols, ny = y / rows;
        px.push({
          x, y,
          c: Math.random() < 0.72 ? heatAt(nx, ny, seed) : (Math.random() * 5) | 0,
          a: Math.random() < PT.ghost ? 0.45 + Math.random() * 0.25 : 1,
          in: nx * PT.cover + Math.random() * PT.jitter,
          out: nx * PT.reveal + Math.random() * PT.jitter,
        });
      }
      const coverEnd = PT.cover + PT.jitter, outStart = coverEnd + PT.hold, total = outStart + PT.reveal + PT.jitter;
      let slip = [], slipT = 0, swapped = false;
      const t0 = performance.now();

      const frame = (now) => {
        const e = now - t0;
        // glitch: a few rows slip sideways for a moment
        if (now - slipT > 60) {
          slipT = now;
          slip = Array.from({ length: PT.slices }, () => ({ y: (Math.random() * rows) | 0, dx: ((Math.random() < 0.5 ? -1 : 1) * (1 + ((Math.random() * 2) | 0))) * cell }));
        }
        g.setTransform(dpr, 0, 0, dpr, 0, 0);
        g.clearRect(0, 0, W, H);
        const tt = seed + e / 260;
        for (const p of px) {
          const on = e < outStart ? e >= p.in : e < outStart + p.out;
          if (!on) continue;
          if (Math.random() < PT.glitch * 0.35) continue;                       // flicker off
          let c = p.c;
          if (Math.random() < PT.glitch) c = Math.random() < 0.6 ? heatAt(p.x / cols, p.y / rows, tt) : (Math.random() * 5) | 0;
          const s = slip.find((q) => q.y === p.y);
          g.globalAlpha = p.a;
          g.fillStyle = colors[c];
          g.fillRect(p.x * cell + gap / 2 + (s ? s.dx : 0), p.y * cell + gap / 2, sz, sz);
        }
        g.globalAlpha = 1;
        if (!swapped && e >= coverEnd) { swapped = true; swap(); }            // fully covered → swap the page
        if (e < total) requestAnimationFrame(frame);
        else { g.clearRect(0, 0, W, H); cv.style.display = "none"; busy = false; done(); }
      };
      requestAnimationFrame(frame);
    });

    return registerTransition(run);
  }, []);

  return (
    <canvas
      ref={cvRef}
      aria-hidden="true"
      style={{ position: "fixed", inset: 0, width: "100vw", height: "100vh", zIndex: 10000, display: "none", pointerEvents: "auto" }}
    />
  );
}

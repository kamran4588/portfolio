import { useEffect, useRef, useState } from "react";
import { supportsRefraction } from "../GlassNav/liquidGlass";
import { playGlitch } from "../../lib/audioEngine";
import "./NegativeMode.css";

/* =========================================================
   NEGATIVE MODE — zero gravity turns the whole site negative
   Switching plays a short glitch:
   • flicker between normal / negative
   • horizontal tearing: bands of the screen slide sideways
     (and the page itself jitters left / right)
   • pixel bursts: heat-coloured blocks, like the Resume button
     and logo hover glitch
   then everything inverts: white → black, colours → opposite.
   ========================================================= */
export const NEG = {
  glitchMs: 620,       // length of the glitch when switching
  fps: 24,             // glitch frame rate
  slices: [3, 7],      // tearing bands per frame (min, max)
  shifts: [-46, -28, -14, 12, 26, 44],   // px — how far a band slides sideways
  jitter: 14,          // px — max sideways jump of the whole page
  bursts: [3, 6],      // pixel clusters per frame (min, max)
  burstSize: [6, 22],  // blocks per cluster (min, max)
  block: 11,           // px — pixel block size (= background grid)
};

const HEAT = ["--heat-0", "--heat-1", "--heat-2", "--heat-3", "--heat-4"];

export default function NegativeMode({ active }) {
  const [on, setOn] = useState(false);          // full negative
  const [slices, setSlices] = useState([]);     // tearing bands
  const prev = useRef(active);     // only glitch when the switch really changes (not on page load)
  const canvasRef = useRef(null);

  // the negative itself: invert the whole document
  useEffect(() => {
    document.documentElement.classList.toggle("is-negative", on);
  }, [on]);
  useEffect(() => () => document.documentElement.classList.remove("is-negative"), []);

  useEffect(() => {
    if (prev.current === active) { setOn(active); return; }
    prev.current = active;
    playGlitch(active ? "on" : "off");      // glitch sound, in sync with the visual glitch
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce) { setOn(active); return; }

    const cv = canvasRef.current, g = cv.getContext("2d");
    const W = window.innerWidth, H = window.innerHeight, dpr = Math.min(2, window.devicePixelRatio || 1);
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    cv.style.width = W + "px"; cv.style.height = H + "px";
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    const css = getComputedStyle(document.documentElement);
    const colors = HEAT.map((v) => css.getPropertyValue(v).trim());
    const main = document.querySelector("main");
    const B = NEG.block;
    const rnd = (a, b) => a + Math.floor(Math.random() * (b - a + 1));

    // pixel bursts: blocky heat-coloured clusters snapped to the grid, plus a few long streaks
    const burst = () => {
      g.clearRect(0, 0, W, H);
      const n = rnd(NEG.bursts[0], NEG.bursts[1]);
      for (let k = 0; k < n; k++) {
        const cx = Math.floor(Math.random() * W / B) * B, cy = Math.floor(Math.random() * H / B) * B;
        const m = rnd(NEG.burstSize[0], NEG.burstSize[1]);
        for (let i = 0; i < m; i++) {
          const x = cx + rnd(-6, 6) * B, y = cy + rnd(-3, 3) * B;
          g.fillStyle = colors[rnd(0, colors.length - 1)];
          const wide = Math.random() < 0.18 ? rnd(2, 6) : 1;        // horizontal streaks
          g.fillRect(x + 1, y + 1, wide * B - 1, B - 1);
        }
      }
    };

    const t0 = performance.now();
    let raf = 0, last = -1;
    const step = (now) => {
      const p = (now - t0) / NEG.glitchMs;
      if (p >= 1) {
        setSlices([]); setOn(active);
        g.clearRect(0, 0, W, H);
        if (main) main.style.translate = "";
        return;
      }
      const f = Math.floor((now - t0) / (1000 / NEG.fps));
      if (f !== last) {
        last = f;
        // flicker between the two states, settling on the new one
        setOn(Math.random() < (active ? p * 0.9 + 0.1 : 0.9 - p * 0.8));
        // tearing bands: slide sideways (+ some invert / tint)
        const n = rnd(NEG.slices[0], NEG.slices[1]);
        setSlices(Array.from({ length: n }, () => ({
          top: Math.random() * 100,
          h: 0.8 + Math.random() * 8,
          shift: rnd(0, NEG.shifts.length - 1),
          kind: Math.random() < 0.45 ? "invert" : Math.random() < 0.6 ? "shift" : "tint",
          x: (Math.random() - 0.5) * 60,
        })));
        // the page jumps sideways now and then
        if (main) main.style.translate = Math.random() < 0.5 ? `${Math.round((Math.random() - 0.5) * 2 * NEG.jitter)}px 0` : "";
        burst();
      }
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => { cancelAnimationFrame(raf); if (main) main.style.translate = ""; g.clearRect(0, 0, W, H); };
  }, [active]);

  return (
    <div className="negative" aria-hidden="true">
      {/* sideways-shift filters for the tearing bands (Chrome / Edge) */}
      <svg className="negative__defs" width="0" height="0" focusable="false">
        {NEG.shifts.map((dx, i) => (
          <filter key={i} id={`negShift${i}`} x="-50%" y="0" width="200%" height="100%" colorInterpolationFilters="sRGB">
            <feOffset dx={dx} dy="0" />
          </filter>
        ))}
      </svg>
      {slices.map((s, i) => {
        const shift = supportsRefraction ? `url(#negShift${s.shift}) ` : "";
        const f = s.kind === "invert" ? `${shift}invert(1)`
                : s.kind === "tint" ? `${shift}invert(1) hue-rotate(180deg) saturate(2.5)`
                : shift || "invert(1)";
        return (
          <div
            key={i}
            className="negative__slice"
            style={{ top: `${s.top}%`, height: `${s.h}%`, transform: `translateX(${s.x}px)`, backdropFilter: f, WebkitBackdropFilter: f }}
          />
        );
      })}
      <canvas ref={canvasRef} className="negative__pixels" />
    </div>
  );
}

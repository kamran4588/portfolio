import { useEffect, useRef } from "react";
import "./PixelButton.css";

/* =========================================================
   PIXEL BUTTON — reusable glitch button
   Hover / keyboard focus:
     1. burst  — dense heat pixels, bg steps black → navy → blue
     2. twinkle — sparse pixels flicker, edges chip, strays spill out
     3. leave  — pixels thin out and clear, bg steps back
   Usage:
     <PixelButton href="/resume.pdf">Resume</PixelButton>          → <a>
     <PixelButton onClick={fn}>Send</PixelButton>                  → <button>
     <PixelButton variant="light">Cancel</PixelButton>             → light style
   ========================================================= */

const CONFIG = {
  fps: 14,             // pixel-art rhythm (choppy on purpose)
  burstMs: 240,        // dense intro
  outroMs: 200,        // fade-out on leave
  burstDensity: 0.32,  // share of cells lit during the burst
  idleDensity: 0.09,   // share of cells lit while hovering
  strayChance: 0.35,   // chance per tick of pixels spilling outside
  chipChance: 0.5,     // chance per tick of chipped edge cells
  bleed: 2,            // cells of room outside the button for strays
};

// weighted heat palette (read from CSS tokens)
const COLOR_VARS = [
  ["--heat-2", 30], // yellow
  ["--heat-4", 24], // lime
  ["--heat-3", 20], // red
  ["--heat-0", 16], // navy
  ["--ink", 10],    // black
];

export default function PixelButton({ href, children, className = "", variant = "dark", ...rest }) {
  const rootRef = useRef(null);
  const canvasRef = useRef(null);
  const api = useRef({ enter() {}, leave() {} });

  useEffect(() => {
    const root = rootRef.current;
    const canvas = canvasRef.current;
    const g = canvas.getContext("2d");
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let raf = 0, phase = "off", phaseStart = 0, lastTick = 0;
    let cell = 5, cols = 0, rows = 0, faceCols = 0, faceRows = 0, dpr = 1;
    let palette = [], pageBg = "#fff";
    let lit = new Map(); // key → { color, life }

    const readTokens = () => {
      const cs = getComputedStyle(root);
      cell = parseFloat(cs.getPropertyValue("--px-cell")) || 5;
      pageBg = cs.getPropertyValue("--bg").trim() || "#fff";
      palette = [];
      for (const [v, w] of COLOR_VARS) {
        const c = cs.getPropertyValue(v).trim();
        if (c) for (let i = 0; i < w; i++) palette.push(c);
      }
    };

    const fit = () => {
      readTokens();
      const r = root.getBoundingClientRect();
      faceCols = Math.ceil(r.width / cell);
      faceRows = Math.ceil(r.height / cell);
      cols = faceCols + CONFIG.bleed * 2;
      rows = faceRows + CONFIG.bleed * 2;
      dpr = Math.min(2, window.devicePixelRatio || 1);
      const b = CONFIG.bleed * cell;
      canvas.style.left = -b + "px";
      canvas.style.top = -b + "px";
      canvas.style.width = cols * cell + "px";
      canvas.style.height = rows * cell + "px";
      canvas.width = cols * cell * dpr;
      canvas.height = rows * cell * dpr;
    };

    const pick = () => palette[(Math.random() * palette.length) | 0];
    const faceCell = () => [CONFIG.bleed + ((Math.random() * faceCols) | 0), CONFIG.bleed + ((Math.random() * faceRows) | 0)];

    const step = (now) => {
      const t = now - phaseStart;
      const faceCells = faceCols * faceRows;

      // age existing pixels
      for (const [k, p] of lit) if (--p.life <= 0) lit.delete(k);

      let density = 0;
      if (phase === "burst") {
        density = CONFIG.burstDensity;
        if (t > CONFIG.burstMs) { phase = "idle"; }
      } else if (phase === "idle") {
        density = CONFIG.idleDensity;
      } else if (phase === "outro") {
        density = CONFIG.idleDensity * Math.max(0, 1 - t / CONFIG.outroMs);
      }

      // top up to the target density with fresh pixels
      const want = Math.round(faceCells * density);
      let guard = 0;
      while (lit.size < want && guard++ < 400) {
        const [x, y] = faceCell();
        lit.set(x + "," + y, { color: pick(), life: 1 + ((Math.random() * 3) | 0) });
      }

      // chipped edges (painted with the page colour)
      if (phase !== "outro" && phase !== "off" && Math.random() < CONFIG.chipChance) {
        const n = 1 + ((Math.random() * 3) | 0);
        for (let i = 0; i < n; i++) {
          const top = Math.random() < 0.5;
          const x = CONFIG.bleed + ((Math.random() * faceCols) | 0);
          const y = top ? CONFIG.bleed : CONFIG.bleed + faceRows - 1;
          lit.set(x + "," + y, { color: pageBg, life: 1 + ((Math.random() * 2) | 0) });
        }
      }

      // strays spilling just outside the button
      if (phase !== "off" && Math.random() < CONFIG.strayChance * (phase === "outro" ? 0.5 : 1)) {
        const run = 1 + ((Math.random() * 4) | 0);
        const below = Math.random() < 0.6;
        const x0 = CONFIG.bleed + ((Math.random() * (faceCols - run)) | 0);
        const y = below ? CONFIG.bleed + faceRows : CONFIG.bleed - 1;
        for (let i = 0; i < run; i++) {
          lit.set((x0 + i) + "," + y, { color: pick(), life: 1 + ((Math.random() * 2) | 0) });
        }
      }

      // draw
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      g.clearRect(0, 0, cols * cell, rows * cell);
      for (const [k, p] of lit) {
        const [x, y] = k.split(",").map(Number);
        g.fillStyle = p.color;
        g.fillRect(x * cell, y * cell, cell, cell);
      }

      if (phase === "outro" && t > CONFIG.outroMs) {
        phase = "off";
        lit.clear();
        g.clearRect(0, 0, cols * cell, rows * cell);
        return false;
      }
      return true;
    };

    const loop = (now) => {
      if (now - lastTick >= 1000 / CONFIG.fps) {
        lastTick = now;
        if (!step(now)) { raf = 0; return; }
      }
      raf = requestAnimationFrame(loop);
    };

    let coolTimer = 0;
    api.current.enter = () => {
      clearTimeout(coolTimer);
      root.classList.remove("is-leaving");
      if (reduce) return;
      fit();
      phase = "burst";
      phaseStart = performance.now();
      lastTick = 0;
      if (!raf) raf = requestAnimationFrame(loop);
    };
    api.current.leave = () => {
      // step the colour back down: blue → navy → black
      root.classList.add("is-leaving");
      clearTimeout(coolTimer);
      coolTimer = setTimeout(() => root.classList.remove("is-leaving"), 300);
      if (reduce || phase === "off") return;
      phase = "outro";
      phaseStart = performance.now();
      if (!raf) raf = requestAnimationFrame(loop);
    };

    return () => { cancelAnimationFrame(raf); clearTimeout(coolTimer); };
  }, []);

  const Tag = href ? "a" : "button";
  const tagProps = href ? { href } : { type: rest.type || "button" };

  return (
    <Tag
      ref={rootRef}
      className={`pxbtn pxbtn--${variant} ${className}`}
      {...tagProps}
      {...rest}
      onPointerEnter={(e) => { api.current.enter(); rest.onPointerEnter?.(e); }}
      onPointerLeave={(e) => { api.current.leave(); rest.onPointerLeave?.(e); }}
      onFocus={(e) => { if (e.currentTarget.matches(":focus-visible")) api.current.enter(); rest.onFocus?.(e); }}
      onBlur={(e) => { api.current.leave(); rest.onBlur?.(e); }}
    >
      <span className="pxbtn__face" aria-hidden="true" />
      <canvas ref={canvasRef} className="pxbtn__pixels" aria-hidden="true" />
      <span className="pxbtn__label">{children}</span>
    </Tag>
  );
}

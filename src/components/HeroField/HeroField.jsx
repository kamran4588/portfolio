import { useEffect, useRef } from "react";
import { HEAT, heatField } from "../HeatTrail/HeatTrail";

/* =========================================================
   HERO FIELD — ambient pixel heat map around the hero
   • Chunky heat blobs drift and morph slowly around the
     edges of the hero (navy mesh → blue → red → yellow)
   • Cells sit exactly on the background grid
   • Negative space: the heading, intro, toggle and header
     items always stay clear
   • Cursor / thumb near a blob → it heats up and swells
     toward you; the heat trail merges into it
   Tweak everything in FIELD below.
   ========================================================= */
export const FIELD = {
  scale: 0.0036,       // size of the blobs (smaller = bigger blobs)
  speed: 0.045,        // how fast they morph (slow + smooth)
  fps: 30,             // drift updates per second (smooth)
  density: 0.38,       // shape of the corner noise (the amount shown is set by pixelsPerSide)
  pixelsPerSide: 38,
  sideWidth: 0.2,      // pixels live only in the outer 20% of the screen on each side   // how many squares show on EACH side (left = right, always balanced)
  dither: 0.55,        // per-square randomness (the speckled "ENGINEERED" look; 0 = flat blobs)
  flicker: 0.8,        // how often single squares re-roll (per second)
  // colour steps (like the reference): navy → blue → yellow → hot specks (red / lime)
  steps: { navy: 0.14, blue: 0.32, yellow: 0.58, hot: 0.8, limeShare: 0.35 },
  ragged: 60,          // px — how uneven the edge of the negative space is
  maxHeat: 0.92,       // hottest the blobs get on their own (above steps.hot = red / lime specks)
  edgeStart: 0.62,     // where blobs start (0 = centre, 1 = edges, 1.4 = only the very corners)
  // negative space around the text / UI
  clearText: { pad: 90, ramp: 170 },   // heading + intro (kept well clear)
  clearUI:   { pad: 24, ramp: 60 },    // toggle
  phone: { clearText: { pad: 10, ramp: 34 }, clearUI: { pad: 8, ramp: 20 }, density: 0.5, pixelsPerSide: 14 },   // ≤ 767px wide
  bottomFade: 150,     // px — blobs reach down to the toggle, then break up randomly
  bottomRagged: 70,    // px — how uneven (random, pixelated) the bottom ending is
  // cursor / thumb
  hover: { radius: 130, boost: 0.24 },   // gentle glow under the cursor (only on pixels that already show)
  // hover a corner blob → an "ignition" wave ripples out through the blob's own pixels:
  // a hot front (yellow / red / lime sparks) with a cold navy wake that recovers
  wave: { speed: 520, band: 46, heat: 0.62, wake: 0.34, life: 1300, every: 380, max: 4, sparks: 0.28 },
  trailMerge: 0.35,    // how much the heat trail heats a blob it touches
  cool: 0.14,          // how fast a heated blob cools back (lower = longer glow)
  introMs: 1600,       // blobs grow in after the loader
};

/* ---------- smooth 3D value noise (x, y, time) ---------- */
function hash3(x, y, z) {
  let h = (x * 374761393 + y * 668265263 + z * 2147483647) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
}
const fade = (t) => t * t * (3 - 2 * t);
function noise3(x, y, z) {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z);
  const xf = fade(x - xi), yf = fade(y - yi), zf = fade(z - zi);
  const l = (a, b, t) => a + (b - a) * t;
  const c = (dx, dy, dz) => hash3(xi + dx, yi + dy, zi + dz);
  return l(
    l(l(c(0, 0, 0), c(1, 0, 0), xf), l(c(0, 1, 0), c(1, 1, 0), xf), yf),
    l(l(c(0, 0, 1), c(1, 0, 1), xf), l(c(0, 1, 1), c(1, 1, 1), xf), yf),
    zf
  );
}
const OFF = -9;   // marks cells that must stay empty
const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const d0 = (q, d) => smooth(q.pad, q.pad + q.ramp, d);
const rectDist = (q, x, y) => Math.hypot(Math.max(q.l - x, 0, x - q.r), Math.max(q.t - y, 0, y - q.b));

export default function HeroField({ ready }) {
  const canvasRef = useRef(null);

  useEffect(() => {
    if (!ready) return;
    const canvas = canvasRef.current;
    const g = canvas.getContext("2d");
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const hero = document.getElementById("home");
    if (!hero) return;

    let pal = {}, W = 0, H = 0, dpr = 1, cell = 11, cols = 0, rows = 0, raf = 0;
    let disp = new Float32Array(0), amb = new Float32Array(0);
    let pageRects = [], viewRects = [], heroTop = 0, heroBottom = 0, density = FIELD.density, perSide = FIELD.pixelsPerSide;
    let lastTick = -1, lastScroll = -1, start = performance.now(), cleared = true, settling = true;
    const ptr = { x: 0, y: 0, on: false, moved: false };
    let waves = [], lastWave = 0;

    const setup = () => {
      // the palette normally comes from the heat trail; load it here too (the trail is off with reduced motion)
      if (!heatField.colors.length) {
        const cs = getComputedStyle(document.documentElement);
        heatField.colors = HEAT.bands.map(([t, v]) => [t, cs.getPropertyValue(v).trim()]);
      }
      cell = parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--grid-cell")) || 11;   // one grid square per pixel
      const cs = getComputedStyle(document.documentElement);
      pal = { navy: cs.getPropertyValue("--heat-0").trim(), blue: cs.getPropertyValue("--heat-1").trim(),
              yellow: cs.getPropertyValue("--heat-2").trim(), red: cs.getPropertyValue("--heat-3").trim(), lime: cs.getPropertyValue("--heat-4").trim() };
      W = window.innerWidth; H = window.innerHeight;
      dpr = Math.min(2, window.devicePixelRatio || 1);
      canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
      canvas.style.width = W + "px"; canvas.style.height = H + "px";
      cols = Math.ceil(W / cell); rows = Math.ceil(H / cell) + 1;
      disp = new Float32Array(cols * rows); amb = new Float32Array(cols * rows);
      lastTick = -1;
      measure();
    };

    // the areas that must stay clear (measured at rest)
    const measure = () => {
      const sy = window.scrollY;
      const P = window.innerWidth <= 767 ? FIELD.phone : FIELD;
      const pr = (el, z) => { const r = el.getBoundingClientRect(); return { l: r.left, r: r.right, t: r.top + sy, b: r.bottom + sy, ...z }; };
      const vr = (el, z) => { const r = el.getBoundingClientRect(); return { l: r.left, r: r.right, t: r.top, b: r.bottom, ...z }; };
      pageRects = [
        ...[...hero.querySelectorAll(".hero__line")].map((el) => pr(el, P.clearText)),
        ...[...hero.querySelectorAll(".hero__intro")].map((el) => pr(el, P.clearText)),
        ...[...hero.querySelectorAll(".hero__gravity")].map((el) => pr(el, P.clearUI)),
      ];
      // header: no clear zone — the field slides under the glass header while scrolling
      viewRects = [];
      density = P.density ?? FIELD.density;
      perSide = P.pixelsPerSide ?? FIELD.pixelsPerSide;
      heroTop = hero.offsetTop;
      heroBottom = hero.offsetTop + hero.offsetHeight;
    };

    // ambient field for the current tick (page-anchored, sampled on the viewport grid)
    const computeAmbient = (t, sy) => {
      const s = FIELD.scale, z = t * FIELD.speed;
      const cx = W / 2, cy = heroTop + (heroBottom - heroTop) * 0.45;
      const rx = W / 2, ry = Math.max(200, (heroBottom - heroTop) / 2);
      const grow = reduce ? 1 : smooth(0, 1, (performance.now() - start) / FIELD.introMs);
      for (let j = 0; j < rows; j++) {
        const vy = (j + 0.5) * cell, py = vy + sy;
        const rowOff = j * cols;
        if (py < heroTop - cell || py > heroBottom) { amb.fill(OFF, rowOff, rowOff + cols); continue; }
        const rowJag = (noise3(0, py * 0.02, 5) - 0.5) * FIELD.bottomRagged;
        const by = py;
        for (let i = 0; i < cols; i++) {
          const vx = (i + 0.5) * cell;
          const bx = vx;
          // only the left and right sides of the screen (strongest at the very edge)
          const side = Math.min(vx, W - vx) / (W * FIELD.sideWidth);
          if (side >= 1) { amb[rowOff + i] = OFF; continue; }
          const edge = 1 - side * side;
          let n = noise3(bx * s, by * s, z) * 0.62 + noise3(bx * s * 2.3 + 17, by * s * 2.3, z * 1.6) * 0.28
                + noise3(vx * 0.05, py * 0.05, z * 2) * 0.1;            // a little per-cell raggedness
          // smooth heat (hot in the corner, cooling outward) + per-square randomness that re-rolls now and then
          const roll = Math.floor(t * FIELD.flicker + hash3(i, j, 3) * 8);
          const dz = (hash3(i, Math.floor(py / cell), roll) - 0.5) * FIELD.dither * 2;
          let v = (n - (1 - density)) * 2.4 + edge * 1.65 - 0.42 + dz;
          // random, pixelated bottom ending: every square gets its own cut-off point
          const cut = py + rowJag + (noise3(vx * 0.03, py * 0.03, z) - 0.5) * FIELD.bottomRagged + (hash3(i, Math.floor(py / cell), 11) - 0.5) * FIELD.bottomRagged;
          const fadeB = smooth(heroBottom + 10, heroBottom - FIELD.bottomFade, cut);
          v = v - (1 - fadeB) * 1.2;   // (heat is capped after balancing, so ties can't sneak extra squares in)
          // negative space
          let keep = 1;
          // the padding around the text is ALWAYS clear; only the fade beyond it is uneven (and drifts)
          const jag = (noise3(bx * 0.012, by * 0.012, z * 0.7) - 0.5) * FIELD.ragged;
          const clear = (q, d) => (d <= q.pad ? 0 : smooth(0, q.ramp, d - q.pad + jag));
          for (const q of pageRects) keep = Math.min(keep, clear(q, rectDist(q, vx, py)));
          for (const q of viewRects) keep = Math.min(keep, d0(q, rectDist(q, vx, vy)));
          // near the text: push DOWN (never pulls values up into a line along the text)
          amb[rowOff + i] = keep < 0.02 ? OFF : v - (1 - keep) * 2 - (1 - grow) * 0.9;
        }
      }
      balance(sy, grow);
    };

    // same number of squares on the left and the right: per side, find the level that lets
    // exactly `perSide` squares through (scaled by how much of the hero is on screen)
    const BINS = 600, LO = -6, HI = 4;
    const histL = new Uint32Array(BINS), histR = new Uint32Array(BINS);
    const balance = (sy, grow) => {
      // squares under the frosted header are hard to see → they rarely win a spot
      const hb = (document.querySelector(".header")?.getBoundingClientRect().bottom || 0);
      const hr = Math.min(rows, Math.ceil(hb / cell));
      for (let k = 0; k < hr * cols; k++) if (amb[k] !== OFF) amb[k] -= 0.8;
      histL.fill(0); histR.fill(0);
      const half = cols / 2;
      for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
        const v = amb[j * cols + i];
        if (v === OFF) continue;
        const b = Math.min(BINS - 1, Math.max(0, ((v - LO) / (HI - LO) * BINS) | 0));
        (i < half ? histL : histR)[b]++;
      }
      const seen = Math.max(0, Math.min(H, heroBottom - sy) - Math.max(0, heroTop - sy)) / Math.max(1, heroBottom - heroTop);
      const target = Math.round(perSide * seen * grow);
      const level = (hist) => {
        let n = 0;
        for (let b = BINS - 1; b >= 0; b--) { n += hist[b]; if (n >= target) return LO + (b / BINS) * (HI - LO); }
        return LO;
      };
      const shiftL = target > 0 ? FIELD.steps.navy - level(histL) : -9;
      const shiftR = target > 0 ? FIELD.steps.navy - level(histR) : -9;
      for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
        const k = j * cols + i;
        if (amb[k] !== OFF) amb[k] = Math.min(FIELD.maxHeat, amb[k] + (i < half ? shiftL : shiftR));
      }
    };

    const frame = (now) => {
      raf = requestAnimationFrame(frame);
      const sy = window.scrollY;
      const visible = sy < heroBottom;
      if (!visible) {
        if (!cleared) { g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, canvas.width, canvas.height); disp.fill(0); cleared = true; }
        return;
      }
      const t = (now - start) / 1000;
      const tick = reduce ? 0 : Math.floor(t * FIELD.fps);
      const growing = now - start < FIELD.introMs + 100;
      // start a wave when the cursor is over a visible blob pixel
      const WV = FIELD.wave;
      if (ptr.on && !reduce && now - lastWave > WV.every) {
        const ci = Math.floor(ptr.x / cell), cj = Math.floor(ptr.y / cell), k0 = cj * cols + ci;
        if (ci >= 0 && ci < cols && cj >= 0 && cj < rows && amb[k0] >= FIELD.steps.navy) {
          waves.push({ x: ptr.x, y: ptr.y + sy, t0: now, id: Math.random() * 1e6 | 0 });
          if (waves.length > WV.max) waves.shift();
          lastWave = now;
        }
      }
      waves = waves.filter((w) => now - w.t0 < WV.life);
      let changed = ptr.moved || heatField.alive || settling || growing || waves.length > 0;
      if (tick !== lastTick || sy !== lastScroll || growing) {
        computeAmbient((now - start) / 1000, sy);
        lastTick = tick; lastScroll = sy; changed = true;
      }
      if (!changed && !ptr.on) return;          // nothing moved → keep the last frame
      ptr.moved = false;
      settling = false;

      const HV = FIELD.hover, R2 = HV.radius * HV.radius;
      const T = heatField, tc = T.cols, tr = T.heat, half = T.cell && Math.abs(cell / T.cell - 2) < 0.01;
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      g.clearRect(0, 0, W, H);
      cleared = false;
      // one path per colour band → a handful of draw calls per frame
      const paths = new Map();
      for (let j = 0; j < rows; j++) {
        const vy = (j + 0.5) * cell;
        for (let i = 0; i < cols; i++) {
          const k = j * cols + i;
          let v = amb[k];
          if (v === OFF) { disp[k] = 0; continue; }
          // cursor / thumb: nearby blobs heat up and swell toward you
          if (ptr.on && !reduce) {
            const dx = (i + 0.5) * cell - ptr.x, dy = vy - ptr.y, d2 = dx * dx + dy * dy;
            if (d2 < R2 * 4) {
              const f = Math.exp(-d2 / R2);
              // only pixels that already show (the corner blobs) heat up — nothing new grows near the text
              if (v >= FIELD.steps.navy) v += HV.boost * f;
            }
          }
          // ignition waves: hot front + cold wake, only through pixels that already show
          if (waves.length && amb[k] >= FIELD.steps.navy) {
            const px = (i + 0.5) * cell, pyy = vy + sy;
            for (const w of waves) {
              const age = (now - w.t0) / WV.life, R = WV.speed * (now - w.t0) / 1000;
              const d = Math.hypot(px - w.x, pyy - w.y) - R;
              const fadeW = 1 - age;
              if (d > -WV.band * 2.2 && d < WV.band) {
                if (d > -WV.band * 0.4) {                                // the hot front
                  const u = 1 - Math.abs(d + WV.band * 0.2) / (WV.band * 0.8);
                  if (u > 0) v += WV.heat * u * fadeW * (hash3(i, j, w.id) < 1 - WV.sparks ? 1 : 1.5);
                } else {                                                 // the cold wake right behind it
                  v -= WV.wake * fadeW * (1 - (-d - WV.band * 0.4) / (WV.band * 1.8));
                  v = Math.max(v, FIELD.steps.navy);                     // stays visible as navy
                }
              }
            }
          }
          // heat trail merges into a blob it touches
          if (half && tr && v >= FIELD.steps.navy) {
            const b = j * 2 * tc + i * 2;
            const m = Math.max(tr[b] || 0, tr[b + 1] || 0, tr[b + tc] || 0, tr[b + tc + 1] || 0);
            if (m > 0) v = Math.max(v, m) + m * FIELD.trailMerge;
          }
          // heat rises fast, cools slowly
          const d = disp[k];
          // squares the field drops vanish promptly (keeps the count exact); hover heat cools slowly
          disp[k] = v > d ? d + (v - d) * 0.5 : v < FIELD.steps.navy ? v : d + (v - d) * (waves.length ? 0.35 : FIELD.cool);
          if (Math.abs(v - disp[k]) > 0.004) settling = true;
          const h = disp[k], S = FIELD.steps;
          if (h < S.navy) continue;
          const color = h >= S.hot ? (hash3(i, j, lastTick >> 3) < S.limeShare ? pal.lime : pal.red)
                      : h >= S.yellow ? pal.yellow : h >= S.blue ? pal.blue : pal.navy;
          let path = paths.get(color);
          if (!path) { path = new Path2D(); paths.set(color, path); }
          // one full square per grid cell, leaving the 1px grid line visible
          path.rect(i * cell + 1, j * cell + 1, cell - 1, cell - 1);
        }
      }
      for (const [color, path] of paths) { g.fillStyle = color; g.fill(path); }
    };

    const onMove = (e) => { if (e.pointerType === "touch") return; ptr.x = e.clientX; ptr.y = e.clientY; ptr.on = true; ptr.moved = true; };
    const onTouch = (e) => { const t = e.touches[0]; if (t) { ptr.x = t.clientX; ptr.y = t.clientY; ptr.on = true; ptr.moved = true; } };
    const onOff = () => { ptr.on = false; ptr.moved = true; };
    const onResize = () => { setup(); settling = true; };
    const remeasure = () => measure();

    setup();
    // heat colours come from the trail's palette (read once the trail is set up)
    raf = requestAnimationFrame(frame);
    const late = setTimeout(remeasure, 1800);          // after the intro animations settle
    document.fonts?.ready.then(remeasure);
    window.addEventListener("resize", onResize);
    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("touchstart", onTouch, { passive: true });
    window.addEventListener("touchmove", onTouch, { passive: true });
    window.addEventListener("touchend", onOff, { passive: true });
    document.documentElement.addEventListener("pointerleave", onOff);
    window.addEventListener("blur", onOff);
    return () => {
      cancelAnimationFrame(raf); clearTimeout(late);
      window.removeEventListener("resize", onResize);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("touchstart", onTouch);
      window.removeEventListener("touchmove", onTouch);
      window.removeEventListener("touchend", onOff);
      document.documentElement.removeEventListener("pointerleave", onOff);
      window.removeEventListener("blur", onOff);
    };
  }, [ready]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      /* behind the page content, just above the heat trail */
      style={{ position: "fixed", left: 0, top: 0, pointerEvents: "none", zIndex: 0 }}
    />
  );
}

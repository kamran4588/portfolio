import { useEffect, useRef } from "react";

/* =========================================================
   HEAT TRAIL — pixel heat-map cursor
   • Cursor still  → a small round heat blob with rings
                      (lime core → yellow → red → blue → navy edge)
   • Cursor moving → short tail that cools and fades fast
   • Faster movement = slightly bigger blob
   • Click / tap anywhere → a grainy heat ring ripples outward
   • Cells sit on half-squares of the background grid
   • Nothing is drawn over the header (or any [data-no-heat]
     area) — not even a passing tail
   • The heat field is shared, so other components (the
     portrait) can draw the same heat on top of themselves.
   ========================================================= */
export const HEAT = {
  restRadius: 24,      // px — circle size when the cursor is still
  maxRadius: 38,       // px — size at full speed
  speedForMax: 1800,   // px/s — speed that gives the biggest blob
  smoothing: 0.5,      // cursor smoothing (higher = tighter to the cursor)
  touchSmoothing: 0.62, // the same for a thumb
  glideMs: 700,        // phones: after the thumb lifts mid-scroll, the trail keeps gliding with the page this long
  decay: 0.84,         // cooling per frame (lower = shorter, faster tail)
  noHeatMargin: 0,     // px kept clear around the header (0 = stops right at its bottom edge)
  // glitch, like the pixel button: rings shimmer, strays pop, cells chip
  // click / tap ripple: a grainy heat ring that expands and cools
  ripple: {
    life: 2200,        // ms — how long a ring lasts
    reach: 0.7,        // final radius (× screen diagonal)
    bandStart: 16,     // px — ring thickness when it starts
    bandEnd: 90,       // px — ring thickness at the end
    grain: 0.85,       // > 1 = denser core, < 1 = sparser/grainier
    heat: 0.62,        // how hot the ring gets (lower = cooler blues)
    max: 6,            // rings at the same time
  },
  // very subtle glitch, ONLY while the cursor is still (moving = clean trail)
  glitch: {
    fps: 9,            // pixel rhythm
    jitter: 0.04,      // tiny flicker at the ring edges
    sparkChance: 0.35, // chance per tick of one stray pixel near the edge
    chipChance: 0.15,  // chance per tick of one cell blinking out
    spread: 1.12,      // how far a stray can pop out (× blob radius)
  },
  // heat → colour band (hot to cold)
  bands: [
    [0.82, "--heat-4"], // lime core
    [0.64, "--heat-2"], // yellow
    [0.5,  "--heat-3"], // red ring
    [0.28, "--heat-1"], // blue
    [0.12, "--heat-0"], // navy edge (mesh)
  ],
};

/* shared state read by other components (e.g. PixelPortrait) */
export const heatField = { cols: 0, rows: 0, cell: 5.5, heat: null, colors: [], alive: false, tick: 0, still: 0, afk: false };   // afk: the AFK ghost is out → trail rests

/** per-cell flicker for the current glitch tick (−0.5…0.5) */
export function heatJitter(k) {
  let x = (k * 73856093) ^ (heatField.tick * 19349663);
  x = (x ^ (x >>> 13)) * 1274126177;
  return (((x ^ (x >>> 16)) >>> 0) % 1024) / 1023 - 0.5;
}
const listeners = new Set();
export function onHeatFrame(fn) { listeners.add(fn); return () => listeners.delete(fn); }

/** colour for a heat value, or null if too cold to draw */
export function heatColor(h) {
  for (const [t, c] of heatField.colors) if (h >= t) return [t, c];
  return null;
}

export default function HeatTrail() {
  const canvasRef = useRef(null);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const canvas = canvasRef.current;
    const g = canvas.getContext("2d");
    let W = 0, H = 0, dpr = 1, raf = 0, running = false, lastT = 0;
    // phones: the address bar slides in/out while scrolling and changes the viewport height
    // many times a second. Size the canvas ONCE to the tallest possible screen and only
    // rebuild when the width changes (rotation) — otherwise the trail is wiped mid-swipe.
    const touchy = window.matchMedia("(pointer: coarse)").matches;
    const wantH = () => touchy ? Math.max(window.innerHeight, window.screen?.height || 0, H) : window.innerHeight;
    const F = heatField;

    const target = { x: 0, y: 0, inside: false };
    const pos = { x: 0, y: 0, init: false, r: HEAT.restRadius };
    let sparks = [], chips = [], bg = "#fff", sparkColors = [];
    let ripples = [], rippleId = 0;
    const hash01 = (n) => { n = (n ^ 61) ^ (n >>> 16); n = Math.imul(n, 9); n ^= n >>> 4; n = Math.imul(n, 0x27d4eb2d); n ^= n >>> 15; return (n >>> 0) / 4294967296; };

    const setup = () => {
      const cs = getComputedStyle(document.documentElement);
      F.cell = (parseFloat(cs.getPropertyValue("--grid-cell")) || 11) / 2;
      F.colors = HEAT.bands.map(([t, v]) => [t, cs.getPropertyValue(v).trim()]);
      bg = cs.getPropertyValue("--bg").trim() || "#fff";
      // weighted like the pixel button: yellow, lime, red, navy, ink
      sparkColors = [["--heat-2", 30], ["--heat-4", 24], ["--heat-3", 20], ["--heat-0", 16], ["--ink", 10]]
        .flatMap(([v, w]) => Array(w).fill(cs.getPropertyValue(v).trim()));
      W = window.innerWidth; H = wantH();
      dpr = Math.min(2, window.devicePixelRatio || 1);
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);
      // exact pixel size (not 100vh) — keeps ripples round on phones, where 100vh ≠ the visible height
      canvas.style.width = W + "px";
      canvas.style.height = H + "px";
      F.cols = Math.ceil(W / F.cell);
      F.rows = Math.ceil(H / F.cell);
      F.heat = new Float32Array(F.cols * F.rows);
    };
    setup();

    const noHeatRects = () =>
      [...document.querySelectorAll("[data-no-heat]")].map((el) => {
        const r = el.getBoundingClientRect(), m = HEAT.noHeatMargin;
        return { l: r.left - m, t: r.top - m, r: r.right + m, b: r.bottom + m };
      });
    const inRects = (x, y, rects) => rects.some((q) => x > q.l && x < q.r && y > q.t && y < q.b);

    const deposit = (x, y, r) => {
      const { cell, cols, rows, heat } = F;
      const c0 = Math.max(0, Math.floor((x - r) / cell)), c1 = Math.min(cols - 1, Math.ceil((x + r) / cell));
      const r0 = Math.max(0, Math.floor((y - r) / cell)), r1 = Math.min(rows - 1, Math.ceil((y + r) / cell));
      for (let j = r0; j <= r1; j++) {
        for (let i = c0; i <= c1; i++) {
          const dx = (i + 0.5) * cell - x, dy = (j + 0.5) * cell - y;
          const d = Math.sqrt(dx * dx + dy * dy) / r;
          if (d >= 1) continue;
          const v = Math.min(1, 1.25 * (1 - d));        // linear falloff → clean concentric rings
          const k = j * cols + i;
          if (v > heat[k]) heat[k] = v;
        }
      }
    };

    const frame = (t) => {
      const dt = Math.min(0.05, (t - lastT) / 1000 || 0.016);
      lastT = t;
      const rects = noHeatRects();

      // move the smoothed cursor and stamp heat along its path.
      // It keeps tracking through "no heat" areas (header / phone nav pill) and only skips drawing
      // there — so scrolling with the thumb never resets the trail (no jumps, no gaps).
      if (target.inside && !F.afk) {
        if (!pos.init) { pos.x = target.x; pos.y = target.y; pos.init = true; }
        const k = target.touch ? HEAT.touchSmoothing : HEAT.smoothing;   // the thumb is followed more tightly
        const nx = pos.x + (target.x - pos.x) * k;
        const ny = pos.y + (target.y - pos.y) * k;
        const dist = Math.hypot(nx - pos.x, ny - pos.y);
        const s = Math.min(1, dist / dt / HEAT.speedForMax);
        const r = HEAT.restRadius + (HEAT.maxRadius - HEAT.restRadius) * Math.pow(s, 0.8);
        const steps = Math.max(1, Math.ceil(dist / (F.cell * 0.8)));
        for (let i = 1; i <= steps; i++) {
          const u = i / steps;
          const sx = pos.x + (nx - pos.x) * u, sy = pos.y + (ny - pos.y) * u;
          if (!inRects(sx, sy, rects)) deposit(sx, sy, r);
        }
        pos.x = nx; pos.y = ny; pos.r = r;
        // 0 while moving → 1 when resting (glitch only shows when still)
        F.still += ((s < 0.03 ? 1 : 0) - F.still) * (s < 0.03 ? 0.06 : 0.5);
      } else {
        pos.init = false;
        F.still = 0;
      }

      // new glitch tick → fresh sparks + chips around the cursor
      const tick = Math.floor(t / (1000 / HEAT.glitch.fps));
      if (tick !== F.tick) {
        F.tick = tick;
        sparks = []; chips = [];
        if (pos.init && F.still > 0.8) {
          const G = HEAT.glitch, R = pos.r;
          if (Math.random() < G.sparkChance) {
            const a = Math.random() * Math.PI * 2, d = R * (0.85 + Math.random() * (G.spread - 0.85));
            sparks.push([Math.floor((pos.x + Math.cos(a) * d) / F.cell), Math.floor((pos.y + Math.sin(a) * d) / F.cell),
                         sparkColors[(Math.random() * sparkColors.length) | 0]]);
          }
          if (Math.random() < G.chipChance) {
            const a = Math.random() * Math.PI * 2, d = R * (0.6 + Math.random() * 0.3);
            chips.push([Math.floor((pos.x + Math.cos(a) * d) / F.cell), Math.floor((pos.y + Math.sin(a) * d) / F.cell)]);
          }
        }
      }

      // keep the header area completely clear
      const { cell, cols, rows, heat } = F;
      for (const q of rects) {
        const c0 = Math.max(0, Math.floor(q.l / cell)), c1 = Math.min(cols - 1, Math.ceil(q.r / cell));
        const r0 = Math.max(0, Math.floor(q.t / cell)), r1 = Math.min(rows - 1, Math.ceil(q.b / cell));
        for (let j = r0; j <= r1; j++) heat.fill(0, j * cols + c0, j * cols + c1 + 1);
      }

      // cool + draw
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      g.clearRect(0, 0, W, H);
      let alive = false;
      for (let k = 0; k < heat.length; k++) {
        let h = heat[k];
        if (h <= 0) continue;
        h = h * HEAT.decay - 0.003;
        if (h < 0.12) { heat[k] = 0; continue; }
        heat[k] = h;
        alive = true;
        const band = heatColor(h + heatJitter(k) * HEAT.glitch.jitter * F.still);  // slight shimmer only when still
        if (!band) continue;
        const i = k % cols, j = (k / cols) | 0;
        g.fillStyle = band[1];
        if (band[0] === 0.12) g.fillRect(i * cell + 0.6, j * cell + 0.6, cell - 1.2, cell - 1.2); // navy mesh
        else g.fillRect(i * cell, j * cell, cell + 0.3, cell + 0.3);
      }
      // glitch extras (skipped inside the no-heat area)
      for (const [i, j] of chips) {
        if (i < 0 || j < 0 || i >= cols || j >= rows || heat[j * cols + i] < 0.12) continue;
        g.fillStyle = bg; g.fillRect(i * cell, j * cell, cell + 0.3, cell + 0.3);
      }
      for (const [i, j, c] of sparks) {
        if (i < 0 || j < 0 || i >= cols || j >= rows) continue;
        if (inRects((i + 0.5) * cell, (j + 0.5) * cell, rects)) continue;
        g.fillStyle = c; g.fillRect(i * cell, j * cell, cell + 0.3, cell + 0.3);
      }
      // click ripples
      if (ripples.length) {
        const RP = HEAT.ripple, maxR = Math.hypot(W, H) * RP.reach;
        ripples = ripples.filter((rp) => t - rp.t0 < RP.life);
        for (const rp of ripples) {
          const p = (t - rp.t0) / RP.life;
          const ease = 1 - Math.pow(1 - p, 1.5);                 // eases out as it spreads
          const R = maxR * ease, band = RP.bandStart + (RP.bandEnd - RP.bandStart) * p;
          const fade = 1 - p;
          const c0 = Math.max(0, Math.floor((rp.x - R - band) / cell)), c1 = Math.min(cols - 1, Math.ceil((rp.x + R + band) / cell));
          const r0 = Math.max(0, Math.floor((rp.y - R - band) / cell)), r1 = Math.min(rows - 1, Math.ceil((rp.y + R + band) / cell));
          for (let j = r0; j <= r1; j++) {
            const cy = (j + 0.5) * cell;
            for (let i = c0; i <= c1; i++) {
              const cx = (i + 0.5) * cell;
              const u = Math.abs(Math.hypot(cx - rp.x, cy - rp.y) - R) / band;
              if (u >= 1) continue;
              const v = (1 - u * u) * fade;                        // strongest in the middle of the band
              if (hash01(j * cols + i + rp.id * 7919) > v * RP.grain) continue;   // grainy edges
              if (inRects(cx, cy, rects)) continue;
              const band2 = heatColor(0.12 + RP.heat * v);
              if (!band2) continue;
              g.fillStyle = band2[1];
              if (band2[0] === 0.12) g.fillRect(i * cell + 0.6, j * cell + 0.6, cell - 1.2, cell - 1.2);
              else g.fillRect(i * cell, j * cell, cell + 0.3, cell + 0.3);
            }
          }
        }
      }

      F.alive = alive;
      listeners.forEach((fn) => fn());

      if (alive || target.inside || ripples.length) raf = requestAnimationFrame(frame);
      else running = false;
    };

    const start = () => {
      if (running) return;
      running = true;
      lastT = performance.now();
      raf = requestAnimationFrame(frame);
    };

    const onMove = (e) => {
      if (e.pointerType === "touch") return;               // touches are handled below
      target.x = e.clientX; target.y = e.clientY; target.inside = true; target.touch = false; start();
    };
    const onLeave = () => { target.inside = false; };
    // phones: the trail follows your thumb. While you drag-scroll, it also moves with every scroll
    // step (touch events come in bursts then), and after you lift it glides with the page briefly.
    // anchor = the last real finger position + the scroll at that moment; between finger updates
    // (and while gliding) the point moves exactly with the page: y = anchorY − (scroll − anchorScroll)
    let touching = false, glideUntil = 0, anchorY = 0, anchorScroll = 0;
    const onScroll = () => {
      if (!target.touch) return;
      if (touching || performance.now() < glideUntil) {
        target.y = anchorY - (window.scrollY - anchorScroll); target.inside = true; start();
      }
    };
    const onTouch = (e) => {
      const t = e.touches[0];
      if (!t) return;
      touching = true; anchorY = t.clientY; anchorScroll = window.scrollY;
      target.x = t.clientX; target.y = t.clientY; target.inside = true; target.touch = true; start();
    };
    const onTouchEnd = (e) => {
      if (e.touches.length) return;
      touching = false;
      glideUntil = performance.now() + HEAT.glideMs;          // keep gliding with the momentum scroll …
      setTimeout(() => { if (!touching && performance.now() >= glideUntil - 5) target.inside = false; }, HEAT.glideMs);   // … then fade
    };
    // ripple: mouse click → ripple; on touch screens only a DOUBLE-TAP ripples
    // (so grabbing the page to scroll never triggers it)
    const addRipple = (x, y) => {
      ripples.push({ x, y, t0: performance.now(), id: ++rippleId });
      if (ripples.length > HEAT.ripple.max) ripples.shift();
      start();
    };
    const onDown = (e) => {
      if (e.pointerType === "touch") return;
      if (e.button > 0) return;
      if (e.target.closest?.("[data-no-heat]")) return;
      addRipple(e.clientX, e.clientY);
    };
    let tapStart = null, lastTap = null;
    const onTapStart = (e) => {
      const t = e.touches[0];
      tapStart = e.touches.length === 1 && t ? { x: t.clientX, y: t.clientY, t: performance.now() } : null;
    };
    const onTapEnd = (e) => {
      const t = e.changedTouches[0];
      if (!tapStart || !t) return;
      const moved = Math.hypot(t.clientX - tapStart.x, t.clientY - tapStart.y);
      const quick = performance.now() - tapStart.t < 300;
      tapStart = null;
      if (moved > 12 || !quick) { lastTap = null; return; }          // that was a scroll/drag, not a tap
      const now = performance.now();
      if (lastTap && now - lastTap.t < 320 && Math.hypot(t.clientX - lastTap.x, t.clientY - lastTap.y) < 40) {
        if (!e.target.closest?.("[data-no-heat]")) addRipple(t.clientX, t.clientY);
        lastTap = null;
      } else {
        lastTap = { x: t.clientX, y: t.clientY, t: now };
      }
    };
    const onResize = () => {
      // only rebuild if the size really needs it (see "touchy" above)
      if (touchy && window.innerWidth === W && window.innerHeight <= H) return;
      if (touchy && window.innerWidth !== W) H = 0;   // rotated: start fresh
      setup(); start();
    };

    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("pointerdown", onDown, { passive: true });
    window.addEventListener("touchstart", onTouch, { passive: true });
    window.addEventListener("touchstart", onTapStart, { passive: true });
    window.addEventListener("touchend", onTapEnd, { passive: true });
    window.visualViewport?.addEventListener("resize", onResize);
    window.addEventListener("touchmove", onTouch, { passive: true });
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("touchend", onTouchEnd, { passive: true });
    window.addEventListener("touchcancel", onTouchEnd, { passive: true });
    document.documentElement.addEventListener("pointerleave", onLeave);
    window.addEventListener("blur", onLeave);
    window.addEventListener("resize", onResize);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerdown", onDown);
      window.removeEventListener("touchstart", onTouch);
      window.removeEventListener("touchstart", onTapStart);
      window.removeEventListener("touchend", onTapEnd);
      window.visualViewport?.removeEventListener("resize", onResize);
      window.removeEventListener("touchmove", onTouch);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("touchend", onTouchEnd);
      window.removeEventListener("touchcancel", onTouchEnd);
      document.documentElement.removeEventListener("pointerleave", onLeave);
      window.removeEventListener("blur", onLeave);
      window.removeEventListener("resize", onResize);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      /* BEHIND the page content (main sits above it): shows on the background and
         through text, but passes under the project cards and the toggle */
      style={{ position: "fixed", left: 0, top: 0, pointerEvents: "none", zIndex: 0, mixBlendMode: "multiply" }}
    />
  );
}

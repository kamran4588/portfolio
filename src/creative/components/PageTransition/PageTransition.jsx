import { useEffect, useRef } from "react";
import { registerTransition } from "../../lib/pageTransition";

/* =========================================================
   PAGE TRANSITION — pixel sweep between pages
   1. cover: heat-coloured pixels (same drifting heat field as the
      loader) sweep in left → right, each with a little random delay
   2. the page is swapped underneath while the screen is covered
   3. reveal: the pixels clear away left → right
   Pixels come in mixed sizes (1–4 grid squares), fade + grow in and
   shrink + fade out softly, with only a light glitch (a few colour
   flickers, a rare row slipping) — the page itself never moves.
   ========================================================= */
export const PT = {
  unit: 11,          // px — one grid square (the page grid); pixels are 1–4 of these
  sizes: [[2, 1]],   // [size in squares, how often] — all pixels the same (2 squares = 22px); e.g. [[1,.3],[2,.4],[3,.3]] mixes sizes
  cover: 620,        // ms — how long the sweep takes to cover the screen
  hold: 160,         // ms — fully covered (the page swaps here)
  reveal: 680,       // ms — how long the sweep takes to clear
  jitter: 200,       // ms — random delay per pixel (ragged, soft edge of the sweep)
  fade: 220,         // ms — each pixel fades / grows in (and shrinks / fades out)
  ghost: 0.14,       // share of pixels that fade out early (see-through texture on the way out)
  glitch: 0,         // share of pixels that flicker to a random colour each frame (0 = none)
  slipChance: 0,     // chance (0–1) that a band slips sideways now and then (0 = never)
  slipEvery: 260,    // ms
  drift: 900,        // ms — how slowly the colour waves drift across the pixels (higher = calmer)
  gap: 0,            // px between pixels (0 = solid cover, nothing shows through)
  blend: false,      // (bands mode only) true = smooth blends between colours
  colors: "random",  // "random" = every pixel its own random heat colour · "bands" = heat-map bands
  recolor: [500, 1100], // ms — in random mode each pixel switches to a new random colour this often (calm motion)
  direction: "up",   // sweep direction: "up" (bottom → top) · "down" · "right" (left → right) · "left"
  pastel: 0.15,      // lightens colours, saturation kept · 0 = full heat · 0.15 = light pastel · 0.28 = soft pastel
};
const ease = (x) => (x <= 0 ? 0 : x >= 1 ? 1 : 1 - Math.pow(1 - x, 3));

// the loader's drifting heat field as a smooth value 0–1 (neighbours share colours, waves roll across)
function heatVal(nx, ny, t) {
  return 0.5
    + 0.24 * Math.sin(nx * 5.2 + t * 1.25 + Math.sin(ny * 3.1 + t * 0.4))
    + 0.18 * Math.sin(ny * 6.3 - t * 0.9 + nx * 2.0)
    + 0.1 * Math.sin((nx + ny) * 9.0 + t * 2.0);
}
// soft colour: blend between the two heat colours either side of the value
const STOPS = [0.18, 0.38, 0.58, 0.77, 0.94];
function softColor(rgb, v) {
  if (v <= STOPS[0]) return rgb[0];
  for (let i = 1; i < STOPS.length; i++) if (v <= STOPS[i]) {
    const k = (v - STOPS[i - 1]) / (STOPS[i] - STOPS[i - 1]), a = rgb[i - 1], b = rgb[i];
    return `rgb(${a[0] + (b[0] - a[0]) * k | 0},${a[1] + (b[1] - a[1]) * k | 0},${a[2] + (b[2] - a[2]) * k | 0})`;
  }
  return rgb[4];
}
// Pastel without washing out: lift lightness in HSL but keep the full saturation
const pastelise = ([r, g, b], k) => {
  if (!k) return [r, g, b];
  r /= 255; g /= 255; b /= 255;
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn;
  let h = 0, l = (mx + mn) / 2;
  const sat = d === 0 ? 0 : d / (1 - Math.abs(2 * l - 1));
  if (d) h = mx === r ? ((g - b) / d + 6) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
  l = l + (1 - l) * k;
  const c = (1 - Math.abs(2 * l - 1)) * sat, x = c * (1 - Math.abs((h % 2) - 1)), m = l - c / 2;
  const [r1, g1, b1] = h < 1 ? [c, x, 0] : h < 2 ? [x, c, 0] : h < 3 ? [0, c, x] : h < 4 ? [0, x, c] : h < 5 ? [x, 0, c] : [c, 0, x];
  return [r1, g1, b1].map((v) => Math.round((v + m) * 255));
};
const toRgb = (hex) => { const h = hex.replace("#", ""); const n = parseInt(h.length === 3 ? h.replace(/./g, "$&$&") : h, 16); return [n >> 16, (n >> 8) & 255, n & 255]; };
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
      const rgb = colors.map(toRgb).map((c) => pastelise(c, PT.pastel));   // lighter, same saturation
      const rgbCss = rgb.map((a) => `rgb(${a[0]},${a[1]},${a[2]})`);
      const W = window.innerWidth, H = window.innerHeight, dpr = Math.min(2, window.devicePixelRatio || 1);
      cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
      cv.style.display = "block";
      const u = PT.unit, gap = PT.gap;
      const cols = Math.ceil(W / u) + 4, rows = Math.ceil(H / u) + 4;
      const seed = Math.random() * 10;
      // pack the screen with blocks of mixed sizes (no overlaps, no holes)
      const used = new Uint8Array(cols * rows), px = [];
      // 0 → 1 along the sweep: where each pixel sits in the direction of travel
      const along = (nx, ny) => ({ up: 1 - ny, down: ny, left: 1 - nx }[PT.direction] ?? nx);
      const pickSize = () => { let r = Math.random(); for (const [n, w] of PT.sizes) { if ((r -= w) <= 0) return n; } return 1; };
      const free = (x, y, n) => { for (let b = 0; b < n; b++) for (let a = 0; a < n; a++) if (x + a >= cols || y + b >= rows || used[(y + b) * cols + x + a]) return false; return true; };
      for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
        if (used[y * cols + x]) continue;
        let n = pickSize();
        while (n > 1 && !free(x, y, n)) n--;
        for (let b = 0; b < n; b++) for (let a = 0; a < n; a++) used[(y + b) * cols + x + a] = 1;
        const nx = (x + n / 2) / cols, ny = (y + n / 2) / rows;
        px.push({
          x: x * u, y: y * u, s: n * u,
          c: Math.random() < 0.75 ? heatAt(nx, ny, seed) : (Math.random() * 5) | 0,
          rc: (Math.random() * 5) | 0,                                          // random-mode colour
          next: Math.random() * PT.recolor[1],                                 // when it changes next
          early: Math.random() < PT.ghost ? 0.5 : 1,
          in: along(nx, ny) * PT.cover + Math.random() * PT.jitter,
          out: along(nx, ny) * PT.reveal + Math.random() * PT.jitter,
        });
      }
      const coverEnd = PT.cover + PT.jitter + PT.fade, outStart = coverEnd + PT.hold, total = outStart + PT.reveal + PT.jitter + PT.fade;
      let slip = null, slipT = 0, swapped = false, ready = false;
      let t0 = performance.now(), before = t0;

      const frame = (now) => {
        if (swapped && !ready && now - t0 >= outStart - 20) t0 += now - before;   // stays covered until the new page's pictures are in
        before = now;
        const e = now - t0;
        // light glitch: now and then one band slips sideways a little, briefly
        if (now - slipT > PT.slipEvery) {
          slipT = now;
          slip = Math.random() < PT.slipChance ? { y0: Math.random() * H, h: u * (2 + ((Math.random() * 4) | 0)), dx: (Math.random() < 0.5 ? -1 : 1) * u, until: now + 90 } : null;
        }
        g.setTransform(dpr, 0, 0, dpr, 0, 0);
        g.clearRect(0, 0, W, H);
        const tt = seed + e / PT.drift;
        for (const p of px) {
          // soft in: fade + grow · soft out: shrink + fade (some fade early → see-through texture)
          let k;
          if (e < outStart) k = ease((e - p.in) / PT.fade);
          else k = 1 - ease((e - outStart - p.out * p.early) / PT.fade);
          if (k <= 0.01) continue;
          // colour drifts softly with the heat field (no random jumps)
          let fill;
          if (PT.colors === "random") {
            if (e >= p.next) {                                                 // now and then: a new random colour
              let n = (Math.random() * 5) | 0; if (n === p.rc) n = (n + 1 + ((Math.random() * 4) | 0)) % 5;
              p.rc = n; p.next = e + PT.recolor[0] + Math.random() * (PT.recolor[1] - PT.recolor[0]);
            }
            fill = rgbCss[p.rc];
          } else {
            const v = heatVal(p.x / W, p.y / H, tt);
            fill = PT.blend ? softColor(rgb, v) : rgbCss[heatAt(p.x / W, p.y / H, tt)];
          }
          if (PT.glitch && Math.random() < PT.glitch) fill = rgbCss[(Math.random() * 5) | 0];
          const size = (p.s - gap) * (0.4 + 0.6 * k), o = (p.s - size) / 2;
          const dx = slip && now < slip.until && p.y >= slip.y0 && p.y < slip.y0 + slip.h ? slip.dx : 0;
          g.globalAlpha = k;
          g.fillStyle = fill;
          g.fillRect(p.x + o + dx, p.y + o, size, size);
        }
        g.globalAlpha = 1;
        if (!swapped && e >= coverEnd) { swapped = true; Promise.resolve(swap()).then(() => { ready = true; }); }            // fully covered → swap the page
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

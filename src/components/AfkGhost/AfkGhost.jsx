import { useEffect, useRef } from "react";
import { heatField } from "../HeatTrail/HeatTrail";

/* =========================================================
   AFK GHOST — when the cursor rests for a while
   1. a pixel ghost materialises next to the cursor
      (built like the heat map: navy rim → blue → warm core)
   2. a dotted pellet trail brings in 3 heat chunks
      (yellow, red, lime) — every bite heats its core + it grows
   3. it closes its eyes and naps, z's floating up
   Any move / scroll / key → it dissolves, the trail returns.
   Desktop (mouse) only. Tweak everything in AFK below.
   ========================================================= */
export const AFK = {
  phoneQuery: "(hover: none) and (pointer: coarse), (max-width: 767px)",   // where the ghost never appears
  delay: 1200,          // ms without moving before the ghost appears
  cell: 5.5,            // pixel size (same as the cursor heat trail)
  sizes: [7, 8, 9],     // ghost width in pixels (≈ the cursor heat circle): start → bite 1 → bite 2+
  chunkFrom: [70, 120], // px — how far away each chunk starts (random in this range)
  chunkTimes: [0.6, 1.9, 3.2],  // s — when each chunk sets off (from a random direction)
  travel: 1.1,          // s — how long a chunk takes to slide in
  pelletGap: 3,         // a pellet every N pixels on its path
  appearMs: 350,        // pixel dissolve in
  leaveMs: 220,         // pixel dissolve out
};

const hash = (a, b, c = 0) => {
  let h = (a * 374761393 + b * 668265263 + c * 2147483647) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
};

// pixel "Z" for the nap
const Z = ["####", "..#.", ".#..", "####"];

export default function AfkGhost() {
  const ref = useRef(null);

  useEffect(() => {
    // desktop: where the mouse rests · phone: where the thumb last lifted (after scrolling stops)
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    // no ghost on phones / tablets (touch screens without a mouse) or narrow phone-sized windows
    if (window.matchMedia(AFK.phoneQuery).matches) return;

    const cv = ref.current, g = cv.getContext("2d");
    const css = getComputedStyle(document.documentElement);
    const C = {
      navy: css.getPropertyValue("--heat-0").trim() || "#1C2541",
      blue: css.getPropertyValue("--heat-1").trim() || "#3B5BD9",
      yellow: css.getPropertyValue("--heat-2").trim() || "#F5C518",
      red: css.getPropertyValue("--heat-3").trim() || "#E0492A",
      lime: css.getPropertyValue("--heat-4").trim() || "#D8FF00",
      white: "#FFFFFF",
    };
    const CHUNK = [C.yellow, C.red, C.lime];

    let W = 0, H = 0, dpr = 1, raf = 0, idleTimer = 0;
    const mouse = { x: -1, y: -1, in: false };
    // state: "off" | "on" | "leaving"
    let touching = false, lastTouch = 0;   // phone: no ghost while a finger is on the screen
    let st = "off", t0 = 0, leaveT = 0, anchor = { x: 0, y: 0, chunks: [] };

    const size = () => {
      W = window.innerWidth; H = window.innerHeight;
      dpr = Math.min(2, window.devicePixelRatio || 1);
      cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
      cv.style.width = W + "px"; cv.style.height = H + "px";
    };

    const S = AFK.cell;
    const snap = (v) => Math.round(v / S) * S;
    const px = (color, x, y, w = 1, h = 1) => { g.fillStyle = color; g.fillRect(x, y, w * S + 0.3, h * S + 0.3); };

    // ---------- the ghost, drawn cell by cell ----------
    const drawGhost = (cx, cy, w, t, eyes, vis, look) => {
      const h = w + 1, r0 = (w - 1) / 2;
      const left = cx - Math.floor(w / 2) * S, top = cy - Math.floor(h / 2) * S;
      const foot = Math.floor(t * 5) % 2;
      const inside = (c, r) => {
        if (c < 0 || c >= w || r < 0 || r >= h) return false;
        if (r < r0) return (c - r0) ** 2 + (r - r0) ** 2 <= (r0 + 0.5) ** 2;   // dome
        if (r === h - 1) return ((c + foot * 2) % 4) < 2;                       // wavy feet
        return true;
      };
      // one solid blue body
      for (let r = 0; r < h; r++) for (let c = 0; c < w; c++) {
        if (!inside(c, r)) continue;
        if (vis < 1 && hash(c, r, 7) > vis) continue;       // pixel dissolve
        px(C.blue, left + c * S, top + r * S);
      }
      if (vis < 0.6) return { left, top, w, h };
      // eyes (white, navy pupils looking toward the incoming chunk)
      const ey = top + 2 * S;
      const ex = [left + 1 * S, left + (w - 3) * S];
      for (const x of ex) {
        if (eyes === "closed") { px(C.navy, x, ey + S, 2, 1); continue; }
        px(C.white, x, ey, 2, 2);
        px(C.navy, x + (look.x > 0 ? S : 0), ey + (look.y > 0 ? S : 0));
      }
      return { left, top, w, h };
    };

    const label = (text, x, y) => {
      g.font = `600 10px ${css.getPropertyValue("--font-label").trim() || "Geist, sans-serif"}`;
      g.textAlign = "center"; g.textBaseline = "top";
      g.fillStyle = C.navy;
      g.fillText(text.split("").join(String.fromCharCode(8202)), x, y);   // airy letter spacing
    };

    const frame = (now) => {
      raf = requestAnimationFrame(frame);
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      g.clearRect(0, 0, W, H);

      const t = (now - t0) / 1000;
      let vis = Math.min(1, (now - t0) / AFK.appearMs);
      if (st === "leaving") {
        vis = 1 - (now - leaveT) / AFK.leaveMs;
        if (vis <= 0) { stop(); return; }
      }

      const tt = Math.max(0, t);
      const lastArrive = AFK.chunkTimes[AFK.chunkTimes.length - 1] + AFK.travel;
      const eating = tt < lastArrive + 0.3;
      const bites = AFK.chunkTimes.filter((c) => tt >= c + AFK.travel).length;
      const w = AFK.sizes[Math.min(bites, AFK.sizes.length - 1)];
      const bob = Math.round(Math.sin(tt * (eating ? 4 : 1.5))) * (eating ? 0 : S);
      const cx = snap(anchor.x), cy = snap(anchor.y) + bob;

      // the chunk currently on its way (eyes follow it)
      let look = { x: 0, y: 0 };
      const flying = [];
      anchor.chunks.forEach((ch, i) => {
        const u = (tt - AFK.chunkTimes[i]) / AFK.travel;
        if (u < 0 || u >= 1) return;
        const dist = ch.d * (1 - u * u * (3 - 2 * u));            // ease in → slurped up at the end
        flying.push({ ...ch, i, dist });
        look = { x: Math.cos(ch.a), y: Math.sin(ch.a) };
      });
      const box = drawGhost(cx, cy, w, tt, eating ? "open" : "closed", vis, look);

      if (eating) {
        for (const f of flying) {
          // dotted pellet path from the chunk to the ghost
          const steps = Math.floor(f.dist / (S * AFK.pelletGap));
          for (let k = 1; k <= steps; k++) {
            const dd = k * S * AFK.pelletGap;
            if (dd < (w / 2) * S + S) continue;                       // not inside the ghost
            px(C.yellow, snap(cx + Math.cos(f.a) * dd), snap(cy + Math.sin(f.a) * dd));
          }
          if (f.dist > (w / 2) * S) {
            const x = snap(cx + Math.cos(f.a) * f.dist) - S, y = snap(cy + Math.sin(f.a) * f.dist) - S;
            const hop = hash(f.i, Math.floor(tt * 8)) < 0.12 ? -S : 0;   // a little glitch hop
            px(CHUNK[f.i], x, y + hop, 2, 2);
          }
        }
        if (vis >= 1 && bites > 0) label(`NOM ${Math.min(bites, 3)}/3`, cx, box.top + (box.h + 2) * S);
      } else {
        // nap: z's drifting up from its head
        for (let i = 0; i < 3; i++) {
          const u = ((t * 0.45) + i / 3) % 1;
          const zx = cx + (box.w / 2 + u * 3) * S, zy = box.top - (2 + u * 8) * S;
          const small = i % 2;
          Z.forEach((row, r) => [...row].forEach((ch, c) => {
            if (ch !== "#" || (small && (r === 1 || c === 3))) return;
            if (u > 0.6 && hash(c + i * 9, r, Math.floor(u * 10)) < (u - 0.6) * 2.5) return;   // dissolves near the top
            px(C.blue, snap(zx) + c * S, snap(zy) + r * S);
          }));
        }
        if (vis >= 1) label("NAP TIME", cx, box.top + (box.h + 2) * S);
      }
    };

    // only on the plain white page: never over cards, images, buttons, links, the header or the toggle
    const BLOCK = ".work-card, img, video, canvas:not([aria-hidden]), button, a, input, .header, .nav-blend, .header__nav-slot, .gravity, [data-no-afk]";
    const isOpen = (x, y) => {
      if (x < 0 || y < 0 || x > W || y > H) return false;
      const el = document.elementFromPoint(x, y);
      return !!el && !el.closest(BLOCK);
    };
    const spotFree = (x, y) => [[0, 0], [-26, -26], [26, -26], [-26, 26], [26, 26], [0, 34]].every(([dx, dy]) => isOpen(x + dx, y + dy));

    const start = () => {
      if (touching || st !== "off" || !mouse.in || document.hidden) return;
      if (!spotFree(mouse.x, mouse.y)) {
        if (!mouse.touch) return;                         // desktop: resting on a card / button → no ghost
        // a no-ghost zone (the brain flow / stages) stays ghost-free: don't move the ghost out next to it
        if (document.elementFromPoint(mouse.x, mouse.y)?.closest("[data-no-afk]")) return;
        // phone: the thumb lifted on a card → use the nearest white spot (within ~350px)
        let found = null;
        for (let d = 22; d <= 352 && !found; d += 22)
          for (const [dx, dy] of [[0, -d], [0, d], [-d, 0], [d, 0], [-d, -d], [d, -d], [-d, d], [d, d]])
            if (spotFree(mouse.x + dx, mouse.y + dy)) { found = [mouse.x + dx, mouse.y + dy]; break; }
        if (!found) return;
        mouse.x = found[0]; mouse.y = found[1];
      }
      // the ghost takes the heat circle's place, exactly at the cursor
      const hb = document.querySelector(".header")?.getBoundingClientRect().bottom || 0;
      const ax = mouse.x, ay = mouse.y;
      // 3 chunks from random directions (spread apart, kept on screen and below the header)
      const base = Math.random() * Math.PI * 2;
      const chunks = [0, 1, 2].map((i) => {
        let a = base + i * (Math.PI * 2 / 3) + (Math.random() - 0.5) * 1.1;
        let d = AFK.chunkFrom[0] + Math.random() * (AFK.chunkFrom[1] - AFK.chunkFrom[0]);
        for (let k = 0; k < 12; k++) {
          const x = ax + Math.cos(a) * d, y = ay + Math.sin(a) * d;
          if (x > 12 && x < W - 12 && y > hb + 12 && y < H - 12 && isOpen(x, y)) break;   // starts on the white page
          a += 0.5; d = Math.max(40, d * 0.9);
        }
        return { a, d };
      });
      anchor = { x: ax, y: ay, chunks };
      heatField.heat?.fill(0);           // the heat circle vanishes the moment the ghost appears
      st = "on"; t0 = performance.now();
      heatField.afk = true;
      cancelAnimationFrame(raf); raf = requestAnimationFrame(frame);
    };
    const stop = () => {
      st = "off"; heatField.afk = false;
      cancelAnimationFrame(raf);
      g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, cv.width, cv.height);
    };
    const wake = () => {
      clearTimeout(idleTimer);
      if (touching) return;
      if (st === "on") { st = "leaving"; leaveT = performance.now(); heatField.afk = false; }
      idleTimer = setTimeout(start, AFK.delay);
    };
    const onMove = (e) => {
      if (e.pointerType !== "mouse") return;                       // touches are handled below
      if (performance.now() - lastTouch < 1500) return;            // ignore mouse events a touch screen fakes
      mouse.x = e.clientX; mouse.y = e.clientY; mouse.in = true; mouse.touch = false;
      wake();
    };
    const onLeave = () => { mouse.in = false; clearTimeout(idleTimer); if (st === "on") { st = "leaving"; leaveT = performance.now(); heatField.afk = false; } };
    const onHidden = () => { if (document.hidden) onLeave(); };
    // phone: remember where the thumb is; when it lifts, the ghost waits there (scrolling re-arms the wait)
    const onTouch = (e) => {
      const t = e.touches && e.touches[0];
      if (t) { mouse.x = t.clientX; mouse.y = t.clientY; }
      touching = true; lastTouch = performance.now();
      clearTimeout(idleTimer);
      if (st === "on") { st = "leaving"; leaveT = performance.now(); heatField.afk = false; }
    };
    const onTouchEnd = (e) => {
      if (e.touches && e.touches.length) return;
      touching = false; lastTouch = performance.now(); mouse.in = true; mouse.touch = true;
      clearTimeout(idleTimer); idleTimer = setTimeout(start, AFK.delay);
    };

    size();
    window.addEventListener("resize", size);
    window.addEventListener("pointermove", onMove, { passive: true });
    ["pointerdown", "wheel", "keydown", "scroll"].forEach((n) => window.addEventListener(n, wake, { passive: true }));
    document.documentElement.addEventListener("pointerleave", onLeave);
    document.addEventListener("visibilitychange", onHidden);
    window.addEventListener("touchstart", onTouch, { passive: true });
    window.addEventListener("touchmove", onTouch, { passive: true });
    window.addEventListener("touchend", onTouchEnd, { passive: true });
    window.addEventListener("touchcancel", onTouchEnd, { passive: true });
    return () => {
      window.removeEventListener("touchstart", onTouch);
      window.removeEventListener("touchmove", onTouch);
      window.removeEventListener("touchend", onTouchEnd);
      window.removeEventListener("touchcancel", onTouchEnd);
      stop(); clearTimeout(idleTimer);
      window.removeEventListener("resize", size);
      window.removeEventListener("pointermove", onMove);
      ["pointerdown", "wheel", "keydown", "scroll"].forEach((n) => window.removeEventListener(n, wake));
      document.documentElement.removeEventListener("pointerleave", onLeave);
      document.removeEventListener("visibilitychange", onHidden);
    };
  }, []);

  return (
    <canvas
      ref={ref}
      aria-hidden="true"
      data-afk-ghost=""
      /* behind the page content (like the heat trail): it never covers the project cards */
      style={{ position: "fixed", left: 0, top: 0, pointerEvents: "none", zIndex: 0 }}
    />
  );
}

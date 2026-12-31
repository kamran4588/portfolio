import { useEffect, useLayoutEffect, useRef, useState } from "react";
import "./PlayTabs.css";

/* =========================================================
   PLAYGROUND TABS — with "venom"
   The selected tab is a dark pixel pill. Hover another tab and
   the pill grows wobbly tendrils made of heat-map pixels (navy at
   the pill → blue → yellow → red → lime at the tip) that reach for
   it and follow the pointer inside it; move away and they pull back.
   Click and the pill stretches over: leading edge first, then
   the tail catches up.
   ========================================================= */
export const VENOM = {
  strands: 5,         // how many tendrils (fingers)
  cell: 3,            // pixel size (px at 1892 — scales with the screen). Small = crisp, readable tendrils
  width: 2,           // tendril thickness at the root (in pixels/cells)
  tip: 1,             // thickness at the tip (cells)
  sparkle: 0.06,      // chance a pixel near the tip blinks off (flicker)
  sparks: 2,          // loose hot pixels around each reaching tip
  reach: 0.09,        // how fast they reach out (0–1, higher = snappier)
  retract: 0.2,       // how fast they pull back
  wobble: 0.1,        // how much they wiggle (× length)
  spring: 0.14,       // tip springiness
  damping: 0.7,
  spread: 5,          // how far apart the finger tips grab (px at 1892)
  bow: 0.07,          // how much the fingers bow apart in the middle (× length)
  radius: 80,
  claw: 16,           // free reach: how wide the open hand spreads around the pointer (px at 1892)
  wave: 5,            // free reach: how much the fingers wave / grasp (px)
  splay: 0.16,        // free reach: how much the fingers bow apart (× length)
  glide: 0.18,        // how smoothly the hand's roots slide around the pill (0–1, lower = smoother)         // the hand wakes up when the pointer is this close (px at 1892) — no need to be on the tab
  grip: 0.12,         // how far the fingers arc over/under to wrap the tab (× length)
  infect: 0.75,       // how far the venom spreads over the tab it grabs (× tab size)
  infectIn: 0.05,     // how fast it spreads
  infectOut: 0.1,     // how fast it clears
  pullMs: 640,        // on click: tendrils stay latched on while the pill slides over
};
// heat ramp along a tendril: navy at the pill → blue → yellow → red → lime at the tip
const HEAT = ["--heat-0", "--heat-1", "--heat-2", "--heat-3", "--heat-4"];
const FALLBACK = ["#1C2541", "#3B5BD9", "#F5C518", "#E0492A", "#D8FF00"];
const hash = (a, b, c) => { let h = (a * 374761393 + b * 668265263 + c * 2147483647) | 0; h = (h ^ (h >>> 13)) * 1274126177; return ((h ^ (h >>> 16)) >>> 0) / 4294967295; };
const M = 130;         // the canvas spills this far around the tab bar (px) — room for the reach radius

export default function PlayTabs({ tabs, active, onChange }) {
  const barRef = useRef(null), listRef = useRef(null), pillRef = useRef(null), canRef = useRef(null);
  const tabRefs = useRef([]);
  const prevIdx = useRef(null);
  const fontsDone = useRef(false);
  const hover = useRef({ idx: -1, x: 0, y: 0, in: false });
  const kick = useRef(() => {});
  const pull = useRef(null);                          // click: { idx, t0, y } — the hand drags the pill over
  const activeIdx = Math.max(0, tabs.findIndex((t) => t.id === active));
  const [ready, setReady] = useState(false);
  const activeIdxRef = useRef(activeIdx);              // the venom loop reads the live active tab
  activeIdxRef.current = activeIdx;

  // the dark pill: stretches between tabs (leading edge first)
  useLayoutEffect(() => {
    const pill = pillRef.current, list = listRef.current;
    const place = (animate) => {
      const el = tabRefs.current[activeIdx];
      if (!el || !list) return;
      const left = el.offsetLeft, right = list.clientWidth - (el.offsetLeft + el.offsetWidth);
      if (!animate) pill.style.transition = "none";
      else {
        const toRight = activeIdx > (prevIdx.current ?? activeIdx);
        pill.style.transition = toRight
          ? "right .5s var(--ease-snap), left .5s var(--ease-snap) .16s"     // slower: the hand drags it over
          : "left .5s var(--ease-snap), right .5s var(--ease-snap) .16s";
      }
      pill.style.left = left + "px"; pill.style.right = right + "px";
      if (!animate) { void pill.offsetWidth; pill.style.transition = ""; }
    };
    place(prevIdx.current !== null && prevIdx.current !== activeIdx);
    prevIdx.current = activeIdx;
    setReady(true);
    const onResize = () => place(false);
    window.addEventListener("resize", onResize);
    if (!fontsDone.current) {                                // once only — re-running it would cancel the stretch
      document.fonts?.ready.then(() => { fontsDone.current = true; place(false); });
    }
    return () => window.removeEventListener("resize", onResize);
  }, [activeIdx, tabs]);

  // venom
  useEffect(() => {
    const can = canRef.current, bar = barRef.current, pill = pillRef.current;
    if (!can || !bar) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce) return;
    const g = can.getContext("2d");
    const css = getComputedStyle(document.documentElement);
    const COLS = HEAT.map((v, i) => css.getPropertyValue(v).trim() || FALLBACK[i]);
    const N = VENOM.strands;
    const S = Array.from({ length: N }, (_, i) => ({
      r: 0, x: 0, y: 0, vx: 0, vy: 0, on: false,
      lag: 0.75 + Math.random() * 0.5, ph: Math.random() * 6.28, sp: 0.8 + Math.random() * 0.6,
      off: (i - (N - 1) / 2), wob: 0.7 + Math.random() * 0.6,
    }));
    let raf = 0, W = 0, H = 0, dpr = 1, t = 0;
    const inf = new Float32Array(16), ox = new Float32Array(16), oy = new Float32Array(16);   // venom on each tab

    const size = () => {
      dpr = Math.min(2, window.devicePixelRatio || 1);
      W = bar.offsetWidth + M * 2; H = bar.offsetHeight + M * 2;
      can.width = W * dpr; can.height = H * dpr;
      can.style.width = W + "px"; can.style.height = H + "px";
    };
    size();

    const frame = () => {
      raf = 0; t += 1 / 60;
      const h = hover.current;
      const scale = Math.min(1.25, Math.max(0.55, window.innerWidth / 1892 * 1.35));
      // pill box (in canvas space)
      const pl = pill.offsetLeft + listRef.current.offsetLeft + M, pt = pill.offsetTop + listRef.current.offsetTop + M;
      const pw = pill.offsetWidth, ph = pill.offsetHeight;
      // what the hand goes for:
      //  · pull  — just clicked: fingers stay latched on the new tab while the pill slides over
      //  · grab  — the pointer is on / near (within the radius) another tab: wrap that tab from the sides
      //  · free  — the pointer is near the pill but not near another tab: reach for the pointer
      const now = performance.now();
      let P = pull.current;
      if (P && now - P.t0 > VENOM.pullMs) { pull.current = P = null; }
      const lx = listRef.current.offsetLeft + M, ly = listRef.current.offsetTop + M;
      const rect = (el) => ({ l: el.offsetLeft + lx, t: el.offsetTop + ly, w: el.offsetWidth, h: el.offsetHeight });
      const R = VENOM.radius * scale;
      const hx = h.x + M, hy = h.y + M;
      const near = (b) => Math.hypot(Math.max(b.l - hx, 0, hx - (b.l + b.w)), Math.max(b.t - hy, 0, hy - (b.t + b.h)));
      let tgt = -1, mode = "";
      if (P) { tgt = P.idx; mode = "pull"; }
      else if (h.in) {
        let best = 1e9;
        tabRefs.current.forEach((el, i) => {
          if (!el || i === activeIdxRef.current) return;
          const d = near(rect(el));
          if (d <= R && d < best) { best = d; tgt = i; }
        });
        // nearer the selected pill than any other tab → the hand reaches for the pointer instead
        const dp = near({ l: pl, t: pt, w: pw, h: ph });
        if (tgt >= 0 && dp < best) tgt = -1;
        if (tgt >= 0) mode = "grab";
        else if (dp > 0 && dp <= R) mode = "free";
      }
      const reaching = !!mode;
      let E = null, dir = 1, tx = hx, ty = hy;
      if (tgt >= 0) {
        E = rect(tabRefs.current[tgt]);
        tx = Math.min(E.l + E.w - 6, Math.max(E.l + 6, hx));
        ty = Math.min(E.t + E.h - 6, Math.max(E.t + 6, hy));
        if (P) { tx = E.l + E.w / 2; ty = E.t + E.h / 2; }
        dir = E.l + E.w / 2 > pl + pw / 2 ? 1 : -1;
      } else if (mode === "free") dir = hx > pl + pw / 2 ? 1 : -1;
      // free reach: the hand grows out of the pill's edge nearest the pointer (top, bottom or a side)
      let FA = null;
      if (mode === "free") {
        const ox = hx < pl ? pl - hx : hx > pl + pw ? hx - (pl + pw) : 0;
        const oy = hy < pt ? pt - hy : hy > pt + ph ? hy - (pt + ph) : 0;
        if (oy >= ox) {                                    // above / below
          const top = hy < pt + ph / 2;
          FA = { ax: Math.min(pl + pw - 10, Math.max(pl + 10, hx)), ay: top ? pt + 3 : pt + ph - 3, tx: 1, ty: 0, lo: pl + 6, hi: pl + pw - 6, axis: "x" };
        } else {                                           // left / right
          const right = hx > pl + pw / 2;
          FA = { ax: right ? pl + pw - 3 : pl + 3, ay: Math.min(pt + ph - 6, Math.max(pt + 6, hy)), tx: 0, ty: 1, lo: pt + 5, hi: pt + ph - 5, axis: "y" };
        }
      }
      // labels stay readable: no venom pixels over any tab's text
      const labels = tabRefs.current.map((el) => {
        const lb = el && el.firstChild; if (!lb) return null;
        return { l: el.offsetLeft + lb.offsetLeft + lx - 4, t: el.offsetTop + lb.offsetTop + ly - 3, r: el.offsetLeft + lb.offsetLeft + lb.offsetWidth + lx + 4, b: el.offsetTop + lb.offsetTop + lb.offsetHeight + ly + 3 };
      }).filter(Boolean);
      const onLabel = (x, y) => labels.some((L) => x > L.l && x < L.r && y > L.t && y < L.b);
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      g.clearRect(0, 0, W, H);
      let alive = reaching;
      const cs = Math.max(3, Math.round(VENOM.cell * Math.min(1.3, Math.max(0.75, window.innerWidth / 1892))));   // pixel size (whole px: no seams)
      const cells = new Map();                                            // "cx,cy" → heat 0…1 (pixel art: one colour per cell)
      const bucket = Math.floor(t * 14);                                  // flicker ~14 times a second
      const stamp = (x, y, rad, heat) => {
        const x0 = Math.floor((x - rad) / cs), x1 = Math.floor((x + rad) / cs);
        const y0 = Math.floor((y - rad) / cs), y1 = Math.floor((y + rad) / cs);
        for (let cx = x0; cx <= x1; cx++) for (let cy = y0; cy <= y1; cy++) {
          const dx = (cx + 0.5) * cs - x, dy = (cy + 0.5) * cs - y;
          const mx = (cx + 0.5) * cs, my = (cy + 0.5) * cs;
          if (mx > pl + 2 && mx < pl + pw - 2 && my > pt && my < pt + ph) continue;   // inside the pill: absorbed
          if (onLabel(mx, my)) continue;                                            // keep the text clear
          if (dx * dx + dy * dy > (rad + cs * 0.3) * (rad + cs * 0.3)) continue;
          const k = cx + "," + cy, old = cells.get(k);
          if (old === undefined || heat < old) cells.set(k, heat);       // the cooler (rootward) colour wins
        }
      };
      S.forEach((s, i) => {
        if (reaching) s.dir = dir;
        const d = s.dir || 1;
        // root: on the pill's facing edge (grab / pull) or spread along the edge nearest the pointer (free).
        // Roots glide there smoothly — no jumping from one side to the other.
        let rxG, ryG;
        if (FA) {
          const sp = 7 * scale * s.off;
          rxG = FA.axis === "x" ? Math.min(FA.hi, Math.max(FA.lo, FA.ax + sp)) : FA.ax;
          ryG = FA.axis === "y" ? Math.min(FA.hi, Math.max(FA.lo, FA.ay + sp * 0.6)) : FA.ay;
        } else {
          rxG = d > 0 ? pl + pw - 5 : pl + 5;
          ryG = pt + ph * (0.22 + 0.56 * (i / (N - 1)));
        }
        if (!s.on || s.rx === undefined) { s.rx = rxG; s.ry = ryG; }
        else if (reaching) { s.rx += (rxG - s.rx) * VENOM.glide; s.ry += (ryG - s.ry) * VENOM.glide; }
        const bx = s.rx, by = s.ry;
        const goalR = reaching ? 1 : 0;
        s.r += (goalR - s.r) * (P ? 0.35 : reaching ? VENOM.reach * s.lag : VENOM.retract * s.lag);
        // fully pulled back: snap home (no leftover stubs)
        if (!reaching && (s.r < 0.004 || (s.r < 0.06 && Math.hypot(s.x - bx, s.y - by) < 8))) {
          s.r = 0; s.x = bx; s.y = by; s.vx = s.vy = 0; s.on = false; return;
        }
        alive = true;
        const e = 1 - Math.pow(1 - s.r, 2);
        // finger goals: wrap the tab — two over the top edge, two under the bottom, one at the near side
        // (free reach: a little claw around the pointer)
        let gx, gy;
        if (!reaching) { gx = s.lastTx ?? bx; gy = s.lastTy ?? by; }
        else if (E) {
          const o = s.off, near0 = d > 0 ? E.l : E.l + E.w, span = E.w * d;
          const jig = Math.sin(t * 4 + s.ph) * 1.5;
          if (o === 0) { gx = near0 + 5 * d; gy = Math.min(E.t + E.h - 5, Math.max(E.t + 5, ty)) + jig; }
          else {
            const along = Math.abs(o) === 1 ? 0.3 : 0.72;                 // how far across the tab each finger grips
            gx = near0 + span * along + jig;
            gy = o < 0 ? E.t + 2 : E.t + E.h - 2;                          // on the top / bottom edge
          }
          if (P) { gx = tx + s.off * 2 * scale; gy = ty + s.off * VENOM.spread * scale; }
        } else {
          // free reach: an open hand fanned around the pointer, fingers waving / grasping at it
          const ux0 = hx - bx, uy0 = hy - by, ul = Math.hypot(ux0, uy0) || 1;
          const ux = ux0 / ul, uy = uy0 / ul, vx = -uy, vy = ux;
          // random grasping: every finger picks a new random twitch every 0.1–0.5s and eases into it
          if (!(now < s.jn)) {
            const wv2 = VENOM.wave * scale;
            s.jtx = (Math.random() * 2 - 1) * wv2 * 2.2;       // sideways
            s.jty = (Math.random() * 2 - 1) * wv2 * 2.6;       // in / out (lunge or pull back)
            s.jto = 0.45 + Math.random() * 0.9;                // how open this finger is
            s.jn = now + 100 + Math.random() * 400;
          }
          s.jx = (s.jx || 0) + ((s.jtx || 0) - (s.jx || 0)) * 0.16;
          s.jy = (s.jy || 0) + ((s.jty || 0) - (s.jy || 0)) * 0.16;
          s.jo = (s.jo ?? 1) + ((s.jto ?? 1) - (s.jo ?? 1)) * 0.12;
          const side = s.off * VENOM.claw * scale * s.jo + s.jx;
          const fwd = -(8 + Math.abs(s.off) * 4) * scale + s.jy;     // reaching for it, just short; outer fingers sit back
          gx = hx + vx * side + ux * fwd; gy = hy + vy * side + uy * fwd;
        }
        if (reaching) { s.lastTx = gx; s.lastTy = gy; }
        const goalX = bx + (gx - bx) * e, goalY = by + (gy - by) * e;
        if (!s.on) { s.x = bx; s.y = by; s.on = true; }
        s.vx = (s.vx + (goalX - s.x) * VENOM.spring) * VENOM.damping;
        s.vy = (s.vy + (goalY - s.y) * VENOM.spring) * VENOM.damping;
        s.x += s.vx; s.y += s.vy;
        const dx = s.x - bx, dy = s.y - by, len = Math.hypot(dx, dy);
        if (len < 1.5) return;
        const nx = -dy / len, ny = dx / len;
        const wv = VENOM.wobble * len * s.wob;
        // each finger bows out to its own side, so they read as separate strands (a hand, not a blob)
        const bw = s.off * len * (FA ? VENOM.splay : E && !P ? VENOM.grip : VENOM.bow) * (FA ? 1 : d);   // wrapping fingers arc wider; a free hand splays
        const w1 = Math.sin(t * 3.1 * s.sp + s.ph) * wv + bw, w2 = Math.sin(t * 2.4 * s.sp + s.ph * 1.7) * wv * 0.8 + bw * 0.8;
        const c1x = bx + dx * 0.3 + nx * w1, c1y = by + dy * 0.3 + ny * w1;
        const c2x = bx + dx * 0.7 + nx * w2, c2y = by + dy * 0.7 + ny * w2;
        // tendril as pixels: walk the curve, stamp cells, thick at the root → thin at the tip
        const STEPS = Math.max(6, Math.ceil(len / (cs * 0.5)));
        for (let j = 0; j <= STEPS; j++) {
          const u = j / STEPS, iu = 1 - u;
          const x = iu * iu * iu * bx + 3 * iu * iu * u * c1x + 3 * iu * u * u * c2x + u * u * u * s.x;
          const y = iu * iu * iu * by + 3 * iu * iu * u * c1y + 3 * iu * u * u * c2y + u * u * u * s.y;
          const rad = (VENOM.width + (VENOM.tip - VENOM.width) * u) * cs * 0.5;
          stamp(x, y, rad, u * Math.min(1, e * 1.15));              // heat grows towards the tip (and as it reaches)
        }
        // a few loose hot pixels around a reaching tip
        if (reaching && e > 0.5 && s.off === 0) for (let q = 0; q < VENOM.sparks; q++) {
          const a = hash(i, q, bucket) * 6.28, d = cs * (1 + hash(q, i, bucket) * 2.2);
          stamp(s.x + Math.cos(a) * d, s.y + Math.sin(a) * d, cs * 0.2, 0.85 + hash(bucket, i, q) * 0.15);
        }
      });

      // venom spreading over the grabbed tab: hot pixels creeping out from where the hand holds it
      let reachE = 0;
      S.forEach((s) => { reachE = Math.max(reachE, s.r); });
      const slow = Math.floor(t * 7);
      tabRefs.current.forEach((el, i) => {
        if (!el) return;
        const on = i === tgt && mode === "grab" && reachE > 0.6;
        if (on) { ox[i] = tx; oy[i] = ty; }
        inf[i] += ((on ? 1 : 0) - inf[i]) * (on ? VENOM.infectIn : VENOM.infectOut * (P ? 2 : 1));
        if (inf[i] < 0.01) { inf[i] = 0; el.classList.remove("is-venom"); return; }
        alive = true;
        el.classList.toggle("is-venom", inf[i] > 0.25);
        const ex = el.offsetLeft + listRef.current.offsetLeft + M, ey = el.offsetTop + listRef.current.offsetTop + M;
        const ew = el.offsetWidth, eh = el.offsetHeight;
        const R = Math.max(ew, eh) * VENOM.infect * inf[i];
        for (let cx = Math.ceil(ex / cs); cx < Math.floor((ex + ew) / cs); cx++) {
          for (let cy = Math.ceil(ey / cs); cy < Math.floor((ey + eh) / cs); cy++) {
            const d = Math.hypot((cx + 0.5) * cs - ox[i], (cy + 0.5) * cs - oy[i]);
            const edge = R * (0.6 + 0.4 * hash(cx, cy, 7));
            if (d > edge || hash(cx, cy, slow) < 0.42) continue;           // patchy, crawling
            if (onLabel((cx + 0.5) * cs, (cy + 0.5) * cs)) continue;      // the text stays clear
            const k = cx + "," + cy;
            if (!cells.has(k)) cells.set(k, 0.5 + 0.5 * (1 - d / edge));  // yellow at the edge → red → lime at the grip
          }
        }
      });

      // paint the pixels (heat colours, no blending between them — like the heat map)
      cells.forEach((heat, k) => {
        const [cx, cy] = k.split(",").map(Number);
        const n = hash(cx, cy, bucket);
        if (heat > 0.55 && n < VENOM.sparkle * (heat * 2)) return;       // tips flicker a little
        const hv = Math.max(0, Math.min(0.999, heat + (n - 0.5) * 0.08)); // slight dither at colour borders
        g.fillStyle = COLS[Math.floor(hv * COLS.length)];
        g.fillRect(cx * cs, cy * cs, cs, cs);
      });
      if (alive) raf = requestAnimationFrame(frame);
    };
    kick.current = () => { if (!raf) raf = requestAnimationFrame(frame); };
    const ro = new ResizeObserver(size);
    ro.observe(bar);
    return () => { cancelAnimationFrame(raf); ro.disconnect(); kick.current = () => {}; };
  }, []);

  // follow the mouse anywhere near the bar (the hand wakes up within VENOM.radius, not only on a tab)
  useEffect(() => {
    const move = (e) => {
      if (e.pointerType && e.pointerType !== "mouse") return;      // touch is handled by the touch listeners below
      const bar = barRef.current; if (!bar) return;
      const r = bar.getBoundingClientRect();
      const x = e.clientX - r.left, y = e.clientY - r.top;
      const pad = M;                                                // only bother when it's near the bar
      const inside = x > -pad && y > -pad && x < r.width + pad && y < r.height + pad;
      const was = hover.current.in;
      hover.current = { idx: -1, x, y, in: inside };
      if (inside || was) kick.current();
    };
    const leave = () => { hover.current = { ...hover.current, in: false }; kick.current(); };
    // the page scrolls under a still cursor → re-check, so the hand lets go (and stops working) once the tabs move away
    let lastPt = null;
    const remember = (e) => { lastPt = { clientX: e.clientX, clientY: e.clientY }; };
    const onScroll = () => { if (lastPt && hover.current.in) move({ pointerType: "mouse", ...lastPt }); };
    window.addEventListener("pointermove", remember, { passive: true });
    window.addEventListener("scroll", onScroll, { passive: true });
    // phones: the thumb acts as the cursor — touching / sliding near the tabs wakes the hand,
    // lifting it lets the hand pull back a moment later
    let liftT = 0;
    const touch = (e) => {
      const t = e.touches[0]; if (!t) return;
      clearTimeout(liftT);
      move({ pointerType: "mouse", clientX: t.clientX, clientY: t.clientY });
    };
    const lift = () => { clearTimeout(liftT); liftT = setTimeout(leave, 350); };
    window.addEventListener("pointermove", move, { passive: true });
    window.addEventListener("touchstart", touch, { passive: true });
    window.addEventListener("touchmove", touch, { passive: true });
    window.addEventListener("touchend", lift, { passive: true });
    window.addEventListener("touchcancel", lift, { passive: true });
    document.documentElement.addEventListener("pointerleave", leave);
    const offScroll = () => { window.removeEventListener("pointermove", remember); window.removeEventListener("scroll", onScroll); };
    return () => {
      offScroll();
      clearTimeout(liftT);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("touchstart", touch);
      window.removeEventListener("touchmove", touch);
      window.removeEventListener("touchend", lift);
      window.removeEventListener("touchcancel", lift);
      document.documentElement.removeEventListener("pointerleave", leave);
    };
  }, []);

  const onKey = (e) => {
    // arrows move between the real tabs (a link tab is skipped — it's reached with Tab instead)
    const real = tabs.map((t, i) => (t.href ? -1 : i)).filter((i) => i >= 0);
    const at = real.indexOf(activeIdx), n = real.length;
    let to = -1;
    if (e.key === "ArrowRight") to = real[(at + 1) % n];
    if (e.key === "ArrowLeft") to = real[(at - 1 + n) % n];
    if (e.key === "Home") to = real[0];
    if (e.key === "End") to = real[n - 1];
    if (to === undefined || to < 0) return;
    e.preventDefault();
    pull.current = { idx: to, t0: performance.now(), y: null };
    kick.current();
    onChange(tabs[to].id);
    tabRefs.current[to]?.focus();
  };

  return (
    <div className="ptabs" ref={barRef} data-no-heat data-no-afk>
      <div className="ptabs__list" ref={listRef} role="tablist" aria-label="Playground" onKeyDown={onKey}>
        <span className={`ptabs__pill ${ready ? "is-ready" : ""}`} ref={pillRef} aria-hidden="true" />
        {tabs.map((t, i) => t.href ? (
          // a link tab (e.g. CODED UI): opens its site in a new tab; the hand can still grab it
          <a
            key={t.id}
            ref={(el) => (tabRefs.current[i] = el)}
            href={t.href}
            target="_blank"
            rel="noopener noreferrer"
            data-i={i}
            className="ptabs__tab is-link"
            aria-label={`${t.label} (opens in a new tab)`}
          >
            <span className="ptabs__label">{t.label}<span className="ptabs__ext" aria-hidden="true"> ↗</span></span>
          </a>
        ) : (
          <button
            key={t.id}
            ref={(el) => (tabRefs.current[i] = el)}
            type="button"
            role="tab"
            data-i={i}
            id={`ptab-${t.id}`}
            aria-selected={i === activeIdx}
            aria-controls="ptab-panel"
            tabIndex={i === activeIdx ? 0 : -1}
            className={`ptabs__tab ${i === activeIdx ? "is-active" : ""}`}
            onClick={() => {
              if (i !== activeIdx) pull.current = { idx: i, t0: performance.now(), y: null };
              kick.current(); onChange(t.id);
            }}
          >
            <span className="ptabs__label">{t.label}</span>
          </button>
        ))}
      </div>
      <canvas className="ptabs__venom" ref={canRef} aria-hidden="true" style={{ left: -M, top: -M }} />
    </div>
  );
}

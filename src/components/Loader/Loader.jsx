import { useEffect, useRef } from "react";
import "./Loader.css";

/* =========================================================
   PIXEL HEAT LOADER
   Counts 0 → 100 in coloured chips on a hidden grid, coloured
   by a drifting heat field. Calls onComplete() when finished.
   ========================================================= */

// timings halved (2× faster loader) — it still never shows 100 until the page has really loaded
const CONFIG = {
  minDuration:   1600, // ms — the count never finishes faster than this (was 3200)
  holdAt100:     220,  // ms — pause on the big 100 before exit (was 450)
  exitSpread:    260,  // ms — exit wave travel time, left → right (was 420)
  exitTail:      300,  // ms — after the wave, before the fade (was 520)
  fadeOut:       240,  // ms — loader fade-out (was 450)
  tickMin:       14,   // ms — fastest gap between chunks (was 28)
  tickMax:       45,   // ms — slowest gap between chunks (was 90)
  pause:         60,   // ms — the odd little hesitation in the count (was 120)
  giveUpMs:      10000, // ms — open anyway if the page is still loading after this
  capBeforeLoad: 92,   // count waits here until the page has really loaded
  recolorEvery:  130,  // ms — heat-wave re-colour rhythm
};

/* smooth, drifting field: neighbours share colours, waves roll across */
function heatAt(nx, ny, t, progress) {
  let v =
    0.5 +
    0.24 * Math.sin(nx * 5.2 + t * 1.25 + Math.sin(ny * 3.1 + t * 0.4)) +
    0.18 * Math.sin(ny * 6.3 - t * 0.9 + nx * 2.0) +
    0.1  * Math.sin((nx + ny) * 9.0 + t * 2.0);
  v = v * 0.8 + progress * 0.3 - 0.08; // whole field warms as the count rises
  if (v < 0.26) return 0;
  if (v < 0.48) return 1;
  if (v < 0.7)  return 2;
  if (v < 0.88) return 3;
  return 4;
}

function easeInOut(x) {
  x = Math.min(1, Math.max(0, x));
  return x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2;
}

export default function Loader({ onComplete }) {
  const rootRef = useRef(null);
  const srRef = useRef(null);
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;

  useEffect(() => {
    const loader = rootRef.current;
    const srText = srRef.current;
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    // ---- cleanup bookkeeping (StrictMode-safe) ----
    let cancelled = false;
    const timers = [];
    let rafId = 0;
    const later = (fn, ms) => timers.push(setTimeout(fn, ms));

    // "loaded" = the page's files are in (load event) and the fonts are ready.
    // If something stalls, it opens anyway after `giveUpMs` so nobody is stuck on the loader.
    let docLoaded = document.readyState === "complete", fontsReady = !document.fonts, pageLoaded = false;
    const check = () => { pageLoaded = docLoaded && fontsReady; };
    const onLoad = () => { docLoaded = true; check(); };
    window.addEventListener("load", onLoad);
    document.fonts?.ready.then(() => { fontsReady = true; check(); });
    check();
    later(() => { pageLoaded = true; }, CONFIG.giveUpMs);

    document.body.style.overflow = "hidden";
    if ("scrollRestoration" in history) history.scrollRestoration = "manual";
    window.scrollTo(0, 0);

    /* ---------- layout grid ---------- */
    let W, H, cols, rows, colW, rowH, cell, xlTop, occupied;

    function setupGrid() {
      W = window.innerWidth;
      H = window.innerHeight;
      cols = W >= 1024 ? 12 : W >= 640 ? 8 : 5;
      colW = W / cols;

      // read the background grid size so chips snap onto its lines
      cell = parseFloat(getComputedStyle(loader).getPropertyValue("--grid-cell")) || 11;
      // row height = a whole number of grid squares (≈ 18–30px)
      rowH = Math.max(1, Math.round(Math.max(18, Math.min(30, colW * 0.25)) / cell)) * cell;
      rows = Math.floor(H / rowH);

      const s = loader.style;
      s.setProperty("--col-w", colW + "px");
      s.setProperty("--row-h", rowH + "px");
      // chip heights are whole grid squares so their edges sit on grid lines
      const snap = (v) => Math.max(1, Math.round(v / cell)) * cell;
      const hS = snap(rowH * 0.62), hM = rowH, hL = snap(rowH * 2.1);
      s.setProperty("--h-s", hS + "px");
      s.setProperty("--fs-s", Math.max(8, hS * 0.62) + "px");
      s.setProperty("--h-m", hM + "px");
      s.setProperty("--fs-m", hM * 0.72 + "px");
      s.setProperty("--h-l", hL + "px");
      s.setProperty("--fs-l", hL * 0.78 + "px");

      const hXL = snap(Math.min(colW * 1.55, H * 0.26) * 0.92);
      const xlFont = hXL / 0.92;
      s.setProperty("--fs-xl", xlFont + "px");
      s.setProperty("--h-xl", hXL + "px");
      // place the 100 so its top & bottom also land on grid lines
      xlTop = Math.floor(H / cell) * cell - hXL;

      occupied = Array.from({ length: rows }, () => new Array(cols).fill(false));

      // reserve bottom-right block for the 100
      const xlRows = Math.ceil((xlFont * 0.92) / rowH) + 1;
      const xlCols = Math.min(cols - 1, Math.ceil((xlFont * 2.0) / colW));
      for (let r = rows - xlRows; r < rows; r++)
        for (let c = cols - xlCols; c < cols; c++)
          if (r >= 0) occupied[r][c] = true;
    }

    function findSlot(span) {
      for (let tries = 0; tries < 80; tries++) {
        const c = Math.floor(Math.random() * cols);
        const r = Math.floor(Math.random() * (rows - span));
        let free = true;
        for (let k = 0; k < span; k++) if (occupied[r + k]?.[c]) { free = false; break; }
        if (free) {
          for (let k = 0; k < span; k++) occupied[r + k][c] = true;
          return { c, r };
        }
      }
      return { c: Math.floor(Math.random() * cols), r: Math.floor(Math.random() * (rows - span)) };
    }

    /* ---------- chips ---------- */
    const chips = [];

    function addChip(n, progress, t) {
      const el = document.createElement("span");
      el.className = "chip";
      el.textContent = n;

      let size, span;
      if (n === 100) size = "xl";
      else if (n % 10 === 0) { size = "l"; span = 3; }
      else if (n % 5 === 0)  { size = "m"; span = 1; }
      else                   { size = "s"; span = 1; }
      el.classList.add("chip--" + size);

      let x, y;
      if (size === "xl") {
        el.style.right = "0px";
        el.style.top = xlTop + "px";
        x = W * 0.85;
        y = H * 0.85;
      } else {
        const { c, r } = findSlot(span);
        // snap to the background grid lines
        const nudge = size === "s" ? Math.floor(Math.random() * 3) * cell : 0;
        x = Math.round((c * colW) / cell) * cell + nudge;
        y = r * rowH;
        el.style.left = x + "px";
        el.style.top = y + "px";
      }

      const chip = { el, nx: x / W, ny: y / H, n, fixed: n === 100 };
      const base = heatAt(chip.nx, chip.ny, t, progress);
      el.dataset.heat = n === 100 ? 4 : Math.min(4, base + (size === "l" ? 1 : 0));

      loader.appendChild(el);
      chips.push(chip);
    }

    function recolor(t, progress) {
      for (const c of chips) {
        if (c.fixed) continue;
        const bump = c.n % 10 === 0 ? 1 : 0;
        const h = String(Math.min(4, heatAt(c.nx, c.ny, t, progress) + bump));
        if (c.el.dataset.heat !== h) c.el.dataset.heat = h;
      }
    }

    let lastAnnounced = -1;
    function updateA11y(n) {
      loader.setAttribute("aria-valuenow", n);
      if (n - lastAnnounced >= 25 || n === 100) {
        srText.textContent = `Loading ${n}%`;
        lastAnnounced = n;
      }
    }

    /* ---------- finish ---------- */
    function finish() {
      if (cancelled) return;
      loader.classList.add("is-done");
      document.body.style.overflow = "";
      later(() => onCompleteRef.current?.(), CONFIG.fadeOut); // after the fade-out
    }

    /* ---------- exit: heat wave sweeps left → right ---------- */
    function exit() {
      if (cancelled) return;
      for (const c of chips) {
        const delay = c.nx * CONFIG.exitSpread + Math.random() * 45 + (c.n === 100 ? 80 : 0);
        c.el.style.setProperty("--out-delay", delay + "ms");
        c.el.classList.add("is-out");
      }
      later(finish, CONFIG.exitSpread + CONFIG.exitTail);
    }

    /* ---------- main count ---------- */
    function run() {
      setupGrid();
      loader.classList.add("is-running");

      const start = performance.now();
      let current = -1;
      let lastRecolor = 0;
      let nextTick = start;

      function frame(now) {
        if (cancelled) return;
        const t = (now - start) / 1000;
        const progress = Math.max(0, current) / 100;

        if (now >= nextTick && current < 100) {
          const timeTarget = Math.min(100, Math.floor(easeInOut((now - start) / CONFIG.minDuration) * 100));
          const cap = pageLoaded ? 100 : CONFIG.capBeforeLoad;
          const target = Math.min(timeTarget, cap);

          if (current < target) {
            const chunk = Math.min(target - current, 1 + Math.floor(Math.random() * 4));
            for (let i = 0; i < chunk; i++) {
              current++;
              addChip(current, current / 100, t);
            }
            updateA11y(current);
          }
          const pause = Math.random() < 0.12 ? CONFIG.pause : 0;
          nextTick = now + CONFIG.tickMin + Math.random() * (CONFIG.tickMax - CONFIG.tickMin) + pause;
        }

        if (now - lastRecolor > CONFIG.recolorEvery) {
          recolor(t, progress);
          lastRecolor = now;
        }

        if (current >= 100) {
          later(exit, CONFIG.holdAt100);
          return;
        }
        rafId = requestAnimationFrame(frame);
      }
      rafId = requestAnimationFrame(frame);
    }

    /* ---------- reduced motion: calm counter ---------- */
    function runReduced() {
      setupGrid();
      const el = document.createElement("span");
      el.className = "chip chip--xl";
      el.dataset.heat = 2;
      el.style.right = "0px";
      el.style.top = xlTop + "px";
      loader.appendChild(el);
      chips.push({ el });
      let n = 0;
      const id = setInterval(() => {
        if (n < 100 && (pageLoaded || n < CONFIG.capBeforeLoad)) n = Math.min(100, n + 5);
        el.textContent = n;
        updateA11y(n);
        if (n >= 100) { clearInterval(id); later(finish, 150); }
      }, 30);
      timers.push(id);
    }

    reduceMotion ? runReduced() : run();

    // cleanup — React StrictMode mounts effects twice in dev
    return () => {
      cancelled = true;
      cancelAnimationFrame(rafId);
      timers.forEach((id) => { clearTimeout(id); clearInterval(id); });
      window.removeEventListener("load", onLoad);
      chips.forEach((c) => c.el.remove());
      loader.classList.remove("is-running", "is-done");
      document.body.style.overflow = "";
    };
  }, []);

  return (
    <div
      ref={rootRef}
      className="loader"
      role="progressbar"
      aria-label="Loading portfolio"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={0}
    >
      <div className="loader__grid" />
      <span ref={srRef} className="sr-only">Loading</span>
    </div>
  );
}

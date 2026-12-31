/* =========================================================
   LOADER — counts 0 → 100 with the network, on any page.

   This file goes straight into index.html (see plugin.js), so it runs
   with the first bytes of the page, before the rest of the site arrives.

   What the number means:
     1. the site's files (code, styles, font). Their real sizes are known
        from the build, so a 76 KB file moves the count more than a 1 KB one
     2. the pictures you see when the page opens (first screen and a half)
   Every file that lands moves the count to its true place. While files are
   still on their way it moves on at the speed this connection has shown so
   far, but never past what is missing. 100 = everything above is really in.

   Videos are heavy, so they only start downloading once the page is open.

   The rest of the site talks to it through src/lib/loader.js.
   ========================================================= */
(function () {
  const FILES = __FILES__;            // from the build: { base: [[file, KB]…], professional: […], creative: […] } · null in dev
  const FIRST = __FIRST__;            // SITE.design.default
  const FASTEST = { professional: 600, creative: 1200 };        // ms — a full 0 → 100 on an instant connection
  const PICTURES = { home: 110, about: 100, playground: 250 };  // KB — share of the count that belongs to a page's pictures
  const SCREENS = 1.5;                // pictures within this many screens have to be in
  const PATIENCE = 300;               // ms — moving between pages: the loader only shows if the new page needs longer
  const SLOW = 12000;                 // ms without anything arriving → say that it's still loading
  const GIVE_UP = 20000;              // ms without anything arriving → open the page without the missing pictures

  const html = document.documentElement;
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const store = { get(k) { try { return localStorage.getItem(k); } catch { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch { /* fine */ } } };
  const pageName = () => (location.pathname + location.hash).match(/playground|about/)?.[0] || "home";
  const pathOf = (url) => new URL(url, document.baseURI).pathname;

  /* ---------- what has arrived so far ---------- */
  const arrived = new Set();
  let count = 0;                      // dev: every module is its own file, so there they are counted
  try {
    new PerformanceObserver((list) => {
      for (const e of list.getEntries()) {
        arrived.add(pathOf(e.name));
        if (!/^(img|image|video|audio|fetch|xmlhttprequest|beacon)$/.test(e.initiatorType)) count++;
      }
    }).observe({ type: "resource", buffered: true });
  } catch { /* very old browser: the count then follows steps 1 and 2 only */ }

  const posters = {};
  function pictures() {
    let done = 0, total = 0;
    for (const el of document.querySelectorAll("#root img, #root video")) {
      const src = el.poster === undefined ? el.getAttribute("src") : el.poster;
      if (!src || /^(data|blob):/.test(src) || !el.getClientRects().length) continue;
      const r = el.getBoundingClientRect();
      if (r.top > innerHeight * SCREENS || r.bottom < 0 || r.left > innerWidth || r.right < 0) continue;
      let img = el;
      if (el.poster !== undefined) {
        img = posters[src];
        if (!img) { img = posters[src] = new Image(); img.src = src; }
      } else if (el.loading === "lazy") el.loading = "eager";
      total++;
      if (img.complete) done++;       // true for a broken picture too, so one bad file can't hold the page
    }
    return { done, total, all: done === total };
  }

  /* ---------- the two looks ---------- */
  const looks = {
    // one pixel, one number
    professional(root) {
      root.innerHTML = '<div class="ldr__in" aria-hidden="true"><i class="ldr__px"></i><span class="ldr__n">0</span></div>';
      const n = root.querySelector(".ldr__n");
      return {
        set(v) { n.textContent = v; },
        exit(fade, done) { setTimeout(() => { fade(); setTimeout(done, 280); }, 120); },
      };
    },

    // every number is a chip on the pixel grid, coloured by a drifting heat field
    creative(root) {
      const W = innerWidth, H = innerHeight, cell = 11;
      const cols = W >= 1024 ? 12 : W >= 640 ? 8 : 5, colW = W / cols;
      const snap = (v) => Math.max(1, Math.round(v / cell)) * cell;      // sizes and places sit on the grid lines
      const rowH = snap(Math.max(18, Math.min(30, colW * 0.25))), rows = Math.floor(H / rowH);
      const size = { s: snap(rowH * 0.62), m: rowH, l: snap(rowH * 2.1), xl: snap(Math.min(colW * 1.55, H * 0.26) * 0.92) };
      const font = { s: Math.max(8, size.s * 0.62), m: size.m * 0.72, l: size.l * 0.78, xl: size.xl / 0.92 };
      const top100 = Math.floor(H / cell) * cell - size.xl;
      const taken = Array.from({ length: rows }, () => new Array(cols).fill(false));
      const xlRows = Math.ceil(size.xl / rowH) + 1, xlCols = Math.min(cols - 1, Math.ceil((font.xl * 2) / colW));
      for (let r = Math.max(0, rows - xlRows); r < rows; r++) for (let c = cols - xlCols; c < cols; c++) taken[r][c] = true;   // room for the 100

      const heat = (x, y, t, p) => {
        const v = (0.5 + 0.24 * Math.sin(x * 5.2 + t * 1.25 + Math.sin(y * 3.1 + t * 0.4)) + 0.18 * Math.sin(y * 6.3 - t * 0.9 + x * 2) + 0.1 * Math.sin((x + y) * 9 + t * 2)) * 0.8 + p * 0.3 - 0.08;
        return v < 0.26 ? 0 : v < 0.48 ? 1 : v < 0.7 ? 2 : v < 0.88 ? 3 : 4;      // warms up as the count rises
      };
      const spot = (span) => {
        let c, r;
        for (let tries = 0; tries < 80; tries++) {
          c = Math.floor(Math.random() * cols); r = Math.floor(Math.random() * (rows - span));
          let free = true;
          for (let k = 0; k < span; k++) if (taken[r + k]?.[c]) free = false;
          if (!free) continue;
          for (let k = 0; k < span; k++) taken[r + k][c] = true;
          break;
        }
        return [c, r];
      };

      const chips = [], t0 = performance.now();
      let last = -1, painted = 0;
      const add = (n) => {
        const kind = n === 100 ? "xl" : n % 10 === 0 ? "l" : n % 5 === 0 ? "m" : "s";
        const el = document.createElement("span");
        el.className = "ldr__chip ldr__chip--" + kind;
        el.textContent = n;
        el.style.setProperty("--h", size[kind] + "px");
        el.style.setProperty("--fs", font[kind] + "px");
        let x = W * 0.85, y = H * 0.85;
        if (kind === "xl") { el.style.right = 0; el.style.top = top100 + "px"; }
        else {
          const [c, r] = spot(kind === "l" ? 3 : 1);
          x = snap(c * colW + 1) - (c ? 0 : cell) + (kind === "s" ? Math.floor(Math.random() * 3) * cell : 0);
          y = r * rowH;
          el.style.left = x + "px"; el.style.top = y + "px";
        }
        const chip = { el, n, x: x / W, y: y / H };
        paint(chip);
        root.append(el); chips.push(chip);
      };
      const paint = (c) => {
        const h = c.n === 100 ? 4 : Math.min(4, heat(c.x, c.y, (performance.now() - t0) / 1000, last / 100) + (c.n % 10 === 0 ? 1 : 0));
        if (c.el.dataset.heat !== String(h)) c.el.dataset.heat = h;
      };
      if (still) {                    // reduced motion: only the big number, counting
        add(100);
        return {
          set(v) { chips[0].el.textContent = v; },
          exit(fade, done) { setTimeout(() => { fade(); setTimeout(done, 240); }, 150); },
        };
      }
      return {
        set(v) { while (last < v) add(++last); },
        tick(now) { if (now - painted > 130) { painted = now; chips.forEach(paint); } },
        exit(fade, done) {            // the chips clear in a wave, left → right
          setTimeout(() => {
            for (const c of chips) {
              c.el.style.setProperty("--delay", c.x * 260 + Math.random() * 45 + (c.n === 100 ? 80 : 0) + "ms");
              c.el.classList.add("is-out");
            }
            setTimeout(() => { fade(); setTimeout(done, 240); }, 560);
          }, 220);
        },
      };
    },
  };

  /* ---------- one run of the loader ---------- */
  let run = null, design = FIRST, moving = false;
  const waiting = new Set(), watching = new Set();
  const isOpen = () => !run && !moving;
  let was = false;
  const tell = () => { if (was !== isOpen()) { was = !was; for (const fn of [...watching]) fn(); } };

  const block = (e) => e.preventDefault();
  const keys = (e) => { if ([" ", "PageDown", "PageUp", "ArrowDown", "ArrowUp", "Home", "End"].includes(e.key) && e.target.tagName !== "BUTTON") e.preventDefault(); };
  function hold(on) {                 // the page underneath can't scroll meanwhile
    const f = on ? addEventListener : removeEventListener;
    f("wheel", block, { passive: false }); f("touchmove", block, { passive: false }); f("keydown", keys);
    html.classList.toggle("is-loading", on);
  }

  // code: this run also waits for the site's files · over: comes up over a page that's showing · toTop: open at the top
  function start(id, { code = false, over = false, toTop = true } = {}) {
    drop();
    design = id;
    const el = document.createElement("div");
    el.className = `ldr ldr--${id}${over ? " ldr--over" : ""}`;
    for (const [k, v] of Object.entries({ role: "progressbar", "aria-label": "Loading portfolio", "aria-valuemin": 0, "aria-valuemax": 100, "aria-valuenow": 0 })) el.setAttribute(k, v);
    const now = performance.now();
    const list = code && FILES ? [...FILES.base, ...FILES[id]].map(([f, kb]) => [pathOf(f), kb]).filter(([p]) => !arrived.has(p)) : null;
    run = { el, id, look: looks[id](el), code, list, toTop, first: count, t0: now, last: now, moved: now, had: 0, shown: 0, real: 0, fontIn: !document.fonts, rendered: !code && now };
    document.fonts?.load('400 16px "Geist"').catch(() => {}).then(() => { if (run?.el === el) run.fontIn = true; });
    document.body.append(el);
    if (toTop) { if ("scrollRestoration" in history) history.scrollRestoration = "manual"; scrollTo(0, 0); }
    hold(true);
    tell();
    run.look.set(0);
    run.raf = requestAnimationFrame(frame);
  }
  function drop() {
    if (!run) return;
    cancelAnimationFrame(run.raf);
    run.el.remove();
    run = null;
    hold(false);
  }

  // KB per ms on this connection: from the page itself first, then from the files as they land
  function firstSpeed() {
    const doc = performance.getEntriesByType("navigation")[0], net = navigator.connection?.downlink;
    const time = doc ? doc.responseEnd - doc.responseStart : 0;
    const seen = doc?.transferSize && time > 40 ? doc.transferSize / 1024 / time : Infinity;
    const said = net ? net / 8.2 : Infinity;                  // Mbit/s → KB/ms
    const s = Math.min(seen, said);
    return s === Infinity ? 0.1 : s;
  }

  // where the count really is, 0 → 100
  function measure(now) {
    const r = run, art = PICTURES[pageName()];
    let size = 0, got = 0;
    if (r.code) {
      if (r.list) for (const [p, kb] of r.list) { size += kb; if (arrived.has(p)) got += kb; }
      else {                                                  // dev: compared with how many files it was last time
        size = 220;
        got = size * Math.min(0.96, (count - r.first) / (store.get("loader-files-" + r.id) || 110));
      }
    }
    r.speed ??= firstSpeed();
    let from = r.t0, base = 0, all = false;
    if (r.rendered) {                                         // the code is in and running: now the pictures
      const pic = pictures();
      from = r.rendered; base = size;
      got = size + art * (pic.total ? pic.done / pic.total : 1);
      all = pic.all && r.fontIn;
    }
    if (got > r.had) { r.had = got; r.moved = now; if (!r.rendered) r.speed = Math.max(r.speed, got / (now - r.t0)); }

    // at this speed, how much of this step should be in by now? (slows down towards the end, waiting for the real thing)
    const total = size + art, step = r.rendered ? art : size;
    const x = (r.speed * (now - from)) / step;
    const onTheWay = r.rendered || r.list ? base + step * (x < 0.7 ? x : 0.98 - 0.28 * Math.exp((0.7 - x) / 0.28)) : 0;
    r.real = Math.max(r.real, all ? 100 : Math.min(99, (Math.max(got, onTheWay) / total) * 100));

    const quiet = now - r.moved;
    if (r.rendered && quiet > GIVE_UP) r.real = 100;
    else if (quiet > SLOW && !r.msg) say("Your connection is slow. Still loading.");
    else if (quiet < SLOW && r.msg && !r.failed) { r.msg.remove(); r.msg = null; }
  }

  function frame(now) {
    const r = run;
    if (!r) return;
    if (!r.measured || now - r.measured > 80) { r.measured = now; measure(now); }
    r.shown = Math.min(r.real, r.shown + (Math.min(64, now - r.last) * 100) / FASTEST[r.id]);
    r.last = now;
    const n = Math.floor(r.shown);
    if (n !== r.n) { r.n = n; r.look.set(n); r.el.setAttribute("aria-valuenow", n); }
    r.look.tick?.(now);
    if (n < 100) { r.raf = requestAnimationFrame(frame); return; }
    r.look.exit(() => {
      if (run !== r) return;
      hold(false);
      if (r.toTop) scrollTo(0, 0);
      r.el.classList.add("is-done");
    }, () => {
      if (run !== r) return;
      moving = false;
      drop();
      tell();
      for (const fn of [...waiting]) fn();
    });
  }

  function say(text, retry) {
    if (!run) return;
    run.msg?.remove();
    const p = (run.msg = document.createElement("div"));
    p.className = "ldr__msg"; p.setAttribute("role", "status");
    p.textContent = text;
    if (retry) {
      const b = document.createElement("button");
      b.textContent = "Try again"; b.onclick = () => location.reload();
      p.append(b);
    }
    run.el.append(p);
  }
  function fail() {                   // a file of the site couldn't be fetched, so there is no page to open
    if (!run || run.rendered) return;
    run.failed = true;
    cancelAnimationFrame(run.raf);
    say("The page couldn’t load. Check your connection.", true);
    addEventListener("online", () => location.reload(), { once: true });
  }

  window.__loader = {
    start, fail,
    cancel() { drop(); tell(); },
    // the design's code has run and its page is in place
    rendered() {
      if (!run || run.rendered) return;
      if (!FILES) store.set("loader-files-" + run.id, Math.max(20, count - run.first));
      run.rendered = run.moved = performance.now();
    },
    // moving to another page of the site (swap puts it in place): resolves when its pictures are in,
    // or as soon as the loader covers the wait
    page(swap) {
      moving = true; tell();
      swap();
      const t = performance.now();
      return new Promise((go) => {
        (function look() {
          if (!run && pictures().all) { moving = false; tell(); return go(); }
          if (run) return go();
          if (performance.now() - t > PATIENCE) { start(design, { toTop: false }); return go(); }
          setTimeout(look, 40);
        })();
      });
    },
    use(id) { design = id; },
    isOpen,
    watch(fn) { watching.add(fn); return () => watching.delete(fn); },
    active: () => !!run,
    onDone(fn) { waiting.add(fn); return () => waiting.delete(fn); },
  };

  /* ---------- the page has just started to arrive ---------- */
  const saved = store.get("design");
  const id = looks[saved] ? saved : FIRST;
  if (FILES) for (const [f] of FILES[id]) {                   // ask for this design's files right away, not after the main one
    const css = /\.css$/.test(f);
    const l = Object.assign(document.createElement("link"), { rel: css ? "preload" : "modulepreload", crossOrigin: "", href: f });
    if (css) l.as = "style";
    document.head.append(l);
  }
  addEventListener("error", (e) => { if (e.target?.tagName === "SCRIPT") fail(); }, true);
  start(id, { code: true });
})();

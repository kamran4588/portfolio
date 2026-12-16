import { useEffect, useRef, useState } from "react";
import PixelButton from "../PixelButton/PixelButton";
import { SITE } from "../../content/site";
import { GAMES, GAME_LIST } from "./games";
import { SHAPES, KINDS, rotate, pick, rnd } from "./games/shared";
import "./BlockGame.css";

/* =========================================================
   FOOTER GAME — the strip at the very bottom of the footer
   IDLE   a still skyline of heat-coloured blocks + "play"
   PLAY   the strip grows into a full-screen board and runs
          the chosen game (see ./games — 8 to test).
   Which game: SITE.game.type · test picker: SITE.game.picker
   Each game keeps its own copy (labels, toasts, game over).
   ========================================================= */
export const GAME = {
  cell: 0.0206,        // block pitch × screen width (39px at 1892, like the design)
  cellMin: 22,         // px — smallest block (small laptops)
  cellPhone: 24,       // px — block on phones
  gap: 0.1,            // gap between blocks × pitch (35px block + 4px gap)
  strip: 0.2093,       // idle strip height × screen width (396px at 1892)
  stripMin: 220,       // px
  idleFill: 0.34,      // how full the idle skyline is
};

const pad = (n, l) => String(n).padStart(l, "0");

export default function BlockGame() {
  const G = SITE.game;
  const wrapRef = useRef(null);
  const cvRef = useRef(null);
  const api = useRef({});
  const typeRef = useRef(G.type);
  const [type, setType] = useState(() => {
    let t = G.type;
    if (G.picker) try { t = localStorage.getItem("footer-game") || t; } catch (e) {}
    return GAMES[t] ? t : GAME_LIST[0];
  });
  typeRef.current = type;
  const [ui, setUi] = useState("idle");                 // idle | play | paused | over
  const [hud, setHud] = useState({ score: 0, stat: "", level: "" });
  const [toast, setToast] = useState(null);
  const [over, setOver] = useState({ title: "", line: "", best: "" });
  const [phone, setPhone] = useState(false);
  const [hint, setHint] = useState(false);
  const game = GAMES[type];

  useEffect(() => {
    const wrap = wrapRef.current, cv = cvRef.current, g = cv.getContext("2d");
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let colors = [];
    let W = 0, H = 0, dpr = 1, cell = 39, cols = 0, rows = 0, ox = 0, oy = 0;
    let grid = new Int8Array(0), born = new Float32Array(0);
    let dust = [], mode = "idle", raf = 0, visible = false, last = 0, growUntil = 0;
    let inst = null, cur = null, score = 0, toastTimer = 0;

    const readColors = () => {
      const cs = getComputedStyle(document.documentElement);
      colors = ["--heat-0", "--heat-1", "--heat-2", "--heat-3", "--heat-4"].map((v) => cs.getPropertyValue(v).trim());
    };
    const isPhone = () => window.innerWidth < 768;
    const pitch = () => (isPhone() ? GAME.cellPhone : Math.max(GAME.cellMin, window.innerWidth * GAME.cell));
    const stripH = () => Math.max(GAME.stripMin, Math.round(window.innerWidth * GAME.strip));
    const playH = () => Math.round(window.visualViewport?.height || window.innerHeight);

    const setBoard = (h) => {
      W = wrap.clientWidth; H = h;
      dpr = Math.min(2, window.devicePixelRatio || 1);
      cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
      cv.style.height = H + "px";
      cell = pitch();
      cols = Math.max(8, Math.floor(W / cell));
      rows = Math.max(4, Math.floor(H / cell));
      ox = Math.round((W - cols * cell) / 2); oy = H - rows * cell;
      grid = new Int8Array(cols * rows); born = new Float32Array(cols * rows);
    };

    // ---------- drawing helpers (shared with the games) ----------
    const gp = () => Math.max(2, Math.round(cell * 0.1));
    const fill = (c) => (typeof c === "number" ? colors[c] : c);
    const block = (x, y, c, a = 1, s = 1) => {
      const sz = (cell - gp()) * s, o = (cell - sz) / 2;
      g.globalAlpha = a; g.fillStyle = fill(c);
      g.fillRect(ox + x * cell + o, oy + y * cell + o, sz, sz);
      g.globalAlpha = 1;
    };
    const rect = (x, y, w, h, c, a = 1) => { g.globalAlpha = a; g.fillStyle = fill(c); g.fillRect(x, y, w, h); g.globalAlpha = 1; };
    const text = (s, x, y, { size = 13, color = "#6B6B6B", align = "left", weight = 500 } = {}) => {
      g.font = `${weight} ${size}px Geist, "Helvetica Neue", Arial, sans-serif`;
      g.fillStyle = color; g.textAlign = align; g.textBaseline = "middle";
      g.fillText(s, x, y);
    };

    // ---------- idle skyline (still until play) ----------
    const at = (x, y) => (x < 0 || x >= cols || y >= rows ? 1 : y < 0 ? 0 : grid[y * cols + x]);
    const idleGame = () => GAMES[typeRef.current] || GAMES[GAME_LIST[0]];
    const buildSkyline = (now, regrow) => {
      const target = idleGame().idleGrid ? 0 : cols * rows * GAME.idleFill;   // a game can draw its own preview
      if (idleGame().idleGrid) grid.set(idleGame().idleGrid(cols, rows));
      let filled = 0;
      for (let i = 0; i < 900 && filled < target; i++) {
        const k = pick(KINDS);
        let cells = SHAPES[k];
        for (let r = (Math.random() * 4) | 0; r > 0; r--) cells = rotate(k, cells);
        const px = ((Math.random() * (cols + 2)) | 0) - 1;
        let py = -3;
        const free = (dy) => cells.every(([cx, cy]) => !at(px + cx, py + cy + dy));
        if (!free(0)) continue;
        while (free(1)) py++;
        if (cells.some(([, cy]) => py + cy < 2)) continue;
        const c = (Math.random() * 5) | 0;
        for (const [cx, cy] of cells) if (py + cy >= 0) grid[(py + cy) * cols + px + cx] = c + 1;
        filled += 4;
      }
      born.fill(0);
      if (regrow) {
        growUntil = now + 760;
        for (let i = 0; i < grid.length; i++) if (grid[i]) born[i] = now + ((rows - ((i / cols) | 0)) / rows) * 520 + rnd(0, 160);
      }
    };

    // ---------- the frame ----------
    const draw = (now) => {
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      g.clearRect(0, 0, W, H);
      g.fillStyle = "rgba(28,37,65,0.045)";                     // faint grid on the block pitch
      for (let x = 0; x <= cols; x++) g.fillRect(ox + x * cell, oy, 1, rows * cell);
      for (let y = 0; y <= rows; y++) g.fillRect(ox, oy + y * cell, cols * cell, 1);
      if (mode === "idle") {
        const gm = idleGame();
        if (gm.idleDraw) gm.idleDraw(makeCtx(), now, born);          // the game draws its own preview
        else for (let i = 0; i < grid.length; i++) if (grid[i] && born[i] <= now) block(i % cols, (i / cols) | 0, grid[i] - 1);
      } else if (inst) inst.draw(now);
      for (const d of dust) {
        const sz = cell - gp();
        g.globalAlpha = d.fade ? Math.max(0, (d.t - now) / d.ms) : 1;
        g.fillStyle = fill(d.c); g.fillRect(d.x + gp() / 2, d.y + gp() / 2, sz * (d.s || 1), sz * (d.s || 1));
      }
      g.globalAlpha = 1;
    };
    const frame = (now) => {
      const dt = Math.min(100, now - last || 16); last = now;
      if (mode === "play" && inst) inst.step(now, dt);
      dust = dust.filter((d) => now < d.t);
      for (const d of dust) { d.x += (d.vx || 0) * dt; d.y += (d.vy || 0) * dt; if (d.g) d.vy += d.g * dt; }
      draw(now);
      const keep = visible && (mode === "play" || dust.length || (mode === "idle" && now < growUntil));
      raf = keep ? requestAnimationFrame(frame) : 0;
    };
    const run = () => { if (!raf) { last = performance.now(); raf = requestAnimationFrame(frame); } };

    // ---------- what a game gets ----------
    const say = (s) => {
      setToast({ text: s, id: Math.random() });
      clearTimeout(toastTimer); toastTimer = setTimeout(() => setToast(null), 1300);
    };
    const finish = (res = {}) => {
      if (mode !== "play") return;
      mode = "over";
      const copy = cur.copy.over;
      const title = res.title || (res.win ? copy.winTitle : pick(copy.titles));
      const line = (res.win ? copy.winLine : copy.line).replace("{n}", res.n ?? score);
      let best = 0, bestLine = "";
      try { best = +localStorage.getItem("footer-game-best-" + cur.id) || 0; } catch (e) {}
      if (score > 0 && score > best) {
        try { localStorage.setItem("footer-game-best-" + cur.id, String(score)); } catch (e) {}
        bestLine = (copy.best || "New personal best: {s} insights.").replace("{s}", score);
      }
      setOver({ title, line, best: bestLine });
      setUi("over");
    };
    const makeCtx = () => ({
      W, H, cell, cols, rows, ox, oy, colors, g, phone: isPhone(),
      block, rect, text,
      hud: (o) => { score = o.score ?? score; setHud((h) => ({ ...h, ...o })); },
      toast: say,
      over: finish,
      dust: (o) => dust.push(o),
      cellAt: (px, py) => [Math.floor((px - ox) / cell), Math.floor((py - oy) / cell)],
      center: (x, y) => [ox + (x + 0.5) * cell, oy + (y + 0.5) * cell],
    });

    // ---------- modes ----------
    const toIdle = (regrow) => {
      mode = "idle"; inst = null;
      const h = stripH();
      wrap.style.height = h + "px";
      setBoard(h);
      buildSkyline(performance.now(), regrow);
      draw(performance.now()); run();
    };
    const start = () => {
      const now = performance.now();
      cur = GAMES[typeRef.current] || GAMES[GAME_LIST[0]];
      // the skyline breaks apart, the strip grows into the board
      const bits = [];
      if (mode === "idle") for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
        const v = grid[y * cols + x];
        if (v) bits.push({ x: ox + x * cell, up: H - (oy + y * cell), c: v - 1, ms: rnd(60, 520) });
      }
      const h = playH();
      document.documentElement.classList.add("is-gaming");
      wrap.style.height = h + "px";
      setBoard(h);
      dust = bits.map((b) => ({ x: b.x, y: H - b.up, c: b.c, t: now + b.ms, ms: b.ms }));
      score = 0;
      setHud({ score: 0, stat: "", level: "" }); setToast(null);
      mode = "play";
      inst = cur.create(makeCtx());
      setUi("play");
      setHint(true); setTimeout(() => setHint(false), 3600);
      const t0 = now, follow = () => {                         // keep the growing board glued to the bottom
        window.scrollTo({ top: document.documentElement.scrollHeight - window.innerHeight, behavior: "instant" });
        if (performance.now() - t0 < 900) requestAnimationFrame(follow);
      };
      follow();
      run();
    };
    const pause = () => { if (mode === "play") { mode = "paused"; inst?.key?.("__release", false); setUi("paused"); } };
    const resume = () => { if (mode === "paused") { mode = "play"; setUi("play"); run(); } };
    const close = () => {
      document.documentElement.classList.remove("is-gaming");
      setUi("idle"); setToast(null);
      toIdle(true);
    };
    const backToTop = () => { close(); window.scrollTo({ top: 0, behavior: "smooth" }); };
    api.current = { start, pause, resume, close, backToTop, action: (a) => mode === "play" && inst?.action?.(a) };

    // ---------- input ----------
    const onKey = (e) => {
      if (mode === "over" && e.key === "Escape") { e.preventDefault(); return close(); }
      if (mode !== "play" && mode !== "paused") return;
      if (e.key === "Escape") { e.preventDefault(); return close(); }
      if (e.key === "p" || e.key === "P") { e.preventDefault(); return mode === "play" ? pause() : resume(); }
      if (mode === "play" && inst?.key?.(e.key, true)) e.preventDefault();
    };
    const onKeyUp = (e) => { if (mode === "play") inst?.key?.(e.key, false); };
    // pointer: raw positions for every game + simple gestures (tap · swipe · drag steps)
    let ptr = null;
    const local = (e) => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
    const onDown = (e) => {
      if (mode !== "play") return;
      const [x, y] = local(e);
      ptr = { x, y, sx: x, sy: y, t: performance.now(), steps: 0, id: e.pointerId };
      cv.setPointerCapture?.(e.pointerId);
      inst?.pointer?.("down", x, y);
    };
    const onMove = (e) => {
      if (mode !== "play") return;
      const [x, y] = local(e);
      inst?.pointer?.("move", x, y, !!ptr);
      if (!ptr || e.pointerId !== ptr.id) return;
      while (x - ptr.x > cell * 0.9) { inst?.gesture?.("stepright"); ptr.x += cell * 0.9; ptr.steps++; }
      while (ptr.x - x > cell * 0.9) { inst?.gesture?.("stepleft"); ptr.x -= cell * 0.9; ptr.steps++; }
    };
    const onUp = (e) => {
      if (!ptr || mode !== "play") { ptr = null; return; }
      const [x, y] = local(e), dx = x - ptr.sx, dy = y - ptr.sy, dt = performance.now() - ptr.t;
      inst?.pointer?.("up", x, y);
      if (Math.hypot(dx, dy) < 12 && dt < 300) inst?.gesture?.("tap", x, y);
      else if (Math.abs(dy) > Math.abs(dx) * 1.3 && Math.abs(dy) > 50) inst?.gesture?.(dy > 0 ? "swipedown" : "swipeup");
      else if (Math.abs(dx) > 40 && !ptr.steps) inst?.gesture?.(dx > 0 ? "swiperight" : "swipeleft");
      else if (Math.abs(dx) > 40) inst?.gesture?.(dx > 0 ? "flickright" : "flickleft");
      ptr = null;
    };
    const onVis = () => { if (document.hidden) pause(); };
    const onResize = () => {
      setPhone(isPhone());
      if (mode === "idle") toIdle(false);
      else wrap.style.height = playH() + "px";
    };

    readColors();
    setPhone(isPhone());
    toIdle(true);
    const io = new IntersectionObserver(([en]) => {
      visible = en.isIntersecting;
      if (mode === "play" && en.intersectionRatio < 0.45) pause();
      if (visible) run();
    }, { threshold: [0, 0.45, 1] });
    io.observe(wrap);
    window.addEventListener("keydown", onKey);
    window.addEventListener("keyup", onKeyUp);
    cv.addEventListener("pointerdown", onDown);
    cv.addEventListener("pointermove", onMove);
    cv.addEventListener("pointerup", onUp);
    cv.addEventListener("pointercancel", onUp);
    document.addEventListener("visibilitychange", onVis);
    window.addEventListener("resize", onResize);
    return () => {
      cancelAnimationFrame(raf); io.disconnect(); clearTimeout(toastTimer);
      document.documentElement.classList.remove("is-gaming");
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("keyup", onKeyUp);
      cv.removeEventListener("pointerdown", onDown);
      cv.removeEventListener("pointermove", onMove);
      cv.removeEventListener("pointerup", onUp);
      cv.removeEventListener("pointercancel", onUp);
      document.removeEventListener("visibilitychange", onVis);
      window.removeEventListener("resize", onResize);
    };
  }, []);

  const choose = (id) => {
    setType(id);
    try { localStorage.setItem("footer-game", id); } catch (e) {}
  };
  const hold = (a) => (e) => { e.preventDefault(); api.current.action(a); };

  return (
    <div className={`bgame is-${ui}`} ref={wrapRef} data-no-afk data-no-heat={ui !== "idle" ? "" : undefined}>   {/* no heat trail / click ripples over a running game */}
      <canvas ref={cvRef} className="bgame__cv" aria-label={game.name} role="img" />

      {ui === "idle" && G.picker && GAME_LIST.length > 1 && (
        <div className="bgame__picker" role="group" aria-label="Pick a game to test">
          <span>Test a game:</span>
          {GAME_LIST.map((id) => (
            <button key={id} type="button" aria-pressed={type === id} onClick={() => choose(id)}>{GAMES[id].name}</button>
          ))}
        </div>
      )}

      {ui === "idle" && (
        <PixelButton
          className={`bgame__play ${G.buttonHover ? "has-hover" : ""}`}
          onClick={() => api.current.start()}
          aria-label={`${G.button}: ${game.name}`}
        >
          <span className="bgame__play-text">
            <span className="bgame__play-a">{G.button}</span>
            {G.buttonHover && <span className="bgame__play-b" aria-hidden="true">{G.buttonHover}</span>}
          </span>
          {/* tiny pixel piece that keeps turning */}
          <svg className="bgame__icon" viewBox="0 0 3 3" width="15" height="15" shapeRendering="crispEdges" aria-hidden="true">
            <rect x="1" y="0" width="1" height="1" fill="var(--heat-2)" />
            <rect x="0" y="1" width="1" height="1" fill="var(--heat-3)" />
            <rect x="1" y="1" width="1" height="1" fill="var(--heat-2)" />
            <rect x="2" y="1" width="1" height="1" fill="var(--heat-4)" />
          </svg>
        </PixelButton>
      )}

      {ui !== "idle" && (
        <>
          <div className="bgame__hud" aria-live="polite">
            <span className="bgame__score">{pad(hud.score, 6)}</span>
            <span className="bgame__meta">
              {game.copy.labels.score}
              {hud.stat !== "" && <> · {game.copy.labels.stat} {hud.stat}</>}
              {hud.level !== "" && <> · {game.copy.labels.level} {hud.level}</>}
            </span>
          </div>
          <button className="bgame__close" type="button" aria-label="Close the game" onClick={() => api.current.close()}>×</button>

          {game.copy.pad?.length > 0 && (
            <div className={`bgame__pad n${game.copy.pad.length}`} aria-label="Game controls">
              {game.copy.pad.map(([label, act, name]) => (
                <button key={act} type="button" aria-label={name || act} onPointerDown={hold(act)}>{label}</button>
              ))}
            </div>
          )}

          {hint && ui === "play" && <p className="bgame__hint">{phone ? game.copy.hint.phone : game.copy.hint.desktop}</p>}
          {toast && ui === "play" && <p key={toast.id} className="bgame__toast">{toast.text}</p>}
        </>
      )}

      {ui === "paused" && (
        <div className="bgame__panel" role="dialog" aria-label={G.paused.title}>
          <p className="bgame__panel-title">{G.paused.title}</p>
          <div className="bgame__panel-btns">
            <PixelButton onClick={() => api.current.resume()}>{G.paused.resume}</PixelButton>
          </div>
        </div>
      )}

      {ui === "over" && (
        <div className="bgame__panel" role="dialog" aria-label={over.title}>
          <p className="bgame__panel-title">{over.title}</p>
          <p className="bgame__panel-line">{over.line}</p>
          {over.best && <p className="bgame__panel-line is-best">{over.best}</p>}
          <div className="bgame__panel-btns">
            <PixelButton onClick={() => api.current.start()}>{G.again}</PixelButton>
            <PixelButton className="bgame__light" onClick={() => api.current.backToTop()}>{G.top}</PixelButton>
          </div>
        </div>
      )}
    </div>
  );
}

import { useEffect, useRef, useState } from "react";

/* =========================================================
   SPIN STAGE — the spinning me on the About page.
   • Plays the transparent spin video (smooth, 24 s per turn).
   • Realistic ⇄ Voxel switch: the other one picks up at the exact same
     angle (both spins are timed the same, so it's the same moment).
   • Click + drag (or swipe sideways): turn it yourself. While dragging,
     it draws from sprite sheets of 288 frames (one every 1.25°), so it
     follows the cursor instantly; let go and it keeps spinning from there.
   • Browsers that can't play the video (Safari, some built-in browsers)
     get the same frames playing on the canvas instead.
   ========================================================= */
export const SPIN = {
  duration: 24,        // s per full turn (both videos)
  frames: 288,         // frames in the sprite sheets (= 12 per second of video)
  perSheet: 24, cols: 8, frameW: 330, frameH: 927,
  dragTurnPx: 720,     // px of drag for one full turn
  friction: 3.2,       // how fast a flick slows down (per second)
  fill: 0.93,          // share of the box height the figure uses (matches the video)
};

const mod = (a, n) => ((a % n) + n) % n;

function useSheets(spin, want) {
  const store = useRef({});
  const [, force] = useState(0);
  useEffect(() => {
    if (!want || !spin?.sprites || store.current[spin.id]) return;
    const n = Math.ceil(SPIN.frames / SPIN.perSheet);
    const entry = { imgs: [], ready: 0, n };
    store.current[spin.id] = entry;
    for (let i = 0; i < n; i++) {
      const im = new Image();
      im.decoding = "async";
      im.onload = () => { entry.ready++; if (entry.ready === n) force((x) => x + 1); };
      im.src = spin.sprites.replace("{n}", String(i).padStart(2, "0"));
      entry.imgs.push(im);
    }
  }, [spin, want]);
  const e = spin && store.current[spin.id];
  return e && e.ready === e.n ? e.imgs : null;
}

export default function SpinStage({ spins, active, label }) {
  const vids = useRef({});
  const canvasRef = useRef(null);
  const boxRef = useRef(null);
  const t = useRef(0);                         // where the turn is, in seconds of video
  const st = useRef({ drag: false, x0: 0, t0: 0, vx: 0, lastX: 0, lastT: 0, raf: 0, mode: "video" });
  const [noVideo] = useState(() => typeof document !== "undefined" && !document.createElement("video").canPlayType('video/webm; codecs="vp9"'));
  const [videoBroken, setVideoBroken] = useState(false);
  const canvasOnly = noVideo || videoBroken;
  const [wantSheets, setWantSheets] = useState(canvasOnly);
  const [showCanvas, setShowCanvas] = useState(canvasOnly);
  const cur = spins.find((s) => s.id === active) || spins[0];
  const sheets = useSheets(cur, wantSheets || canvasOnly);
  const prevActive = useRef(active);

  // draw one frame on the canvas
  const draw = (time) => {
    const cv = canvasRef.current; if (!cv || !sheets) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const W = cv.clientWidth, H = cv.clientHeight;
    if (cv.width !== Math.round(W * dpr)) { cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); }
    const ctx = cv.getContext("2d");
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);
    const i = mod(Math.round(time * SPIN.frames / SPIN.duration), SPIN.frames);
    const sheet = sheets[Math.floor(i / SPIN.perSheet)], k = i % SPIN.perSheet;
    const sx = (k % SPIN.cols) * SPIN.frameW, sy = Math.floor(k / SPIN.cols) * SPIN.frameH;
    const h = H * SPIN.fill, w = h * SPIN.frameW / SPIN.frameH;
    ctx.imageSmoothingEnabled = cur.id !== "voxel";
    ctx.drawImage(sheet, sx, sy, SPIN.frameW, SPIN.frameH, (W - w) / 2, H * 0.04, w, h);
  };

  // ---- video playback; a switch carries the exact angle over ----
  useEffect(() => {
    if (canvasOnly) return;
    let dead = false;
    const prev = vids.current[prevActive.current];
    if (prev && prevActive.current !== active && !st.current.drag) t.current = prev.currentTime;
    prevActive.current = active;
    Object.entries(vids.current).forEach(([id, v]) => {
      if (!v) return;
      v.muted = true; v.defaultMuted = true; v.playsInline = true;
      if (id === active) {
        try { if (Math.abs(v.currentTime - t.current) > 0.05) v.currentTime = mod(t.current, SPIN.duration); } catch { /* not ready yet */ }
        if (!st.current.drag && st.current.mode === "video") v.play?.().catch(() => { if (!dead) setVideoBroken(true); });
      } else v.pause?.();
    });
    const check = setTimeout(() => {
      const v = vids.current[active];
      if (!dead && v && !st.current.drag && st.current.mode === "video" && (v.paused || v.readyState < 2 || v.error)) setVideoBroken(true);
    }, 2500);
    return () => { dead = true; clearTimeout(check); };
  }, [active, canvasOnly]);

  // perf: the spin stops decoding when it's off screen or the tab is in the background
  const [onScreen, setOnScreen] = useState(true);
  useEffect(() => {
    const el = boxRef.current; if (!el) return;
    let seen = true, shown = !document.hidden;
    const apply = () => setOnScreen(seen && shown);
    const io = "IntersectionObserver" in window ? new IntersectionObserver(([e]) => { seen = e.isIntersecting; apply(); }) : null;
    io?.observe(el);
    const vis = () => { shown = !document.hidden; apply(); };
    document.addEventListener("visibilitychange", vis);
    return () => { io?.disconnect(); document.removeEventListener("visibilitychange", vis); };
  }, []);
  useEffect(() => {
    if (canvasOnly || st.current.mode !== "video") return;
    const v = vids.current[active]; if (!v) return;
    if (onScreen) v.play?.().catch(() => {}); else v.pause?.();
  }, [onScreen, canvasOnly, active]);

  // ---- canvas-only browsers: the frames play on the canvas ----
  useEffect(() => {
    if (!canvasOnly || !sheets || !onScreen) return;
    let raf = 0, last = performance.now();
    const loop = (now) => {
      const dt = Math.min(0.1, (now - last) / 1000); last = now;
      if (!st.current.drag && st.current.mode !== "coast") t.current = mod(t.current + dt, SPIN.duration);
      draw(t.current);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [canvasOnly, sheets, active, onScreen]);

  // redraw when the sheets for this look arrive mid-drag
  useEffect(() => { if (showCanvas && sheets) draw(t.current); }, [sheets, showCanvas]);

  // ---- drag to turn ----
  const begin = (e) => {
    if (e.button !== undefined && e.button !== 0) return;
    setWantSheets(true);
    const s = st.current, v = vids.current[active];
    cancelAnimationFrame(s.raf);
    if (!canvasOnly && v && s.mode === "video") t.current = v.currentTime;
    s.drag = true; s.mode = "drag"; s.x0 = s.lastX = e.clientX; s.t0 = t.current; s.vx = 0; s.lastT = performance.now();
    if (!canvasOnly) { v?.pause?.(); setShowCanvas(true); }
    boxRef.current?.setPointerCapture?.(e.pointerId);
    boxRef.current?.classList.add("is-dragging");
  };
  const moveDrag = (e) => {
    const s = st.current; if (!s.drag) return;
    const now = performance.now(), dt = Math.max(1, now - s.lastT);
    s.vx = 0.7 * s.vx + 0.3 * ((e.clientX - s.lastX) / dt);         // px per ms, smoothed
    s.lastX = e.clientX; s.lastT = now;
    // drag right → the front turns right (the video turns the other way as time runs)
    t.current = mod(s.t0 - (e.clientX - s.x0) * SPIN.duration / SPIN.dragTurnPx, SPIN.duration);
    if (sheets) { if (!s.pend) s.pend = requestAnimationFrame(() => { s.pend = 0; draw(t.current); }); }   // one draw per frame, however fast the mouse reports
    else if (!canvasOnly) { const v = vids.current[active]; if (v) try { v.currentTime = t.current; } catch { /* ignore */ } }
  };
  const end = () => {
    const s = st.current; if (!s.drag) return;
    s.drag = false; boxRef.current?.classList.remove("is-dragging");
    // a flick keeps turning and slows down, then the normal spin carries on from there
    let vel = -s.vx * 1000 * SPIN.duration / SPIN.dragTurnPx;             // seconds of video per second
    if (performance.now() - s.lastT > 80) vel = 0;
    s.mode = "coast";
    let last = performance.now();
    const coast = (now) => {
      const dt = Math.min(0.05, (now - last) / 1000); last = now;
      vel *= Math.exp(-SPIN.friction * dt);
      // ease back into the normal forward spin (1 s of video per second)
      const settle = Math.abs(vel) < 1.2;
      t.current = mod(t.current + (settle ? 1 : vel) * dt, SPIN.duration);
      if (sheets) draw(t.current);
      if (!settle) { s.raf = requestAnimationFrame(coast); return; }
      s.mode = canvasOnly ? "canvas" : "video";
      if (!canvasOnly) {
        const v = vids.current[active];
        if (v) {
          try { v.currentTime = t.current; } catch { /* ignore */ }
          const done = () => { v.removeEventListener("seeked", done); setShowCanvas(false); };
          v.addEventListener("seeked", done);
          setTimeout(done, 400);
          v.play?.().catch(() => {});
        } else setShowCanvas(false);
      }
    };
    s.raf = requestAnimationFrame(coast);
  };
  useEffect(() => () => cancelAnimationFrame(st.current.raf), []);

  return (
    <div
      className="spin"
      ref={boxRef}
      onPointerEnter={() => setWantSheets(true)}
      onPointerDown={begin}
      onPointerMove={moveDrag}
      onPointerUp={end}
      onPointerCancel={end}
      role="img"
      aria-label={label}
    >
      {!canvasOnly && spins.map((s) => (
        <video
          key={s.id}
          ref={(v) => { vids.current[s.id] = v; }}
          className={`spin__media ${active === s.id && !(showCanvas && sheets) ? "is-on" : ""}`}
          poster={s.poster}
          muted loop playsInline preload="auto"
          autoPlay={s.id === spins[0].id}
          aria-hidden="true"
          onError={() => setVideoBroken(true)}
        >
          <source src={s.video} type="video/webm" onError={() => setVideoBroken(true)} />
        </video>
      ))}
      {/* while the frames load in a canvas-only browser, the animated image keeps it moving */}
      {canvasOnly && !sheets && <img className="spin__media is-on" src={cur.fallback || cur.poster} alt="" draggable={false} />}
      <canvas ref={canvasRef} className={`spin__canvas ${showCanvas && sheets ? "is-on" : ""}`} aria-hidden="true" />
    </div>
  );
}

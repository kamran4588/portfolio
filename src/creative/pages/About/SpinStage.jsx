import { useEffect, useRef, useState } from "react";
import { usePageOpen } from "../../../lib/loader";

/* =========================================================
   SPIN STAGE — the spinning me on the About page.
   • One video per look does everything: it plays for the normal spin and is
     scrubbed frame by frame while you drag (the videos have a keyframe every
     4 frames, so jumping to any angle is instant). Same element the whole
     time → no swap, no fade, no jump when you grab it or let go.
   • Realistic ⇄ Voxel: the other look starts at the exact same angle and the
     two blend over with a short heat-pixel glitch.
   • Browsers that can't play the transparent video (Safari, some built-in
     browsers) draw the same spin from frame sheets on a canvas instead.
   ========================================================= */
export const SPIN = {
  duration: 24,        // s per full turn (both videos)
  frames: 288,         // frames in the fallback sprite sheets
  perSheet: 24, cols: 8, frameW: 330, frameH: 927,
  dragTurnPx: 720,     // px of drag for one full turn
  friction: 3.2,       // how fast a flick slows down (per second)
  fill: 0.93,          // share of the box height the figure uses
  switchMs: 450,      // Realistic ⇄ Voxel glitch length (the CSS reads it through --spin-sw)
  glitch: { cell: 8, blocks: 260, slices: 12, colors: ["#F5C518", "#D8FF00", "#E0492A", "#3B5BD9", "#1C2541"], fps: 20 },
};

const mod = (a, n) => ((a % n) + n) % n;

/* frame sheets — only for browsers without the transparent video */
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
  const boxRef = useRef(null);
  const canvasRef = useRef(null);
  const ghostRef = useRef(null);      // frames mode: a still of the old look, glitched out during a switch
  const fxRef = useRef(null);
  const t = useRef(0);                                   // where the turn is, in seconds of video
  const st = useRef({ drag: false, x0: 0, t0: 0, vx: 0, lastX: 0, lastT: 0, raf: 0, mode: "play", seekBusy: {}, seekWant: {} });
  const [noVideo] = useState(() => typeof document !== "undefined" && !document.createElement("video").canPlayType('video/webm; codecs="vp9"'));
  const [videoBroken, setVideoBroken] = useState(false);
  const canvasOnly = noVideo || videoBroken;
  const cur = spins.find((s) => s.id === active) || spins[0];
  const open = usePageOpen();                              // the big files (video, sheets) download after the page itself is in
  const sheets = useSheets(cur, canvasOnly && open);
  const [shown, setShown] = useState(active);             // which look is on top (lags `active` during the blend)
  const [blend, setBlend] = useState(null);               // { from, to } while blending
  const prevActive = useRef(active);
  // the drag / flick loops run across renders, so they read the live look from refs — not from the
  // render they started in (that's what left the new look stuck after switching mid-spin)
  const activeRef = useRef(active); activeRef.current = active;
  const blendRef = useRef(null); blendRef.current = blend;
  const curRef = useRef(cur); curRef.current = cur;
  const onScreenRef = useRef(true);
  const sheetsRef = useRef(sheets); sheetsRef.current = sheets;

  /* ---------- video helpers ---------- */
  const vNow = () => { const v = vids.current[activeRef.current]; return v ? v.currentTime : t.current; };
  // seek without piling up: one seek in flight per video, the latest wish wins
  const seek = (id, time) => {
    const v = vids.current[id]; if (!v) return;
    const s = st.current;
    s.seekWant[id] = mod(time, SPIN.duration);
    // a seek that never reported back (video paused / hidden mid-seek) must not block it for good
    if (s.seekBusy[id] && performance.now() - (s.seekAt?.[id] || 0) < 250) return;
    const go = () => {
      const want = s.seekWant[id];
      if (want === undefined) { s.seekBusy[id] = false; return; }
      s.seekWant[id] = undefined; s.seekBusy[id] = true; (s.seekAt ||= {})[id] = performance.now();
      if (v._seekDone) v.removeEventListener("seeked", v._seekDone);
      const done = () => { v.removeEventListener("seeked", done); v._seekDone = null; go(); };
      v._seekDone = done;
      v.addEventListener("seeked", done);
      try { v.currentTime = want; } catch { v.removeEventListener("seeked", done); s.seekBusy[id] = false; }
    };
    go();
  };
  const playFrom = (id, time) => {
    const v = vids.current[id]; if (!v) return;
    v.muted = true; v.defaultMuted = true; v.playsInline = true;
    if (time !== undefined && Math.abs(v.currentTime - time) > 0.04) { try { v.currentTime = mod(time, SPIN.duration); } catch { /* not ready */ } }
    v.play?.().catch((e) => { if (e.name !== "AbortError") setVideoBroken(true); });   // AbortError: paused while still loading, nothing wrong
  };

  /* ---------- start + "is the video really playing?" check ---------- */
  useEffect(() => {
    if (canvasOnly || !open) return;
    playFrom(active, 0);
    let timer = 0;
    const check = () => {
      const v = vids.current[active]; if (!v) return;
      // slow connection: still downloading, the poster shows meanwhile. Look again later
      if (!v.error && v.readyState < 2 && v.networkState === HTMLMediaElement.NETWORK_LOADING) { timer = setTimeout(check, 2500); return; }
      if (st.current.mode === "play" && onScreenRef.current && (v.paused || v.readyState < 2 || v.error)) setVideoBroken(true);
    };
    timer = setTimeout(check, 2500);
    return () => clearTimeout(timer);
  }, [canvasOnly, open]);

  /* ---------- Realistic ⇄ Voxel: same angle + glitch blend ---------- */
  useEffect(() => {
    const from = prevActive.current;
    if (from === active) return;
    prevActive.current = active;
    if (canvasOnly) {
      // frames mode (no transparent video): freeze the old look on the ghost canvas and glitch between them too
      const cv = canvasRef.current, gh = ghostRef.current;
      if (cv && gh && cv.width) { gh.width = cv.width; gh.height = cv.height; gh.getContext("2d").drawImage(cv, 0, 0); }
      setBlend({ from, to: active, key: Date.now() });
      setShown(active);
      runGlitch();
      const doneC = setTimeout(() => setBlend(null), SPIN.switchMs);
      return () => clearTimeout(doneC);
    }
    const time = st.current.mode !== "play" ? t.current : (vids.current[from]?.currentTime ?? t.current);
    t.current = time;
    if (st.current.mode === "play") playFrom(active, time);
    else { const v = vids.current[active]; v?.pause?.(); seek(active, time); }   // mid-drag / mid-flick: the loops move it from here
    setBlend({ from, to: active, key: Date.now() });
    setShown(active);
    runGlitch();
    const done = setTimeout(() => { setBlend(null); vids.current[from]?.pause?.(); }, SPIN.switchMs);
    return () => clearTimeout(done);
  }, [active]);

  // heat-pixel burst over the figure while the looks blend
  const runGlitch = () => {
    const cv = fxRef.current; if (!cv) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const W = cv.clientWidth, H = cv.clientHeight;
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    const g = cv.getContext("2d"); g.setTransform(dpr, 0, 0, dpr, 0, 0);
    const G = SPIN.glitch, c = G.cell, t0 = performance.now();
    const fx0 = W * 0.26, fx1 = W * 0.74, fy0 = H * 0.05, fy1 = H * 0.96;   // where the figure stands
    let last = 0;
    const tick = (now) => {
      const p = (now - t0) / SPIN.switchMs;
      if (p >= 1) { g.clearRect(0, 0, W, H); return; }
      if (now - last >= 1000 / G.fps) {
        last = now;
        g.clearRect(0, 0, W, H);
        // quick build-up, a long stuttering middle, then it clears; random spikes keep it twitchy
        const env = p < 0.12 ? p / 0.12 : p > 0.82 ? (1 - p) / 0.18 : 1;
        const amount = env * (Math.random() < 0.18 ? 1.25 : 0.55 + Math.random() * 0.45);
        const n = Math.round(G.blocks * amount);
        for (let k = 0; k < n; k++) {
          const x = Math.round((fx0 + Math.random() * (fx1 - fx0)) / c) * c;
          const y = Math.round((fy0 + Math.random() * (fy1 - fy0)) / c) * c;
          g.fillStyle = G.colors[(Math.random() * G.colors.length) | 0];
          g.fillRect(x, y, c * (Math.random() < 0.25 ? 2 + ((Math.random() * 3) | 0) : 1), c);
        }
        // a couple of torn horizontal slices
        for (let k = 0; k < Math.round(G.slices * amount); k++) {
          const y = Math.round((fy0 + Math.random() * (fy1 - fy0)) / c) * c;
          g.fillStyle = G.colors[(Math.random() * G.colors.length) | 0];
          g.globalAlpha = 0.7; g.fillRect(fx0 - c * 4 + Math.random() * c * 8, y, (fx1 - fx0) * (0.3 + Math.random() * 0.6), c * (Math.random() < 0.5 ? 0.5 : 1));
          g.globalAlpha = 1;
        }
      }
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  };

  /* ---------- canvas fallback (no transparent video) ---------- */
  const draw = (time) => {
    const sheets = sheetsRef.current, cur = curRef.current;
    const cv = canvasRef.current; if (!cv || !sheets) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const W = cv.clientWidth, H = cv.clientHeight;
    if (cv.width !== Math.round(W * dpr)) { cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); }
    const ctx = cv.getContext("2d");
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);
    const f = time * SPIN.frames / SPIN.duration, i0 = mod(Math.floor(f), SPIN.frames), a = f - Math.floor(f);
    const h = H * SPIN.fill, w = h * SPIN.frameW / SPIN.frameH;
    ctx.imageSmoothingEnabled = cur.id !== "voxel";
    const put = (i, alpha) => {
      const sheet = sheets[Math.floor(i / SPIN.perSheet)], k = i % SPIN.perSheet;
      ctx.globalAlpha = alpha;
      ctx.drawImage(sheet, (k % SPIN.cols) * SPIN.frameW, Math.floor(k / SPIN.cols) * SPIN.frameH, SPIN.frameW, SPIN.frameH, (W - w) / 2, H * 0.04, w, h);
    };
    put(i0, 1);
    if (a > 0.02) put(mod(i0 + 1, SPIN.frames), a);    // blend toward the next frame → smooth at any speed
    ctx.globalAlpha = 1;
  };

  /* ---------- pause when off screen / tab hidden ---------- */
  const [onScreen, setOnScreen] = useState(true);
  useEffect(() => {
    const el = boxRef.current; if (!el) return;
    let seen = true, vis = !document.hidden;
    const apply = () => { onScreenRef.current = seen && vis; setOnScreen(seen && vis); };
    const io = "IntersectionObserver" in window ? new IntersectionObserver(([e]) => { seen = e.isIntersecting; apply(); }) : null;
    io?.observe(el);
    const onVis = () => { vis = !document.hidden; apply(); };
    document.addEventListener("visibilitychange", onVis);
    return () => { io?.disconnect(); document.removeEventListener("visibilitychange", onVis); };
  }, []);
  useEffect(() => {
    if (canvasOnly || !open || st.current.mode !== "play") return;
    const v = vids.current[active]; if (!v) return;
    if (onScreen) v.play?.().catch(() => {}); else v.pause?.();
  }, [onScreen, canvasOnly, active, open]);

  // canvas fallback: the spin runs on the canvas
  useEffect(() => {
    if (!canvasOnly || !sheets || !onScreen) return;
    let raf = 0, last = performance.now();
    const loop = (now) => {
      const dt = Math.min(0.1, (now - last) / 1000); last = now;
      if (st.current.mode === "play") t.current = mod(t.current + dt, SPIN.duration);
      draw(t.current);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [canvasOnly, sheets, active, onScreen]);

  /* ---------- drag to turn ---------- */
  const show = (time) => {                               // put the current look at this angle
    t.current = mod(time, SPIN.duration);
    if (canvasOnly) { draw(t.current); return; }
    seek(activeRef.current, t.current);
    const b = blendRef.current;
    if (b && b.from !== activeRef.current) seek(b.from, t.current);   // mid-blend: keep both looks in step
  };
  const begin = (e) => {
    if (e.button !== undefined && e.button !== 0) return;
    const s = st.current;
    cancelAnimationFrame(s.raf);
    if (!canvasOnly && s.mode === "play") t.current = vNow();
    s.drag = true; s.mode = "drag"; s.x0 = s.lastX = e.clientX; s.t0 = t.current; s.vx = 0; s.lastT = performance.now();
    if (!canvasOnly) Object.values(vids.current).forEach((v) => v?.pause?.());
    boxRef.current?.setPointerCapture?.(e.pointerId);
    boxRef.current?.classList.add("is-dragging");
  };
  const moveDrag = (e) => {
    const s = st.current; if (!s.drag) return;
    const now = performance.now(), dt = Math.max(1, now - s.lastT);
    s.vx = 0.7 * s.vx + 0.3 * ((e.clientX - s.lastX) / dt);       // px per ms, smoothed
    s.lastX = e.clientX; s.lastT = now;
    const target = s.t0 - (e.clientX - s.x0) * SPIN.duration / SPIN.dragTurnPx;   // drag right → the front turns right
    s.target = target;
    if (!s.pend) s.pend = requestAnimationFrame(() => { s.pend = 0; show(s.target); });   // once per frame
  };
  // back to the normal spin: the look that's showing NOW plays on from the current angle
  // (and the one that's blending out keeps pace until it's gone)
  const resume = () => {
    const s = st.current, id = activeRef.current, v = vids.current[id];
    const playIt = (vid, key) => {
      if (!vid) return;
      const go = () => { if (st.current.mode === "play") vid.play?.().catch(() => {}); };
      if (s.seekBusy[key]) vid.addEventListener("seeked", go, { once: true }); else go();
    };
    if (v && !s.seekBusy[id] && Math.abs(v.currentTime - t.current) > 0.06) seek(id, t.current);
    playIt(v, id);
    const b = blendRef.current;
    if (b && b.from !== id) playIt(vids.current[b.from], b.from);
  };
  const end = () => {
    const s = st.current; if (!s.drag) return;
    s.drag = false; boxRef.current?.classList.remove("is-dragging");
    let vel = -s.vx * 1000 * SPIN.duration / SPIN.dragTurnPx;     // seconds of video per second
    if (performance.now() - s.lastT > 80) vel = 0;
    s.mode = "coast";
    let last = performance.now();
    const coast = (now) => {
      const dt = Math.min(0.05, (now - last) / 1000); last = now;
      vel *= Math.exp(-SPIN.friction * dt);
      // the flick slows down until it's back at the normal spin speed, then the video just plays on
      if (Math.abs(vel) > 1.05) { show(t.current + vel * dt); s.raf = requestAnimationFrame(coast); return; }
      s.mode = "play";
      if (!canvasOnly) resume();
    };
    s.raf = requestAnimationFrame(coast);
  };
  useEffect(() => () => cancelAnimationFrame(st.current.raf), []);

  return (
    <div
      className="spin"
      ref={boxRef}
      onPointerDown={begin}
      onPointerMove={moveDrag}
      onPointerUp={end}
      onPointerCancel={end}
      role="img"
      aria-label={label}
      style={{ "--spin-sw": `${SPIN.switchMs}ms` }}
    >
      {!canvasOnly && spins.map((s) => {
        const on = s.id === shown;
        const cls = blend ? (s.id === blend.to ? "is-on is-glitch-in" : s.id === blend.from ? "is-glitch-out" : "") : (on ? "is-on" : "");
        return (
          <video
            key={s.id}
            ref={(v) => { vids.current[s.id] = v; }}
            className={`spin__media ${cls}`}
            poster={s.poster}
            muted loop playsInline preload={open ? "auto" : "none"}
            aria-hidden="true"
            onError={() => setVideoBroken(true)}
          >
            <source src={s.video} type="video/webm" onError={() => setVideoBroken(true)} />
          </video>
        );
      })}
      {canvasOnly && !sheets && <img className="spin__media is-on" src={(open && cur.fallback) || cur.poster} alt="" draggable={false} />}
      {canvasOnly && <canvas ref={ghostRef} className={`spin__canvas ${blend ? "is-glitch-out" : ""}`} aria-hidden="true" />}
      {canvasOnly && <canvas ref={canvasRef} className={`spin__canvas ${sheets ? "is-on" : ""} ${blend ? "is-glitch-in" : ""}`} aria-hidden="true" />}
      <canvas ref={fxRef} className="spin__fx" aria-hidden="true" />
    </div>
  );
}

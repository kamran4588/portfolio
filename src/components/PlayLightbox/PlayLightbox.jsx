import { useEffect, useRef, useState } from "react";
import PixelButton from "../PixelButton/PixelButton";
import { subscribeLightbox, closeLightbox, getLightbox } from "../../lib/playLightbox";
import { duck } from "../../lib/audioEngine";
import "./PlayLightbox.css";

/* =========================================================
   PLAYGROUND POP-UP
   Click a card on the playground page → a big white panel
   (almost the whole screen, a small gap around it) pops out from the centre of the page.
   While it grows, the panel itself is pixelated: its edge is a ragged,
   flickering pixel border that settles into a clean box, a few heat
   pixels flicker inside it and it glitches sideways now and then.
   The page behind dims + blurs and every carousel stops.
   Close with the pixel ×, Esc, or a click outside — it pops back in.
   ========================================================= */
export const LB = {
  margin: 0.016,      // gap around the panel × screen width (≈ 26px at 1600) — it covers almost the whole page
  marginMin: 16,      // px, never less (phones)
  marginMax: 32,      // px, never more
  liveAspect: 16 / 9, // live, working pieces open in a browser-shaped window (an item can set its own `liveAspect`)
  liveFillBelow: 700, // px screen width: below this a live piece fills the pop-up instead
  liveBreathe: 24,    // px of room kept round a live piece when it's scaled down to fit
  // the panel HUGS the piece: as big as fits on screen in the piece's own shape, plus a white frame
  // (padding is in PlayLightbox.css: .plb__panel), the × sits in its own row above the piece
  open: 620,          // ms
  close: 420,
  start: 0.06,        // size it pops from × panel size
  unit: 11,           // pixel size (the page grid)
  ragged: 3,          // how many cells deep the pixel edge bites in while it grows (settles to a clean edge)
  pixels: 0.025,      // heat pixels inside the box while it grows (share of cells) — kept light
  edge: 0.18,         // heat-tinted cells just inside the edge (per edge cell)
  glitch: 0.16,       // chance of a glitch (row slide / small jump) while it grows
  glitchPx: 8,        // how far a glitch jumps (px)
  dim: 0.28,          // backdrop darkness
  blur: 16,           // px — strong blur behind
  // zoom inside the pop-up: scroll (desktop) or pinch (phone); drag to move when zoomed
  zoomMax: 4,         // up to 400%
  zoomStep: 0.0016,   // how much one wheel notch zooms
  zoomEase: 0.22,     // smoothing (higher = snappier)
  dblZoom: 2.5,       // double-click / double-tap zooms to this, again to reset
};

const HEAT = ["--heat-0", "--heat-1", "--heat-2", "--heat-3", "--heat-4"];
const FALLBACK = ["#1C2541", "#3B5BD9", "#F5C518", "#E0492A", "#D8FF00"];
// open: quick out with a tiny overshoot (a pop) · close: ease in
const popOut = (t) => { const c = 1.25; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); };
const easeIn = (t) => t * t * t;

export default function PlayLightbox() {
  const [cur, setCur] = useState(getLightbox());
  const rootRef = useRef(null), bgRef = useRef(null), panelRef = useRef(null), boxRef = useRef(null), closeRef = useRef(null), fxRef = useRef(null);
  const busy = useRef(false), anim = useRef(0);

  useEffect(() => {
    const off = subscribeLightbox((s) => { if (s) setCur(s); });
    return () => {                                   // leaving the page with it open (e.g. browser back)
      off(); closeLightbox(); cancelAnimationFrame(anim.current);
      document.documentElement.style.overflow = ""; document.documentElement.style.paddingRight = "";
    };
  }, []);

  // the piece's shape (width ÷ height): from the card's own media, else the item, else square
  const aspect = useRef(1);
  const readAspect = () => {
    const m = cur?.el?.querySelector?.("img, video");
    const nw = m && (m.naturalWidth || m.videoWidth), nh = m && (m.naturalHeight || m.videoHeight);
    aspect.current = nw && nh ? nw / nh : cur?.item?.aspect || 1;
    // live pieces are web pages → give them a real browser-shaped window, not the cover's shape
    if (cur?.item?.interactive) aspect.current = cur.item.liveAspect || LB.liveAspect;
  };
  // size the piece as big as fits on screen in its own shape — the panel hugs it
  const fit = () => {
    const panel = panelRef.current, box = boxRef.current, head = closeRef.current;
    if (!panel || !box || !cur) return;
    const vw = window.innerWidth, vh = window.innerHeight;
    const m = Math.min(LB.marginMax, Math.max(LB.marginMin, vw * LB.margin));
    const cs = getComputedStyle(panel);
    const padX = parseFloat(cs.paddingLeft) + parseFloat(cs.paddingRight);
    const padY = parseFloat(cs.paddingTop) + parseFloat(cs.paddingBottom);
    const headH = head.offsetHeight + parseFloat(getComputedStyle(head).marginBottom || 0);
    const availW = vw - 2 * m - padX, availH = vh - 2 * m - padY - headH;
    // phones: a live page just fills the space it gets
    const a = cur.item.interactive && vw < LB.liveFillBelow ? availW / availH : aspect.current;
    const w = Math.min(availW, availH * a), h = w / a;
    box.style.width = Math.round(w) + "px"; box.style.height = Math.round(h) + "px";
  };
  // the real media reports a different shape (e.g. a video's first frame) → refit
  const onMedia = (e) => {
    const t = e.currentTarget;
    const nw = t.naturalWidth || t.videoWidth, nh = t.naturalHeight || t.videoHeight;
    if (nw && nh && Math.abs(nw / nh - aspect.current) > 0.01) { aspect.current = nw / nh; fit(); }
  };

  // the pop: dir 1 = open, -1 = close
  // The panel itself is cut out in pixels: its edge is a ragged, flickering
  // pixel border (clip-path polygon on the 11px grid) that settles into a clean
  // rectangle. A few heat pixels flicker INSIDE the white box only.
  const play = (dir) => new Promise((done) => {
    const bg = bgRef.current, panel = panelRef.current, fx = fxRef.current;
    const ins = [...panel.querySelectorAll(".plb__in")];
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const D = reduce ? 1 : dir > 0 ? LB.open : LB.close;
    const u = LB.unit;
    const css = getComputedStyle(document.documentElement);
    const cols = HEAT.map((v, i) => css.getPropertyValue(v).trim() || FALLBACK[i]);
    const P = { w: panel.offsetWidth, h: panel.offsetHeight };
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    fx.width = P.w * dpr; fx.height = P.h * dpr;
    const g = fx.getContext("2d");
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    const snap = (v) => Math.round(v / u) * u;
    let t0 = 0, lastFx = 0, bite = { t: [], r: [], b: [], l: [] }, dots = [];

    // how many cells each edge cell is bitten in (0 … max), re-rolled ~20× a second
    const roll = (n, max) => Array.from({ length: n }, () => {
      const r = Math.random();
      return r < 0.55 ? 0 : Math.min(max, 1 + Math.floor(Math.random() * max));
    });

    const frame = (now) => {
      if (!t0) t0 = now;
      const p = Math.min(1, (now - t0) / D);
      const k = dir > 0 ? popOut(p) : 1 - easeIn(p);
      const s = LB.start + (1 - LB.start) * k;
      const sh = LB.start + (1 - LB.start) * (dir > 0 ? popOut(Math.max(0, p - 0.06) / 0.94) : 1 - easeIn(Math.min(1, p * 1.08)));
      const w = Math.max(u * 2, snap(P.w * s)), h = Math.max(u * 2, snap(P.h * sh));
      const x = snap((P.w - w) / 2), y = snap((P.h - h) / 2);
      const nx = Math.round(w / u), ny = Math.round(h / u);
      const fade = reduce ? 0 : Math.pow(1 - (dir > 0 ? p : 1 - p), 1.3);   // ragged while moving, clean when settled
      const max = Math.round(LB.ragged * fade);

      bg.style.opacity = dir > 0 ? Math.min(1, p * 2.2) : Math.min(1, (1 - p) * 1.8);   // only the backdrop fades — the panel stays solid

      if (now - lastFx > 50 || bite.t.length !== nx || bite.r.length !== ny) {
        lastFx = now;
        bite = { t: roll(nx, max), b: roll(nx, max), r: roll(ny, max), l: roll(ny, max) };
        // heat pixels inside the box (cells), a few, gone as it settles
        dots = [];
        const m = Math.round(nx * ny * LB.pixels * fade);
        for (let i = 0; i < m; i++) dots.push([x + (Math.random() * nx | 0) * u, y + (Math.random() * ny | 0) * u, cols[Math.random() * 5 | 0], 0.45 + Math.random() * 0.45]);
        // edge cells just inside the border get a heat tint now and then
        const e = Math.round((nx + ny) * 2 * LB.edge * fade);
        for (let i = 0; i < e; i++) {
          const side = Math.random() * 4 | 0, d = (Math.random() * (max + 2) | 0) * u;
          const cx = side < 2 ? x + (Math.random() * nx | 0) * u : side === 2 ? x + d : x + w - u - d;
          const cy = side >= 2 ? y + (Math.random() * ny | 0) * u : side === 0 ? y + d : y + h - u - d;
          dots.push([cx, cy, cols[Math.random() * 5 | 0], 0.5 + Math.random() * 0.4]);
        }
        // glitch strip: one row of the box slides sideways (inside the box)
        if (fade > 0.15 && Math.random() < LB.glitch) {
          const gy = y + (Math.random() * ny | 0) * u, sx = Math.round((Math.random() - 0.5) * 2 * LB.glitchPx);
          for (let gx = 0; gx < nx; gx++) if (Math.random() < 0.35) dots.push([x + gx * u + sx, gy, cols[Math.random() * 5 | 0], 0.6]);
        }
      }

      // the panel's own outline, stepped on the grid
      if (max > 0) {
        const pts = [];
        for (let i = 0; i < nx; i++) { const d = bite.t[i] * u; pts.push(`${x + i * u}px ${y + d}px`, `${x + (i + 1) * u}px ${y + d}px`); }
        for (let j = 0; j < ny; j++) { const d = bite.r[j] * u; pts.push(`${x + w - d}px ${y + j * u}px`, `${x + w - d}px ${y + (j + 1) * u}px`); }
        for (let i = nx - 1; i >= 0; i--) { const d = bite.b[i] * u; pts.push(`${x + (i + 1) * u}px ${y + h - d}px`, `${x + i * u}px ${y + h - d}px`); }
        for (let j = ny - 1; j >= 0; j--) { const d = bite.l[j] * u; pts.push(`${x + d}px ${y + (j + 1) * u}px`, `${x + d}px ${y + j * u}px`); }
        panel.style.clipPath = `polygon(${pts.join(",")})`;
      } else {
        panel.style.clipPath = `inset(${y}px ${P.w - x - w}px ${P.h - y - h}px ${x}px)`;
      }

      // heat pixels — drawn on a canvas inside the panel, so the clip keeps them in the box
      g.clearRect(0, 0, P.w, P.h);
      for (const [cx, cy, c, a] of dots) { g.globalAlpha = a * Math.min(1, fade * 1.6); g.fillStyle = c; g.fillRect(cx, cy, u, u); }
      g.globalAlpha = 1;

      // a small sideways jump of the whole box now and then
      panel.style.transform = fade > 0.25 && Math.random() < LB.glitch * 0.5
        ? `translateX(${(Math.random() < 0.5 ? -1 : 1) * Math.round(LB.glitchPx * (0.4 + Math.random() * 0.6))}px)` : "";

      // content shows once it's nearly open
      const c = dir > 0 ? Math.max(0, (p - 0.5) / 0.5) : Math.max(0, 1 - p * 2.5);
      ins.forEach((el, i) => {
        const ci = Math.max(0, Math.min(1, c * 1.2 - i * 0.12));
        el.style.opacity = ci; el.style.transform = `translateY(${(1 - ci) * 12}px)`;
      });

      if (p < 1) anim.current = requestAnimationFrame(frame);
      else {
        g.clearRect(0, 0, P.w, P.h);
        panel.style.transform = "";
        if (dir > 0) panel.style.clipPath = "";
        done();
      }
    };
    cancelAnimationFrame(anim.current);
    anim.current = requestAnimationFrame(frame);
  });

  // open
  useEffect(() => {
    if (!cur) return;
    const html = document.documentElement;
    const sbw = window.innerWidth - html.clientWidth;
    html.style.overflow = "hidden";
    if (sbw) html.style.paddingRight = sbw + "px";
    readAspect();
    fit();
    const panel = panelRef.current;
    panel.style.clipPath = "inset(50%)";
    play(1);
    const v = panel.querySelector("video");
    if (v) v.play().catch(() => {});
    setTimeout(() => closeRef.current?.querySelector("button, a")?.focus({ preventScroll: true }), 50);
    window.addEventListener("resize", fit);
    return () => window.removeEventListener("resize", fit);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cur]);

  // ---- video with sound (item.videoSound): started inside the click (see playLightbox.js),
  //      adopted here, so it plays with its voice on. If a browser still says no, a clear
  //      "Tap for sound" chip sits on the video. ----
  const [vidMuted, setVidMuted] = useState(true);
  const slotRef = useRef(null);
  useEffect(() => {
    if (!cur || !cur.soundVideo) return;
    const v = cur.soundVideo, slot = slotRef.current;
    if (!slot) return;
    v.addEventListener("loadedmetadata", onMedia);
    slot.replaceWith(v);                    // the real <video> takes the slot's place in the box
    slotRef.current = v;
    let gone = false;
    (cur.soundPlay || v.play())
      .then(() => { if (!gone) { v.muted = false; setVidMuted(false); duck(true); } })
      .catch(() => { if (gone) return; v.muted = true; setVidMuted(true); v.play().catch(() => {}); });
    if (v.readyState >= 1) onMedia({ target: v });
    return () => { gone = true; v.removeEventListener("loadedmetadata", onMedia); duck(false); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cur]);
  const toggleVidSound = () => {
    const v = cur && cur.soundVideo;
    if (!v) return;
    v.muted = !v.muted;
    setVidMuted(v.muted);
    duck(!v.muted);
    if (!v.muted) v.play().catch(() => {});
  };

  // ---- zoom: scroll / pinch to zoom toward the pointer, drag to move, double-click to reset ----
  const [zoomPct, setZoomPct] = useState(100);
  const zoomApi = useRef({ reset: () => {} });
  useEffect(() => {
    if (!cur || cur.item.interactive) return;   // live pieces handle their own mouse / touch
    const box = boxRef.current;
    if (!box) return;
    let z = 1, tx = 0, ty = 0;            // target
    let cz = 1, cx = 0, cy = 0;           // current (eased)
    let raf = 0, lastPct = 100;
    const media = () => box.firstElementChild;
    const clamp = () => {
      const w = box.clientWidth, h = box.clientHeight;
      const mx = (z - 1) * w / 2, my = (z - 1) * h / 2;
      tx = Math.max(-mx, Math.min(mx, tx)); ty = Math.max(-my, Math.min(my, ty));
    };
    const loop = () => {
      raf = 0;
      cz += (z - cz) * LB.zoomEase; cx += (tx - cx) * LB.zoomEase; cy += (ty - cy) * LB.zoomEase;
      if (Math.abs(z - cz) < 0.001 && Math.abs(tx - cx) < 0.1 && Math.abs(ty - cy) < 0.1) { cz = z; cx = tx; cy = ty; }
      const m = media();
      if (m) m.style.transform = cz === 1 && cx === 0 && cy === 0 ? "" : `translate(${cx}px, ${cy}px) scale(${cz})`;
      const pct = Math.round(cz * 100);
      if (pct !== lastPct) { lastPct = pct; setZoomPct(pct); }
      box.dataset.zoomed = z > 1.01 ? "1" : "";
      if (cz !== z || cx !== tx || cy !== ty) raf = requestAnimationFrame(loop);
    };
    const kick = () => { if (!raf) raf = requestAnimationFrame(loop); };
    // zoom to `nz` keeping the point (px, py) — in box pixels from its centre — still
    const zoomAt = (nz, px, py) => {
      nz = Math.max(1, Math.min(LB.zoomMax, nz));
      tx = px - (px - tx) * (nz / z); ty = py - (py - ty) * (nz / z);
      z = nz; if (z === 1) { tx = 0; ty = 0; }
      clamp(); kick();
    };
    const local = (x, y) => { const r = box.getBoundingClientRect(); return [x - r.left - r.width / 2, y - r.top - r.height / 2]; };
    zoomApi.current.reset = () => { z = 1; tx = 0; ty = 0; kick(); };

    const wheel = (e) => {
      e.preventDefault();
      const d = e.deltaMode === 1 ? e.deltaY * 16 : e.deltaY;
      const [px, py] = local(e.clientX, e.clientY);
      zoomAt(z * Math.exp(-d * LB.zoomStep), px, py);
    };
    // pointers: one = drag (when zoomed), two = pinch
    const pts = new Map();
    let pinch = null, drag = null, lastTap = 0;
    const down = (e) => {
      if (e.button > 0) return;
      e.preventDefault();                                   // no native image drag / text selection — we pan instead
      box.setPointerCapture?.(e.pointerId);
      pts.set(e.pointerId, [e.clientX, e.clientY]);
      if (pts.size === 2) {
        const [a, b] = [...pts.values()];
        pinch = { d: Math.hypot(a[0] - b[0], a[1] - b[1]), z };
        drag = null;
      } else if (pts.size === 1) {
        drag = { x: e.clientX, y: e.clientY, tx, ty };
        // double-tap (touch) zooms in / back out
        if (e.pointerType !== "mouse") {
          const now = performance.now();
          if (now - lastTap < 300) { const [px, py] = local(e.clientX, e.clientY); zoomAt(z > 1.01 ? 1 : LB.dblZoom, px, py); lastTap = 0; }
          else lastTap = now;
        }
      }
      if (z > 1.01) box.classList.add("is-dragging");
    };
    const move = (e) => {
      if (!pts.has(e.pointerId)) return;
      pts.set(e.pointerId, [e.clientX, e.clientY]);
      if (pinch && pts.size >= 2) {
        const [a, b] = [...pts.values()];
        const d = Math.hypot(a[0] - b[0], a[1] - b[1]);
        const [px, py] = local((a[0] + b[0]) / 2, (a[1] + b[1]) / 2);
        zoomAt(pinch.z * (d / pinch.d), px, py);
      } else if (drag && z > 1.01) {
        tx = drag.tx + (e.clientX - drag.x); ty = drag.ty + (e.clientY - drag.y);
        clamp(); kick();
      }
    };
    const up = (e) => {
      pts.delete(e.pointerId);
      if (pts.size < 2) pinch = null;
      if (pts.size === 1) { const [p] = [...pts.values()]; drag = { x: p[0], y: p[1], tx, ty }; }
      if (pts.size === 0) { drag = null; box.classList.remove("is-dragging"); }
    };
    const dbl = (e) => { const [px, py] = local(e.clientX, e.clientY); zoomAt(z > 1.01 ? 1 : LB.dblZoom, px, py); };
    const resize = () => zoomApi.current.reset();

    box.addEventListener("wheel", wheel, { passive: false });
    box.addEventListener("pointerdown", down);
    box.addEventListener("pointermove", move);
    box.addEventListener("pointerup", up);
    box.addEventListener("pointercancel", up);
    box.addEventListener("dblclick", dbl);
    const noDrag = (e) => e.preventDefault();             // the browser's own "drag the picture" never starts
    box.addEventListener("dragstart", noDrag);
    window.addEventListener("resize", resize);
    return () => {
      cancelAnimationFrame(raf);
      box.removeEventListener("wheel", wheel);
      box.removeEventListener("pointerdown", down);
      box.removeEventListener("pointermove", move);
      box.removeEventListener("pointerup", up);
      box.removeEventListener("pointercancel", up);
      box.removeEventListener("dblclick", dbl);
      box.removeEventListener("dragstart", noDrag);
      window.removeEventListener("resize", resize);
      setZoomPct(100);
    };
  }, [cur]);

  const close = () => {
    if (!cur || busy.current) return;
    busy.current = true;
    play(-1).then(() => {
      const html = document.documentElement;
      html.style.overflow = ""; html.style.paddingRight = "";
      const { el, kb } = cur;
      setCur(null); busy.current = false;
      closeLightbox();
      if (kb) el?.focus?.({ preventScroll: true });   // back to the card only when opened from the keyboard
    });
  };

  useEffect(() => {
    if (!cur) return;
    const key = (e) => { if (e.key === "Escape") close(); };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  });

  if (!cur) return null;
  const it = cur.item;
  return (
    <div className="plb" ref={rootRef} data-no-afk data-no-heat
      style={{ "--plb-dim": LB.dim, "--plb-blur": LB.blur + "px", "--plb-m": `clamp(${LB.marginMin}px, ${LB.margin * 100}vw, ${LB.marginMax}px)` }}>
      {/* dim + blur behind; a click here closes */}
      <div className="plb__bg" ref={bgRef} style={{ opacity: 0 }} onClick={close} />
      <div className="plb__panel" ref={panelRef} role="dialog" aria-modal="true" aria-label={it.title}>
        <div className="plb__close plb__in" ref={closeRef} style={{ opacity: 0 }}>
          <PixelButton onClick={close} className="plb__x" aria-label="Close">
            <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
              <path d="M2 2l12 12M14 2L2 14" stroke="currentColor" strokeWidth="1.6" fill="none" />
            </svg>
          </PixelButton>
          {/* right side of the × row: zoom level + reset once zoomed; on touch screens a one-line tip */}
          <div className="plb__zoom" aria-live="polite">
            {it.videoSound && (
              <button type="button" className="plb__reset plb__sound" onClick={toggleVidSound} aria-pressed={!vidMuted}>
                {vidMuted ? "Sound off" : "Sound on"}
              </button>
            )}
            {it.interactive
              ? <span className="plb__tip plb__livetag">Live · go ahead, play with it</span>
              : zoomPct > 101
              ? <>
                  <span className="plb__pct">{zoomPct}%</span>
                  <button type="button" className="plb__reset" onClick={() => zoomApi.current.reset()}>Reset</button>
                </>
              : <span className="plb__tip">Pinch to zoom</span>}
          </div>
        </div>
        {/* heat pixels while it pops — inside the panel, so they stay in the white box */}
        <canvas className="plb__fx" ref={fxRef} aria-hidden="true" />
        <div className={`plb__box plb__in ${it.interactive ? "is-live" : ""}`} ref={boxRef} style={{ opacity: 0 }}>
          {it.interactive
            ? <iframe src={it.interactive} title={`${it.title} — live`} allow="autoplay; fullscreen" loading="eager"
                onLoad={(e) => {
                  // Esc inside the live piece still closes the pop-up (same site, so we can listen in)
                  try { e.currentTarget.contentWindow.addEventListener("keydown", (k) => { if (k.key === "Escape") close(); }); } catch { /* ignore */ }
                  // never show the live page's own scrollbars (it can still scroll with wheel / touch)
                  const f = e.currentTarget;
                  try {
                    const st = f.contentDocument.createElement("style");
                    st.textContent = "html,body{scrollbar-width:none;-ms-overflow-style:none}html::-webkit-scrollbar,body::-webkit-scrollbar,*::-webkit-scrollbar{display:none;width:0;height:0}";
                    f.contentDocument.head.appendChild(st);
                  } catch { /* ignore */ }
                  // `liveViewport` (px): show the piece exactly as it looks in a browser that wide — the frame is
                  // laid out at that size and shrunk to the window, so a small pop-up looks like the original, not cramped
                  if (it.liveViewport && f.clientWidth >= f.clientHeight) {   // landscape windows only (phones get the page's own layout)
                    const k = it.liveViewport / f.clientWidth;
                    if (k > 1.01) {
                      f.style.width = `${k * 100}%`;
                      f.style.height = `${k * 100}%`;
                      f.style.transform = `scale(${1 / k})`;
                      f.style.transformOrigin = "0 0";
                    }
                    return;
                  }
                  // a piece bigger than the window (wide or tall) → scale the whole frame down so it fits with no
                  // scrolling. The iframe is made bigger and shrunk back with a transform, so the page inside keeps
                  // its own layout (centring with 100vw / 100vh still works) and clicks still land in the right place.
                  setTimeout(() => {
                    try {
                      const win = f.contentWindow, doc = f.contentDocument, d = doc.documentElement;
                      const vw = f.clientWidth, vh = f.clientHeight;
                      // the real content: elements smaller than the window (skips full-screen wrappers / canvases)
                      let l = Infinity, t = Infinity, r = -Infinity, btm = -Infinity;
                      const walk = (el, depth) => {
                        for (const c of el.children) {
                          const cs = win.getComputedStyle(c);
                          if (cs.display === "none" || cs.visibility === "hidden" || cs.position === "fixed") continue;
                          const q = c.getBoundingClientRect();
                          if (q.width < 2 || q.height < 2) continue;
                          if (q.width >= vw - 1 && q.height >= vh - 1 && depth < 4) { walk(c, depth + 1); continue; }   // a stage → look inside
                          l = Math.min(l, q.left); t = Math.min(t, q.top); r = Math.max(r, q.right); btm = Math.max(btm, q.bottom);
                        }
                      };
                      walk(doc.body, 0);
                      let w = r - l, h = btm - t;
                      if (!isFinite(w)) { w = d.scrollWidth; h = d.scrollHeight; }
                      w = Math.max(w + LB.liveBreathe * 2, d.scrollWidth > vw + 2 ? d.scrollWidth : 0);
                      h = Math.max(h + LB.liveBreathe * 2, d.scrollHeight > vh + 2 ? d.scrollHeight : 0);
                      const over = Math.max(w / vw, h / vh);
                      if (over > 1.01) {
                        f.style.width = `${over * 100}%`;
                        f.style.height = `${over * 100}%`;
                        f.style.transform = `scale(${1 / over})`;
                        f.style.transformOrigin = "0 0";
                        d.style.overflow = "hidden";
                      }
                    } catch { /* ignore */ }
                  }, 600);
                }} />
            : cur.soundVideo
            ? <span className="plb__vslot" ref={slotRef} />
            : it.video
            ? <video src={it.video} poster={it.poster} muted loop playsInline autoPlay preload="auto" draggable={false} onLoadedMetadata={onMedia} />
            : it.image ? <img src={it.image} alt={it.title} draggable={false} onLoad={onMedia} /> : null}
          {cur.soundVideo && vidMuted && (
            <button type="button" className="plb__tapsound" onClick={toggleVidSound}>Tap for sound</button>
          )}
        </div>
      </div>
    </div>
  );
}

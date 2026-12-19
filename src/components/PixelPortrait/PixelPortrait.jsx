import { useEffect, useRef } from "react";
import { heatColor } from "../HeatTrail/HeatTrail";
import "./PixelPortrait.css";

/* =========================================================
   PIXEL PORTRAIT — ripple void + speed stretch
   • Only reacts while the cursor MOVES (a still cursor = clean photo).
   • Moving over the person pushes pixels outward around the cursor,
     opening a small void the heat cursor shows through.
   • Stretched blocks get a glitchy heat tint (flickers at 14fps,
     blocks blink out, stray heat pixels pop along the edges).
   • Moving drags pixels along the path — slow = a little,
     fast = a lot, stretching out past the outline.
   • Everything is in crisp pixel blocks and snaps back.
   ========================================================= */
const CONFIG = {
  block: 5,            // px — pixel block size
  radius: 34,          // px — size of the ripple void around the cursor
  push: 0.75,          // how hard the ripple pushes pixels outward (× radius)
  energyGain: 0.05,    // how quickly movement opens the void (per px moved)
  energyFade: 0.86,    // how quickly it closes once you hold still (lower = faster)
  glitch: {
    fps: 14,           // choppy flicker rhythm
    jitter: 0.38,      // how much tint colours flicker
    holes: 0.16,       // share of tinted blocks that blink out each tick
    strays: 0.05,      // chance per tinted block of a stray pixel nearby
  },
  dragBand: 11,        // px — half-height of the dragged streak
  dragLength: 64,      // px — how far behind the cursor the drag reaches
  dragPower: 1.25,     // > 1 = fast moves stretch much more than slow ones
  dragAmount: 1.5,     // overall drag strength
  maxDrag: 170,        // px — longest stretch
  recover: 0.88,       // snap-back per frame (lower = faster)
  tint: 0.62,          // heat tint strength on the most-affected blocks (0 = none)
  tintFrom: 0.42,      // only blocks moved at least this much get tinted (higher = less colour)
};

export default function PixelPortrait({ src, alt, className = "", config, ...rest }) {
  const wrapRef = useRef(null);
  const imgRef = useRef(null);
  const canvasRef = useRef(null);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    // per-use overrides (e.g. the small hero photo uses finer blocks)
    const C = { ...CONFIG, ...config, glitch: { ...CONFIG.glitch, ...(config && config.glitch) } };

    const wrap = wrapRef.current, img = imgRef.current, canvas = canvasRef.current;
    const g = canvas.getContext("2d");
    const source = document.createElement("canvas");
    const sg = source.getContext("2d");
    const B = C.block;

    let cssW = 0, cssH = 0, dpr = 1, cols = 0, rows = 0;
    let dx = new Float32Array(0), dy = new Float32Array(0);
    let ready = false, raf = 0;
    const cur = { x: 0, y: 0, inside: false, amp: 0, energy: 0, last: null };
    const hash01 = (n) => { n = (n ^ 61) ^ (n >>> 16); n = Math.imul(n, 9); n ^= n >>> 4; n = Math.imul(n, 0x27d4eb2d); n ^= n >>> 15; return (n >>> 0) / 4294967296; };

    const setup = () => {
      if (!img.naturalWidth) return;
      cssW = img.clientWidth; cssH = img.clientHeight;
      if (!cssW || !cssH) return;
      dpr = Math.min(2, window.devicePixelRatio || 1);
      canvas.width = source.width = Math.round(cssW * dpr);
      canvas.height = source.height = Math.round(cssH * dpr);
      sg.clearRect(0, 0, source.width, source.height);
      sg.drawImage(img, 0, 0, source.width, source.height);
      cols = Math.ceil(cssW / B);
      rows = Math.ceil(cssH / B);
      dx = new Float32Array(cols * rows);
      dy = new Float32Array(cols * rows);
      ready = true;
    };

    const css = getComputedStyle(document.documentElement);
    const tintColor = (w) => heatColor(0.16 + 0.72 * w)?.[1] || css.getPropertyValue("--heat-1");

    /* ---------- one frame ---------- */
    const frame = (now) => {
      raf = 0;
      if (!ready) return;

      // the void only exists while moving: energy comes from movement and fades when still
      cur.energy *= C.energyFade;
      if (!cur.inside) cur.energy *= 0.7;
      const goal = Math.min(1, cur.energy);
      cur.amp += (goal - cur.amp) * 0.35;
      if (cur.amp < 0.01 && cur.energy < 0.01) { cur.amp = 0; cur.energy = 0; }
      const tick = Math.floor(now / (1000 / C.glitch.fps));

      // drag field relaxes back
      let dragging = false;
      for (let k = 0; k < dx.length; k++) {
        if (dx[k] === 0 && dy[k] === 0) continue;
        dx[k] *= C.recover; dy[k] *= C.recover;
        if (Math.abs(dx[k]) < 0.4 && Math.abs(dy[k]) < 0.4) dx[k] = dy[k] = 0;
        else dragging = true;
      }

      if (!dragging && cur.amp === 0) {          // nothing happening → sharp <img>
        wrap.classList.remove("is-distorting");
        return;
      }

      g.globalCompositeOperation = "source-over";
      g.globalAlpha = 1;
      g.clearRect(0, 0, canvas.width, canvas.height);
      g.drawImage(source, 0, 0);

      const R = C.radius, zone = R * 1.7, bp = B * dpr;
      const tints = [];                         // [x, y, w] drawn after all blocks move

      for (let j = 0; j < rows; j++) {
        for (let i = 0; i < cols; i++) {
          const k = j * cols + i;
          const cx = (i + 0.5) * B, cy = (j + 0.5) * B;

          // ripple: pull the sample toward the cursor → pixels pushed outward, void in the middle
          let sx = cx, sy = cy, wr = 0, voided = false;
          if (cur.amp > 0) {
            const ox = cx - cur.x, oy = cy - cur.y, d = Math.hypot(ox, oy);
            if (d < zone) {
              wr = 1 - d / zone;
              const h = cur.amp * R * C.push * Math.pow(wr, 0.9) * 1.6;
              if (d < h * 0.55) voided = true;
              else if (d > 0) { sx -= (ox / d) * h; sy -= (oy / d) * h; }
            }
          }
          // drag: sample from further back along the movement
          const fx = dx[k], fy = dy[k];
          sx -= fx; sy -= fy;

          const moved = voided || Math.abs(sx - cx) >= B * 0.5 || Math.abs(sy - cy) >= B * 0.5;
          if (!moved) continue;

          const x = i * bp, y = j * bp;
          g.clearRect(x, y, bp, bp);
          if (voided) continue;                 // the hole: the heat cursor behind shows through
          // snap the sample to whole blocks → crisp pixel steps
          const qx = Math.round((sx - B / 2) / B) * bp, qy = Math.round((sy - B / 2) / B) * bp;
          g.drawImage(source, qx, qy, bp, bp, x, y, bp, bp);

          const wd = Math.min(1, Math.hypot(fx, fy) / (C.maxDrag * 0.3));
          const w = Math.max(wr * cur.amp, wd);
          if (w > C.tintFrom) tints.push(x, y, w, k);
        }
      }

      // glitchy heat tint on the stretched blocks
      if (C.tint > 0 && tints.length) {
        const G = C.glitch, strays = [];
        g.globalCompositeOperation = "source-atop";
        g.globalAlpha = C.tint;
        for (let n = 0; n < tints.length; n += 4) {
          const k = tints[n + 3], h1 = hash01(k * 31 + tick * 7919), h2 = hash01(k * 17 + tick * 104729);
          if (h1 < G.holes) continue;                                   // blinks out this tick
          g.fillStyle = tintColor(Math.max(0, Math.min(1, tints[n + 2] + (h2 - 0.5) * G.jitter)));
          g.fillRect(tints[n], tints[n + 1], bp, bp);
          if (h2 < G.strays) strays.push(tints[n] + (h1 < 0.5 ? -bp : bp) * (1 + ((h2 * 40) | 0) % 2), tints[n + 1] + ((h2 * 100) % 1 < 0.5 ? -bp : bp), tints[n + 2]);
        }
        // strays pop just outside the stretched shape
        g.globalCompositeOperation = "source-over";
        g.globalAlpha = 1;
        for (let n = 0; n < strays.length; n += 3) {
          g.fillStyle = tintColor(strays[n + 2]);
          g.fillRect(strays[n], strays[n + 1], bp, bp);
        }
      }

      wrap.classList.add("is-distorting");
      raf = requestAnimationFrame(frame);
    };
    const kick = () => { if (!raf) raf = requestAnimationFrame(frame); };

    /* ---------- input ---------- */
    const local = (clientX, clientY) => {
      const r = canvas.getBoundingClientRect();
      const s = r.width / cssW || 1;
      return [(clientX - r.left) / s, (clientY - r.top) / s];
    };

    const track = (clientX, clientY) => {
      if (!ready) setup();
      if (!ready) return;
      const [x, y] = local(clientX, clientY);
      cur.x = x; cur.y = y; cur.inside = true;

      if (cur.last) {
        const vx = x - cur.last.x, vy = y - cur.last.y, speed = Math.hypot(vx, vy);
        cur.energy = Math.min(1.4, cur.energy + speed * C.energyGain);   // movement opens the void
        if (speed > 0.5) {
          const ux = vx / speed, uy = vy / speed;
          const L = C.dragLength, T = C.dragBand, reach = L + T;
          const strength = Math.pow(speed, C.dragPower) * C.dragAmount;   // fast ≫ slow
          const c0 = Math.max(0, Math.floor((x - reach) / B)), c1 = Math.min(cols - 1, Math.ceil((x + reach) / B));
          const r0 = Math.max(0, Math.floor((y - reach) / B)), r1 = Math.min(rows - 1, Math.ceil((y + reach) / B));
          for (let j = r0; j <= r1; j++) {
            for (let i = c0; i <= c1; i++) {
              const ox = (i + 0.5) * B - x, oy = (j + 0.5) * B - y;
              const along = ox * ux + oy * uy, across = -ox * uy + oy * ux;
              if (along > T) continue;                                   // only behind the cursor
              const taper = Math.exp(-(along * along) / (2 * L * L));
              const w = taper * Math.exp(-(across * across) / (2 * T * T * (0.35 + 0.65 * taper)));
              if (w < 0.04) continue;
              const k = j * cols + i, m = strength * w;
              dx[k] = Math.max(-C.maxDrag, Math.min(C.maxDrag, dx[k] + ux * m));
              dy[k] = Math.max(-C.maxDrag, Math.min(C.maxDrag, dy[k] + uy * m));
            }
          }
        }
      }
      cur.last = { x, y };
      kick();
    };
    const leave = () => { cur.inside = false; cur.last = null; kick(); };

    const onPointerMove = (e) => { if (e.pointerType !== "touch") track(e.clientX, e.clientY); };
    const onPointerLeave = (e) => { if (e.pointerType !== "touch") leave(); };
    const onTouch = (e) => { const t = e.touches[0]; if (t) track(t.clientX, t.clientY); };

    if (img.complete) setup(); else img.addEventListener("load", setup, { once: true });
    const ro = new ResizeObserver(() => { ready = false; setup(); });
    ro.observe(img);
    wrap.addEventListener("pointermove", onPointerMove);
    wrap.addEventListener("pointerleave", onPointerLeave);
    wrap.addEventListener("touchstart", onTouch, { passive: true });
    wrap.addEventListener("touchmove", onTouch, { passive: true });
    wrap.addEventListener("touchend", leave, { passive: true });
    wrap.addEventListener("touchcancel", leave, { passive: true });
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      wrap.removeEventListener("pointermove", onPointerMove);
      wrap.removeEventListener("pointerleave", onPointerLeave);
      wrap.removeEventListener("touchstart", onTouch);
      wrap.removeEventListener("touchmove", onTouch);
      wrap.removeEventListener("touchend", leave);
      wrap.removeEventListener("touchcancel", leave);
      wrap.classList.remove("is-distorting");
    };
  }, [src]);

  return (
    <div ref={wrapRef} className={`pxp ${className}`} {...rest}>
      <img ref={imgRef} className="pxp__img" src={src} alt={alt} draggable="false" />
      <canvas ref={canvasRef} className="pxp__canvas" aria-hidden="true" />
    </div>
  );
}

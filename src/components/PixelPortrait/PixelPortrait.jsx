import { useEffect, useRef } from "react";
import { heatField, heatColor, heatJitter, onHeatFrame } from "../HeatTrail/HeatTrail";
import "./PixelPortrait.css";

/* =========================================================
   PIXEL PORTRAIT — thermal pixel hover
   Where the heat cursor touches the person, their own pixels
   turn into a pixelated thermal image in the heat palette
   (brightness + heat → navy / blue / red / yellow / lime) and
   get stretched a little along the movement, smearing just
   past the outline. Rings shimmer with the cursor's glitch.
   The image itself never moves.
   ========================================================= */
const CONFIG = {
  block: 4,          // px — grid of the stretch field
  bandHeight: 8,     // px — half-height of the stretch band
  bandLength: 30,    // px — how far the stretch reaches behind the cursor
  push: 2,           // stretch length for a given speed (small = subtle)
  maxShift: 60,      // px — longest stretch
  recover: 0.84,     // stretch fade per frame (lower = ends faster)
  brightness: 0.4,   // how much the person's own light/dark shows in the thermal colours
  minAlpha: 70,      // ignore near-transparent pixels (keeps the outline clean)
};

export default function PixelPortrait({ src, alt, className = "", ...rest }) {
  const wrapRef = useRef(null);
  const imgRef = useRef(null);
  const canvasRef = useRef(null);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const wrap = wrapRef.current, img = imgRef.current, canvas = canvasRef.current;
    const g = canvas.getContext("2d");
    const source = document.createElement("canvas");
    const sg = source.getContext("2d");

    let cssW = 0, cssH = 0, dpr = 1, cols = 0, rows = 0;
    let dx = new Float32Array(0), dy = new Float32Array(0);
    let px = null, pxW = 0, pxH = 0;   // image pixels at CSS size, for sampling
    let last = null, ready = false, scheduled = 0, streakActive = false;

    const setup = () => {
      if (!img.naturalWidth) return;
      cssW = img.clientWidth; cssH = img.clientHeight;
      if (!cssW || !cssH) return;
      dpr = Math.min(2, window.devicePixelRatio || 1);
      canvas.width = source.width = Math.round(cssW * dpr);
      canvas.height = source.height = Math.round(cssH * dpr);
      sg.clearRect(0, 0, source.width, source.height);
      sg.drawImage(img, 0, 0, source.width, source.height);

      // small copy for reading colours
      const sm = document.createElement("canvas");
      pxW = sm.width = Math.round(cssW); pxH = sm.height = Math.round(cssH);
      const smg = sm.getContext("2d", { willReadFrequently: true });
      smg.drawImage(img, 0, 0, pxW, pxH);
      px = smg.getImageData(0, 0, pxW, pxH).data;

      cols = Math.ceil(cssW / CONFIG.block);
      rows = Math.ceil(cssH / CONFIG.block);
      dx = new Float32Array(cols * rows);
      dy = new Float32Array(cols * rows);
      ready = true;
    };

    const shiftAt = (x, y) => {
      const i = Math.floor(x / CONFIG.block), j = Math.floor(y / CONFIG.block);
      if (i < 0 || j < 0 || i >= cols || j >= rows) return [0, 0];
      const k = j * cols + i;
      return [dx[k], dy[k]];
    };

    // is any heat over the portrait right now?
    const heatOverMe = (r) => {
      const F = heatField;
      if (!F.alive || !F.heat) return false;
      const c0 = Math.max(0, Math.floor(r.left / F.cell)), c1 = Math.min(F.cols - 1, Math.ceil(r.right / F.cell));
      const r0 = Math.max(0, Math.floor(r.top / F.cell)), r1 = Math.min(F.rows - 1, Math.ceil(r.bottom / F.cell));
      for (let j = r0; j <= r1; j++)
        for (let i = c0; i <= c1; i++) if (F.heat[j * F.cols + i] >= 0.12) return true;
      return false;
    };

    const render = () => {
      scheduled = 0;
      if (!ready) return;
      const r = canvas.getBoundingClientRect();
      const hasHeat = heatOverMe(r);

      // fade the stretch field
      streakActive = false;
      for (let k = 0; k < dx.length; k++) {
        if (dx[k] === 0 && dy[k] === 0) continue;
        dx[k] *= CONFIG.recover; dy[k] *= CONFIG.recover;
        if (Math.abs(dx[k]) < 0.5 && Math.abs(dy[k]) < 0.5) dx[k] = dy[k] = 0;
        else streakActive = true;
      }

      if (!hasHeat) {                       // nothing here → sharp <img>, no drawing
        wrap.classList.remove("is-distorting");
        if (streakActive) schedule();
        return;
      }

      g.clearRect(0, 0, canvas.width, canvas.height);
      g.drawImage(source, 0, 0);

      // thermal pixels wherever the heat touches the person
      const F = heatField;
      const s = r.width / cssW || 1;                 // zero-gravity camera scale
      const S = canvas.width / r.width;              // screen px → canvas px
      const c0 = Math.max(0, Math.floor(r.left / F.cell)), c1 = Math.min(F.cols - 1, Math.ceil(r.right / F.cell));
      const r0 = Math.max(0, Math.floor(r.top / F.cell)), r1 = Math.min(F.rows - 1, Math.ceil(r.bottom / F.cell));
      for (let j = r0; j <= r1; j++) {
        for (let i = c0; i <= c1; i++) {
          const k = j * F.cols + i;
          const h = F.heat[k];
          if (h < 0.12) continue;
          // cell centre in the image's own coordinates
          const lx = ((i + 0.5) * F.cell - r.left) / s, ly = ((j + 0.5) * F.cell - r.top) / s;
          const [sx, sy] = shiftAt(lx, ly);
          const qx = Math.round(lx - sx), qy = Math.round(ly - sy);   // stretched sample point
          if (qx < 0 || qy < 0 || qx >= pxW || qy >= pxH) continue;
          const p = (qy * pxW + qx) * 4;
          if (px[p + 3] < CONFIG.minAlpha) continue;                    // empty → leave the background trail
          const lum = (0.299 * px[p] + 0.587 * px[p + 1] + 0.114 * px[p + 2]) / 255;
          const t = h * (1 - CONFIG.brightness) + lum * CONFIG.brightness + heatJitter(k) * 0.03 * F.still;
          const band = heatColor(Math.max(0.12, t));
          if (!band) continue;
          g.fillStyle = band[1];
          g.fillRect((i * F.cell - r.left) * S, (j * F.cell - r.top) * S, F.cell * S + 0.5, F.cell * S + 0.5);
        }
      }

      wrap.classList.add("is-distorting");
      if (streakActive) schedule();
    };
    const schedule = () => { if (!scheduled) scheduled = requestAnimationFrame(render); };

    /* ---------- stretch input ---------- */
    const onMove = (e) => {
      if (e.pointerType === "touch") return;               // touches handled by onTouch
      if (!ready) setup();
      if (!ready) return;
      const r = canvas.getBoundingClientRect();
      const s = r.width / cssW || 1;
      const x = (e.clientX - r.left) / s, y = (e.clientY - r.top) / s;
      if (!last) { last = { x, y }; return; }
      const vx = x - last.x, vy = y - last.y;
      last = { x, y };
      const speed = Math.hypot(vx, vy);
      if (speed < 0.5) return;
      const ux = vx / speed, uy = vy / speed;
      const L = CONFIG.bandLength, T = CONFIG.bandHeight, b = CONFIG.block, reach = L + T;
      const c0 = Math.max(0, Math.floor((x - reach) / b)), c1 = Math.min(cols - 1, Math.ceil((x + reach) / b));
      const r0 = Math.max(0, Math.floor((y - reach) / b)), r1 = Math.min(rows - 1, Math.ceil((y + reach) / b));
      for (let j = r0; j <= r1; j++) {
        for (let i = c0; i <= c1; i++) {
          const ox = (i + 0.5) * b - x, oy = (j + 0.5) * b - y;
          const along = ox * ux + oy * uy, across = -ox * uy + oy * ux;
          if (along > T * 0.5) continue;
          const taper = Math.exp(-(along * along) / (2 * L * L));
          const w = taper * Math.exp(-(across * across) / (2 * T * T * (0.35 + 0.65 * taper)));
          if (w < 0.04) continue;
          const k = j * cols + i, m = speed * CONFIG.push * w;
          dx[k] = Math.max(-CONFIG.maxShift, Math.min(CONFIG.maxShift, dx[k] + ux * m));
          dy[k] = Math.max(-CONFIG.maxShift, Math.min(CONFIG.maxShift, dy[k] + uy * m));
        }
      }
      schedule();
    };
    const onLeave = () => { last = null; };
    // phones: dragging a thumb over the photo stretches it too
    const onTouch = (e) => { const t = e.touches[0]; if (t) onMove({ clientX: t.clientX, clientY: t.clientY }); };

    if (img.complete) setup(); else img.addEventListener("load", setup, { once: true });
    const ro = new ResizeObserver(() => { ready = false; setup(); });
    ro.observe(img);
    wrap.addEventListener("pointermove", onMove);
    wrap.addEventListener("pointerleave", onLeave);
    wrap.addEventListener("touchmove", onTouch, { passive: true });
    wrap.addEventListener("touchend", onLeave, { passive: true });
    const offHeat = onHeatFrame(schedule);   // redraw whenever the heat updates
    return () => {
      cancelAnimationFrame(scheduled);
      ro.disconnect();
      offHeat();
      wrap.removeEventListener("pointermove", onMove);
      wrap.removeEventListener("pointerleave", onLeave);
      wrap.removeEventListener("touchmove", onTouch);
      wrap.removeEventListener("touchend", onLeave);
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

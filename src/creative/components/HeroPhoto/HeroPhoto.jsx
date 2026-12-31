import { useEffect, useRef } from "react";
import PixelPortrait from "../PixelPortrait/PixelPortrait";
import "./HeroPhoto.css";

/* =========================================================
   HERO PHOTO — small square photo (centred above the title), with an optional caption
   • Mouse: hover grows the photo 50%. Touch: tap grows it, tap it again
     (or tap anywhere else) to shrink it back.
   • While it grows (and shrinks back) a short heat-map glitch runs:
     heat pixels crawl along the moving edge, a few stray pixels pop
     outside it, and thin slices of the photo jump sideways.
   • Moving the cursor over it = the PixelPortrait ripple/heat glitch.
   ========================================================= */
const FX = {
  cell: 4,          // px — glitch pixel size
  duration: 420,    // ms — how long the grow glitch lasts
  fps: 16,          // choppy flicker rhythm
  edge: 0.2,        // chance a cell on the outer edge lights up (fades inward)
  depth: 3,         // cells — how deep the edge band reaches
  inner: 0.01,      // sparse heat cells inside the photo
  strays: 0.03,     // stray cells just outside the edge
  slices: 1,        // photo slices that jump sideways per tick
  shift: 3,         // px — max slice jump
  notch: 0.1,       // chance an edge step of the photo gets bitten in (ragged pixel edge)
  notchDepth: 1,    // cells — deepest bite
};

/* ragged, pixel-stepped outline for the photo while it glitches (bites go inward only) */
function raggedClip(w, h, C, p) {
  const bite = () => (Math.random() < p ? C * (1 + ((Math.random() * FX.notchDepth) | 0)) : 0);
  const pts = [];
  for (let x = 0; x < w; x += C) { const d = bite(); pts.push([x, d], [Math.min(w, x + C), d]); }
  for (let y = 0; y < h; y += C) { const d = bite(); pts.push([w - d, y], [w - d, Math.min(h, y + C)]); }
  for (let x = w; x > 0; x -= C) { const d = bite(); pts.push([x, h - d], [Math.max(0, x - C), h - d]); }
  for (let y = h; y > 0; y -= C) { const d = bite(); pts.push([d, y], [d, Math.max(0, y - C)]); }
  return `polygon(${pts.map(([x, y]) => `${x.toFixed(1)}px ${y.toFixed(1)}px`).join(",")})`;
}
// finer ripple glitch for this small photo (the big portrait uses the defaults)
const RIPPLE = { block: 3, radius: 12, dragBand: 5, dragLength: 22, maxDrag: 40, dragAmount: 0.8, energyGain: 0.03, tint: 0.35 };

export default function HeroPhoto({ src, alt, caption, ...rest }) {
  const rootRef = useRef(null);
  const photoRef = useRef(null);
  const canvasRef = useRef(null);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const root = rootRef.current, photo = photoRef.current, canvas = canvasRef.current;
    const g = canvas.getContext("2d");
    const css = getComputedStyle(document.documentElement);
    const heat = ["--heat-1", "--heat-2", "--heat-3", "--heat-4"].map((v) => css.getPropertyValue(v).trim() || "#E0492A");
    let raf = 0, until = 0, lastTick = -1, dpr = 1;

    const size = () => {
      const r = canvas.getBoundingClientRect();
      dpr = Math.min(2, window.devicePixelRatio || 1);
      canvas.width = Math.round(r.width * dpr);
      canvas.height = Math.round(r.height * dpr);
    };

    const frame = (now) => {
      raf = 0;
      const left = until - now;
      if (left <= 0) { g.clearRect(0, 0, canvas.width, canvas.height); photo.style.clipPath = ""; return; }
      raf = requestAnimationFrame(frame);
      const tick = Math.floor(now / (1000 / FX.fps));
      if (tick === lastTick) return;
      lastTick = tick;

      const k = left / FX.duration;                // 1 → 0
      const amt = Math.sin(Math.PI * Math.min(1, (1 - k) * 1.15)) * 0.6 + k * 0.4;
      const cr = canvas.getBoundingClientRect(), pr = photo.getBoundingClientRect();
      const C = FX.cell, s = dpr;
      const px = pr.left - cr.left, py = pr.top - cr.top, pw = pr.width, ph = pr.height;
      g.clearRect(0, 0, canvas.width, canvas.height);

      // the photo's own edge goes ragged: random pixel bites, re-rolled every tick
      photo.style.clipPath = raggedClip(photo.offsetWidth, photo.offsetHeight, C, FX.notch * amt);

      // slices of the photo jump sideways
      const img = photo.querySelector("img");
      if (img && img.complete) {
        for (let n = 0; n < FX.slices; n++) {
          if (Math.random() > amt) continue;
          const h = C * (1 + ((Math.random() * 3) | 0));
          const y = py + Math.floor((Math.random() * (ph - h)) / C) * C;
          const sh = (Math.random() < 0.5 ? -1 : 1) * Math.ceil(Math.random() * FX.shift);
          const sy = ((y - py) / ph) * img.naturalHeight, sH = (h / ph) * img.naturalHeight;
          g.drawImage(img, 0, sy, img.naturalWidth, sH, (px + sh) * s, y * s, pw * s, h * s);
        }
      }

      // heat cells: edge band (strongest at the edge) + sparse inside + strays outside
      const cols = Math.ceil(cr.width / C), rows = Math.ceil(cr.height / C);
      for (let j = 0; j < rows; j++) {
        for (let i = 0; i < cols; i++) {
          const x = i * C, y = j * C, cx = x + C / 2, cy = y + C / 2;
          const inside = cx > px && cx < px + pw && cy > py && cy < py + ph;
          let p;
          if (inside) {
            const d = Math.min(cx - px, px + pw - cx, cy - py, py + ph - cy) / C;   // cells from edge
            p = d < FX.depth ? FX.edge * (1 - d / FX.depth) : FX.inner;
          } else {
            const ox = Math.max(px - cx, cx - (px + pw), 0), oy = Math.max(py - cy, cy - (py + ph), 0);
            const d = Math.max(ox, oy) / C;
            p = d < 2.2 ? FX.strays * (1 - d / 2.2) : 0;
          }
          if (Math.random() >= p * amt) continue;
          g.fillStyle = heat[(Math.random() * heat.length) | 0];
          g.fillRect(x * s, y * s, (C - 0.5) * s, (C - 0.5) * s);
        }
      }
    };

    const burst = () => { size(); until = performance.now() + FX.duration; lastTick = -1; if (!raf) raf = requestAnimationFrame(frame); };

    // phones / tablets: tap the photo to grow it, tap it again (or anywhere else) to shrink it
    const onTap = (e) => {
      if (e.pointerType === "mouse") return;            // mouse uses hover
      root.classList.toggle("is-open");
      burst();
    };
    const onOutside = (e) => {
      if (!root.classList.contains("is-open") || root.contains(e.target)) return;
      root.classList.remove("is-open");
      burst();
    };
    root.addEventListener("pointerup", onTap);
    document.addEventListener("pointerdown", onOutside, true);
    root.addEventListener("mouseenter", burst);
    root.addEventListener("mouseleave", burst);
    root.addEventListener("focusin", burst);
    root.addEventListener("focusout", burst);
    window.addEventListener("resize", size);
    return () => {
      cancelAnimationFrame(raf);
      photo.style.clipPath = "";
      root.removeEventListener("mouseenter", burst);
      root.removeEventListener("mouseleave", burst);
      root.removeEventListener("focusin", burst);
      root.removeEventListener("focusout", burst);
      root.removeEventListener("pointerup", onTap);
      document.removeEventListener("pointerdown", onOutside, true);
      window.removeEventListener("resize", size);
    };
  }, []);

  return (
    <figure className="hero-photo" ref={rootRef} {...rest}>
      <div className="hero-photo__img" ref={photoRef}>
        <PixelPortrait src={src} alt={alt} config={RIPPLE} />
      </div>
      <canvas className="hero-photo__fx" ref={canvasRef} aria-hidden="true" />
      {caption && <figcaption className="hero-photo__cap">{caption}</figcaption>}
    </figure>
  );
}

import { useEffect, useRef } from "react";

/* =========================================================
   COVER PIXELS — hover a project cover → pixel blocks
   build up at its corners / edges, coloured from the image
   underneath (its own tones, plus lighter tints and darker
   shades), flickering softly. Leave → they dissolve.
   Place inside .work-card__cover (position: relative).
   Tweak everything in CP below.
   ========================================================= */
export const CP = {
  blockVw: 0.0095,     // block size × screen width (≈ 18px at 1892, same as the old 3-across covers) — fixed, not tied to the cover's width
  reach: 1.8,          // how far in from the sides / bottom they go (in blocks) — keeps the centre clear (was 2.4)
  sideTop: 0.45,       // sides near the top fill this much (they grow to full strength toward the bottom)
  top: 0.42,           // the top edge: lighter than the bottom and the sides (0 = none, 1 = as much as the bottom)
  cornerBoost: 1.6,    // corners fill more than the middle of the edges
  amount: 0.18,        // overall fill (0 – 1) — fewer blocks on the big covers (was 0.47)
  bottomBias: 1.25,    // the bottom edge fills a bit more (like the reference)
  fps: 12,             // flicker rhythm
  growMs: 380,         // build-up on hover
  fadeMs: 320,         // dissolve on leave
  touchHoldMs: 1100,   // phones: how long the pixels stay after the thumb lifts
  opacity: [0.35, 0.95],   // each block's opacity range
  tintShade: 0.45,     // how far blocks drift to lighter / darker versions of the image colour
};

const hash = (a, b, c = 0) => {
  let h = (a * 374761393 + b * 668265263 + c * 2147483647) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
};
const smooth = (x) => x * x * (3 - 2 * x);

export default function CoverPixels({ src }) {
  const ref = useRef(null);

  useEffect(() => {
    const cv = ref.current, cover = cv.parentElement;
    const g = cv.getContext("2d");
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let W = 0, H = 0, B = 18, cols = 0, rows = 0, dpr = 1;
    let colors = null;               // sampled image colours per block [r,g,b]
    let raf = 0, hoverT = 0, leaveT = 0, state = "off", lastTick = -1, seed = 1;
    let weights = { left: 1, right: 1, bl: 1, br: 1, top: 1 };   // per hover: random strength of each side / corner / the top

    // read the image's colours at block resolution (the placeholder grey if there's no image yet)
    const sample = () => {
      colors = new Array(cols * rows);
      const fallback = getComputedStyle(cover).backgroundColor.match(/\d+/g)?.map(Number) || [217, 217, 217];
      const img = cover.querySelector("img");
      if (!img || !img.complete || !img.naturalWidth) { colors.fill(fallback.slice(0, 3)); return; }
      try {
        const c = document.createElement("canvas"); c.width = cols; c.height = rows;
        const x = c.getContext("2d", { willReadFrequently: true });
        // match object-fit: cover
        const ir = img.naturalWidth / img.naturalHeight, cr = W / H;
        let sw = img.naturalWidth, sh = img.naturalHeight, sx = 0, sy = 0;
        if (ir > cr) { sw = sh * cr; sx = (img.naturalWidth - sw) / 2; } else { sh = sw / cr; sy = (img.naturalHeight - sh) / 2; }
        x.drawImage(img, sx, sy, sw, sh, 0, 0, cols, rows);
        const d = x.getImageData(0, 0, cols, rows).data;
        for (let i = 0; i < cols * rows; i++) colors[i] = [d[i * 4], d[i * 4 + 1], d[i * 4 + 2]];
      } catch { colors.fill(fallback.slice(0, 3)); }   // e.g. an image from another site without CORS
    };

    const size = () => {
      const r = cover.getBoundingClientRect();
      W = r.width; H = r.height; if (!W || !H) return;
      dpr = Math.min(2, window.devicePixelRatio || 1);
      cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
      B = Math.max(8, window.innerWidth * CP.blockVw); cols = Math.ceil(W / B); rows = Math.ceil(H / B);
      sample();
    };

    const frame = (now) => {
      raf = requestAnimationFrame(frame);
      const tick = Math.floor(now / (1000 / CP.fps));
      let level;
      if (state === "on") level = Math.min(1, (now - hoverT) / CP.growMs);
      else { level = 1 - (now - leaveT) / CP.fadeMs; if (level <= 0) { stop(); return; } }
      if (tick === lastTick && level >= 1) return;       // nothing new to draw
      lastTick = tick;

      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      g.clearRect(0, 0, W, H);
      const roll = reduce ? 0 : tick;
      for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
        // mostly the sides and the bottom panel, a lighter top edge — the centre stays clear
        const u = i / (cols - 1), w = j / (rows - 1);
        const left = i, right = cols - 1 - i, bottom = rows - 1 - j;
        const lower = CP.sideTop + (1 - CP.sideTop) * w;                                   // sides: lighter up top → full low down
        const sideL = Math.max(0, 1 - left / CP.reach) * lower * weights.left;
        const sideR = Math.max(0, 1 - right / CP.reach) * lower * weights.right;
        const bot = Math.max(0, 1 - bottom / CP.reach) * (weights.bl * (1 - u) + weights.br * u) * CP.bottomBias;
        const topE = Math.max(0, 1 - j / (CP.reach * 0.8)) * CP.top * weights.top;          // thinner + lighter top band
        let edge = Math.max(sideL, sideR, bot, topE);
        if (edge <= 0) continue;
        edge += Math.min(Math.max(sideL, sideR), bot) * (CP.cornerBoost - 1);              // bottom corners fill most
        // each cover gets its own lumpy pattern; blocks flicker on / off at random moments
        const lump = hash(Math.floor(i / 3), Math.floor(j / 3), 17 + seed) * 0.8 + hash(i, j, 3 + seed) * 0.2;   // chunky clusters
        const flick = hash(i, j, Math.floor(roll / (1 + hash(i, j, 9) * 3)));
        const v = smooth(Math.min(1, edge)) * (0.35 + lump * 1.0) * CP.amount * 2 - (1 - level) * 1.2;
        if (flick > v) continue;
        // colour: the image's own colour at that spot, pushed to a tint (lighter) or shade (darker)
        const [r, gg, b] = colors[j * cols + i] || [217, 217, 217];
        const m = (hash(i, j, roll + 5) * 2 - 1) * CP.tintShade;
        const mix = (c) => Math.round(m > 0 ? c + (255 - c) * m : c * (1 + m));
        g.globalAlpha = CP.opacity[0] + (CP.opacity[1] - CP.opacity[0]) * hash(i, j, 31);
        g.fillStyle = `rgb(${mix(r)},${mix(gg)},${mix(b)})`;
        g.fillRect(Math.floor(i * B), Math.floor(j * B), Math.ceil(B), Math.ceil(B));
      }
      g.globalAlpha = 1;
    };

    const start = () => { cancelAnimationFrame(raf); lastTick = -1; raf = requestAnimationFrame(frame); };
    const stop = () => { state = "off"; cancelAnimationFrame(raf); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, cv.width, cv.height); };
    const enter = () => {
      if (!colors) size();
      if (state === "off") {                       // a fresh, uneven layout each hover
        seed = (Math.random() * 1000) | 0;
        const rnd = () => 0.2 + Math.random() * 0.8;
        weights = { left: rnd(), right: rnd(), bl: rnd(), br: rnd(), top: 0.5 + Math.random() * 0.5 };
        const keys = ["left", "right", "bl", "br"];
        weights[keys[(Math.random() * 4) | 0]] = 1;   // at least one strong side / bottom corner
      }
      hoverT = performance.now() - (state === "leaving" ? CP.growMs * 0.5 : 0); state = "on"; start(); };
    const leave = () => { if (state !== "on") return; state = "leaving"; leaveT = performance.now(); start(); };

    size();
    const img = cover.querySelector("img");
    img?.addEventListener("load", size);
    const ro = new ResizeObserver(size); ro.observe(cover);
    const card = cover.closest(".work-card") || cover;
    // mouse: hovering the image · phone: touching it (also when the touch starts a scroll)
    const mEnter = (e) => { if (e.pointerType === "mouse" || e.pointerType === "pen") enter(); };
    const mLeave = (e) => { if (e.pointerType === "mouse" || e.pointerType === "pen") leave(); };
    let touchTimer = 0;
    const tStart = () => { clearTimeout(touchTimer); enter(); };
    const tEnd = () => { clearTimeout(touchTimer); touchTimer = setTimeout(leave, CP.touchHoldMs); };
    cover.addEventListener("pointerenter", mEnter);
    cover.addEventListener("pointerleave", mLeave);
    cover.addEventListener("touchstart", tStart, { passive: true });
    cover.addEventListener("touchend", tEnd, { passive: true });
    cover.addEventListener("touchcancel", tEnd, { passive: true });
    card.addEventListener("focusin", enter);           // keyboard focus on the card
    card.addEventListener("focusout", leave);
    return () => {
      stop(); ro.disconnect(); img?.removeEventListener("load", size);
      clearTimeout(touchTimer);
      cover.removeEventListener("pointerenter", mEnter);
      cover.removeEventListener("pointerleave", mLeave);
      cover.removeEventListener("touchstart", tStart);
      cover.removeEventListener("touchend", tEnd);
      cover.removeEventListener("touchcancel", tEnd);
      card.removeEventListener("focusin", enter);
      card.removeEventListener("focusout", leave);
    };
  }, [src]);

  return <canvas ref={ref} className="cover-pixels" aria-hidden="true" />;
}

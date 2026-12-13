/* =========================================================
   LIQUID GLASS HELPERS
   Builds displacement maps (R = x shift, G = y shift, 128 = none)
   used by SVG <feDisplacementMap> through backdrop-filter.
   Real refraction works in Chromium browsers (Chrome, Edge, Arc,
   Brave, Opera, Android). Safari/Firefox get a frosted fallback.
   ========================================================= */

export const supportsRefraction = (() => {
  if (typeof navigator === "undefined") return false;
  const ua = navigator.userAgent;
  return /Chrome\/|Chromium\/|Edg\//.test(ua) && !/Firefox|FxiOS|CriOS|EdgiOS/.test(ua);
})();

function toDataURL(w, h, fill) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const g = c.getContext("2d");
  const img = g.createImageData(w, h);
  const d = img.data;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const [ox, oy] = fill(x + 0.5, y + 0.5);
      const i = (y * w + x) * 4;
      d[i]     = 128 + Math.max(-1, Math.min(1, ox)) * 127;
      d[i + 1] = 128 + Math.max(-1, Math.min(1, oy)) * 127;
      d[i + 2] = 128;
      d[i + 3] = 255;
    }
  }
  g.putImageData(img, 0, 0);
  return c.toDataURL();
}

/** Pill lens: strong bend at the rim, gentle magnification in the middle. */
export function makePillMap(w = 240, h = 80, { bezel = 0.42, strength = 0.9, magnify = 0.12 } = {}) {
  const r = h / 2;
  const b = r * bezel;   // rim thickness
  return toDataURL(w, h, (px, py) => {
    const cx = Math.min(Math.max(px, r), w - r);
    const dx = px - cx, dy = py - h / 2;
    const dist = Math.hypot(dx, dy);
    const inside = r - dist;
    if (inside <= 0) return [0, 0];
    let ox = 0, oy = 0;
    if (inside < b) {
      const t = 1 - inside / b;
      const m = t * t * strength;
      const nx = dist ? dx / dist : 0, ny = dist ? dy / dist : 0;
      ox -= nx * m;
      oy -= ny * m;
    }
    // gentle magnification toward the centre
    ox -= ((px - w / 2) / (w / 2)) * magnify * 0.5;
    oy -= ((py - h / 2) / (h / 2)) * magnify;
    return [ox, oy];
  });
}

/** Header lens: content entering from below is pulled up and bent like curved glass. */
export function makeHeaderMap(w, h) {
  return toDataURL(w, h, (px, py) => {
    const t = 1 - py / h;              // 1 at top edge → 0 at bottom
    const e = t * t * t * t;               // concentrated at the top edge (strongest stretch there)
    const u = (px - w / 2) / (w / 2);  // -1 left … 1 right
    // curved glass: content is pulled UP from below (stretched into streaks toward
    // the top edge) and spread OUTWARD — left side smears left, right side smears right
    return [-u * e * 0.9, e];
  });
}

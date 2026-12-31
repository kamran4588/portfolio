/* HEATMAP HUNT — a pixel wireframe of a website hides 5 rage-click hotspots (on things people
   click). Click / tap a block to probe it: it lights up in heat colours — the hotter, the closer
   to a hotspot. Find them all before your clicks run out. */
const S = { hotspots: 5, clicks: 24 };
const WIRE = { light: "#E6E6E6", mid: "#D2D2D2", dark: "#B9B9B9" };

export default {
  id: "heatmap",
  name: "Heatmap hunt",
  copy: {
    hint: { desktop: "Click blocks to probe · hotter colour = closer to a rage-click", phone: "Tap blocks to probe · hotter colour = closer to a rage-click" },
    labels: { score: "Insights", stat: "Hotspots", level: "Clicks left" },
    toasts: ["Rage-click found!", "Found the friction!", "There it is!"],
    pad: [],
    over: {
      titles: ["Out of clicks.", "The friction stayed hidden."],
      line: "You found {n} of 5 hotspots. Heatmaps reward patience.",
      winTitle: "All friction found!",
      winLine: "Every rage-click located with {n} clicks to spare. Hire this researcher.",
    },
  },
  create(c) {
    const copy = this.copy;
    const rc = Math.min(c.cols - (c.phone ? 2 : 6), 30), rr = Math.min(c.rows - 5, c.phone ? 22 : 16);
    const x0 = Math.floor((c.cols - rc) / 2), y0 = Math.floor((c.rows - rr) / 2) + 1;
    const wire = new Array(rc * rr).fill(null), hot = [];
    const paint = (x, y, w, h, col, interactive) => {
      for (let b = y; b < y + h; b++) for (let a = x; a < x + w; a++) if (a >= 0 && a < rc && b >= 0 && b < rr) {
        wire[b * rc + a] = col; if (interactive) hot.push(b * rc + a);
      }
    };
    // a little website: header + nav, hero, button, image, three cards with buttons
    const narrow = rc < 20;
    paint(0, 0, rc, 1, WIRE.light);
    paint(1, 0, 2, 1, WIRE.dark);
    for (let i = 0; i < 3; i++) paint(rc - 2 - i * 3, 0, 2, 1, WIRE.mid, true);
    const heroW = narrow ? rc - 2 : Math.floor(rc * 0.5);
    paint(1, 2, heroW, 2, WIRE.mid);
    paint(1, 5, Math.floor(heroW * 0.85), 1, WIRE.light);
    paint(1, 6, Math.floor(heroW * 0.6), 1, WIRE.light);
    paint(1, 8, 4, 1, WIRE.dark, true);
    if (!narrow) paint(Math.floor(rc * 0.58), 2, rc - Math.floor(rc * 0.58) - 1, 7, WIRE.light);
    const cy = narrow ? 10 : 11, cn = narrow ? 2 : 3, cw = Math.floor((rc - 1 - cn) / cn);
    for (let i = 0; i < cn; i++) {
      const x = 1 + i * (cw + 1);
      paint(x, cy, cw, Math.max(2, rr - cy - 3), WIRE.light);
      paint(x + 1, rr - 2, Math.max(2, cw - 2), 1, WIRE.dark, true);
    }
    // hide the hotspots on clickable things, spread out
    const spots = [];
    for (let tries = 0; tries < 400 && spots.length < S.hotspots; tries++) {
      const i = hot[(Math.random() * hot.length) | 0];
      if (spots.every((j) => Math.hypot((i % rc) - (j % rc), ((i / rc) | 0) - ((j / rc) | 0)) > 3)) spots.push(i);
    }
    while (spots.length < S.hotspots) spots.push((Math.random() * rc * rr) | 0);
    const found = new Set(), probes = new Map();
    let clicks = S.clicks, score = 0, hover = -1, done = false;
    const hud = () => c.hud({ score, stat: `${found.size}/${S.hotspots}`, level: clicks });
    const heat = (i) => {
      let d = 99;
      for (const j of spots) if (!found.has(j)) d = Math.min(d, Math.hypot((i % rc) - (j % rc), ((i / rc) | 0) - ((j / rc) | 0)));
      return d <= 1.5 ? 3 : d <= 3 ? 2 : d <= 5.5 ? 1 : 0;
    };
    const cellAt = (px, py) => { const [x, y] = c.cellAt(px, py); return x >= x0 && x < x0 + rc && y >= y0 && y < y0 + rr ? (y - y0) * rc + (x - x0) : -1; };
    const probe = (i) => {
      if (done || i < 0 || probes.has(i) || found.has(i)) return;
      if (spots.includes(i)) {
        found.add(i); score += 100;
        c.toast(copy.toasts[found.size % copy.toasts.length]);
        for (const [k] of probes) probes.set(k, heat(k));          // re-colour the old probes
        if (found.size >= S.hotspots) { done = true; score += clicks * 15; hud(); return c.over({ win: true, n: clicks }); }
      } else {
        probes.set(i, heat(i)); clicks--;
        if (clicks <= 0) { done = true; hud(); return c.over({ n: found.size }); }
      }
      hud();
    };
    hud();

    return {
      step() {},
      draw(now) {
        for (let y = 0; y < rr; y++) for (let x = 0; x < rc; x++) {
          const i = y * rc + x;
          if (found.has(i)) c.block(x0 + x, y0 + y, 4, 1, 0.82 + 0.18 * Math.sin(now / 160));
          else if (probes.has(i)) c.block(x0 + x, y0 + y, probes.get(i));
          else if (wire[i]) c.block(x0 + x, y0 + y, wire[i]);
          else c.block(x0 + x, y0 + y, "#F1F1F1");
          if (i === hover && !c.phone) c.block(x0 + x, y0 + y, 1, 0.25);
        }
      },
      pointer(type, x, y) { if (type === "move") hover = cellAt(x, y); },
      gesture(g, x, y) { if (g === "tap") probe(cellAt(x, y)); },
    };
  },
};

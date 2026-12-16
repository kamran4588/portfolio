import { pick } from "./shared";

/* CONNECT THE DOTS — a field of research findings. Drag through 3+ touching pixels of the same
   colour (diagonals count) to link them into a pattern. Longer patterns score much more.
   New findings drop in from the top. 60 seconds. */
const S = { time: 60, min: 3, palette: [1, 2, 3, 4] };

export default {
  id: "connect",
  name: "Connect the dots",
  copy: {
    hint: { desktop: "Drag through 3+ matching pixels to link a pattern", phone: "Drag your finger through 3+ matching pixels" },
    labels: { score: "Insights", stat: "Patterns", level: "Time" },
    toasts: ["Pattern found!", "That clicked.", "Linked!", "Nice connection."],
    pad: [],
    over: {
      titles: ["Time's up.", "Synthesis session over."],
      line: "You linked {n} patterns. Real research is a lot like this.",
    },
  },
  create(c) {
    const copy = this.copy;
    const rc = Math.min(c.cols - 2, c.phone ? c.cols - 2 : 20), rr = Math.min(c.rows - 5, c.phone ? 14 : 11);
    const x0 = Math.floor((c.cols - rc) / 2), y0 = Math.floor((c.rows - rr) / 2) + 1;
    const field = Array.from({ length: rc * rr }, () => pick(S.palette));
    const born = new Float32Array(rc * rr);
    let chain = [], down = false, score = 0, patterns = 0, left = S.time * 1000;
    const hud = () => c.hud({ score, stat: String(patterns).padStart(2, "0"), level: Math.ceil(left / 1000) + "s" });
    const cellAt = (px, py) => { const [x, y] = c.cellAt(px, py); return x >= x0 && x < x0 + rc && y >= y0 && y < y0 + rr ? [x - x0, y - y0] : null; };
    const touch = (p) => {
      if (!p) return;
      const i = p[1] * rc + p[0];
      if (!chain.length) { chain = [i]; return; }
      const lastI = chain[chain.length - 1];
      if (i === lastI) return;
      if (chain.length > 1 && i === chain[chain.length - 2]) { chain.pop(); return; }   // back up
      const lx = lastI % rc, ly = (lastI / rc) | 0;
      if (Math.abs(lx - p[0]) <= 1 && Math.abs(ly - p[1]) <= 1 && field[i] === field[chain[0]] && !chain.includes(i)) chain.push(i);
    };
    const release = () => {
      if (chain.length >= S.min) {
        const n = chain.length, col = field[chain[0]], now = performance.now();
        for (const i of chain) {
          const [cx, cy] = c.center(x0 + (i % rc), y0 + ((i / rc) | 0));
          c.dust({ x: cx - c.cell / 2, y: cy - c.cell / 2, c: col, t: now + 380, ms: 380, fade: true, vy: -0.05 });
          field[i] = -1;
        }
        for (let x = 0; x < rc; x++) {                                       // findings fall, new ones drop in
          const keep = [];
          for (let y = rr - 1; y >= 0; y--) if (field[y * rc + x] >= 0) keep.push(field[y * rc + x]);
          for (let y = rr - 1, k = 0; y >= 0; y--, k++) {
            const i = y * rc + x;
            if (k < keep.length) field[i] = keep[k]; else { field[i] = pick(S.palette); born[i] = now + (rr - y) * 25; }
          }
        }
        patterns++; score += n * n * 5;
        c.toast(n >= 7 ? "Breakthrough!" : n >= 5 ? "Big pattern!" : pick(copy.toasts));
        hud();
      }
      chain = [];
    };
    hud();

    return {
      step(now, dt) {
        left -= dt;
        hud();
        if (left <= 0) c.over({ n: patterns });
      },
      draw(now) {
        for (let y = 0; y < rr; y++) for (let x = 0; x < rc; x++) {
          const i = y * rc + x, on = chain.includes(i);
          if (born[i] > now) continue;
          c.block(x0 + x, y0 + y, field[i], chain.length && !on ? 0.45 : 1, on ? 0.78 : 1);
        }
        if (chain.length > 1) {
          const g = c.g;
          g.strokeStyle = c.colors[field[chain[0]]]; g.lineWidth = Math.max(3, c.cell * 0.14); g.lineJoin = "round";
          g.beginPath();
          chain.forEach((i, k) => { const [cx, cy] = c.center(x0 + (i % rc), y0 + ((i / rc) | 0)); k ? g.lineTo(cx, cy) : g.moveTo(cx, cy); });
          g.stroke();
        }
      },
      pointer(type, x, y) {
        if (type === "down") { down = true; chain = []; touch(cellAt(x, y)); }
        else if (type === "move" && down) touch(cellAt(x, y));
        else if (type === "up") { down = false; release(); }
      },
    };
  },
};

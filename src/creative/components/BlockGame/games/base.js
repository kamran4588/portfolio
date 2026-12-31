import { SHAPES, KINDS, rotate, pick } from "./shared";

/* BUILD THE BASE — falling research blocks; many fall at once and you move them all together.
   Fill a row → it clears. A row that mixes all four sources (blue, yellow, red, lime) is
   "triangulated" and scores double. */
const S = {
  fall: 520, fallMin: 110, fallStep: 40,   // ms per row (gets faster each depth)
  soft: 45,                                // ms per row while ↓ is held
  spawn: 1300, spawnMin: 480, spawnStep: 90,
  maxFalling: 0.14,                        // × columns
  linesPerDepth: 4,
  points: [0, 100, 300, 500, 800],
};

export default {
  id: "base",
  name: "Build the base",
  copy: {
    hint: { desktop: "← → move · ↑ rotate · ↓ drop faster · Space to slam", phone: "Tap to rotate · swipe to move · swipe down to drop" },
    labels: { score: "Insights", stat: "Patterns found", level: "Depth" },
    toasts: ["Pattern found!", "Noise cleared.", "That clicked.", "Insight unlocked.", "Clean line, clean idea."],
    pad: [["←", "left", "Move left"], ["→", "right", "Move right"], ["↻", "turn", "Rotate"], ["⇊", "slam", "Drop"]],
    over: {
      titles: ["Too much noise.", "The stack got messy.", "Even research hits a wall."],
      line: "You found {n} patterns. Good research takes a few tries.",
    },
  },
  create(c) {
    const { cols, rows } = c;
    let grid = new Int8Array(cols * rows);
    let falling = [], clearing = null, soft = false;
    let tFall = 600, tSpawn = 350, score = 0, lines = 0, depth = 1;
    const copy = this.copy;

    const at = (x, y) => (x < 0 || x >= cols || y >= rows ? 1 : y < 0 ? 0 : grid[y * cols + x]);
    const cellsOf = (p, dx = 0, dy = 0, cells = p.cells) => cells.map(([cx, cy]) => [p.x + cx + dx, p.y + cy + dy]);
    const fits = (p, dx, dy, cells, others = true) => {
      for (const [x, y] of cellsOf(p, dx, dy, cells)) {
        if (at(x, y)) return false;
        if (others) for (const q of falling) if (q !== p && cellsOf(q).some(([a, b]) => a === x && b === y)) return false;
      }
      return true;
    };
    const bottom = (p) => Math.max(...cellsOf(p).map((q) => q[1]));
    const lowestFirst = () => [...falling].sort((a, b) => bottom(b) - bottom(a));
    const hud = () => c.hud({ score, stat: String(lines).padStart(2, "0"), level: depth });
    const lock = (p) => {
      let out = false;
      for (const [x, y] of cellsOf(p)) { if (y < 0) out = true; else grid[y * cols + x] = p.c + 1; }
      falling = falling.filter((q) => q !== p);
      return out;
    };
    const spawn = () => {
      if (falling.length >= Math.max(2, Math.round(cols * S.maxFalling))) return;
      for (let tries = 0; tries < 8; tries++) {
        const k = pick(KINDS);
        let cells = SHAPES[k];
        for (let r = (Math.random() * 4) | 0; r > 0; r--) cells = rotate(k, cells);
        const p = { k, cells, x: (Math.random() * (cols - 3)) | 0, y: -3, c: (Math.random() * 5) | 0 };
        const xs = cellsOf(p).map((q) => q[0]), x0 = Math.min(...xs) - 1, x1 = Math.max(...xs) + 1;
        if (!falling.some((q) => cellsOf(q).some(([x, y]) => y < 1 && x >= x0 && x <= x1)) && fits(p, 0, 0)) { falling.push(p); return; }
      }
    };
    const checkRows = (now) => {
      const full = [];
      let tri = false;
      for (let y = 0; y < rows; y++) {
        let ok = true;
        const seen = new Set();
        for (let x = 0; x < cols; x++) { const v = grid[y * cols + x]; if (!v) { ok = false; break; } seen.add(v); }
        if (ok) { full.push(y); if ([2, 3, 4, 5].every((v) => seen.has(v))) tri = true; }
      }
      if (!full.length) return;
      clearing = { rows: full, t0: now };
      const n = full.length;
      score += (S.points[Math.min(4, n)] + (n > 4 ? (n - 4) * 300 : 0)) * depth * (tri ? 2 : 1);
      lines += n;
      depth = 1 + Math.floor(lines / S.linesPerDepth);
      hud();
      c.toast(n >= 4 ? "Breakthrough!" : tri ? "Triangulated! ×2" : pick(copy.toasts));
    };
    const collapse = () => {
      const keep = [];
      for (let y = 0; y < rows; y++) if (!clearing.rows.includes(y)) keep.push(y);
      const ng = new Int8Array(grid.length);
      let dst = rows - 1;
      for (let i = keep.length - 1; i >= 0; i--, dst--) ng.set(grid.subarray(keep[i] * cols, keep[i] * cols + cols), dst * cols);
      grid = ng; clearing = null;
      for (const p of falling) { let n = 0; while (!fits(p, 0, 0, p.cells, false) && n++ < rows) p.y--; }
    };
    const after = (now, out) => {
      if (out) return c.over({ n: lines });
      checkRows(now);
    };
    const move = (dx) => {
      const order = [...falling].sort((a, b) => dx * (Math.min(...cellsOf(b).map((q) => q[0])) - Math.min(...cellsOf(a).map((q) => q[0]))));
      for (const p of order) if (fits(p, dx, 0)) p.x += dx;
    };
    const turn = () => {
      for (const p of falling) {
        const r = rotate(p.k, p.cells);
        for (const kx of [0, -1, 1, -2, 2]) if (fits(p, kx, 0, r)) { p.cells = r; p.x += kx; break; }
      }
    };
    const slam = () => {
      if (clearing) return;
      let out = false;
      for (const p of lowestFirst()) { while (fits(p, 0, 1)) p.y++; out = lock(p) || out; }
      after(performance.now(), out);
      tSpawn = Math.min(tSpawn, 250);
    };
    hud();

    return {
      step(now, dt) {
        if (clearing) { if (now - clearing.t0 > 300) collapse(); return; }
        tSpawn -= dt;
        if (tSpawn <= 0) { spawn(); tSpawn = Math.max(S.spawnMin, S.spawn - (depth - 1) * S.spawnStep); }
        tFall -= dt;
        if (tFall > 0) return;
        tFall = soft ? S.soft : Math.max(S.fallMin, S.fall - (depth - 1) * S.fallStep);
        let out = false;
        for (const p of lowestFirst()) {
          if (fits(p, 0, 1)) p.y++;
          else if (fits(p, 0, 1, p.cells, false)) continue;   // resting on another falling piece: wait
          else out = lock(p) || out;
        }
        after(now, out);
      },
      draw(now) {
        const flash = clearing && ((now - clearing.t0) / 60 | 0) % 2 === 0;
        for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
          const v = grid[y * cols + x];
          if (v) c.block(x, y, flash && clearing.rows.includes(y) ? "#FFFFFF" : v - 1);
        }
        for (const p of falling) for (const [x, y] of cellsOf(p)) if (y >= 0) c.block(x, y, p.c);
      },
      key(k, down) {
        if (k === "__release" || (k === "ArrowDown" && !down)) { soft = false; return true; }
        if (!down) return false;
        if (k === "ArrowLeft") move(-1);
        else if (k === "ArrowRight") move(1);
        else if (k === "ArrowUp") turn();
        else if (k === "ArrowDown") { if (!soft) { soft = true; tFall = 0; } }
        else if (k === " ") slam();
        else return false;
        return true;
      },
      gesture(g) {
        if (g === "stepleft") move(-1);
        else if (g === "stepright") move(1);
        else if (g === "tap") turn();
        else if (g === "swipedown") slam();
      },
      action(a) { if (a === "left") move(-1); else if (a === "right") move(1); else if (a === "turn") turn(); else if (a === "slam") slam(); },
    };
  },
};

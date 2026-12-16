import { pick } from "./shared";

/* AFFINITY SORT — research notes (quotes, numbers, patterns, edge cases) fall one by one.
   Put each into the lane of its colour. 4 matching notes in a lane = a theme (clears + bonus).
   Wrong lane = the note turns into noise and piles up. A lane overflowing = game over.
   Desktop: hover a lane + click to drop (or ← → · ↓ · Space).
   Phone: tap the lane where the note belongs · drag across to steer · swipe down.
   Twists: STAKEHOLDER INTERRUPT — now and then two lanes swap places for a while.
           DEADLINE SPRINT — on every even level: 15s of faster notes and double points. */
const S = {
  speed: 6, speedStep: 1.5, speedMax: 24,   // rows per second the note falls (faster each level)
  soft: 40,                                 // rows per second while ↓ is held
  perTheme: 4,                              // matching notes that make a theme
  themesPerLevel: 3,
  streakMax: 4,                             // highest streak multiplier
  // twists
  interruptFirst: 25,                       // s into the game before the first stakeholder interrupt
  interruptEvery: [30, 40],                 // s between interrupts
  interruptFor: 10,                         // s two lanes stay swapped ("Priorities changed!")
  sprintFor: 15,                            // s a deadline sprint lasts (starts on level 2, 4, 6 …)
  sprintSpeed: 1.6,                         // fall speed × during a sprint
  sprintPoints: 2,                          // points × during a sprint
  // the still preview in the footer strip
  flatTop: 4,                               // blocks from the top where the middle of the wall starts (flat)
  sideRise: 4,                              // how many blocks higher the edges can climb
  sideStart: 0.32,                          // 0 = centre, 1 = edge: where the pixel edge starts breaking up
  edgePixel: 2,                             // edge pixels per block (2 = half-size pixels, 3 = a third)
};
const LANES = [
  { c: 1, label: "Interviews", ink: "#FFFFFC", notes: ["“Checkout felt confusing”", "“I couldn't find the filter”", "“Why do I need an account?”", "“I gave up at step 3”", "“I thought it was saved”"] },
  { c: 2, label: "Data", ink: "#1C2541", notes: ["42% drop-off at payment", "3.4 min avg. on one task", "68% visit on mobile", "2× clicks on Help", "Bounce up 18% this week"] },
  { c: 3, label: "Patterns", ink: "#FFFFFC", notes: ["5 of 8 users hesitated here", "Same complaint, 3 sources", "Everyone skipped onboarding", "Search used as navigation", "Users copy-paste to compare"] },
  { c: 4, label: "Edge cases", ink: "#1C2541", notes: ["Screen reader skips the CTA", "Long names break the card", "Offline mid-checkout", "RTL layout flips the icons", "Two tabs, one cart"] },
];
const FONT = (size, w = 500) => `${w} ${size}px Geist, "Helvetica Neue", Arial, sans-serif`;

// ---------- drawing pieces (pixel coordinates) ----------
// a note: plain pixel blocks (n × n squares with the grid gap), in its colour (0 = navy noise)
function note(c, x, y, s, col, a = 1) {
  const g = c.g, gp = Math.max(2, Math.round(c.cell * 0.1));
  const n = Math.max(1, Math.round((s + gp) / c.cell)), step = (s + gp) / n, sq = step - gp;
  g.globalAlpha = a; g.fillStyle = c.colors[col];
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) g.fillRect(x + i * step, y + j * step, sq, sq);
  g.globalAlpha = 1;
}
// a pixel chip (stepped corners) with the lane's name
function chip(c, text, cx, cy, col, ink, size) {
  const g = c.g;
  g.font = FONT(size, 600);
  const w = Math.round(g.measureText(text).width + size * 1.4), h = Math.round(size * 1.9), n = 3;
  const x = Math.round(cx - w / 2), y = Math.round(cy - h / 2);
  g.fillStyle = c.colors[col];
  g.fillRect(x + n, y, w - 2 * n, h); g.fillRect(x, y + n, w, h - 2 * n);
  c.text(text, cx, cy + 0.5, { align: "center", size, color: ink, weight: 600 });
  return [x, y, w, h];
}
// faint pixel paper inside a lane (one light block per cell)
function paper(c, col, x0, x1, topOf, alpha) {
  const g = c.g, gp = Math.max(2, Math.round(c.cell * 0.1)), sz = c.cell - gp;
  g.fillStyle = c.colors[col]; g.globalAlpha = alpha;
  for (let x = x0; x < x1; x++) for (let y = topOf(x); y < c.rows; y++) g.fillRect(c.ox + x * c.cell + gp / 2, c.oy + y * c.cell + gp / 2, sz, sz);
  g.globalAlpha = 1;
}

// the preview's layout (rebuilt each time the strip is drawn fresh)
let preview = { top: [], strays: [], notes: [] };

export default {
  id: "affinity",
  name: "Affinity sort",

  // ---------- the still preview in the footer strip (before play) ----------
  idleGrid(cols, rows) {
    const grid = new Int8Array(cols * rows);
    const lw = Math.max(4, Math.floor(cols / 4)), lx0 = Math.floor((cols - lw * 4) / 2), ns = 2;
    const flat = Math.min(S.flatTop, rows - 5);
    // top edge on a finer grid (S.edgePixel per block): flat in the middle, random pixel towers
    // that climb toward both sides, plus a few loose pixels above them
    const f = S.edgePixel, fc = cols * f, fm = (fc - 1) / 2, top = [], strays = [];
    for (let x = 0; x < fc; x++) {
      const d = Math.abs(x - fm) / fm, k = Math.max(0, (d - S.sideStart) / (1 - S.sideStart));
      const rise = Math.round(k * S.sideRise * f * (0.35 + 0.65 * Math.random()));
      top.push(Math.max(0, flat * f - rise));
      if (k > 0.15) for (let y = 0; y < top[x]; y++) if (Math.random() < k * 0.16) strays.push({ x, y, c: 1 + ((Math.random() * 4) | 0), a: 0.25 + Math.random() * 0.5 });
    }
    // sticky-note walls: mostly sorted, a few loose / noise notes
    const notes = [], maxH = Math.max(1, Math.floor((rows - flat - 2) / ns));
    LANES.forEach((L, i) => {
      for (let x = lx0 + i * lw + 1; x + ns <= lx0 + (i + 1) * lw - 1; x += ns + 1) {
        const h = Math.max(1, Math.round(maxH * (0.3 + 0.7 * Math.random())));
        for (let k = 0; k < h; k++) {
          const r = Math.random(), col = r < 0.74 ? L.c : r < 0.86 ? 0 : pick(LANES).c, y = rows - ns * (k + 1);
          notes.push({ x, y, c: col });
          for (let a = 0; a < ns; a++) for (let b = 0; b < ns; b++) if (y + b >= 0) grid[(y + b) * cols + x + a] = col + 1;
        }
      }
    });
    preview = { top, strays, notes, lw, lx0, ns, flat };
    return grid;
  },
  idleDraw(c, now, born) {
    const { top, strays, notes, lw, lx0, ns, flat } = preview;
    if (!top.length) return;
    // lane paper on the fine grid, so the ragged top is made of small pixels
    const f = S.edgePixel, fs = c.cell / f, fg = Math.max(1, Math.round(fs * 0.12)), g = c.g;
    LANES.forEach((L, i) => {
      g.fillStyle = c.colors[L.c]; g.globalAlpha = 0.09;
      for (let x = (lx0 + i * lw) * f; x < (lx0 + (i + 1) * lw) * f; x++)
        for (let y = top[x] ?? flat * f; y < c.rows * f; y++) g.fillRect(c.ox + x * fs + fg / 2, c.oy + y * fs + fg / 2, fs - fg, fs - fg);
    });
    for (const s of strays) { g.globalAlpha = s.a * 0.5; g.fillStyle = c.colors[s.c]; g.fillRect(c.ox + s.x * fs + fg / 2, c.oy + s.y * fs + fg / 2, fs - fg, fs - fg); }
    g.globalAlpha = 1;
    const size = c.phone ? 11 : 13, cy = c.oy + (flat + 0.95) * c.cell;
    LANES.forEach((L, i) => chip(c, L.label, c.ox + (lx0 + (i + 0.5) * lw) * c.cell, cy, L.c, L.ink, size));
    const gp = Math.max(2, Math.round(c.cell * 0.1)), s = ns * c.cell - gp;
    for (const n of notes) {
      if (born[n.y * c.cols + n.x] > now) continue;
      note(c, c.ox + n.x * c.cell + gp / 2, c.oy + n.y * c.cell + gp / 2, s, n.c);
    }
  },

  copy: {
    hint: {
      desktop: "Hover a lane, click to drop · or ← → and Space · match each note to its colour",
      phone: "Tap the lane where the note belongs · drag to steer · match the colour",
    },
    labels: { score: "Insights", stat: "Themes", level: "Level" },
    toasts: ["Doesn't belong here.", "That's noise.", "Wrong cluster."],
    pad: [],                                  // no on-screen pad: tap / click a lane instead
    over: {
      titles: ["The wall got messy.", "Too many loose notes.", "Sticky-note avalanche."],
      line: "You found {n} themes. Good synthesis takes practice.",
    },
  },

  // ---------- the game ----------
  create(c) {
    const { cols, rows, cell } = c;
    const copy = this.copy;
    const lw = Math.max(4, Math.floor(cols / 4)), lx0 = Math.floor((cols - lw * 4) / 2);
    const ns = c.phone ? 2 : Math.max(2, Math.min(3, Math.floor(lw / 4)));       // note size in blocks
    const headY = 84;                                                              // px: lane chips sit under the score
    const top = Math.ceil((headY + 66) / cell);                                    // rows kept for chips + "Next"
    const cap = Math.floor((rows - top - 1) / ns) - 1;
    const lanes = LANES.map(() => []);
    const flash = [0, 0, 0, 0], shake = [0, 0, 0, 0];
    const gp = Math.max(2, Math.round(cell * 0.1)), ss = ns * cell - gp;
    let pops = [];
    // twists: lane i is drawn at slotPos[i] (eases toward slot[i]); game time drives the timers
    const slot = [0, 1, 2, 3], slotPos = [0, 1, 2, 3];
    let gt = 0, nextInterrupt = S.interruptFirst * 1000, interrupt = null, sprint = null;
    let cur = null, nextNote = null, soft = false, score = 0, themes = 0, level = 1, streak = 0, dead = false;
    const nx = (lane) => lx0 + slotPos[lane] * lw + Math.floor((lw - ns) / 2);
    const landY = (lane) => rows - ns * (lanes[lane].length + 1);
    const hud = () => c.hud({ score, stat: String(themes).padStart(2, "0"), level });
    const make = () => { const L = pick(LANES); return { c: L.c, text: pick(L.notes) }; };
    const spawn = (lane) => {
      const n = nextNote || make();
      nextNote = make();
      cur = { ...n, lane: lane ?? ((Math.random() * 4) | 0), y: top - ns, born: performance.now() };
    };
    const laneAt = (px) => { const sl = Math.floor(((px - c.ox) / cell - lx0) / lw); return sl >= 0 && sl < 4 ? slot.indexOf(sl) : -1; };
    const px = (gx) => c.ox + gx * cell + gp / 2, py = (gy) => c.oy + gy * cell + gp / 2;

    const land = () => {
      const now = performance.now(), i = cur.lane, L = lanes[i], y = landY(i);
      if (cur.c === LANES[i].c) {
        streak++;
        const boost = sprint ? S.sprintPoints : 1;
        const mult = Math.min(S.streakMax, 1 + Math.floor((streak - 1) / 2)), pts = 10 * level * mult * boost;
        L.push(cur.c); score += pts;
        pops.push({ x: px(nx(i)) + ss / 2, y: py(y), t: now, text: `+${pts}`, col: cur.c });
        if (L.filter((v) => v === cur.c).length >= S.perTheme) {
          let n = S.perTheme;
          for (let k = L.length - 1; k >= 0 && n > 0; k--) if (L[k] === cur.c) {
            const yy = rows - ns * (k + 1);
            for (let q = 0; q < 10; q++) c.dust({                       // confetti pixels
              x: px(nx(i)) + Math.random() * ss, y: py(yy) + Math.random() * ss, c: q % 3 ? cur.c : (Math.random() * 5) | 0,
              t: now + 900, ms: 900, fade: true, s: 0.32, vy: -0.25 - Math.random() * 0.3, vx: (Math.random() - 0.5) * 0.35, g: 0.0006,
            });
            L.splice(k, 1); n--;
          }
          const ni = L.indexOf(0); if (ni >= 0) L.splice(ni, 1);
          const tp = 100 * level * mult * boost;
          themes++; score += tp; flash[i] = now;
          pops.push({ x: px(nx(i)) + ss / 2, y: py(y) - 30, t: now, text: `THEME +${tp}`, col: cur.c, big: true });
          const before = level; level = 1 + Math.floor(themes / S.themesPerLevel);
          if (level > before && level % 2 === 0) { sprint = { until: gt + S.sprintFor * 1000 }; c.toast("Deadline sprint! ×2 points"); }
          else c.toast(level > before ? `Level ${level} · it gets faster` : `Theme found: ${LANES[i].label}`);
        } else if (streak >= 4 && streak % 2 === 0) c.toast(`Streak ×${mult}`);
      } else {
        L.push(0); streak = 0; shake[i] = now;
        c.toast(pick(copy.toasts));
      }
      hud();
      if (L.length > cap) { dead = true; cur = null; return c.over({ n: themes }); }
      spawn(cur.lane);
    };
    const move = (d) => { if (cur) cur.lane = slot.indexOf(Math.max(0, Math.min(3, slot[cur.lane] + d))); };
    const drop = () => { if (!cur || dead) return; cur.y = landY(cur.lane); land(); };
    spawn(); hud();

    return {
      step(now, dt) {
        pops = pops.filter((p) => now - p.t < 900);
        if (!cur || dead) return;
        gt += dt;
        // stakeholder interrupt: two lanes swap places for a while, then swap back
        if (!interrupt && !sprint && gt >= nextInterrupt) {
          const a = (Math.random() * 4) | 0, b = (a + 1 + ((Math.random() * 3) | 0)) % 4;
          [slot[a], slot[b]] = [slot[b], slot[a]];
          interrupt = { until: gt + S.interruptFor * 1000, a, b };
          c.toast(`Priorities changed! ${LANES[a].label} ⇄ ${LANES[b].label}`);
        } else if (interrupt && gt >= interrupt.until) {
          [slot[interrupt.a], slot[interrupt.b]] = [slot[interrupt.b], slot[interrupt.a]];
          interrupt = null;
          nextInterrupt = gt + (S.interruptEvery[0] + Math.random() * (S.interruptEvery[1] - S.interruptEvery[0])) * 1000;
          c.toast("Back to the plan.");
        }
        if (sprint && gt >= sprint.until) { sprint = null; c.toast("Sprint done. Breathe."); }
        for (let i = 0; i < 4; i++) slotPos[i] += (slot[i] - slotPos[i]) * Math.min(1, dt / 110);
        const sp = (soft ? S.soft : Math.min(S.speedMax, S.speed + (level - 1) * S.speedStep)) * (sprint && !soft ? S.sprintSpeed : 1);
        cur.y += (sp * dt) / 1000;
        if (cur.y >= landY(cur.lane)) { cur.y = landY(cur.lane); land(); }
      },
      draw(now) {
        const g = c.g;
        for (let i = 0; i < 4; i++) {
          const sx = Math.sin((now - shake[i]) / 22) * Math.max(0, 1 - (now - shake[i]) / 320) * 6;
          const fl = Math.max(0, 1 - (now - flash[i]) / 650);
          const active = cur && cur.lane === i;
          paper(c, LANES[i].c, lx0 + slotPos[i] * lw, lx0 + (slotPos[i] + 1) * lw, () => top - 1, 0.08 + (active ? 0.05 : 0) + fl * 0.35);
          // lane chip + progress pixels (they slide along when lanes swap)
          const cx = c.ox + (lx0 + (slotPos[i] + 0.5) * lw) * cell, cy = c.oy + headY;
          chip(c, LANES[i].label, cx, cy, LANES[i].c, LANES[i].ink, c.phone ? 11 : 13);
          const have = lanes[i].filter((v) => v === LANES[i].c).length, dot = c.phone ? 7 : 9, gap = 4;
          for (let k = 0; k < S.perTheme; k++) {
            g.fillStyle = k < have ? c.colors[LANES[i].c] : "rgba(28,37,65,.12)";
            g.fillRect(cx - ((dot + gap) * S.perTheme - gap) / 2 + k * (dot + gap), cy + 20, dot, dot);
          }
          // the lane's stack of notes
          lanes[i].forEach((v, k) => note(c, px(nx(i)) + sx, py(rows - ns * (k + 1)), ss, v || 0));
        }
        if (cur) {
          // landing guide (dashed), the note swaying as it falls, and what it says
          const lx = px(nx(cur.lane)), ly = py(landY(cur.lane));
          g.strokeStyle = c.colors[cur.c]; g.lineWidth = 2; g.setLineDash([5, 5]);
          g.strokeRect(lx + 1, ly + 1, ss - 2, ss - 2); g.setLineDash([]);
          const nxp = lx, nyp = py(cur.y);
          note(c, nxp, nyp, ss, cur.c);
          const size = c.phone ? 11 : 14;
          g.font = FONT(size);
          const tw = g.measureText(cur.text).width + 22, th = 30, n = 3;
          const roomRight = c.ox + cols * cell - (nxp + ss);
          let tx = c.phone ? nxp + ss / 2 - tw / 2 : roomRight > tw + 14 ? nxp + ss + 12 : nxp - tw - 12;
          tx = Math.max(c.ox + 4, Math.min(c.ox + cols * cell - tw - 4, tx));
          const ty = c.phone ? nyp - th - 8 : nyp + ss / 2 - th / 2;
          g.fillStyle = "rgba(28,37,65,.08)"; g.fillRect(tx + 3, ty + 4, tw, th);
          g.fillStyle = "#FFFFFF"; g.fillRect(tx + n, ty, tw - 2 * n, th); g.fillRect(tx, ty + n, tw, th - 2 * n);
          g.fillStyle = c.colors[cur.c]; g.fillRect(tx, ty + n, 4, th - 2 * n);
          c.text(cur.text, tx + 13, ty + th / 2, { size, color: "#1C1C1C" });
        }
        // twists: sprint countdown bar + red frame, interrupt label
        const bx = c.ox + (cols * cell) / 2, by = c.oy + headY + 74;
        if (sprint) {
          const left = Math.max(0, sprint.until - gt), k = left / (S.sprintFor * 1000), pulse = 0.35 + 0.35 * Math.abs(Math.sin(now / 180));
          g.fillStyle = c.colors[3]; g.globalAlpha = pulse;
          const W = cols * cell, Hh = rows * cell, t = 4;
          g.fillRect(c.ox, c.oy, W, t); g.fillRect(c.ox, c.oy + Hh - t, W, t); g.fillRect(c.ox, c.oy, t, Hh); g.fillRect(c.ox + W - t, c.oy, t, Hh);
          g.globalAlpha = 1;
          g.fillStyle = "rgba(224,73,42,.18)"; g.fillRect(bx - 110, by, 220, 6);
          g.fillStyle = c.colors[3]; g.fillRect(bx - 110, by, 220 * k, 6);
          c.text(`DEADLINE SPRINT ×${S.sprintPoints} · ${Math.ceil(left / 1000)}s`, bx, by + 18, { align: "center", size: 11, color: c.colors[3], weight: 700 });
        } else if (interrupt) {
          const left = Math.max(0, interrupt.until - gt);
          c.text(`PRIORITIES CHANGED · back in ${Math.ceil(left / 1000)}s`, bx, by + 10, { align: "center", size: 11, color: c.colors[0], weight: 700 });
        }
        // next note
        if (nextNote) {
          const cx = c.ox + (cols * cell) / 2, cy = c.oy + headY + 48;
          c.text("Next", cx - 8, cy, { align: "right", size: 11, color: "#6B6B6B" });
          note(c, cx, cy - 9, 18, nextNote.c);
        }
        // score pops
        for (const p of pops) {
          const k = (now - p.t) / 900;
          g.globalAlpha = 1 - k;
          c.text(p.text, p.x, p.y - k * 40, { align: "center", size: p.big ? 16 : 13, color: p.col === 2 || p.col === 4 ? "#1C2541" : c.colors[p.col], weight: 700 });
          g.globalAlpha = 1;
        }
      },
      key(k, down) {
        if (k === "__release" || (k === "ArrowDown" && !down)) { soft = false; return true; }
        if (!down) return false;
        if (k === "ArrowLeft") move(-1);
        else if (k === "ArrowRight") move(1);
        else if (k === "ArrowDown") soft = true;
        else if (k === " ") drop();
        else return false;
        return true;
      },
      pointer(type, x) { if ((type === "move" || type === "down") && cur) { const l = laneAt(x); if (l >= 0) cur.lane = l; } },
      gesture(gs, x) {
        if (gs === "tap" && cur) { const l = laneAt(x); if (l === cur.lane || l < 0) drop(); else cur.lane = l; }
        else if (gs === "swipedown") drop();
      },
      action(a) { if (a === "left") move(-1); else if (a === "right") move(1); else if (a === "drop") drop(); },
    };
  },
};

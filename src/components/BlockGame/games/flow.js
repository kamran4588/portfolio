import { pick } from "./shared";

/* USER FLOW — you are the user journey. Collect insight pixels to grow, avoid the friction walls,
   the edges and your own path. Arrow keys / WASD, swipes or the pad. */
const S = { step: 125, stepMin: 60, stepFaster: 3, start: 4, walls: 7 };

export default {
  id: "flow",
  name: "User flow",
  copy: {
    hint: { desktop: "Arrow keys to steer the journey · grab the insights, avoid friction", phone: "Swipe to steer · grab the insights, avoid friction" },
    labels: { score: "Insights", stat: "Collected", level: "Length" },
    toasts: ["Insight collected.", "Smooth flow.", "No friction here.", "The journey grows."],
    pad: [["←", "left", "Left"], ["↑", "up", "Up"], ["↓", "down", "Down"], ["→", "right", "Right"]],
    over: {
      titles: ["User dropped off.", "Friction won this round.", "Flow broken."],
      line: "Your journey collected {n} insights before it broke.",
    },
  },
  create(c) {
    const { cols, rows } = c;
    const copy = this.copy;
    const top = 2;                                             // keep the first rows free for the score
    const wall = new Uint8Array(cols * rows);
    const cx = (cols / 2) | 0, cy = (rows / 2) | 0;
    for (let w = 0; w < (c.phone ? 4 : S.walls); w++) {                        // friction blocks (L-shapes), not near the start
      for (let tries = 0; tries < 20; tries++) {
        const x = 1 + ((Math.random() * (cols - 5)) | 0), y = top + 1 + ((Math.random() * (rows - top - 5)) | 0);
        if (Math.abs(x - cx) < 7 && Math.abs(y - cy) < 4) continue;
        const shape = pick([[[0, 0], [1, 0], [2, 0], [0, 1]], [[0, 0], [0, 1], [0, 2], [1, 2]], [[0, 0], [1, 0], [1, 1], [1, 2]]]);
        shape.forEach(([a, b]) => { wall[(y + b) * cols + x + a] = 1; });
        break;
      }
    }
    let body = Array.from({ length: S.start }, (_, i) => [cx - i, cy]);
    let dir = [1, 0], queued = [], food = null, t = 0, got = 0, score = 0, alive = true;
    const occupied = (x, y) => wall[y * cols + x] || body.some(([a, b]) => a === x && b === y);
    const placeFood = () => {
      for (let i = 0; i < 200; i++) {
        const x = (Math.random() * cols) | 0, y = top + ((Math.random() * (rows - top)) | 0);
        if (!occupied(x, y)) { food = [x, y]; return; }
      }
    };
    const hud = () => c.hud({ score, stat: String(got).padStart(2, "0"), level: body.length });
    const turn = (d) => {
      const last = queued.length ? queued[queued.length - 1] : dir;
      if (d[0] === -last[0] && d[1] === -last[1]) return;     // no reversing into yourself
      if (queued.length < 2) queued.push(d);
    };
    placeFood(); hud();
    const DIRS = { left: [-1, 0], right: [1, 0], up: [0, -1], down: [0, 1] };

    return {
      step(now, dt) {
        if (!alive) return;
        t -= dt;
        if (t > 0) return;
        t = Math.max(S.stepMin, S.step - got * S.stepFaster);
        if (queued.length) dir = queued.shift();
        const [hx, hy] = body[0], nx = hx + dir[0], ny = hy + dir[1];
        if (nx < 0 || ny < top || nx >= cols || ny >= rows || wall[ny * cols + nx] || body.slice(0, -1).some(([a, b]) => a === nx && b === ny)) {
          alive = false; return c.over({ n: got });
        }
        body.unshift([nx, ny]);
        if (food && nx === food[0] && ny === food[1]) {
          got++; score += 10 + body.length;
          if (got % 5 === 0) c.toast(pick(copy.toasts));
          placeFood(); hud();
        } else body.pop();
      },
      draw(now) {
        for (let i = 0; i < wall.length; i++) if (wall[i]) c.block(i % cols, (i / cols) | 0, 3, 0.9);
        body.forEach(([x, y], i) => c.block(x, y, i === 0 ? 0 : 1, i === 0 ? 1 : Math.max(0.45, 1 - i * 0.025)));
        if (food) c.block(food[0], food[1], 4, 1, 0.8 + 0.2 * Math.sin(now / 140));
      },
      key(k, down) {
        if (!down) return false;
        const map = { ArrowLeft: "left", a: "left", ArrowRight: "right", d: "right", ArrowUp: "up", w: "up", ArrowDown: "down", s: "down" };
        if (!map[k]) return false;
        turn(DIRS[map[k]]); return true;
      },
      gesture(g) {
        const map = { swipeleft: "left", flickleft: "left", swiperight: "right", flickright: "right", swipeup: "up", swipedown: "down" };
        if (map[g]) turn(DIRS[map[g]]);
      },
      action(a) { if (DIRS[a]) turn(DIRS[a]); },
    };
  },
};

/* BUG BASH — a wall of usability bugs (red = critical, yellow = minor …). Move the paddle with the
   mouse / finger / ← →, bounce the ball and fix every bug to ship. 3 lives. */
const S = {
  speed: 15,          // ball speed in blocks per second (speeds up as bugs get fixed)
  speedUp: 0.06,      // + per bug fixed
  paddle: 6,          // paddle width in blocks (phones: 5)
  lives: 3,
  brickRows: 6,
};
const ROWCOL = [3, 3, 2, 2, 1, 0];   // red, red, yellow, yellow, blue, navy (top → bottom)

export default {
  id: "bugbash",
  name: "Bug bash",
  copy: {
    hint: { desktop: "Move the mouse (or ← →) · click or Space to launch", phone: "Drag to move the paddle · tap to launch" },
    labels: { score: "Insights", stat: "Bugs fixed", level: "Lives" },
    toasts: ["Bug squashed.", "Friction removed.", "Smoother already.", "Critical fixed!"],
    pad: [["←", "left", "Paddle left"], ["→", "right", "Paddle right"], ["●", "launch", "Launch"]],
    over: {
      titles: ["Bugs got through.", "Shipped with bugs.", "QA is not happy."],
      line: "You fixed {n} bugs. Every release teaches something.",
      winTitle: "Shipped!",
      winLine: "Every bug fixed. That's a release worth celebrating.",
    },
  },
  create(c) {
    const { cols, rows, cell, ox, oy } = c;
    const copy = this.copy;
    const bw = 2, nb = Math.floor((cols - 2) / bw), bx0 = Math.floor((cols - nb * bw) / 2), by0 = 3;
    const bricks = [];
    for (let r = 0; r < S.brickRows; r++) for (let i = 0; i < nb; i++) bricks.push({ x: bx0 + i * bw, y: by0 + r, c: ROWCOL[r], on: true });
    const total = bricks.length;
    const pw = (c.phone ? 5 : S.paddle) * cell, py = oy + (rows - 2) * cell;
    let px = ox + (cols * cell - pw) / 2, keyDir = 0;
    const ball = { x: 0, y: 0, vx: 0, vy: 0, stuck: true }, br = cell * 0.36;
    let lives = S.lives, fixed = 0, score = 0;
    const L = ox, R = ox + cols * cell, T = oy + cell;
    const hud = () => c.hud({ score, stat: String(fixed).padStart(2, "0"), level: "●".repeat(lives) });
    const launch = () => {
      if (!ball.stuck) return;
      ball.stuck = false;
      const sp = (S.speed + fixed * S.speedUp) * cell / 1000, a = -Math.PI / 2 + (Math.random() - 0.5) * 0.9;
      ball.vx = Math.cos(a) * sp; ball.vy = Math.sin(a) * sp;
    };
    const brickAt = (x, y) => {
      const gx = Math.floor((x - ox) / cell), gy = Math.floor((y - oy) / cell);
      return bricks.find((b) => b.on && gy === b.y && gx >= b.x && gx < b.x + bw);
    };
    hud();

    return {
      step(now, dt) {
        if (keyDir) px += keyDir * cell * 0.05 * dt;
        px = Math.max(L, Math.min(R - pw, px));
        if (ball.stuck) { ball.x = px + pw / 2; ball.y = py - br - 2; return; }
        const n = Math.ceil((Math.hypot(ball.vx, ball.vy) * dt) / (cell / 3));
        for (let s = 0; s < n; s++) {
          const nx = ball.x + (ball.vx * dt) / n, ny = ball.y + (ball.vy * dt) / n;
          if (nx - br < L || nx + br > R) { ball.vx *= -1; continue; }
          if (ny - br < T) { ball.vy = Math.abs(ball.vy); continue; }
          if (ball.vy > 0 && ny + br >= py && ny - br <= py + cell * 0.5 && nx >= px - br && nx <= px + pw + br) {   // paddle
            const hit = ((nx - px) / pw - 0.5) * 2, sp = (S.speed + fixed * S.speedUp) * cell / 1000;
            const a = -Math.PI / 2 + hit * 1.05;
            ball.vx = Math.cos(a) * sp; ball.vy = Math.sin(a) * sp;
            continue;
          }
          const b = brickAt(nx, ny);
          if (b) {
            b.on = false; fixed++; score += (b.c + 1) * 20;
            const [cx, cy] = c.center(b.x, b.y);
            for (let k = 0; k < bw; k++) c.dust({ x: cx - cell / 2 + k * cell, y: cy - cell / 2, c: b.c, t: now + 600, ms: 600, fade: true, vy: 0.02, g: 0.002 });
            if (Math.floor((ball.y - oy) / cell) !== b.y) ball.vy *= -1; else ball.vx *= -1;
            if (fixed % 12 === 0) c.toast(b.c === 3 ? copy.toasts[3] : copy.toasts[(fixed / 12) % 3 | 0]);
            hud();
            if (fixed >= total) return c.over({ win: true, n: fixed });
            continue;
          }
          ball.x = nx; ball.y = ny;
        }
        if (ball.y - br > oy + rows * cell) {                       // missed
          lives--; ball.stuck = true; hud();
          if (lives <= 0) return c.over({ n: fixed });
          c.toast("A bug slipped through.");
        }
      },
      draw() {
        for (const b of bricks) if (b.on) for (let k = 0; k < bw; k++) c.block(b.x + k, b.y, b.c);
        c.rect(px, py + cell * 0.2, pw, cell * 0.5, "#1C1C1C");
        c.rect(ball.x - br, ball.y - br, br * 2, br * 2, 1);
      },
      pointer(type, x) { if (type === "move" || type === "down") px = x - pw / 2; },
      gesture(g) { if (g === "tap") launch(); },
      key(k, down) {
        if (k === "__release") { keyDir = 0; return true; }
        if (k === "ArrowLeft") keyDir = down ? -1 : keyDir === -1 ? 0 : keyDir;
        else if (k === "ArrowRight") keyDir = down ? 1 : keyDir === 1 ? 0 : keyDir;
        else if (k === " " && down) launch();
        else return false;
        return true;
      },
      action(a) { if (a === "left") px -= cell * 2; else if (a === "right") px += cell * 2; else if (a === "launch") launch(); },
    };
  },
};

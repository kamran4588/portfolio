/* STACK THE INSIGHT — a layer slides back and forth. Tap / click / Space to drop it on the stack.
   Anything hanging over the edge gets cut off, so the tower gets narrower. Every 4 layers you
   reach the next stage: Notes → Themes → Insights → Design → Ship. */
const S = {
  speed: 9, speedStep: 0.55, speedMax: 34,   // blocks per second the layer slides (faster each layer)
  base: 0.36,                                // starting width × columns (max 14 blocks)
  perStage: 4,
};
const STAGES = [
  { name: "Notes", c: 0 },
  { name: "Themes", c: 1 },
  { name: "Insights", c: 2 },
  { name: "Design", c: 3 },
  { name: "Ship", c: 4 },
];

export default {
  id: "stack",
  name: "Stack the insight",
  copy: {
    hint: { desktop: "Click or press Space to drop the layer · line it up", phone: "Tap to drop the layer · line it up" },
    labels: { score: "Insights", stat: "Layers", level: "Stage" },
    toasts: [],
    pad: [["drop", "drop", "Drop the layer"]],
    over: {
      titles: ["Shaky foundations.", "The tower toppled.", "Missed the base."],
      line: "You stacked {n} layers of research. Strong bases take patience.",
    },
  },
  create(c) {
    const { cols, rows } = c;
    const w0 = Math.max(4, Math.min(14, Math.round(cols * S.base)));
    const layers = [{ x: Math.floor((cols - w0) / 2), w: w0, c: 0 }];
    let mover = null, dir = 1, acc = 0, score = 0, dropped = false;
    const stage = () => STAGES[Math.min(STAGES.length - 1, Math.floor((layers.length - 1) / S.perStage))];
    const hud = () => c.hud({ score, stat: String(layers.length - 1).padStart(2, "0"), level: stage().name });
    const spawn = () => {
      const top = layers[layers.length - 1];
      dir = Math.random() < 0.5 ? 1 : -1;
      mover = { x: dir > 0 ? 0 : cols - top.w, w: top.w, c: STAGES[Math.min(STAGES.length - 1, Math.floor(layers.length / S.perStage))].c };
    };
    const view = () => Math.max(0, layers.length - (rows - 5));       // scroll up as the tower grows
    const yOf = (i) => rows - 1 - (i - view());
    const drop = () => {
      if (!mover || dropped) return;
      const top = layers[layers.length - 1];
      const l = Math.max(mover.x, top.x), r = Math.min(mover.x + mover.w, top.x + top.w);
      const y = yOf(layers.length), now = performance.now();
      for (let x = mover.x; x < mover.x + mover.w; x++) if (x < l || x >= r) {      // the overhang falls away
        const [cx, cy] = c.center(x, y);
        c.dust({ x: cx - c.cell / 2, y: cy - c.cell / 2, c: mover.c, t: now + 900, ms: 900, fade: true, vy: 0, g: 0.0025, vx: (x < l ? -1 : 1) * 0.05 });
      }
      if (r - l <= 0) { mover = null; dropped = true; hud(); return c.over({ n: layers.length - 1 }); }
      const perfect = r - l === mover.w;
      const before = stage().name;
      layers.push({ x: l, w: r - l, c: mover.c });
      score += (r - l) * 10 + (perfect ? 50 : 0);
      if (stage().name !== before) c.toast(`${stage().name} unlocked`);
      else if (perfect) c.toast("Perfect alignment!");
      hud(); spawn();
    };
    spawn(); hud();

    return {
      step(now, dt) {
        if (!mover) return;
        acc += (dt / 1000) * Math.min(S.speedMax, S.speed + (layers.length - 1) * S.speedStep);
        while (acc >= 1) {
          acc--;
          mover.x += dir;
          if (mover.x + mover.w > cols) { mover.x = cols - mover.w; dir = -1; }
          if (mover.x < 0) { mover.x = 0; dir = 1; }
        }
      },
      draw() {
        layers.forEach((L, i) => {
          const y = yOf(i);
          if (y < 0 || y >= rows) return;
          for (let x = L.x; x < L.x + L.w; x++) c.block(x, y, L.c);
        });
        if (mover) { const y = yOf(layers.length); for (let x = mover.x; x < mover.x + mover.w; x++) c.block(x, y, mover.c); }
      },
      key(k, down) { if (down && (k === " " || k === "ArrowDown" || k === "Enter")) { drop(); return true; } return false; },
      gesture(g) { if (g === "tap") drop(); },
      action(a) { if (a === "drop") drop(); },
    };
  },
};

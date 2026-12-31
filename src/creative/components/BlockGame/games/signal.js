import { pick } from "./shared";

/* SIGNAL FROM NOISE — the board is full of flickering noise. Sweep your cursor / finger (the lens)
   over it: noise clears, and the pixels of a hidden word lock into place. Reveal the whole word
   before the noise grows back and the time runs out. */
const S = {
  time: 45,            // seconds
  noise: 0.55,         // how much of the board starts as noise
  lens: 3.2,           // lens radius in blocks (phones: 2.6)
  regrow: 0.9,         // noise pixels that grow back per 100ms (grows over time)
  dwell: 420,          // ms the lens has to rest on a word pixel before it locks in
};
const FONT = {
  I: ["###", ".#.", ".#.", ".#.", "###"],
  N: ["#..#", "##.#", "#.##", "#..#", "#..#"],
  S: ["####", "#...", "####", "...#", "####"],
  G: ["####", "#...", "#.##", "#..#", "####"],
  H: ["#..#", "#..#", "####", "#..#", "#..#"],
  T: ["###", ".#.", ".#.", ".#.", ".#."],
  A: [".##.", "#..#", "####", "#..#", "#..#"],
};

export default {
  id: "signal",
  name: "Signal from noise",
  copy: {
    hint: { desktop: "Sweep the cursor over the noise to find the hidden insight", phone: "Drag your finger over the noise to find the hidden insight" },
    labels: { score: "Insights", stat: "Signal", level: "Time" },
    toasts: ["Noise cleared.", "Something's there…", "Keep sweeping.", "It's taking shape."],
    pad: [],
    over: {
      titles: ["Too much noise.", "The signal slipped away."],
      line: "{n}% of the insight showed up. Try a slower sweep.",
      winTitle: "Insight found!",
      winLine: "You pulled the signal out of the noise with {n}s to spare.",
    },
  },
  create(c) {
    const { cols, rows } = c;
    const word = cols >= 36 ? "INSIGHT" : "AHA";
    const glyphs = [...word].map((ch) => FONT[ch]);
    const width = glyphs.reduce((a, gl) => a + gl[0].length, 0) + glyphs.length - 1;
    const k = Math.max(1, Math.min(Math.floor((cols - 4) / width), Math.floor((rows - 8) / 5)));
    const x0 = Math.floor((cols - width * k) / 2), y0 = Math.floor((rows - 5 * k) / 2);
    const isWord = new Uint8Array(cols * rows);
    let gx = 0;
    for (const gl of glyphs) {
      for (let r = 0; r < 5; r++) for (let q = 0; q < gl[r].length; q++) if (gl[r][q] === "#")
        for (let a = 0; a < k; a++) for (let b = 0; b < k; b++) isWord[(y0 + r * k + a) * cols + x0 + (gx + q) * k + b] = 1;
      gx += gl[0].length + 1;
    }
    const total = isWord.reduce((a, v) => a + v, 0);
    const noise = new Int8Array(cols * rows);       // 0 empty · 1..5 colour
    const shown = new Uint8Array(cols * rows);      // word pixels already locked in
    const warm = new Float32Array(cols * rows);     // how long the lens has rested on each word pixel
    for (let i = 0; i < noise.length; i++) if (isWord[i] || Math.random() < S.noise) noise[i] = 1 + ((Math.random() * 5) | 0);
    const lensR = c.phone ? 2.6 : S.lens;
    const copy = this.copy;
    let lx = -999, ly = -999, found = 0, score = 0, left = S.time * 1000, regrowAcc = 0, flickerT = 0, tSay = 0;
    const hud = () => c.hud({ score, stat: Math.round((found / total) * 100) + "%", level: Math.ceil(left / 1000) + "s" });
    hud();

    return {
      step(now, dt) {
        left -= dt;
        if (left <= 0) return c.over({ n: Math.round((found / total) * 100) });
        // the lens clears noise and locks word pixels
        const [cx, cy] = c.cellAt(lx, ly);
        const R = Math.ceil(lensR);
        let cleared = 0;
        for (let y = cy - R; y <= cy + R; y++) for (let x = cx - R; x <= cx + R; x++) {
          if (x < 0 || y < 0 || x >= cols || y >= rows || Math.hypot(x - cx, y - cy) > lensR) continue;
          const i = y * cols + x;
          if (isWord[i]) { if (!shown[i] && (warm[i] += dt) >= S.dwell) { shown[i] = 1; found++; score += 25; } }
          else if (noise[i]) { noise[i] = 0; cleared++; score += 2; }
        }
        if (cleared && now - tSay > 2600 && Math.random() < 0.02) { c.toast(pick(copy.toasts)); tSay = now; }
        // noise grows back (a little faster as time runs out)
        regrowAcc += (dt / 100) * S.regrow * (1 + (1 - left / (S.time * 1000)) * 1.5);
        while (regrowAcc >= 1) {
          regrowAcc--;
          const i = (Math.random() * noise.length) | 0;
          if (!isWord[i] && !noise[i]) noise[i] = 1 + ((Math.random() * 5) | 0);
        }
        flickerT += dt;
        if (flickerT > 70) {                                     // noise flickers (hidden word pixels too)
          flickerT = 0;
          for (let n = 0; n < noise.length * 0.04; n++) {
            const i = (Math.random() * noise.length) | 0;
            if (noise[i] && !shown[i]) noise[i] = 1 + ((Math.random() * 5) | 0);
          }
        }
        hud();
        if (found >= total) c.over({ win: true, n: Math.ceil(left / 1000) });
      },
      draw(now) {
        for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
          const i = y * cols + x;
          if (shown[i]) c.block(x, y, x < cols / 2 ? 1 : 4);                    // the insight: blue → lime
          else if (warm[i] > 0) c.block(x, y, x < cols / 2 ? 1 : 4, 0.25 + 0.6 * (warm[i] / S.dwell));
          else if (noise[i]) c.block(x, y, noise[i] - 1, 0.55);
        }
        if (lx > -900) {                                                        // the lens
          c.g.strokeStyle = "rgba(59,91,217,.7)"; c.g.lineWidth = 2; c.g.setLineDash([4, 4]);
          c.g.beginPath(); c.g.arc(lx, ly, lensR * c.cell, 0, Math.PI * 2); c.g.stroke(); c.g.setLineDash([]);
        }
      },
      pointer(type, x, y) { lx = x; ly = y; },
    };
  },
};

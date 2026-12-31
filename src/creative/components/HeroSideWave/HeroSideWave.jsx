import { useEffect, useRef } from "react";
import { getFrequencies, isSoundOn } from "../../lib/audioEngine";
import "./HeroSideWave.css";

/* =========================================================
   HERO SIDE BEAT — heat pixels reaching in from the very left
   and right edges of the hero, like a pixel equaliser
   • A few rows on each side (same count left + right, random
     heights) hold short pixel bars that grow inward from the edge;
     a slow wave rolls down each side so bars come and go in waves
   • Calm (no music): bars breathe gently, 1–3 pixels long, and a
     single spark now and then slides inward and fades (matrix-ish)
   • SOUND ON: the bars stay calm; every kick fires a burst of single
     pixels inward (bigger kick = more, faster, hotter)
   • Heat-map colours, lighter: blue near the edge →
     yellow → red, with a lime spark at the tip on big hits
   • Rows hop to new random spots now and then (calm), and jump all
     around on every kick when the music plays; cursor / thumb
     nearby flares pixels into a random flickering heat mix
   • Stays clear of the photo (bottom-left) and the toggle
   Tweak everything in WAVE below.
   ========================================================= */
export const WAVE = {
  cell: 11,            // px — page grid
  size: 9,             // px — drawn square inside each cell
  rows: 7,             // rows per side (same on both sides → balanced), at random heights
  maxCells: 7,         // longest bar, in cells (only used if barsFollowBeat)
  barsFollowBeat: false, // false = bars stay calm even with music; only pixels fire on the beat
  calm: [0, 2.6],      // bar length range while there's no music (0 = hidden until the wave reaches it)
  breathe: 0.22,       // calm breathing speed
  attack: 0.55,        // how fast a bar jumps out on a beat (0–1)
  release: 0.12,       // how fast it falls back
  bins: [2, 22],       // music frequency range the rows listen to (the track lives mostly in the lows)
  spark: { every: [1.8, 4.5], speed: 9, life: 1.2 },   // calm: single pixels slide inward (s apart, cells/s, s)
  // SOUND ON: pixels are fired in bursts on every kick — louder kick = more pixels, faster, hotter
  burst: { min: 1, max: 5, speed: [12, 26], life: [0.6, 1.1], between: 0.06 },   // between = small stream between kicks
  hop: [5, 11],        // calm: seconds before a row moves to a new random spot
  hopMusic: [0.5, 1.6],// SOUND ON: rows jump around much more often…
  beatJump: 3,         // …and on every kick this many rows per side leap to a new random spot
  beatSens: 1.25,      // kick = bass above 125% of its recent average
  top: 96,             // px — rows start below the header
  topFade: 0.1, bottomFade: 0.2,
  // heat colours from the edge inward: cool → hot
  ramp: ["#3B5BD9", "#3B5BD9", "#F5C518", "#F5C518", "#E0492A", "#E0492A"],
  tip: "#D8FF00",      // lime spark at the tip on big hits
  alpha: [0.32, 0.62], // edge → tip opacity (light, never dominating)
  // a slow wave rolls down each side and lifts the bars it passes — so they come and go in waves
  wave: { len: 380, speed: 0.12, jitter: 0.9, floor: 0.45 },
  heat: ["#1C2541", "#3B5BD9", "#F5C518", "#E0492A", "#D8FF00"],
  hover: { radius: 160, chance: 0.75, flicker: 10 },
  clear: 28,           // px — clear gap around the photo + toggle
  phone: { cell: 8, size: 6, rows: 3, maxCells: 4, beatJump: 1 },   // ≤ 767px
};

const hash = (x, y, z) => {
  let h = (x * 374761393 + y * 668265263 + z * 2147483647) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
};
const smooth = (t) => { t = Math.min(1, Math.max(0, t)); return t * t * (3 - 2 * t); };
const rand = (a, b) => a + Math.random() * (b - a);

export default function HeroSideWave({ ready }) {
  const canvasRef = useRef(null);

  useEffect(() => {
    if (!ready) return;
    const canvas = canvasRef.current;
    const hero = document.getElementById("home");
    if (!canvas || !hero) return;
    const g = canvas.getContext("2d");
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const freq = new Uint8Array(256);
    let W = 0, H = 0, dpr = 1, raf = 0, last = 0, start = performance.now();
    let C = WAVE, clears = [], rows = null, music = 0, bassAvg = 0, lastKick = 0;
    let sparks = [];   // flying single pixels: { side, row, k0, age, speed, life, color, a }
    const ptr = { x: -9999, y: -9999, k: 0 };
    let onScreen = true;
    const io = new IntersectionObserver((es) => { onScreen = es[0].isIntersecting; }, { rootMargin: "100px" });
    io.observe(hero);

    const measure = () => {
      const r = hero.getBoundingClientRect();
      dpr = Math.min(2, window.devicePixelRatio || 1);
      W = r.width; H = r.height;
      canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
      canvas.style.width = W + "px"; canvas.style.height = H + "px";
      C = window.innerWidth <= 767 ? { ...WAVE, ...WAVE.phone } : WAVE;
      clears = [...hero.querySelectorAll(".hero-photo, .hero__gravity, .hero__based")].map((el) => {
        const b = el.getBoundingClientRect();
        return { l: b.left - r.left - C.clear, t: b.top - r.top - C.clear, r: b.right - r.left + C.clear, b: b.bottom - r.top + C.clear };
      });
      rows = null;   // re-pick rows for the new size
    };

    // pick a random free row on one side
    const pickRow = (side, taken, nRows) => {
      for (let tries = 0; tries < 40; tries++) {
        const r = Math.floor(Math.random() * nRows);
        if (!taken.has(side + ":" + r)) return r;   // any free row — clusters and gaps are welcome
      }
      return Math.floor(Math.random() * nRows);
    };

    const draw = (now) => {
      raf = requestAnimationFrame(draw);
      if (!onScreen) return;                       // hero scrolled away → no work at all
      if (now - last < 1000 / 20) return;         // 20fps is plenty for chunky pixels
      last = now;
      const t = (now - start) / 1000;
      const intro = smooth((now - start) / 1400);
      ptr.k += ((ptr.x > -999 ? 1 : 0) - ptr.k) * 0.15;
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      g.clearRect(0, 0, W, H);

      const cell = C.cell, s = C.size, off = (cell - s) / 2;
      const y0 = C.top, y1 = (clears.length ? Math.min(...clears.map((c) => c.t)) + C.clear : H);
      const nRows = Math.max(3, Math.floor((y1 - y0) / cell));
      const ft = Math.floor(t * C.hover.flicker);

      // music (if SOUND ON): how loud is it right now?
      const has = getFrequencies(freq);
      let peak = 0;
      if (has) for (let i = C.bins[0]; i < C.bins[1]; i++) peak = Math.max(peak, freq[i]);
      peak /= 255;
      // the kick / bass: every row also pulses a little with it, so all rows feel the beat
      let bass = 0;
      if (has) { for (let i = 1; i < 7; i++) bass += freq[i]; bass /= 6 * 255; }
      // SOUND ON → beat mode (eases in / out so switching is smooth); OFF → calm
      music += ((isSoundOn() && has ? 1 : 0) - music) * 0.05;

      // rows: same count on both sides, random spots, each listening to its own frequency slice
      if (!rows) {
        rows = [];
        const taken = new Set();
        for (let side = 0; side < 2; side++) for (let i = 0; i < C.rows; i++) {
          const r = pickRow(side, taken, nRows); taken.add(side + ":" + r);
          rows.push({ side, row: r, len: 0, bin: Math.floor(rand(C.bins[0], C.bins[1])), seed: Math.random() * 100,
                      hopAt: t + rand(C.hop[0], C.hop[1]), sparkAt: t + rand(0.3, C.spark.every[1]), fade: 0 });
        }
      }
      const taken = new Set(rows.map((r) => r.side + ":" + r.row));
      // SOUND ON: on a kick, a few random rows per side leap somewhere new → the bars never stick to fixed lines
      bassAvg += (bass - bassAvg) * 0.08;
      // fire a pixel from a row's bar tip
      const fire = (R, speed, life, color, a) => sparks.push({ side: R.side, row: R.row, k0: Math.max(0, Math.round(R.len)), age: 0, speed, life, color, a });
      if (music > 0.5 && bass > bassAvg * C.beatSens && bass > 0.2 && t - lastKick > 0.18) {
        lastKick = t;
        // burst size + speed follow how hard the kick hits
        const hit = Math.min(1, (bass - bassAvg) / Math.max(0.05, bassAvg) + bass * 0.5);
        for (let side = 0; side < 2; side++) {
          const mine = rows.filter((r) => r.side === side && r.fade > 0.5);
          const count = Math.round(C.burst.min + hit * (C.burst.max - C.burst.min));
          for (let j = 0; j < count && mine.length; j++) {
            const R = mine[Math.floor(Math.random() * mine.length)];
            const hot = hit > 0.75 ? C.tip : C.ramp[Math.min(C.ramp.length - 1, 2 + Math.floor(Math.random() * 4))];
            fire(R, rand(C.burst.speed[0], C.burst.speed[1]) * (0.7 + hit * 0.6), rand(C.burst.life[0], C.burst.life[1]), hot, 0.75);
          }
        }
        for (let side = 0; side < 2; side++) {
          const mine = rows.filter((r) => r.side === side && t < r.hopAt);
          for (let j = 0; j < C.beatJump && mine.length; j++) mine.splice(Math.floor(Math.random() * mine.length), 1)[0].hopAt = t;
        }
      }

      for (const R of rows) {
        // hop to a new random row now and then (fade out → move → fade in)
        if (t > R.hopAt) {
          R.fade = Math.max(0, R.fade - (music > 0.5 ? 0.34 : 0.08));   // quick jumps with music
          if (R.fade === 0) {
            taken.delete(R.side + ":" + R.row);
            R.row = pickRow(R.side, taken, nRows); taken.add(R.side + ":" + R.row);
            R.bin = Math.floor(rand(C.bins[0], C.bins[1]));
            R.len = 0;
            const hp = music > 0.5 ? C.hopMusic : C.hop;
            R.hopAt = t + rand(hp[0], hp[1]);
          }
        } else R.fade = Math.min(1, R.fade + 0.05);

        // target length: calm breathing, or the beat of this row's slice of the music
        // the rolling wave: crest passes → this row lifts; trough → it sinks (each row a little off-beat)
        const yRow = R.row * cell;
        const wv = 0.5 + 0.5 * Math.sin((yRow / C.wave.len) * Math.PI * 2 - t * C.wave.speed * Math.PI * 2 + R.side * Math.PI + R.seed * C.wave.jitter);
        const calm = (C.calm[0] + (C.calm[1] - C.calm[0]) * (0.6 + 0.4 * Math.sin(t * C.breathe * Math.PI * 2 + R.seed))) * wv * wv;
        // auto-gain: compare this row's slice to the loudest slice right now, so quiet
        // passages still move and loud hits reach the full length
        const own = has ? Math.min(1, (freq[R.bin] / 255) / Math.max(0.3, peak)) : 0;
        const v = Math.pow(Math.min(1, own * 0.65 + bass * 0.55), 1.3);
        const beat = 1 + v * (C.maxCells - 1);
        // bars keep their calm length with or without music — only the flying pixels follow the beat
        const target = C.barsFollowBeat ? calm * (1 - music) + beat * (C.wave.floor + (1 - C.wave.floor) * wv) * music : calm;
        R.len += (target - R.len) * (target > R.len ? C.attack : C.release);

        // calm: one pixel slides inward from the bar's tip now and then
        if (music < 0.5 && t > R.sparkAt && R.fade > 0.5) {
          fire(R, C.spark.speed, C.spark.life, C.ramp[3 + Math.floor(Math.random() * 2)], 0.7);
          R.sparkAt = t + rand(C.spark.every[0], C.spark.every[1]);
        }
        // music: a light stream of single pixels between kicks, following the loudness
        if (music > 0.5 && R.fade > 0.5 && Math.random() < C.burst.between * bass) {
          fire(R, rand(C.burst.speed[0], C.burst.speed[1]) * 0.7, rand(C.burst.life[0], C.burst.life[1]), C.ramp[2 + Math.floor(Math.random() * 3)], 0.55);
        }

        const y = y0 + R.row * cell;
        const v0 = (y - y0) / Math.max(1, y1 - y0);
        const vf = smooth(v0 / C.topFade) * smooth((1 - v0) / C.bottomFade) * intro * R.fade;
        if (vf <= 0.01) continue;

        const n = Math.round(R.len);
        if (n < 1) continue;
        const cellsTotal = Math.floor(W / cell);
        const put = (k, color, a) => {
          const colIdx = R.side === 0 ? k : cellsTotal - 1 - k;
          const x = colIdx * cell;
          if (clears.some((q) => x + cell > q.l && x < q.r && y + cell > q.t && y < q.b)) return;
          // cursor nearby: random heat flare, re-rolled every flicker
          const dd = Math.hypot(x + cell / 2 - ptr.x, y + cell / 2 - ptr.y);
          const near = ptr.k * Math.max(0, 1 - dd / C.hover.radius);
          if (near > 0 && hash(colIdx, R.row, ft * 17) < near * C.hover.chance) {
            color = C.heat[Math.floor(hash(colIdx, R.row, ft * 31 + 5) * C.heat.length)];
            a = Math.max(a, 0.85);
          }
          g.globalAlpha = a * vf;
          g.fillStyle = color;
          g.fillRect(x + off, y + off, s, s);
        };
        for (let k = 0; k < n; k++) {
          const u = k / Math.max(1, C.maxCells - 1);                    // 0 at the edge → 1 at full reach
          const color = k === n - 1 && n >= C.maxCells * 0.75 ? C.tip : C.ramp[Math.min(C.ramp.length - 1, Math.floor(u * C.ramp.length))];
          put(k, color, C.alpha[0] + (C.alpha[1] - C.alpha[0]) * (k / Math.max(1, n - 1)));
        }
      }

      // flying pixels (calm sparks + beat bursts): slide inward one cell at a time and fade
      const cellsT = Math.floor(W / cell);
      sparks = sparks.filter((p) => (p.age += 1 / 30) < p.life);
      for (const p of sparks) {
        const k = p.k0 + Math.floor(p.age * p.speed);
        const colIdx = p.side === 0 ? k : cellsT - 1 - k;
        const x = colIdx * cell, y = y0 + p.row * cell;
        if (y + cell > y1 || clears.some((q) => x + cell > q.l && x < q.r && y + cell > q.t && y < q.b)) continue;
        const v0 = (y - y0) / Math.max(1, y1 - y0);
        const vf = smooth(v0 / C.topFade) * smooth((1 - v0) / C.bottomFade) * intro;
        g.globalAlpha = p.a * (1 - p.age / p.life) * vf;
        g.fillStyle = p.color;
        g.fillRect(x + off, y + off, s, s);
      }
      g.globalAlpha = 1;
      if (reduce) cancelAnimationFrame(raf);   // reduced motion: one still frame
    };

    const onMove = (e) => {
      const r = hero.getBoundingClientRect();
      const p = e.touches ? e.touches[0] : e;
      ptr.x = p.clientX - r.left; ptr.y = p.clientY - r.top;
    };
    const onLeave = () => { ptr.x = ptr.y = -9999; };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(hero);
    window.addEventListener("resize", measure);
    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("touchmove", onMove, { passive: true });
    document.addEventListener("pointerleave", onLeave);
    const late = setTimeout(measure, 1200);   // photo/toggle settle after the entrance
    raf = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(raf); clearTimeout(late); ro.disconnect(); io.disconnect();
      window.removeEventListener("resize", measure);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("touchmove", onMove);
      document.removeEventListener("pointerleave", onLeave);
    };
  }, [ready]);

  return <canvas ref={canvasRef} className="hero-wave" aria-hidden="true" />;
}

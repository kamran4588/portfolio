import { useEffect, useRef } from "react";

/* =========================================================
   BRAIN FLOW — research as pixels
   Left: a noisy cloud of findings (blue) → funnels into a
   tight band → untangles into a clean double helix (yellow).
   • pixels drift; the helix slowly twists
   • cursor near the flow → pixels are pushed into a ring
   • `active` stage (0–3) → only that part stays bright
   Tweak everything in FLOW below.
   ========================================================= */
export const FLOW = {
  pitch: 0.00714,      // pixel pitch as a share of the flow width (1892px wide → ~13.5px)
  gap: 2,              // px between pixels
  counts: { cloud: 250, funnel: 200, band: 200 },
  helix: { start: 0.56, period: 0.4, amp: 0.46, twist: 0.75, rungEvery: 0.038, phase: 0.4, offset: 2.3 },   // offset: strands aren't mirror images → twisted ribbon
  ring: { radius: 16, ease: 0.22 },    // cursor ring radius (in pixels of the flow) + how fast pixels move
  ripple: 14,          // a gentle wave travelling left → right through the cloud and band (0 = off)
  speed: 1.9,          // how fast the drift / ripple moves (1 = calm)
  dim: 0.16,                            // opacity of the parts that aren't highlighted
  stages: [[0, 0.34], [0.22, 0.56], [0.48, 0.78], [0.7, 1]],   // which part of the flow each stage lights up
  fps: 30,
  // phones (flow narrower than 600px): bigger + fewer + stronger pixels, a flatter helix
  phone: { pitch: 0.0155, countScale: 0.72, helix: { period: 0.3, amp: 0.36, rungEvery: 0.04 }, ringRadius: 14, strong: true },   // ~1.5 clear twists
};

// seeded random (the same layout every visit)
function rng(seed) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const gauss = (r) => { let u = 0, v = 0; while (!u) u = r(); while (!v) v = r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); };
const lerp = (a, b, t) => a + (b - a) * t;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));

export default function BrainFlow({ active = -1 }) {
  const ref = useRef(null);
  const activeRef = useRef(active);
  activeRef.current = active;

  useEffect(() => {
    const cv = ref.current, g = cv.getContext("2d");
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const css = getComputedStyle(document.documentElement);
    const BLUE = css.getPropertyValue("--heat-1").trim() || "#3B5BD9";
    const YEL = css.getPropertyValue("--heat-2").trim() || "#F5C518";
    const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
    const tint = (h, k) => { const c = hex(h); return `rgb(${c.map((v) => Math.round(v + (255 - v) * k)).join(",")})`; };
    const RED = css.getPropertyValue("--heat-3").trim() || "#E0492A";
    const blues = [BLUE, tint(BLUE, 0.3), tint(BLUE, 0.45), tint(BLUE, 0.68)];
    const yellows = [YEL, tint(YEL, 0.25), tint(YEL, 0.45), tint(YEL, 0.68)];
    const reds = [RED, tint(RED, 0.3), tint(RED, 0.5)];

    // ---------- build the pixels (positions in flow space: u 0→1 across, v −0.5→0.5 down) ----------
    let H = FLOW.helix, all = [], phone = null, pitchK = FLOW.pitch, ringK = FLOW.ring.radius;
    const build = (isPhone) => {
      phone = isPhone;
      const PH = FLOW.phone, k = isPhone ? PH.countScale : 1;
      H = isPhone ? { ...FLOW.helix, ...PH.helix } : FLOW.helix;
      pitchK = isPhone ? PH.pitch : FLOW.pitch;
      ringK = isPhone ? PH.ringRadius : FLOW.ring.radius;
      const strong = isPhone && PH.strong;
      const r = rng(20261214), P = [];
      const pick = (arr, wts) => { let x = r() * wts.reduce((a, b) => a + b), i = 0; while ((x -= wts[i]) > 0) i++; return arr[i]; };
      // left (raw research): yellow with a bit of red · right (insight): blue — phones use the stronger shades
      const warm = () => (r() < 0.18 ? pick(reds, strong ? [3, 1, 0.3] : [2, 1.5, 1]) : pick(yellows, strong ? [5, 2.5, 1, 0.3] : [3, 2, 2, 1.5]));
      const cool = () => pick(blues, strong ? [5, 2.5, 1, 0.3] : [3.2, 1.3, 1.3, 2]);
      const colorAt = (u) => (r() < clamp((u - 0.28) / 0.4) ? cool() : warm());
      // 1) the noisy cloud (Collect)
      for (let i = 0; i < FLOW.counts.cloud * k; i++) {
        const u = r() * 0.32;
        const spread = lerp(0.98, 0.18, Math.pow(u / 0.32, 1.7));        // stays tall across the left, then narrows
        // evenly scattered, not bunched
        P.push({ u, v: clamp((r() * 2 - 1) * spread * (0.55 + 0.45 * r()) * 0.5, -0.49, 0.49), c: r() < 0.06 ? cool() : warm(), wob: 1.6 });
      }
      // 2) the funnel (Break down)
      for (let i = 0; i < FLOW.counts.funnel * k; i++) {
        const u = 0.22 + r() * 0.28;
        const spread = lerp(0.13, 0.03, clamp((u - 0.22) / 0.28));
        P.push({ u, v: gauss(r) * spread, c: colorAt(u), wob: 0.9 });
      }
      // 3) the tight band (Connect)
      for (let i = 0; i < FLOW.counts.band * k; i++) {
        const u = 0.38 + r() * 0.24;
        P.push({ u, v: gauss(r) * 0.02 + 0.03 * Math.sin(u * 22), c: colorAt(u + 0.08), wob: 0.4 });   // thin, slightly wavy
      }
      // 4) the double helix (Insight) — strands + rungs, positions computed every frame (it twists)
      const helix = [];
      for (let u = H.start - 0.06; u <= 1; u += pitchK * 0.92) {
        for (const s of [1, -1]) {
          helix.push({ u, s, f: s, c: r() < 0.1 ? warm() : pick(blues, strong ? [4, 2, 1, 0.3] : [3, 2, 1.5, 1]), wob: 0 });
          if (r() < 0.35) helix.push({ u, s, f: s * 0.86, c: pick(blues, strong ? [2, 2, 1, 0.3] : [1, 2, 2, 1]), wob: 0, thick: true });
        }
      }
      for (let u = H.start + 0.03; u <= 1; u += H.rungEvery) {
        for (let q = 1; q < 9; q++) helix.push({ u, s: 0, f: -1 + (2 * q) / 9, c: pick(blues, strong ? [1, 2, 2, 1] : [0.6, 1, 2, 3]), wob: 0, rung: true });
      }
      all = P.concat(helix);
      all.forEach((p, i) => { p.ph = r() * 6.283; p.sp = 0.4 + r() * 0.9; p.dx = 0; p.dy = 0; p.a = 1; p.i = i; });
    };

    let W = 0, Hh = 0, dpr = 1, pitch = 12, raf = 0, last = 0, visible = true, t0 = performance.now();
    const ptr = { x: -9999, y: -9999, on: false, cx: -9999, cy: -9999, has: false };   // cx/cy: screen position

    const size = () => {
      const b = cv.getBoundingClientRect(); W = b.width; Hh = b.height;
      dpr = Math.min(2, window.devicePixelRatio || 1);
      cv.width = Math.round(W * dpr); cv.height = Math.round(Hh * dpr);
      const isPhone = W < 600;
      if (isPhone !== phone) build(isPhone);                   // phone ↔ desktop: rebuild the flow
      pitch = Math.max(5, W * pitchK / (1 - 0.04));
    };

    const frame = (now) => {
      raf = requestAnimationFrame(frame);
      if (!visible) return;
      if (now - last < 1000 / FLOW.fps) return;
      last = now;
      const t = reduce ? 0 : (now - t0) / 1000;
      const left = W * 0.02, fw = W * 0.96, mid = Hh / 2, fh = Hh * 0.94;
      const snap = (v) => Math.round(v / pitch) * pitch;
      const act = activeRef.current, range = act >= 0 ? FLOW.stages[act] : null;
      const R = ringK * pitch, ease = FLOW.ring.ease;
      // where the cursor / finger is over the flow right now (works while the page scrolls)
      if (ptr.has) {
        const b = cv.getBoundingClientRect();
        ptr.x = ptr.cx - b.left; ptr.y = ptr.cy - b.top;
        ptr.on = ptr.x > -60 && ptr.y > -60 && ptr.x < W + 60 && ptr.y < Hh + 60;
      } else ptr.on = false;

      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      g.clearRect(0, 0, W, Hh);
      const sq = pitch - FLOW.gap;
      for (const p of all) {
        // home position (helix pixels follow the twisting strands)
        let v = p.v;
        if (p.f !== undefined && p.v === undefined) {
          const k = clamp((p.u - H.start + 0.06) / 0.28);
          const amp = H.amp * (0.15 + 0.85 * k);
          const th = 2 * Math.PI * (p.u - H.start) / H.period + H.phase - t * H.twist;   // minus = the twist travels left → right (01 → 04)
          const y1 = amp * Math.sin(th), y2 = amp * 0.82 * Math.sin(th + H.offset) + 0.04;    // two strands, out of phase
          const ya = p.s === 1 ? y1 : y2;
          v = p.rung ? lerp(y1, y2, (p.f + 1) / 2) : ya * (p.thick ? 0.9 : 1);
        }
        const wob = reduce ? 0 : p.wob;
        const wave = t * p.sp * FLOW.speed - p.u * FLOW.ripple;                   // phase shifts with u → the drift moves left → right
        let x = left + p.u * fw + Math.round(Math.sin(wave + p.ph) * wob) * pitch;
        let y = mid + v * fh + Math.round(Math.cos(wave * 0.8 + p.ph) * wob * 0.7) * pitch;
        // cursor ring: pixels inside the circle are pushed out onto it
        let tx = 0, ty = 0;
        if (ptr.on) {
          const ddx = x - ptr.x, ddy = y - ptr.y, d = Math.hypot(ddx, ddy);
          if (d < R) {
            const k = d < 1 ? 0 : 1 / d;
            const rr = R + (((p.i * 7) % 3) - 1) * pitch * 0.6;     // a ring a couple of pixels thick
            tx = ptr.x + (d < 1 ? rr : ddx * k * rr) - x; ty = ptr.y + ddy * k * rr - y;
          }
        }
        p.dx += (tx - p.dx) * ease; p.dy += (ty - p.dy) * ease;
        // stage highlight
        const on = !range || (p.u >= range[0] && p.u <= range[1]);
        p.a += ((on ? 1 : FLOW.dim) - p.a) * 0.18;
        g.globalAlpha = clamp(p.a);
        g.fillStyle = p.c;
        g.fillRect(snap(x + p.dx), snap(y + p.dy), sq, sq);
      }
      g.globalAlpha = 1;
    };

    // pointer (desktop) + touch (phones: while the finger is on the flow)
    const local = (cx, cy) => { ptr.cx = cx; ptr.cy = cy; ptr.has = true; };
    const onMove = (e) => { if (e.pointerType !== "touch") local(e.clientX, e.clientY); };
    const onTouch = (e) => { const tt = e.touches[0]; if (tt) local(tt.clientX, tt.clientY); };
    const off = () => { ptr.has = false; };

    size();
    const ro = new ResizeObserver(size); ro.observe(cv);
    const io = new IntersectionObserver(([en]) => { visible = en.isIntersecting; }, { rootMargin: "100px" });
    io.observe(cv);
    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("touchstart", onTouch, { passive: true });
    window.addEventListener("touchmove", onTouch, { passive: true });
    window.addEventListener("touchend", off, { passive: true });
    document.documentElement.addEventListener("pointerleave", off);
    raf = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(raf); ro.disconnect(); io.disconnect();
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("touchstart", onTouch);
      window.removeEventListener("touchmove", onTouch);
      window.removeEventListener("touchend", off);
      document.documentElement.removeEventListener("pointerleave", off);
    };
  }, []);

  return <canvas ref={ref} className="brain__flow" aria-hidden="true" />;
}

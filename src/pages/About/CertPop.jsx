import { useEffect, useRef } from "react";

/* =========================================================
   CERT POP — the certificate that follows the cursor on the About page.
   It comes in pixelated: big heat-coloured blocks sharpen step by step
   into the real image, with a few stray pixels around the edges (same
   feel as the buttons and the playground pop-up). It pixelates out on leave.
   ========================================================= */
export const CP = {
  fps: 16,                         // choppy on purpose, like the other pixel effects
  steps: [26, 16, 9, 5, 2.5, 0],   // block size (px) per frame on the way in — 0 = the sharp image
  cell: 8,                         // stray / chip pixel size (px)
  bleed: 3,                        // cells of room around the image for stray pixels
  strays: [16, 12, 8, 4, 1, 0],    // stray pixels per frame
  chip: [0.4, 0.28, 0.16, 0.06, 0, 0],   // share of edge cells knocked out per frame (ragged edge)
  colors: ["#F5C518", "#D8FF00", "#E0492A", "#3B5BD9", "#1C2541"],
};

export default function CertPop({ src, x, y, visible }) {
  const wrapRef = useRef(null);
  const canvasRef = useRef(null);
  const imgs = useRef({});
  const anim = useRef({ raf: 0, shown: null });

  // follow the cursor (x / y are the top-left corner wanted)
  useEffect(() => {
    const el = wrapRef.current; if (el) el.style.transform = `translate3d(${x}px, ${y}px, 0)`;
  }, [x, y]);

  useEffect(() => {
    const cv = canvasRef.current, wrap = wrapRef.current;
    if (!cv || !wrap) return;
    const a = anim.current;
    cancelAnimationFrame(a.raf);

    const load = (u) => new Promise((res) => {
      if (!u) return res(null);
      const have = imgs.current[u]; if (have?.complete) return res(have);
      const im = have || new Image(); imgs.current[u] = im;
      im.onload = () => res(im); im.onerror = () => res(null); if (!have) im.src = u;
    });

    const run = async (img, dir) => {      // dir 1 = in, -1 = out
      if (!img) { wrap.classList.remove("is-on"); return; }
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const W = wrap.clientWidth, H = Math.round(W * img.naturalHeight / img.naturalWidth);
      const pad = CP.cell * CP.bleed;
      cv.width = (W + pad * 2) * dpr; cv.height = (H + pad * 2) * dpr;
      cv.style.width = `${W + pad * 2}px`; cv.style.height = `${H + pad * 2}px`;
      cv.style.left = cv.style.top = `${-pad}px`;
      wrap.style.height = `${H}px`;
      const ctx = cv.getContext("2d");
      const tmp = document.createElement("canvas"), tctx = tmp.getContext("2d");
      const n = CP.steps.length;
      const frame = (i) => {
        const b = CP.steps[i];
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.clearRect(0, 0, W + pad * 2, H + pad * 2);
        ctx.imageSmoothingEnabled = false;
        if (b === 0) ctx.drawImage(img, pad, pad, W, H);
        else {                                           // blocky version of the certificate
          tmp.width = Math.max(1, Math.round(W / b)); tmp.height = Math.max(1, Math.round(H / b));
          tctx.imageSmoothingEnabled = true;
          tctx.drawImage(img, 0, 0, tmp.width, tmp.height);
          ctx.drawImage(tmp, pad, pad, W, H);
          // ragged edge: knock out some cells along the border
          const c = CP.cell, cols = Math.ceil(W / c), rows = Math.ceil(H / c);
          for (let k = 0; k < (cols + rows) * 2; k++) {
            if (Math.random() > CP.chip[i]) continue;
            const side = k % 4, t = Math.random();
            const cx = side < 2 ? Math.floor(t * cols) : side === 2 ? 0 : cols - 1;
            const cy = side >= 2 ? Math.floor(t * rows) : side === 0 ? 0 : rows - 1;
            ctx.clearRect(pad + cx * c, pad + cy * c, c, c);
          }
        }
        // stray heat pixels just outside / on the edge
        for (let k = 0; k < CP.strays[i]; k++) {
          const c = CP.cell, side = (Math.random() * 4) | 0, t = Math.random();
          const out = ((Math.random() * CP.bleed) | 0) * c;
          let px = side < 2 ? pad + t * W : side === 2 ? pad - c - out : pad + W + out;
          let py = side >= 2 ? pad + t * H : side === 0 ? pad - c - out : pad + H + out;
          px = Math.round(px / c) * c; py = Math.round(py / c) * c;
          ctx.fillStyle = CP.colors[(Math.random() * CP.colors.length) | 0];
          ctx.fillRect(px, py, c, c);
        }
      };
      wrap.classList.add("is-on");
      const order = dir > 0 ? [...Array(n).keys()] : [...Array(n).keys()].reverse();
      let k = 0, last = 0;
      const tick = (t) => {
        if (t - last >= 1000 / CP.fps) {
          last = t;
          frame(order[k]); k++;
          if (k >= order.length) {
            if (dir < 0) { ctx.clearRect(0, 0, cv.width, cv.height); wrap.classList.remove("is-on"); }
            return;
          }
        }
        a.raf = requestAnimationFrame(tick);
      };
      a.raf = requestAnimationFrame(tick);
    };

    if (visible && src) {
      load(src).then((img) => { a.shown = src; run(img, 1); });
    } else if (a.shown) {
      const was = a.shown; a.shown = null;
      load(was).then((img) => run(img, -1));
    }
    return () => cancelAnimationFrame(a.raf);
  }, [src, visible]);

  return (
    <div className="about__cert" ref={wrapRef} aria-hidden="true">
      <canvas ref={canvasRef} />
    </div>
  );
}

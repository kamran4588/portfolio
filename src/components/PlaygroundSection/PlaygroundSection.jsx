import { useEffect, useRef } from "react";
import PixelButton from "../PixelButton/PixelButton";
import { SITE } from "../../content/site";
import "./PlaygroundSection.css";

/* =========================================================
   PLAYGROUND — preview section under "How my brain works"
   • heading + paragraph (same style as the brain section)
   • round pixel arrow button → the playground page
   • a carousel of 4–5 pieces that keeps rotating. The cards sit
     on the INSIDE of a big cylinder, so they get a bit taller and
     stretched towards both edges (a soft spherical depth).
     Drag / swipe it sideways; it eases back to the slow spin.
   • every card has the same height; a piece with `aspect` (width ÷ height)
     gets a wider card, e.g. 16/9 for a landscape video
   • pieces can be an image / GIF (`image`) or a muted looping video
     (`video` + `poster`); videos only play while their card is on screen
   Text + pieces live in SITE.playground (src/content/site.js).
   ========================================================= */
export const PLAY = {
  card: 0.3848,      // card width × screen width (728px at 1892, like the design)
  gap: 0.0317,       // gap between cards × screen width (60px at 1892)
  phoneCard: 0.64,   // the same on phones
  phoneGap: 0.045,
  radius: 1.55,      // cylinder radius × screen width — smaller = stronger curve / more stretch at the edges
  perspective: 1.0,  // camera distance × screen width — smaller = stronger depth
  speed: 65,         // px/s — the automatic spin (to the left)
  hoverSlow: 1,      // speed while the mouse is over the carousel, × speed (1 = no change, 0.5 = half)
  ease: 0.06,        // how fast it returns to the spin after a drag / fling
  room: 1.22,        // carousel height × card size — space for the taller edge cards (lower = tighter to the paragraph)
};

export default function PlaygroundSection() {
  const P = SITE.playground;
  const ringRef = useRef(null);
  const cardsRef = useRef([]);
  const items = P.items;
  const n = items.length;
  const SLOTS = n * Math.max(2, Math.ceil(10 / n));   // enough copies to fill the curve, always whole sets
  const aspectOf = (s) => items[s % n].aspect || 1;

  useEffect(() => {
    const ring = ringRef.current;
    const cards = cardsRef.current;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let W = 0, R = 0, total = 0, maxPhi = 1;
    let centers = [];                                         // each slot's centre along the curve
    let offset = 0, vel = reduce ? 0 : PLAY.speed, target = vel;
    let raf = 0, last = 0, visible = false, hovering = false;
    const drag = { on: false, id: 0, x: 0, t: 0, v: 0, moved: 0 };

    const layout = () => {
      W = ring.clientWidth;
      const phone = W < 768;
      const cardT = W * (phone ? PLAY.phoneCard : PLAY.card);
      const gapT = W * (phone ? PLAY.phoneGap : PLAY.gap);
      R = W * PLAY.radius;
      const Pd = W * PLAY.perspective;
      // the two front cards should look exactly design-size once the depth is applied
      const phi0 = (cardT + gapT) / 2 / R, z0 = R * (1 - Math.cos(phi0)), k = (Pd - z0) / Pd;
      const h = cardT * k, gap = gapT * k;
      let x = 0, widest = 0;
      centers = [];
      cards.forEach((c, s) => {
        const w = h * aspectOf(s);                            // same height, width from the piece's shape
        centers[s] = x + w / 2; x += w + gap; widest = Math.max(widest, w);
        if (c) { c.style.width = w + "px"; c.style.height = h + "px"; }
      });
      total = x;
      maxPhi = Math.min(1.25, Math.asin(Math.min(1, (W * 0.62 + widest / 2) / R)) + 0.08);
      ring.style.perspective = Pd + "px";
      ring.style.height = Math.round(cardT * PLAY.room) + "px";     // room for the taller edge cards
      // start like the design: the first card's left edge on the page margin
      if (!last) {
        const pad = parseFloat(getComputedStyle(ring.parentElement).paddingLeft) || 0;
        offset = centers[0] - (pad + (cardT * aspectOf(0)) / 2 - W / 2) * k;
      }
      place();
    };

    // videos play only while their card is on screen (and the section is in view)
    const video = (c, on) => {
      const v = c._v === undefined ? (c._v = c.querySelector("video")) : c._v;
      if (!v || c._on === on) return;
      c._on = on;
      if (on) v.play().catch(() => {}); else v.pause();
    };

    const place = () => {
      for (let s = 0; s < cards.length; s++) {
        const c = cards[s];
        if (!c) continue;
        let a = (centers[s] - offset) % total;
        if (a < 0) a += total;
        if (a >= total / 2) a -= total;                      // −total/2 … total/2 around the centre
        const phi = a / R;
        const show = Math.abs(phi) <= maxPhi;
        video(c, show && visible && !reduce);
        if (!show) { c.style.visibility = "hidden"; continue; }
        c.style.visibility = "";
        c.style.transform = `translate(-50%, -50%) translate3d(0, 0, ${R}px) rotateY(${-phi}rad) translate3d(0, 0, ${-R}px)`;
      }
    };

    const frame = (now) => {
      const dt = Math.min(0.05, (now - last) / 1000 || 0.016);
      last = now;
      if (!drag.on) {
        target = reduce ? 0 : PLAY.speed * (hovering ? PLAY.hoverSlow : 1);
        vel += (target - vel) * (1 - Math.pow(1 - PLAY.ease, dt * 60));
        offset += vel * dt;
      }
      place();
      raf = visible ? requestAnimationFrame(frame) : 0;
    };
    const run = () => { if (!raf && visible) { last = performance.now(); raf = requestAnimationFrame(frame); } };

    // drag / swipe sideways (vertical swipes still scroll the page: touch-action: pan-y)
    const down = (e) => {
      if (e.button > 0) return;
      drag.on = true; drag.id = e.pointerId; drag.x = e.clientX; drag.t = performance.now(); drag.v = 0; drag.moved = 0;
      ring.setPointerCapture?.(e.pointerId);
      ring.classList.add("is-drag");
    };
    const move = (e) => {
      if (!drag.on || e.pointerId !== drag.id) return;
      const now = performance.now(), dx = e.clientX - drag.x, dt = Math.max(1, now - drag.t) / 1000;
      offset -= dx; drag.moved += Math.abs(dx);
      drag.v = drag.v * 0.6 + (-dx / dt) * 0.4;
      drag.x = e.clientX; drag.t = now;
      if (!raf) place();
    };
    const up = (e) => {
      if (!drag.on || (e && e.pointerId !== drag.id)) return;
      drag.on = false;
      vel = Math.max(-2600, Math.min(2600, drag.v));        // fling, then it eases back to the spin
      ring.classList.remove("is-drag");
    };
    // a drag is not a click on a card
    const click = (e) => { if (drag.moved > 6) { e.preventDefault(); e.stopPropagation(); } };
    const enter = (e) => { if (e.pointerType === "mouse") hovering = true; };
    const leave = () => { hovering = false; };

    layout();
    const ro = new ResizeObserver(layout);
    ro.observe(ring);
    const io = new IntersectionObserver(([en]) => { visible = en.isIntersecting; if (visible) run(); else place(); }, { rootMargin: "120px" });
    io.observe(ring);
    ring.addEventListener("pointerdown", down);
    ring.addEventListener("pointermove", move);
    ring.addEventListener("pointerup", up);
    ring.addEventListener("pointercancel", up);
    ring.addEventListener("click", click, true);
    ring.addEventListener("pointerenter", enter);
    ring.addEventListener("pointerleave", leave);
    return () => {
      cancelAnimationFrame(raf); ro.disconnect(); io.disconnect();
      ring.removeEventListener("pointerdown", down);
      ring.removeEventListener("pointermove", move);
      ring.removeEventListener("pointerup", up);
      ring.removeEventListener("pointercancel", up);
      ring.removeEventListener("click", click, true);
      ring.removeEventListener("pointerenter", enter);
      ring.removeEventListener("pointerleave", leave);
    };
  }, [SLOTS]);

  return (
    <section id="playground-preview" className="play">   {/* not "playground": the nav link opens the playground page instead */}
      <h2 className="play__title" data-float="0.6">{P.title}</h2>
      <div className="play__row">
        <p className="play__intro" data-float="0.5">
          {P.intro.map(([text, bold], i) => (bold ? <strong key={i}>{text}</strong> : <span key={i}>{text}</span>))}
        </p>
        <PixelButton href={P.href} className="play__btn" aria-label={P.cta}>
          {/* pixel arrow → */}
          <svg viewBox="0 0 7 7" width="14" height="14" shapeRendering="crispEdges" aria-hidden="true">
            <path fill="currentColor" d="M0 3h5v1H0zM3 1h1v1H3zM4 2h1v1H4zM5 3h1v1H5zM4 4h1v1H4zM3 5h1v1H3z" />
          </svg>
        </PixelButton>
      </div>

      {/* data-no-afk: no AFK ghost over the carousel */}
      <div className="play__ring" ref={ringRef} data-no-afk>
        {Array.from({ length: SLOTS }, (_, s) => {
          const it = items[s % n], copy = s >= n;
          return (
            <a
              key={s}
              ref={(el) => (cardsRef.current[s] = el)}
              className={`play__card ${it.fit === "cover" ? "is-cover" : ""}`}
              href={it.href || P.href}
              draggable={false}
              aria-hidden={copy || undefined}
              tabIndex={copy ? -1 : undefined}
              aria-label={it.title}
            >
              {it.video
                ? <video src={it.video} poster={it.poster} muted loop playsInline preload="none" draggable={false} aria-hidden="true" />
                : it.image
                  ? <img src={it.image} alt="" draggable={false} loading="lazy" />
                  : <span className="play__ph">{it.title}</span>}
            </a>
          );
        })}
      </div>
    </section>
  );
}

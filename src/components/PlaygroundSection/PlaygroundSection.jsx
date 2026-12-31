import { useEffect, useRef, useState } from "react";
import { SITE } from "../../content/site";
import useVideosInView from "../../hooks/useVideosInView";
import "./PlaygroundSection.css";

/* =========================================================
   PLAYGROUND — preview on the home page: one row of pieces that
   drifts to the left by itself, over and over. It stays inside its
   own window: from the left edge of the text to the right edge of
   the screen, fading to white at both ends (see --fade in the CSS).
   It rests while the mouse is on it (or a card has the keyboard
   focus), and you can drag, swipe or side-scroll it; then it eases
   back to the drift.
   Every card has the same height; its width follows `aspect`.
   No names under the pieces here (screen readers still get them); the
   playground page shows them.
   Text + pieces live in SITE.playground (src/content/site.js).
   ========================================================= */
const SPEED = 28;      // px per second — the slow drift. Lower = slower
const EASE = 0.05;     // how softly it slows down, stops and starts again

export default function PlaygroundSection() {
  const P = SITE.playground;
  const n = P.items.length;
  const rowRef = useRef(null);
  const trackRef = useRef(null);
  const [copies, setCopies] = useState(2);      // the set is repeated, so the loop has no visible seam
  useVideosInView(rowRef, copies);

  useEffect(() => {
    const row = rowRef.current, track = trackRef.current;
    const speed = window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : SPEED;
    let set = 1, fade = null;                   // width of one whole set · width of the white fade on the left
    let offset = 0, vel = speed, raf = 0, last = 0, visible = false, hover = false, focus = false;
    const drag = { on: false, id: 0, x: 0, from: 0, t: 0, v: 0, moved: 0 };

    const place = () => {
      const x = ((offset % set) + set) % set;
      track.style.transform = `translate3d(${-x}px, 0, 0)`;
    };
    const measure = () => {
      const cards = track.children;
      if (cards.length <= n) return;
      set = cards[n].offsetLeft - cards[0].offsetLeft || 1;
      const f = parseFloat(getComputedStyle(row).scrollPaddingLeft) || 0;
      if (fade === null) offset = -f;           // begin with the first card just clear of the fade
      fade = f;
      setCopies(Math.max(2, Math.ceil(row.clientWidth / set) + 1));
      place();
    };

    const frame = (now) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      if (!drag.on) {
        const target = hover || focus ? 0 : speed;
        vel += (target - vel) * (1 - Math.pow(1 - EASE, dt * 60));
        offset += vel * dt;
      }
      place();
      raf = visible ? requestAnimationFrame(frame) : 0;
    };
    const run = () => { if (!raf && visible) { last = performance.now(); raf = requestAnimationFrame(frame); } };

    // drag / swipe sideways (up and down still scrolls the page: touch-action in the CSS)
    const down = (e) => {
      if (e.button > 0 || drag.on) return;
      Object.assign(drag, { on: true, id: e.pointerId, x: e.clientX, from: e.clientX, t: performance.now(), v: 0, moved: 0 });
    };
    const move = (e) => {
      if (!drag.on || e.pointerId !== drag.id) return;
      const now = performance.now(), dx = e.clientX - drag.x, dt = Math.max(1, now - drag.t) / 1000;
      drag.moved = Math.max(drag.moved, Math.abs(e.clientX - drag.from));
      if (drag.moved > 4 && !row.classList.contains("is-drag")) { row.classList.add("is-drag"); row.setPointerCapture?.(e.pointerId); }
      offset -= dx;
      drag.v = drag.v * 0.6 + (-dx / dt) * 0.4;
      drag.x = e.clientX; drag.t = now;
    };
    const up = (e) => {
      if (!drag.on || e.pointerId !== drag.id) return;
      drag.on = false;
      const still = performance.now() - drag.t > 80;         // held still before letting go: no fling
      vel = drag.moved > 4 && !still ? Math.max(-2000, Math.min(2000, drag.v)) : 0;
      row.classList.remove("is-drag");
    };
    const click = (e) => { if (drag.moved > 4) { e.preventDefault(); e.stopPropagation(); drag.moved = 0; } };   // a drag is not a click
    // trackpad / shift + wheel sideways
    const wheel = (e) => {
      const dx = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.shiftKey ? e.deltaY : 0;
      if (!dx) return;
      e.preventDefault();
      offset += dx; vel = 0;
    };
    const enter = (e) => { if (e.pointerType === "mouse") hover = true; };
    const leave = () => { hover = false; };
    // keyboard: rest, with the focused card just clear of the fade
    const focusin = (e) => {
      const card = e.target.closest(".play__card");
      if (!card || !card.matches(":focus-visible")) return;
      focus = true; vel = 0;
      row.scrollLeft = 0;
      offset = card.offsetLeft - track.children[0].offsetLeft - fade;
      place();
    };
    const focusout = () => { focus = false; };

    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(row);
    const io = new IntersectionObserver(([en]) => { visible = en.isIntersecting; run(); }, { rootMargin: "100px" });
    io.observe(row);
    const on = { pointerdown: down, pointermove: move, pointerup: up, pointercancel: up, pointerenter: enter, pointerleave: leave, focusin, focusout };
    for (const k in on) row.addEventListener(k, on[k]);
    row.addEventListener("click", click, true);
    row.addEventListener("wheel", wheel, { passive: false });
    return () => {
      cancelAnimationFrame(raf); ro.disconnect(); io.disconnect();
      for (const k in on) row.removeEventListener(k, on[k]);
      row.removeEventListener("click", click, true);
      row.removeEventListener("wheel", wheel);
    };
  }, [n]);

  return (
    <section id="playground-preview" className="section play">
      <div className="wrap split">
        <h2 className="section__label" data-float="0.6">{P.title}</h2>
        <div className="play__main">
          <p className="lead" data-float="0.5">
            {P.intro.map(([t, bold], i) => (bold ? <strong key={i}>{t}</strong> : <span key={i}>{t}</span>))}
          </p>
          <div className="play__row" ref={rowRef} data-no-afk>
            <div className="play__track" ref={trackRef}>
              {Array.from({ length: n * copies }, (_, i) => {
                const it = P.items[i % n], copy = i >= n;
                return (
                  <a
                    key={i}
                    className="play__card"
                    href={it.href || P.href}
                    aria-label={it.title}
                    draggable={false}
                    style={{ "--a": it.aspect || 1 }}
                    aria-hidden={copy || undefined}
                    tabIndex={copy ? -1 : undefined}
                  >
                    <span className={`play__media is-${it.fit || "inset"}`}>
                      {(it.poster || it.image) && <img src={it.poster || it.image} alt="" loading="lazy" decoding="async" draggable={false} />}
                      {it.video && <video src={it.video} muted loop playsInline preload="none" aria-hidden="true" />}
                    </span>
                  </a>
                );
              })}
            </div>
          </div>
          <a className="link play__more" href={P.href}>{P.cta}</a>
        </div>
      </div>
    </section>
  );
}

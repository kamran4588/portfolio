import { useEffect, useRef } from "react";
import { isLightboxOpen } from "../../lib/playLightbox";
import "./ClickHint.css";

/* =========================================================
   CLICK HINT — a small dark pixel tag that follows the mouse:
   "[ OPEN THE CASE ]" over a home project card, "[ CLICK TO OPEN ]"
   over a playground card, "[ SCROLL TO ZOOM ]" over
   the piece in the pop-up ("[ DRAG TO MOVE ]" once zoomed in),
   "[ GIVE ME A SPIN ]" over me on the About page ("[ WHEEE! ]" while turning).
   Hidden while dragging and on touch screens.
   ========================================================= */
export const HINT = {
  text: "[ CLICK TO OPEN ]",          // over a card
  live: "[ TRY IT LIVE ]",            // over a card that opens a real, working interaction
  zoom: "[ SCROLL TO ZOOM ]",         // over a piece in the pop-up
  move: "[ DRAG TO MOVE ]",           // …once it's zoomed in
  work: "[ OPEN THE CASE ]",          // anywhere over a project card on the home page
  spin: "[ GIVE ME A SPIN ]",         // over me on the About page (drag to turn)
  spinning: "[ WHEEE! ]",             // …while you're turning me
  offsetY: 34,      // px above the pointer
  follow: 0.28,     // how quickly it trails the pointer (0–1)
};

export default function ClickHint() {
  const ref = useRef(null);
  useEffect(() => {
    const el = ref.current;
    let x = 0, y = 0, cx = 0, cy = 0, on = false, raf = 0, first = true;
    const loop = () => {
      raf = 0;
      cx += (x - cx) * HINT.follow; cy += (y - cy) * HINT.follow;
      el.style.transform = `translate3d(${Math.round(cx)}px, ${Math.round(cy - HINT.offsetY)}px, 0) translateX(-50%)`;
      if (on && (Math.abs(x - cx) > 0.3 || Math.abs(y - cy) > 0.3)) raf = requestAnimationFrame(loop);
    };
    let label = HINT.text;
    const show = (v) => { if (v !== on) { on = v; el.classList.toggle("is-on", v); } };
    const say = (t) => { if (t !== label) { label = t; el.textContent = t; } };
    const move = (e) => {
      if (e.pointerType !== "mouse") return;
      x = e.clientX; y = e.clientY;
      const dragging = !!e.target.closest?.(".play__ring.is-drag") || e.buttons > 0;
      let v = false;
      if (isLightboxOpen()) {
        const box = e.target.closest?.(".plb__box");
        if (box && !dragging && !box.classList.contains("is-live")) { v = true; say(box.dataset.zoomed === "1" ? HINT.move : HINT.zoom); }
      } else if (e.target.closest?.(".play__card.is-open, .uig__tile") && !dragging) { v = true; say(e.target.closest(".play__card, .uig__tile").hasAttribute("data-live") ? HINT.live : HINT.text); }
      else if (e.target.closest?.(".work-card") && !dragging) { v = true; say(HINT.work); }   // anywhere on a home project card
      else if (document.querySelector(".spin.is-dragging")) { v = true; say(HINT.spinning); }       // turning me (even if the pointer drifts off)
      else if (e.target.closest?.(".spin") && !dragging) { v = true; say(HINT.spin); }
      if (v && (first || !on)) { cx = x; cy = y; first = false; }   // appear right at the pointer
      show(v);
      if (!raf) raf = requestAnimationFrame(loop);
    };
    const hide = () => show(false);
    // pressing hides the tag — except on me (About page), where it switches to the spinning line
    const down = (e) => { if (e.pointerType === "mouse" && e.target.closest?.(".spin")) { say(HINT.spinning); return; } hide(); };
    window.addEventListener("pointermove", move, { passive: true });
    window.addEventListener("pointerdown", down, { passive: true });
    const wheelHide = (e) => { if (e.target.closest?.(".plb__box")) { /* keep it, just refresh the text */
      const box = e.target.closest(".plb__box"); requestAnimationFrame(() => say(box.dataset.zoomed === "1" ? HINT.move : HINT.zoom)); } };
    window.addEventListener("wheel", wheelHide, { passive: true });
    document.documentElement.addEventListener("pointerleave", hide);
    window.addEventListener("scroll", hide, { passive: true });
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerdown", down);
      window.removeEventListener("wheel", wheelHide);
      document.documentElement.removeEventListener("pointerleave", hide);
      window.removeEventListener("scroll", hide);
    };
  }, []);
  return <div className="chint" ref={ref} aria-hidden="true">{HINT.text}</div>;
}

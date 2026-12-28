import { useEffect, useRef } from "react";
import WorkCard from "../WorkCard/WorkCard";
import "./WorksRail.css";

/* =========================================================
   WORKS RAIL — Selected Works that scroll sideways
   • The section pins to the screen while you scroll down; the
     scroll moves the cards left, one work after another
   • Once the last work is in view, the page carries on down
   • A sideways trackpad swipe over the rail moves it too
   • Every card keeps its soft grey panel the whole way through
   Tweak in RAIL below; card sizes live in WorksRail.css.
   ========================================================= */
export const RAIL = {
  swipe: true,     // sideways trackpad / mouse swipes over the rail scroll it as well
};

export default function WorksRail({ title, works }) {
  const secRef = useRef(null);
  const pinRef = useRef(null);
  const trackRef = useRef(null);

  useEffect(() => {
    const sec = secRef.current, pin = pinRef.current, track = trackRef.current;
    if (!sec || !pin || !track) return;
    let maxX = 0, raf = 0, last = -1;

    // the section is as tall as the screen plus the sideways distance, so 1px down = 1px sideways
    const measure = () => {
      track.style.transform = "translate3d(0,0,0)";
      maxX = Math.max(0, track.scrollWidth - pin.clientWidth);
      sec.style.height = `${pin.offsetHeight + maxX}px`;
      last = -1;
      update();
    };
    const update = () => {
      raf = 0;
      const top = sec.getBoundingClientRect().top;
      const x = Math.min(maxX, Math.max(0, -top));
      if (x !== last) {
        last = x;
        track.style.transform = `translate3d(${-x}px,0,0)`;
      }
    };
    const onScroll = () => { if (!raf) raf = requestAnimationFrame(update); };

    // sideways swipe over the rail → page scroll (only while the rail is pinned and has room to move)
    const onWheel = (e) => {
      if (!RAIL.swipe || Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;
      const top = sec.getBoundingClientRect().top;
      const x = -top;
      if (x < -2 || x > maxX + 2) return;
      if ((e.deltaX < 0 && x <= 0) || (e.deltaX > 0 && x >= maxX)) return;
      e.preventDefault();
      window.scrollBy({ top: e.deltaX, behavior: "instant" });
    };

    const ro = new ResizeObserver(measure);
    ro.observe(pin);
    ro.observe(track);
    window.addEventListener("scroll", onScroll, { passive: true });
    pin.addEventListener("wheel", onWheel, { passive: false });
    measure();
    return () => {
      ro.disconnect();
      window.removeEventListener("scroll", onScroll);
      pin.removeEventListener("wheel", onWheel);
      if (raf) cancelAnimationFrame(raf);
    };
  }, [works.length]);

  return (
    <section id="works" className="works rail" ref={secRef}>
      <div className="rail__pin" ref={pinRef}>
        <h2 className="works__title" data-float="0.6">{title}</h2>
        <div className="rail__track" ref={trackRef}>
          {works.map((w, i) => (
            <WorkCard key={i} index={i} {...w} data-float="0.45" />
          ))}
        </div>
      </div>
    </section>
  );
}

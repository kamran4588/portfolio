import { useEffect, useRef, useState } from "react";
import PixelButton from "../PixelButton/PixelButton";
import "./WorksRail.css";

/* =========================================================
   WORKS RAIL — the Selected Works row (desktop)
   Shows 3 projects at a time. With more than 3, the pixel
   arrow on the last cover slides to the next project
   (and a mirrored arrow appears on the left to go back).
   Tablet / phone: a normal 2- / 1-column grid, no arrows.
   ========================================================= */
export default function WorksRail({ children }) {
  const trackRef = useRef(null);
  const [can, setCan] = useState({ prev: false, next: false });

  useEffect(() => {
    const track = trackRef.current;
    const update = () => {
      const max = track.scrollWidth - track.clientWidth;
      setCan({ prev: track.scrollLeft > 4, next: max > 4 && track.scrollLeft < max - 4 });
    };
    update();
    track.addEventListener("scroll", update, { passive: true });
    const ro = new ResizeObserver(update);
    ro.observe(track);
    return () => { track.removeEventListener("scroll", update); ro.disconnect(); };
  }, []);

  // slide by exactly one card (card width + gap)
  const slide = (dir) => {
    const track = trackRef.current;
    const card = track.firstElementChild;
    if (!card) return;
    const gap = parseFloat(getComputedStyle(track).columnGap) || 0;
    track.scrollBy({ left: dir * (card.getBoundingClientRect().width + gap), behavior: "smooth" });
  };

  return (
    <div className="works-rail">
      <div className="works-rail__track" ref={trackRef}>{children}</div>
      <PixelButton
        className={`works-rail__arrow works-rail__arrow--prev ${can.prev ? "" : "is-hidden"}`}
        onClick={() => slide(-1)}
        aria-label="Previous projects"
        tabIndex={can.prev ? 0 : -1}
        data-no-heat
      >
        <Arrow />
      </PixelButton>
      <PixelButton
        className={`works-rail__arrow works-rail__arrow--next ${can.next ? "" : "is-hidden"}`}
        onClick={() => slide(1)}
        aria-label="Next projects"
        tabIndex={can.next ? 0 : -1}
        data-no-heat
      >
        <Arrow />
      </PixelButton>
    </div>
  );
}

function Arrow() {
  return (
    <svg className="works-rail__icon" viewBox="0 0 18 14" aria-hidden="true">
      <path d="M1 7h15M10 1l6 6-6 6" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="square" />
    </svg>
  );
}

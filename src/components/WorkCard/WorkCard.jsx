import { useEffect, useRef } from "react";
import CoverPixels from "../CoverPixels/CoverPixels";
import "./WorkCard.css";

/* =========================================================
   WORK CARD — cover on top, then the project name,
   description on the left and "Domain, YEAR" on the right.
   • cover: image path (also the still frame of a video)
   • video: optional — sits paused on its first frame and plays
     while the card is hovered; leaving pauses it and goes back to the start;
     on touch screens (no hover) it plays while it's on screen
   Shows a grey placeholder until a cover is set.
   ========================================================= */
export default function WorkCard({ title, domain, year, description, cover, video, href = "#", index = 0, className = "", ...rest }) {
  const vidRef = useRef(null);
  const play = () => { const v = vidRef.current; if (v) v.play().catch(() => {}); };
  const pause = () => { const v = vidRef.current; if (v) { v.pause(); v.currentTime = 0; } };   // back to the first frame

  // phones / tablets can't hover → play while at least half the cover is on screen
  useEffect(() => {
    const v = vidRef.current;
    if (!v || !window.matchMedia("(hover: none)").matches) return;
    const io = new IntersectionObserver(([e]) => (e.isIntersecting ? play() : pause()), { threshold: 0.5 });
    io.observe(v);
    return () => io.disconnect();
  }, [video]);

  return (
    <a
      className={`work-card ${className}`.trim()}
      href={href}
      style={{ "--i": index }}
      onMouseEnter={video ? play : undefined}
      onMouseLeave={video ? pause : undefined}
      onFocus={video ? play : undefined}
      onBlur={video ? pause : undefined}
      {...rest}
    >
      <div className="work-card__cover">
        {video ? (
          <video ref={vidRef} src={video} poster={cover || undefined} muted loop playsInline preload="metadata" aria-hidden="true" />
        ) : cover ? (
          <img src={cover} alt="" loading="lazy" decoding="async" />
        ) : (
          <span className="work-card__placeholder">Cover Page of Project</span>
        )}
        {/* hover: pixel blocks at the corners, coloured from the image (not on video covers) */}
        {!video && <CoverPixels src={cover} />}
      </div>
      <h3 className="work-card__title">{title}</h3>
      <div className="work-card__meta">
        <p className="work-card__desc">{description}</p>
        <span className="work-card__domain">{domain}, {year}</span>
      </div>
    </a>
  );
}

import { useEffect, useRef } from "react";
import CoverPixels from "../CoverPixels/CoverPixels";
import { usePageOpen } from "../../../lib/loader";
import "./WorkCard.css";

/* =========================================================
   WORK CARD — cover on top, then the project name,
   description on the left and "Domain, YEAR" on the right.
   • cover: image path (also the still frame of a video)
   • coverAspect: optional width ÷ height of the cover (e.g. 16 / 9 so a 16:9 video fits whole)
   • coverCrop: optional { w, x, y } in % — zoom/frame the video inside the cover (desktop)
   • video: optional — sits paused on its first frame and plays
     while the card is hovered; leaving jumps it straight back to the first frame;
     the loop point crossfades too (no hard cut back to the start);
     on touch screens (no hover) it plays while it's on screen
   Shows a grey placeholder until a cover is set.
   ========================================================= */
export const VID = {
  fade: 650,   // ms — the crossfade back to the first frame at the loop point
};

export default function WorkCard({ title, domain, year, description, cover, video, coverCrop, coverAspect, href = "#", index = 0, className = "", ...rest }) {
  const vidRef = useRef(null);
  const open = usePageOpen();                     // the video downloads after the page itself is in
  const st = useRef({ want: false, looping: false, timer: 0, raf: 0 });

  // The still (first frame) sits under the video. Fading the video out shows the first frame,
  // so jumping back to the start is never a hard cut — at the loop point or when you leave.
  const watch = () => {
    const v = vidRef.current, s = st.current;
    s.raf = 0;
    if (!v || !s.want) return;
    if (!s.looping && v.duration && v.currentTime > v.duration - VID.fade / 1000) {
      s.looping = true;
      v.style.opacity = "0";                      // ease out over the last moment of the clip
    }
    s.raf = requestAnimationFrame(watch);
  };
  const restart = () => {                          // clip ended (while faded) → start again, fade back in
    const v = vidRef.current, s = st.current;
    if (!v || !s.want) return;
    v.currentTime = 0;
    v.play().catch(() => {});
    s.looping = false;
    requestAnimationFrame(() => { if (s.want) v.style.opacity = "1"; });
  };
  const play = () => {
    const v = vidRef.current, s = st.current; if (!v) return;
    s.want = true;
    clearTimeout(s.timer);
    if (!s.looping) v.style.opacity = "1";
    v.play().catch(() => {});
    if (!s.raf) s.raf = requestAnimationFrame(watch);
  };
  const pause = () => {                           // leaving: straight back to the first frame, no fade
    const v = vidRef.current, s = st.current; if (!v) return;
    s.want = false; s.looping = false;
    clearTimeout(s.timer);
    v.pause(); v.currentTime = 0;
    v.style.transition = "none"; v.style.opacity = "1";
    requestAnimationFrame(() => { v.style.transition = ""; });
  };
  useEffect(() => () => { clearTimeout(st.current.timer); cancelAnimationFrame(st.current.raf); }, []);

  // phones / tablets can't hover → play while at least half the cover is on screen
  useEffect(() => {
    const v = vidRef.current;
    if (!v || !open || !window.matchMedia("(hover: none)").matches) return;
    const io = new IntersectionObserver(([e]) => (e.isIntersecting ? play() : pause()), { threshold: 0.5 });
    io.observe(v);
    return () => io.disconnect();
  }, [video, open]);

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
      <div className="work-card__cover" style={coverAspect ? { aspectRatio: coverAspect } : undefined}>
        {video ? (
          <>
            {cover && <img className={`work-card__still ${coverCrop ? "is-cropped" : ""}`} src={cover} alt="" decoding="async" style={coverCrop ? { "--cw": `${coverCrop.w}%`, "--cx": `${coverCrop.x}%`, "--cy": `${coverCrop.y}%` } : undefined} />}
            <video
              ref={vidRef} src={video} poster={cover || undefined} muted playsInline preload={open ? "auto" : "none"} aria-hidden="true"
              onEnded={restart}
              className={`work-card__vid ${coverCrop ? "is-cropped" : ""}`}
              style={{ "--fade": `${VID.fade}ms`, ...(coverCrop ? { "--cw": `${coverCrop.w}%`, "--cx": `${coverCrop.x}%`, "--cy": `${coverCrop.y}%` } : {}) }}
            />
          </>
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

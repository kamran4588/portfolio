import { useEffect } from "react";
import { isLightboxOpen, subscribeLightbox } from "../lib/playLightbox";

/* Videos inside `ref` play only while they're on screen, and rest while the pop-up is open.
   Until a video has its first frame you see the still under it. Reduced motion: only the stills. */
export default function useVideosInView(ref, dep) {
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const vids = [...ref.current.querySelectorAll("video")];
    const seen = new Set();
    const io = new IntersectionObserver((es) => es.forEach(({ target: v, isIntersecting }) => {
      if (isIntersecting) { seen.add(v); if (!isLightboxOpen()) v.play().catch(() => {}); }
      else { seen.delete(v); v.pause(); }
    }), { rootMargin: "20% 0px" });
    vids.forEach((v) => io.observe(v));
    const off = subscribeLightbox(() => {
      const open = isLightboxOpen();
      seen.forEach((v) => { if (open) v.pause(); else v.play().catch(() => {}); });
    });
    return () => { io.disconnect(); off(); };
  }, [ref, dep]);
}

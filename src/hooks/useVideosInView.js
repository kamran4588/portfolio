import { useEffect } from "react";
import { isLightboxOpen, subscribeLightbox } from "../lib/playLightbox";
import { usePageOpen } from "../lib/loader";

/* Videos inside `ref` play only while they're on screen, and rest while the pop-up is open.
   Until a video has its first frame you see the still under it. Reduced motion: only the stills.
   They start downloading once the page itself is open. */
export default function useVideosInView(ref, dep) {
  const open = usePageOpen();
  useEffect(() => {
    if (!open) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const vids = [...ref.current.querySelectorAll("video")];
    const seen = new Set();
    const io = new IntersectionObserver((es) => es.forEach(({ target: v, isIntersecting }) => {
      if (isIntersecting) { seen.add(v); if (!isLightboxOpen()) v.play().catch(() => {}); }
      else { seen.delete(v); v.pause(); }
    }), { rootMargin: "20% 0px" });
    vids.forEach((v) => io.observe(v));
    const off = subscribeLightbox(() => {
      const covered = isLightboxOpen();
      seen.forEach((v) => { if (covered) v.pause(); else v.play().catch(() => {}); });
    });
    return () => { io.disconnect(); off(); };
  }, [ref, dep, open]);
}

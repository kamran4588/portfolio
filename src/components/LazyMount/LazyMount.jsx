import { useEffect, useRef, useState } from "react";

/* =========================================================
   LAZY MOUNT — only builds its children when they come near
   the screen (default: within ~1.2 screens), so pages open
   light and heavy rows (carousels, videos, canvases) load
   while you scroll. Until then a same-size empty box holds
   the space, so the page never jumps.
   ========================================================= */
export default function LazyMount({ children, minHeight = "40vw", margin = "60% 0px", className = "" }) {
  const ref = useRef(null);
  const [on, setOn] = useState(false);
  useEffect(() => {
    if (on) return;
    const el = ref.current;
    if (!el || !("IntersectionObserver" in window)) { setOn(true); return; }
    const io = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) { setOn(true); io.disconnect(); } }, { rootMargin: margin });
    // wait until the page has laid out (entrance / tab switch), then start watching
    const t = setTimeout(() => io.observe(el), 450);
    return () => { clearTimeout(t); io.disconnect(); };
  }, [on, margin]);
  if (on) return children;
  return <div ref={ref} className={`lazy-slot ${className}`} style={{ minHeight }} aria-hidden="true" />;
}

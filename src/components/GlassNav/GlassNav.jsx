import { useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { makePillMap, supportsRefraction } from "./liquidGlass";
import "./GlassNav.css";

/* =========================================================
   GLASS NAV
   A liquid-glass pill sits ON TOP of the links and refracts
   them. It springs to the hovered link, stretching while it
   travels (morph), then settles back on the active link.
   ========================================================= */
const PAD_X = 14;            // pill extends this far past the text
const SPRING = 340, DAMP = 26;

export default function GlassNav({ items, active, onNavigate, className = "", ...rest }) {
  const listRef = useRef(null);
  const pillRef = useRef(null);
  const filterRef = useRef(null);
  const imageRef = useRef(null);
  const linkRefs = useRef([]);
  const target = useRef({ x: 0, w: 0, h: 0 });
  const kick = useRef(() => {});

  const filterId = "glass" + useId().replace(/[^a-zA-Z0-9]/g, "");
  const [hover, setHover] = useState(null);
  const activeIndex = Math.max(0, items.findIndex((i) => i.id === active));
  const targetIndex = hover ?? activeIndex;

  // displacement map once — it is stretched to the pill size each frame
  useEffect(() => {
    imageRef.current?.setAttribute("href", makePillMap());
  }, []);

  // measure the target link (offset* ignores floating transforms)
  useLayoutEffect(() => {
    const measure = () => {
      const link = linkRefs.current[targetIndex];
      if (!link) return;
      target.current = {
        x: link.offsetLeft - PAD_X,
        w: link.offsetWidth + PAD_X * 2,
        h: link.offsetHeight,
      };
      kick.current();
    };
    measure();
    window.addEventListener("resize", measure);
    document.fonts?.ready.then(measure);
    return () => window.removeEventListener("resize", measure);
  }, [targetIndex, items]);

  // spring animation
  useEffect(() => {
    const pill = pillRef.current;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const s = { x: null, w: 0, vx: 0, vw: 0 };
    let raf = 0, last = 0, running = false, lastW = 0, lastH = 0;

    const apply = (x, w, h, y) => {
      pill.style.width = w + "px";
      pill.style.height = h + "px";
      pill.style.transform = `translate(${x}px, ${y}px)`;
      if (Math.abs(w - lastW) > 0.5 || Math.abs(h - lastH) > 0.5) {
        lastW = w; lastH = h;
        for (const el of [filterRef.current, imageRef.current]) {
          el?.setAttribute("width", w);
          el?.setAttribute("height", h);
        }
      }
    };

    const tick = (now) => {
      const dt = Math.min(0.032, (now - last) / 1000 || 0.016);
      last = now;
      const t = target.current;
      if (s.x === null || reduce) { s.x = t.x; s.w = t.w; s.vx = s.vw = 0; }

      s.vx += (SPRING * (t.x - s.x) - DAMP * s.vx) * dt;
      s.vw += (SPRING * (t.w - s.w) - DAMP * s.vw) * dt;
      s.x += s.vx * dt;
      s.w += s.vw * dt;

      // morph: stretch along the travel, squash vertically
      const stretch = Math.min(Math.abs(s.vx) / 1800, 0.35);
      const w = s.w * (1 + stretch);
      const h = t.h * (1 - stretch * 0.4);
      apply(s.x - (w - s.w) / 2, w, h, (t.h - h) / 2);

      const settled = Math.abs(s.vx) < 0.3 && Math.abs(s.vw) < 0.3 &&
                      Math.abs(t.x - s.x) < 0.2 && Math.abs(t.w - s.w) < 0.2;
      if (settled) { running = false; return; }
      raf = requestAnimationFrame(tick);
    };

    kick.current = () => {
      if (running) return;
      running = true;
      last = performance.now();
      raf = requestAnimationFrame(tick);
    };
    kick.current();
    return () => { cancelAnimationFrame(raf); running = false; };
  }, []);

  return (
    <nav className={`gnav ${className}`} aria-label="Main" {...rest}>
      <ul className="gnav__list" ref={listRef} onPointerLeave={() => setHover(null)}>
        {items.map((item, i) => (
          <li key={item.id}>
            <a
              ref={(el) => (linkRefs.current[i] = el)}
              href={item.href}
              className={`gnav__link ${i === activeIndex ? "is-active" : ""}`}
              aria-current={i === activeIndex ? "page" : undefined}
              onPointerEnter={() => setHover(i)}
              onFocus={() => setHover(i)}
              onBlur={() => setHover(null)}
              onClick={(e) => onNavigate?.(item, e)}
            >
              {item.label}
            </a>
          </li>
        ))}
        <span
          ref={pillRef}
          className={`gnav__pill ${supportsRefraction ? "is-refractive" : "is-frosted"}`}
          style={supportsRefraction ? { backdropFilter: `url(#${filterId})`, WebkitBackdropFilter: `url(#${filterId})` } : undefined}
          aria-hidden="true"
        />
      </ul>

      {/* SVG filter: displacement with a touch of chromatic aberration */}
      <svg className="gnav__defs" aria-hidden="true" width="0" height="0">
        <filter id={filterId} ref={filterRef} x="0" y="0" width="100" height="32"
                filterUnits="userSpaceOnUse" colorInterpolationFilters="sRGB">
          <feImage ref={imageRef} x="0" y="0" width="100" height="32" preserveAspectRatio="none" result="map" />
          <feGaussianBlur in="SourceGraphic" stdDeviation="0.4" result="src" />
          <feDisplacementMap in="src" in2="map" scale="18" xChannelSelector="R" yChannelSelector="G" result="dr" />
          <feColorMatrix in="dr" type="matrix" values="1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0" result="r" />
          <feDisplacementMap in="src" in2="map" scale="19.5" xChannelSelector="R" yChannelSelector="G" result="dg" />
          <feColorMatrix in="dg" type="matrix" values="0 0 0 0 0  0 1 0 0 0  0 0 0 0 0  0 0 0 1 0" result="g" />
          <feDisplacementMap in="src" in2="map" scale="21" xChannelSelector="R" yChannelSelector="G" result="db" />
          <feColorMatrix in="db" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 1 0 0  0 0 0 1 0" result="b" />
          <feComposite in="r" in2="g" operator="arithmetic" k2="1" k3="1" result="rg" />
          <feComposite in="rg" in2="b" operator="arithmetic" k2="1" k3="1" />
        </filter>
      </svg>
    </nav>
  );
}

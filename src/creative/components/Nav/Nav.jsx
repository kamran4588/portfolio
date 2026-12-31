import { navigate } from "../../lib/pageTransition";
import { externalProps, isExternal } from "../../../lib/navItem";
import { useLayoutEffect, useRef } from "react";
import "./Nav.css";

/* =========================================================
   NAV — dotted underline that stretches between links
   Active link = ink, others = dull grey.
   On click the underline's leading edge shoots to the new
   link first, then the trailing edge catches up (stretch).
   ========================================================= */
export default function Nav({ items, active, onNavigate, className = "", ...rest }) {
  const listRef = useRef(null);
  const lineRef = useRef(null);
  const linkRefs = useRef([]);
  const prevIndex = useRef(null);
  const fontsReady = useRef(false);

  const activeIndex = Math.max(0, items.findIndex((i) => i.id === active));

  useLayoutEffect(() => {
    const line = lineRef.current;

    const place = (animate) => {
      const link = linkRefs.current[activeIndex];
      const list = listRef.current;
      if (!link || !list) return;
      // offset* ignores floating transforms (zero gravity)
      const left = link.offsetLeft;
      const right = list.offsetWidth - (link.offsetLeft + link.offsetWidth);

      if (!animate) {
        line.style.transition = "none";
      } else {
        const movingRight = activeIndex > (prevIndex.current ?? activeIndex);
        // leading edge goes first, trailing edge follows
        line.style.transition = movingRight
          ? "right .38s var(--ease-snap), left .38s var(--ease-snap) .14s"
          : "left .38s var(--ease-snap), right .38s var(--ease-snap) .14s";
      }
      line.style.left = left + "px";
      line.style.right = right + "px";
      if (!animate) { void line.offsetWidth; line.style.transition = ""; }
    };

    place(prevIndex.current !== null && prevIndex.current !== activeIndex);
    prevIndex.current = activeIndex;

    // re-measure (no animation) on resize and once the font has loaded
    const onResize = () => place(false);
    window.addEventListener("resize", onResize);
    if (!fontsReady.current) {
      document.fonts?.ready.then(() => { fontsReady.current = true; place(false); });
    }
    return () => window.removeEventListener("resize", onResize);
  }, [activeIndex, items]);

  const handleClick = (item, e) => {
    if (isExternal(item)) return;                           // GitHub: the link opens its own tab, the marker stays here
    // smooth-scroll to the section if it exists on this page
    const id = item.href?.startsWith("#") ? item.href.slice(1) : null;
    if (!id) { onNavigate?.(item, e); return; }            // a real page (e.g. /playground): let the link open it
    const target = document.getElementById(id);
    if (!target) {                                         // on another page: go home to that section (with the transition)
      e.preventDefault();
      onNavigate?.(item, e);                               // the line stretches to the new link first, like it does going to /playground
      navigate("/" + item.href);
      return;
    }
    e.preventDefault();
    if (target) target.scrollIntoView({ behavior: "smooth", block: "start" });
    history.replaceState(null, "", item.href);
    onNavigate?.(item, e);
  };

  return (
    <nav className={`nav ${className}`} aria-label="Main" {...rest}>
      <ul className="nav__list" ref={listRef}>
        {items.map((item, i) => (
          <li key={item.id}>
            <a
              ref={(el) => (linkRefs.current[i] = el)}
              href={item.href}
              {...externalProps(item)}
              className={`nav__link ${i === activeIndex ? "is-active" : ""} ${isExternal(item) ? "is-external" : ""}`}
              aria-current={i === activeIndex ? "page" : undefined}
              onClick={(e) => handleClick(item, e)}
            >
              {item.label}
            </a>
          </li>
        ))}
        <span ref={lineRef} className="nav__line" aria-hidden="true" />
      </ul>
    </nav>
  );
}

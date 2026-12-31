import { useLayoutEffect, useRef } from "react";
import { externalProps, openNavItem } from "../../lib/navItem";
import "./Nav.css";

/* =========================================================
   NAV — plain text links. A small blue pixel marks where you
   are and slides across when that changes.
   ========================================================= */
export default function Nav({ items, active, onNavigate, ...rest }) {
  const pxRef = useRef(null);
  const linkRefs = useRef([]);
  const activeIndex = Math.max(0, items.findIndex((i) => i.id === active));

  useLayoutEffect(() => {
    const place = (animate) => {
      const link = linkRefs.current[activeIndex], px = pxRef.current;
      if (!link || !px) return;
      if (!animate) px.style.transition = "none";
      px.style.transform = `translateX(${link.offsetLeft - 14}px)`;
      if (!animate) { void px.offsetWidth; px.style.transition = ""; }
    };
    place(pxRef.current.dataset.placed === "1");
    pxRef.current.dataset.placed = "1";
    const onResize = () => place(false);
    window.addEventListener("resize", onResize);
    let alive = true;
    document.fonts?.ready.then(() => alive && place(false));   // widths change once Geist is in
    return () => { alive = false; window.removeEventListener("resize", onResize); };
  }, [activeIndex, items]);

  return (
    <nav className="nav" aria-label="Main" {...rest}>
      <ul className="nav__list">
        {items.map((item, i) => (
          <li key={item.id}>
            <a
              ref={(el) => { linkRefs.current[i] = el; }}
              href={item.href}
              {...externalProps(item)}
              className={`nav__link ${i === activeIndex ? "is-active" : ""}`}
              aria-current={i === activeIndex ? "page" : undefined}
              onClick={(e) => openNavItem(item, e, onNavigate)}
            >
              {item.label}
            </a>
          </li>
        ))}
        <li className="nav__px" ref={pxRef} role="presentation" aria-hidden="true" />
      </ul>
    </nav>
  );
}

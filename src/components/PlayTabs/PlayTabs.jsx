import { useLayoutEffect, useRef } from "react";
import "./PlayTabs.css";

/* =========================================================
   TABS — a plain list of words with the blue pixel beside the
   current one. Used for the playground filter (a column in the rail)
   and the Realistic / Voxel switch on the About page (a row).
   Arrow keys move between tabs. A tab with `href` is a link.
   ========================================================= */
export default function PlayTabs({ tabs, active, onChange, label, idPrefix = "ptab", controls, className = "" }) {
  const listRef = useRef(null);
  const pxRef = useRef(null);
  const real = tabs.filter((t) => !t.href);

  useLayoutEffect(() => {
    const place = (animate) => {
      const el = listRef.current?.querySelector('[aria-selected="true"]'), px = pxRef.current;
      if (!el || !px) return;
      if (!animate) px.style.transition = "none";
      px.style.transform = `translate(${el.offsetLeft - 14}px, ${el.offsetTop + el.offsetHeight / 2 - 3}px)`;
      if (!animate) { void px.offsetWidth; px.style.transition = ""; }
    };
    place(pxRef.current.dataset.placed === "1");
    pxRef.current.dataset.placed = "1";
    const onResize = () => place(false);
    window.addEventListener("resize", onResize);
    let alive = true;
    document.fonts?.ready.then(() => alive && place(false));
    return () => { alive = false; window.removeEventListener("resize", onResize); };
  }, [active, tabs]);

  const onKey = (e) => {
    const step = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key];
    if (!step) return;
    e.preventDefault();
    const i = real.findIndex((t) => t.id === active);
    const next = real[(i + step + real.length) % real.length];
    onChange(next.id);
    listRef.current.querySelector(`#${idPrefix}-${next.id}`)?.focus({ preventScroll: true });
  };

  return (
    <div className={`tabs ${className}`.trim()} role="tablist" aria-label={label} ref={listRef} onKeyDown={onKey}>
      <span className="tabs__px" ref={pxRef} aria-hidden="true" />
      {tabs.map((t) => t.href ? (
        <a key={t.id} className="tabs__tab" href={t.href} target="_blank" rel="noopener noreferrer" aria-label={`${t.label} (opens in a new tab)`}>
          {t.label}
          <svg viewBox="0 0 10 10" width="9" height="9" aria-hidden="true"><path d="M2 8L8 2M3.2 2H8v4.8" fill="none" stroke="currentColor" strokeWidth="1.1" /></svg>
        </a>
      ) : (
        <button
          key={t.id}
          type="button"
          role="tab"
          id={`${idPrefix}-${t.id}`}
          className="tabs__tab"
          aria-selected={t.id === active}
          aria-controls={controls}
          tabIndex={t.id === active ? 0 : -1}
          onClick={() => onChange(t.id)}
        >
          {t.label}
        </button>
      ))}
    </div>
  );
}

import { useEffect, useRef, useState } from "react";
import BrainFlow from "../BrainFlow/BrainFlow";
import { SITE } from "../../content/site";
import "./BrainSection.css";

/* =========================================================
   HOW MY BRAIN WORKS — heading, paragraph, the pixel flow
   and the 4 stages. Hover (or focus) a stage → only its part
   of the flow stays bright, the other stages fade.
   Text lives in SITE.brain (src/content/site.js).
   ========================================================= */
export default function BrainSection() {
  const B = SITE.brain;
  const [active, setActive] = useState(-1);
  const ref = useRef(null);
  const lastTouch = useRef(0);
  const fromTouch = () => performance.now() - lastTouch.current < 900;   // phones fire fake mouse / focus events after a tap

  // phones: tap a stage to highlight it, tap anywhere else to clear
  useEffect(() => {
    const away = (e) => { if (!e.target.closest?.(".brain__stage")) setActive(-1); };
    document.addEventListener("touchstart", away, { passive: true });
    return () => document.removeEventListener("touchstart", away);
  }, []);

  // the black run under a stage follows the cursor / finger across its bar
  const follow = (el, clientX) => {
    const bar = el.querySelector(".brain__bar");
    const b = bar.getBoundingClientRect();
    const f = Math.min(1, Math.max(0, (clientX - b.left) / b.width));
    const squares = Math.floor(b.width / 10), run = 6;
    bar.style.setProperty("--x", `${Math.round(f * (squares - run)) * 10}px`);
  };

  return (
    <section id="process" ref={ref} className={`brain ${active >= 0 ? "has-active" : ""}`}>
      <h2 className="brain__title" data-float="0.6">
        {B.title.map((line, i) => <span key={i} className="brain__title-line">{line}</span>)}
      </h2>
      <p className="brain__intro" data-float="0.5">
        {B.intro.map(([text, bold], i) => (bold ? <strong key={i}>{text}</strong> : <span key={i}>{text}</span>))}
      </p>

      {/* data-no-afk: no AFK ghost over the flow or the stages (it can still appear by the heading / paragraph) */}
      <div className="brain__flow-wrap" data-no-afk>
        <BrainFlow active={active} />
      </div>

      <ol className="brain__stages" data-no-afk>
        {B.stages.map((st, i) => (
          <li
            key={st.n}
            className={`brain__stage ${active === i ? "is-active" : ""}`}
            tabIndex={0}
            onPointerEnter={(e) => { if (e.pointerType === "mouse") setActive(i); }}
            onMouseMove={(e) => { if (!fromTouch()) follow(e.currentTarget, e.clientX); }}
            onPointerLeave={(e) => { if (e.pointerType === "mouse") setActive(-1); }}
            onTouchStart={(e) => { lastTouch.current = performance.now(); setActive(i); follow(e.currentTarget, e.touches[0].clientX); }}
            onTouchMove={(e) => follow(e.currentTarget, e.touches[0].clientX)}
            onFocus={() => { if (!fromTouch()) setActive(i); }}
            onBlur={() => { if (!fromTouch()) setActive(-1); }}
            data-float="0.4"
          >
            <h3 className="brain__stage-title">{st.n} {st.name}</h3>
            <p className="brain__stage-text">{st.text}</p>
            <span className="brain__bar" aria-hidden="true" />
          </li>
        ))}
      </ol>
    </section>
  );
}

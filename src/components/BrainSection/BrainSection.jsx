import { useEffect, useRef, useState } from "react";
import BrainFlow from "../BrainFlow/BrainFlow";
import { SITE } from "../../content/site";
import "./BrainSection.css";

/* =========================================================
   HOW MY BRAIN WORKS — paragraph, the pixel flow and the 4 stages.
   Hover (or focus / tap) a stage → only its part of the flow stays
   bright, the other stages fade. Text lives in SITE.brain.
   ========================================================= */
export default function BrainSection() {
  const B = SITE.brain;
  const [active, setActive] = useState(-1);
  const lastTouch = useRef(0);
  const fromTouch = () => performance.now() - lastTouch.current < 900;   // phones fire fake focus events after a tap

  // phones: tap a stage to highlight it, tap anywhere else to clear
  useEffect(() => {
    const away = (e) => { if (!e.target.closest?.(".brain__stage")) setActive(-1); };
    document.addEventListener("touchstart", away, { passive: true });
    return () => document.removeEventListener("touchstart", away);
  }, []);

  return (
    <section id="process" className={`section brain ${active >= 0 ? "has-active" : ""}`}>
      <div className="wrap">
        <div className="split">
          <h2 className="section__label" data-float="0.6">
            {B.title.join(" ")}
          </h2>
          <p className="lead" data-float="0.5">
            {B.intro.map(([text, bold], i) => (bold ? <strong key={i}>{text}</strong> : <span key={i}>{text}</span>))}
          </p>
        </div>

        {/* data-no-afk: no ghost over the flow or the stages */}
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
              onPointerLeave={(e) => { if (e.pointerType === "mouse") setActive(-1); }}
              onTouchStart={() => { lastTouch.current = performance.now(); setActive(i); }}
              onFocus={() => { if (!fromTouch()) setActive(i); }}
              onBlur={() => { if (!fromTouch()) setActive(-1); }}
              data-float="0.4"
            >
              <h3 className="brain__stage-title"><span className="brain__n">{st.n}</span> {st.name}</h3>
              <p className="brain__stage-text">{st.text}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

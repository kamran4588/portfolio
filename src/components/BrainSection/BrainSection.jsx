import { useState } from "react";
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

  return (
    <section id="process" className={`brain ${active >= 0 ? "has-active" : ""}`}>
      <h2 className="brain__title" data-float="0.6">
        {B.title.map((line, i) => <span key={i} className="brain__title-line">{line}</span>)}
      </h2>
      <p className="brain__intro" data-float="0.5">
        {B.intro.map(([text, bold], i) => (bold ? <strong key={i}>{text}</strong> : <span key={i}>{text}</span>))}
      </p>

      <div className="brain__flow-wrap" data-no-afk>
        <BrainFlow active={active} />
      </div>

      <ol className="brain__stages">
        {B.stages.map((st, i) => (
          <li
            key={st.n}
            className={`brain__stage ${active === i ? "is-active" : ""}`}
            tabIndex={0}
            onMouseEnter={() => setActive(i)}
            onMouseMove={(e) => {
              // the black run follows the cursor across the bar, square by square
              const bar = e.currentTarget.querySelector(".brain__bar");
              const b = bar.getBoundingClientRect();
              const f = Math.min(1, Math.max(0, (e.clientX - b.left) / b.width));
              const squares = Math.floor(b.width / 10), run = 6;
              bar.style.setProperty("--x", `${Math.round(f * (squares - run)) * 10}px`);
            }}
            onMouseLeave={() => setActive(-1)}
            onFocus={() => setActive(i)}
            onBlur={() => setActive(-1)}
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

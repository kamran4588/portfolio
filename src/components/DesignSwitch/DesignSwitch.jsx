import { useEffect, useRef, useState } from "react";
import { DESIGNS, flipDesign, isHome, onHomeChange, preloadOther, useDesign } from "../../lib/design";
import { SITE } from "../../content/site";

/* =========================================================
   DESIGN SWITCH — Professional / Creative
   DesignToggle: the switch itself. It looks the same in both designs
   (its styles are loaded by src/main.jsx, so they are always there).
   DesignSwitch (default): the one in the corner of the home page on
   computers, rendered outside the pages so it never moves. It steps
   aside while the new design's loader runs, then returns to its spot.
   On phones the switch is in the menu beside Resume (components/Menu).
   ========================================================= */
export function DesignToggle({ className = "", buttonRef, onFlip = flipDesign, ...rest }) {
  const on = useDesign();
  return (
    <button
      type="button"
      ref={buttonRef}
      role="switch"
      aria-checked={on === "creative"}
      aria-label={`${SITE.design.labels.creative} design`}
      className={`design-toggle ${className}`.trim()}
      data-no-heat
      onPointerEnter={preloadOther}
      onPointerDown={preloadOther}
      onFocus={preloadOther}
      onClick={onFlip}
      {...rest}
    >
      {DESIGNS.map((id) => (
        <span key={id} className="design-toggle__name" data-on={on === id || undefined}>{SITE.design.labels[id]}</span>
      ))}
    </button>
  );
}

export default function DesignSwitch() {
  const [shown, setShown] = useState(false);
  const button = useRef(null);
  const refocus = useRef(false);

  // on the home page, until you scroll on
  useEffect(() => {
    let raf = 0;
    const check = () => { raf = 0; setShown(isHome() && window.scrollY < window.innerHeight * 0.5); };
    const ask = () => { if (!raf) raf = requestAnimationFrame(check); };
    ask();
    const off = onHomeChange(ask);
    window.addEventListener("scroll", ask, { passive: true });
    window.addEventListener("resize", ask);
    return () => { cancelAnimationFrame(raf); off(); window.removeEventListener("scroll", ask); window.removeEventListener("resize", ask); };
  }, []);

  // keyboard users: hiding during the loader drops the focus, so give it back afterwards
  useEffect(() => {
    if (!shown || !refocus.current) return;
    refocus.current = false;
    button.current.focus({ preventScroll: true });
  }, [shown]);

  const flip = async (e) => {
    const keyboard = e.detail === 0;                // 0 = pressed with the keyboard
    if (keyboard) refocus.current = true;
    if (!(await flipDesign()) && keyboard) refocus.current = false;
  };

  return <DesignToggle buttonRef={button} className={`design-switch ${shown ? "is-shown" : ""}`} onFlip={flip} />;
}

import { useRef } from "react";
import useMagnetic from "../../hooks/useMagnetic";
import "./GravityToggle.css";

export default function GravityToggle({ on, onChange, className = "", ...rest }) {
  const switchRef = useRef(null);
  const knobRef = useRef(null);
  // the switch is pulled toward the cursor (label stays put)
  useMagnetic(switchRef, { strength: 0.3, radius: 50, max: 8 });
  // the knob leans a little further toward the cursor, staying inside the track
  useMagnetic(knobRef, { strength: 0.12, radius: 50, max: 2, property: "translate" });

  return (
    <div className={`gravity ${className}`} {...rest}>
      <span className="gravity__label" id="gravity-label">Zero gravity</span>
      <button
        ref={switchRef}
        type="button"
        role="switch"
        aria-checked={on}
        aria-labelledby="gravity-label"
        className="gravity__switch"
        onClick={() => onChange(!on)}
      >
        <span ref={knobRef} className="gravity__knob" />
      </button>
    </div>
  );
}

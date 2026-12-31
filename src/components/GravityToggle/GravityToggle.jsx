import "./GravityToggle.css";

export default function GravityToggle({ on, onChange, className = "", ...rest }) {
  return (
    <div className={`gravity ${className}`.trim()} {...rest}>
      <span className="gravity__label" id="gravity-label">Zero gravity</span>
      <button
        type="button"
        role="switch"
        aria-checked={on}
        aria-labelledby="gravity-label"
        className="gravity__switch"
        onClick={() => onChange(!on)}
      >
        <span className="gravity__knob" />
      </button>
    </div>
  );
}

import "./BrandTooltip.css";

export default function BrandTooltip({ open, id, lines }) {
  return (
    <span className={`brand-tip ${open ? "is-open" : ""}`} id={id} role="tooltip" aria-hidden={!open}>
      <span className="brand-tip__small">{lines[0]}</span>
      <span className="brand-tip__big">{lines[1]}</span>
    </span>
  );
}

import { SITE } from "../../content/site";
import "./Status.css";

/* =========================================================
   STATUS — "Open to internships" with a green pixel light, under the
   intro of the hero. The light is drawn on a 9 × 9 pixel grid and
   blinks in hard steps, like the rest of the pixels on the page.
   Text and on / off live in SITE.status (src/content/site.js).
   ========================================================= */
export default function Status(props) {
  const S = SITE.status;
  if (!S?.show) return null;
  return (
    <p className="status" {...props}>
      <svg className="status__light" viewBox="0 0 9 9" shapeRendering="crispEdges" aria-hidden="true">
        <path className="status__glow" d="M3 0h3v1h1v1h1v1h1v3H8v1H7v1H6v1H3V8H2V7H1V6H0V3h1V2h1V1h1z" />
        <path className="status__core" d="M3 2h3v1h1v3H6v1H3V6H2V3h1z" />
      </svg>
      {S.text}
    </p>
  );
}

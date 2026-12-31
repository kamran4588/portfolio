import { SITE } from "../../content/site";
import "./Status.css";

/* =========================================================
   STATUS — "Open to internships" with a green signal, in the hero
   under the intro, on one line with the logos.
   Text and on / off live in SITE.status (src/content/site.js).
   ========================================================= */
export default function Status(props) {
  const S = SITE.status;
  if (!S?.show) return null;
  return (
    <p className="status" {...props}>
      <span className="status__dot" aria-hidden="true" />
      {S.text}
    </p>
  );
}

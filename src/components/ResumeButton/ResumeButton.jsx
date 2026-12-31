import { useEffect, useRef, useState } from "react";
import "./ResumeButton.css";

/* =========================================================
   RESUME — a text link to SITE.resumeUrl. Until resume.pdf is in
   /public, clicking it says "Coming soon" for a moment.
   ========================================================= */
export default function ResumeButton({ href, ...rest }) {
  const [available, setAvailable] = useState(null);
  const [soon, setSoon] = useState(false);
  const timer = useRef(0);

  useEffect(() => {
    let alive = true;
    fetch(href, { method: "HEAD" })
      .then((r) => { if (alive) setAvailable(r.ok && (r.headers.get("content-type") || "").includes("pdf")); })
      .catch(() => alive && setAvailable(false));
    return () => { alive = false; clearTimeout(timer.current); };
  }, [href]);

  const onClick = (e) => {
    if (available) return;                 // opens the PDF in a new tab
    e.preventDefault();
    setSoon(true);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setSoon(false), 1600);
  };

  return (
    <a className={`resume ${soon ? "is-soon" : ""}`} href={href} target="_blank" rel="noopener noreferrer" onClick={onClick} {...rest}>
      <span role="status">{soon ? "Coming soon" : "Resume"}</span>
    </a>
  );
}

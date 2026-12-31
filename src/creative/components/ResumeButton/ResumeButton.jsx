import { useEffect, useState } from "react";
import PixelButton from "../PixelButton/PixelButton";
import "./ResumeButton.css";

/* =========================================================
   RESUME BUTTON — uses the reusable PixelButton glitch.
   Keeps its original size. Until resume.pdf exists in /public,
   clicking shows a small "Coming soon" tag under the button.
   ========================================================= */
export default function ResumeButton({ href, ...rest }) {
  const [available, setAvailable] = useState(null);
  const [soon, setSoon] = useState(false);

  useEffect(() => {
    let alive = true;
    fetch(href, { method: "HEAD" })
      .then((r) => {
        const type = r.headers.get("content-type") || "";
        if (alive) setAvailable(r.ok && type.includes("pdf"));
      })
      .catch(() => alive && setAvailable(false));
    return () => { alive = false; };
  }, [href]);

  const onClick = (e) => {
    if (available) return; // normal link → opens the PDF in a new tab
    e.preventDefault();
    setSoon(true);
    setTimeout(() => setSoon(false), 1600);
  };

  return (
    <PixelButton
      className="resume"
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      onClick={onClick}
      aria-label="Open resume (PDF, new tab)"
      {...rest}
    >
      Resume
      <span className={`resume__tip ${soon ? "is-visible" : ""}`} role="status">
        {soon ? "Coming soon" : ""}
      </span>
    </PixelButton>
  );
}

import { useEffect, useState } from "react";
import PixelButton from "../PixelButton/PixelButton";
import BlockGame from "../BlockGame/BlockGame";
import { SITE } from "../../content/site";
import "./Footer.css";

/* =========================================================
   FOOTER — shown at the bottom of every page
   headline · arrow + EMAIL ME · made with / based in / find me
   · the block game strip at the very bottom
   Text + links live in SITE.footer (src/content/site.js).
   ========================================================= */
const localTime = (tz) => {
  try {
    return new Intl.DateTimeFormat("en-IN", { hour: "numeric", minute: "2-digit", hour12: true, timeZone: tz })
      .format(new Date()).toUpperCase();
  } catch (e) { return ""; }
};

export default function Footer() {
  const F = SITE.footer;
  // the buttons open a new email to you straight away (Gmail compose, in a new tab) —
  // a plain mailto link does nothing on computers without a mail app.
  // F.emailOpen: "gmail" (default) or "mailapp" (the visitor's own mail app via mailto)
  const mail = F.emailOpen === "mailapp"
    ? `mailto:${F.email}`
    : `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(F.email)}`;
  const newTab = F.emailOpen === "mailapp" ? {} : { target: "_blank", rel: "noopener noreferrer" };
  const [time, setTime] = useState(() => (F.basedIn.timeZone ? localTime(F.basedIn.timeZone) : ""));

  useEffect(() => {
    if (!F.basedIn.timeZone) return;
    const id = setInterval(() => setTime(localTime(F.basedIn.timeZone)), 20000);
    return () => clearInterval(id);
  }, [F.basedIn.timeZone]);

  return (
    <footer className="foot" id="contact">
      <div className="foot__cta">
        <h2 className="foot__title" data-float="0.6">{F.headline}</h2>
        <div className="foot__btns" data-float="0.5">
          <PixelButton href={mail} className="foot__arrow" aria-hidden="true" tabIndex={-1} {...newTab}>
            <svg viewBox="0 0 7 7" width="16" height="16" shapeRendering="crispEdges" aria-hidden="true">
              <path fill="currentColor" d="M0 3h5v1H0zM3 1h1v1H3zM4 2h1v1H4zM5 3h1v1H5zM4 4h1v1H4zM3 5h1v1H3z" />
            </svg>
          </PixelButton>
          <PixelButton href={mail} className="foot__email" aria-label={`${F.emailLabel}: ${F.email}`} {...newTab}>
            {F.emailLabel}
          </PixelButton>
        </div>
      </div>

      {/* data-no-heat: no heat trail over the info + links, so the hovered link stays readable */}
      <div className="foot__info" data-no-heat>
        <div className="foot__col" data-float="0.4">
          <p className="foot__label">{F.madeWith.label}</p>
          <p className="foot__text">
            {F.madeWith.text}{" "}
            {/* little pixel star */}
            <svg className="foot__star" viewBox="0 0 7 7" shapeRendering="crispEdges" aria-hidden="true">
              <path fill="var(--heat-2)" d="M3 0h1v2H3zM0 2h7v1H0zM1 3h5v1H1zM2 4h3v1H2zM1 5h2v1H1zM4 5h2v1H4zM1 6h1v1H1zM5 6h1v1H5z" />
            </svg>
          </p>
        </div>

        <div className="foot__col" data-float="0.4">
          <p className="foot__label">{F.basedIn.label}</p>
          <p className="foot__text">
            {F.basedIn.place}{time && <> <span className="foot__time">{time}</span></>}
            <br />
            {F.basedIn.text}
          </p>
        </div>

        <div className="foot__col" data-float="0.4">
          <p className="foot__label">{F.socials.label}</p>
          <p className="foot__text">
            {F.socials.lines.map((line, li) => (
              <span key={li} className="foot__line">
                {line.map((s, i) => (
                  <span key={s.label}>
                    {i > 0 && <span className="foot__dot" aria-hidden="true">{F.socials.separator || "·"}</span>}
                    <a className="foot__link" href={s.href} target="_blank" rel="noopener noreferrer">{s.label}</a>
                  </span>
                ))}
              </span>
            ))}
          </p>
        </div>
      </div>

      <BlockGame />
    </footer>
  );
}

import { useEffect, useState } from "react";
import PixelButton from "../PixelButton/PixelButton";
import BlockGame from "../BlockGame/BlockGame";
import { mailLink } from "../../lib/mail";
import { SITE } from "../../content/site";
import "./Footer.css";

/* =========================================================
   FOOTER — shown at the bottom of every page
   headline + Email me button · based in / made with / find me
   · the block game strip at the very bottom
   Text + links live in SITE.footer (src/content/site.js).
   ========================================================= */
const localTime = (tz) => {
  try {
    return new Intl.DateTimeFormat("en-IN", { hour: "numeric", minute: "2-digit", hour12: true, timeZone: tz })
      .format(new Date()).toUpperCase();
  } catch { return ""; }
};

export default function Footer() {
  const F = SITE.footer;
  const madeWith = F.madeWith.text.split(/,\s+(.*)/);     // two lines, broken at the first comma
  const [time, setTime] = useState(() => (F.basedIn.timeZone ? localTime(F.basedIn.timeZone) : ""));

  useEffect(() => {
    if (!F.basedIn.timeZone) return;
    const id = setInterval(() => setTime(localTime(F.basedIn.timeZone)), 20000);
    return () => clearInterval(id);
  }, [F.basedIn.timeZone]);

  return (
    <footer className="foot" id="contact">
      {/* one grid for both rows, so everything lines up with the header: left edge · content column · right side */}
      <div className="section">
        <div className="wrap foot__grid" data-no-heat>
          <div className="statement foot__headline"><h2 data-float="0.6">{F.headline}</h2></div>
          <div className="foot__mail" data-float="0.5">
            <PixelButton {...mailLink} aria-label={`${F.emailLabel}: ${F.email}`}>{F.emailLabel}</PixelButton>
          </div>

          <hr className="foot__line" />

          <div className="foot__note" data-float="0.4">
            <p className="foot__label">{F.basedIn.label}</p>
            <p>{F.basedIn.place.replace(/\s*·\s*$/, "")}{time && <><br /><time>{time}</time></>}</p>
          </div>
          <div className="foot__note" data-float="0.4">
            <p className="foot__label">{F.madeWith.label}</p>
            <p>{madeWith[0]}{madeWith[1] && <>,<br />{madeWith[1]}</>}</p>
          </div>
          <div className="foot__note" data-float="0.4">
            <p className="foot__label">{F.socials.label}</p>
            {F.socials.lines.map((line, i) => (
              <p key={i} className="foot__socials">
                {line.map((s) => (
                  <a key={s.label} className="link" href={s.href} target="_blank" rel="noopener noreferrer">{s.label}</a>
                ))}
              </p>
            ))}
          </div>
        </div>
      </div>

      <BlockGame />
    </footer>
  );
}

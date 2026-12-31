import { useRef } from "react";
import Header from "../../components/Header/Header";
import HeatTrail from "../../components/HeatTrail/HeatTrail";
import AfkGhost from "../../components/AfkGhost/AfkGhost";
import BrainSection from "../../components/BrainSection/BrainSection";
import PlaygroundSection from "../../components/PlaygroundSection/PlaygroundSection";
import Footer from "../../components/Footer/Footer";
import ClickHint from "../../components/ClickHint/ClickHint";
import WorkCard from "../../components/WorkCard/WorkCard";
import HeroPhoto from "../../components/HeroPhoto/HeroPhoto";
import Status from "../../components/Status/Status";
import PixelButton from "../../components/PixelButton/PixelButton";
import useWeightHover from "../../hooks/useWeightHover";
import { useDesignSwitch } from "../../lib/design";
import { mailLink } from "../../lib/mail";
import { SITE } from "../../content/site";
import "./Home.css";

export default function Home({ ready }) {
  const headingRef = useRef(null);
  useWeightHover(headingRef);   // letters get a little bolder near the cursor / thumb
  useDesignSwitch(ready);      // the Professional / Creative switch shows on this page
  const F = SITE.footer;

  return (
    <div className="home">
      {SITE.effects.heatTrail && <HeatTrail />}
      {SITE.effects.ghost && ready && <AfkGhost />}
      <Header />

      <main>
        {/* ---------- hero: photo in the rail, one statement in the content ---------- */}
        <section id="home" className="hero">
          <div className="wrap split">
            <HeroPhoto data-float="0.5" src={SITE.heroBadge.photo} alt={SITE.heroBadge.alt} caption={SITE.heroBadge.caption} />

            <div className="hero__main">
              <div className="statement">
                <h1 className="hero__heading" aria-label={SITE.heroHeading.join(" ")} ref={headingRef}>
                  {SITE.heroHeading.map((line, li) => (
                    <span key={li} className="hero__line" aria-hidden="true">
                      {line.split(" ").map((w, wi) => (
                        <span key={wi}>
                          {wi > 0 && " "}
                          <span className="hero__word" data-float="0.9">
                            {[...w].map((c, j) => <span key={j} className="hero__char">{c}</span>)}
                          </span>
                        </span>
                      ))}{" "}
                    </span>
                  ))}
                </h1>
                <p data-float="0.6">
                  {SITE.intro.map((part, i) => part.em ? <strong key={i}>{part.text}</strong> : <span key={i}>{part.text}</span>)}
                </p>
              </div>

              <Status data-float="0.4" />
              <div className="hero__links" data-float="0.4">
                <PixelButton {...mailLink}>{F.emailLabel}</PixelButton>
                {F.socials.lines.flat().map((s) => (
                  <a key={s.label} className="link" href={s.href} target="_blank" rel="noopener noreferrer">{s.label}</a>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* ---------- selected works: the first one full width, the rest in pairs ---------- */}
        <section id="works" className="section works">
          <div className="wrap split">
            <div><h2 className="section__label stick" data-float="0.6">{SITE.worksTitle}</h2></div>
            <div className="works__grid">
              {SITE.works.map((w, i) => <WorkCard key={i} {...w} lead={i === 0} data-float="0.45" />)}
            </div>
          </div>
        </section>

        <BrainSection />
        <PlaygroundSection />
      </main>

      <Footer />
      <ClickHint />
    </div>
  );
}

import { useRef } from "react";
import Header from "../../components/Header/Header";
import HeatTrail from "../../components/HeatTrail/HeatTrail";
import HeroField from "../../components/HeroField/HeroField";
import HeroSideWave from "../../components/HeroSideWave/HeroSideWave";
import AfkGhost from "../../components/AfkGhost/AfkGhost";
import BrainSection from "../../components/BrainSection/BrainSection";
import PlaygroundSection from "../../components/PlaygroundSection/PlaygroundSection";
import LazyMount from "../../components/LazyMount/LazyMount";
import Footer from "../../components/Footer/Footer";
import ClickHint from "../../components/ClickHint/ClickHint";
import WorkCard from "../../components/WorkCard/WorkCard";
import HeroPhoto from "../../components/HeroPhoto/HeroPhoto";
import Status from "../../components/Status/Status";
import useWeightHover from "../../hooks/useWeightHover";
import { useDesignSwitch } from "../../../lib/design";
import { SITE } from "../../content/site";
import "./Home.css";

export default function Home({ ready }) {
  const headingRef = useRef(null);
  const worksRef = useRef(null);
  useWeightHover(headingRef);   // letters get bolder near the cursor / thumb

  useDesignSwitch(ready);      // the Professional / Creative switch shows on this page

  let wordIndex = 0;   // running index for the staggered word wipe

  return (
    <div className={`home ${ready ? "is-ready" : ""}`}>
      <HeatTrail />
      {SITE.heroSidePixels && <HeroField ready={ready} />}
      {ready && <AfkGhost />}
      <Header />

      <main>
        {/* ---------- hero ---------- */}
        <section id="home" className="hero">
          {SITE.heroSideWave && <HeroSideWave ready={ready} />}
          <div className="hero__stage">
            <h1 className="hero__heading" aria-label={SITE.heroHeading.join(" ")} ref={headingRef}>
              {SITE.heroHeading.map((line, li) => (
                <span key={li} className="hero__line" aria-hidden="true">
                  {line.split(" ").map((w, wi) => (
                    <span key={wi} className="hero__word" data-float="0.9" style={{ "--i": wordIndex++ }}>
                      <span className="hero__word-inner">
                        {[...w].map((c, j) => (
                          <span key={j} className="hero__char">{c}</span>
                        ))}
                      </span>
                    </span>
                  ))}
                </span>
              ))}
            </h1>

            <p className="hero__intro" data-float="0.6">
              {SITE.intro.map((part, i) =>
                part.em ? (
                  <strong key={i} className="hero__em" data-float="0.28">{part.text}</strong>
                ) : (
                  <span key={i}>{part.text}</span>
                )
              )}
            </p>
            <Status data-float="0.4" />
          </div>

          <div className="hero__controls">
            {/* square photo above the title — grows 50% on hover, heat-glitches as the cursor moves */}
            <HeroPhoto data-float="0.5" src={SITE.heroBadge.photo} alt={SITE.heroBadge.alt} caption={SITE.heroBadge.caption} />
          </div>
        </section>

        {/* ---------- selected works ---------- */}
        <section id="works" className="works" ref={worksRef}>
          <h2 className="works__title" data-float="0.6">{SITE.worksTitle}</h2>
          <div className="works__grid">
            {SITE.works.map((w, i) => (
              <WorkCard key={i} index={i} {...w} data-float="0.45" />
            ))}
          </div>
        </section>

        {/* how my brain works: research → pixels → insight */}
        <BrainSection />

        {/* playground preview: rotating curved carousel + arrow to the playground page */}
        <LazyMount minHeight="46vw"><PlaygroundSection /></LazyMount>
      </main>

      {/* footer: CTA, info, block game — goes at the bottom of every page */}
      <Footer />
      <ClickHint />
    </div>
  );
}

import { useEffect, useRef, useState } from "react";
import Header from "../../components/Header/Header";
import GravityToggle from "../../components/GravityToggle/GravityToggle";
import HeatTrail from "../../components/HeatTrail/HeatTrail";
import HeroField from "../../components/HeroField/HeroField";
import HeroSideWave from "../../components/HeroSideWave/HeroSideWave";
import AfkGhost from "../../components/AfkGhost/AfkGhost";
import NegativeMode from "../../components/NegativeMode/NegativeMode";
import BrainSection from "../../components/BrainSection/BrainSection";
import PlaygroundSection from "../../components/PlaygroundSection/PlaygroundSection";
import LazyMount from "../../components/LazyMount/LazyMount";
import Footer from "../../components/Footer/Footer";
import ClickHint from "../../components/ClickHint/ClickHint";
import WorkCard from "../../components/WorkCard/WorkCard";
import HeroPhoto from "../../components/HeroPhoto/HeroPhoto";
import useZeroGravity from "../../hooks/useZeroGravity";
import useWeightHover from "../../hooks/useWeightHover";
import { SITE } from "../../content/site";
import "./Home.css";

export default function Home({ ready }) {
  const rootRef = useRef(null);
  const stageRef = useRef(null);
  const headingRef = useRef(null);
  const worksRef = useRef(null);
  const [zeroG, setZeroG] = useState(false);
  const [worksIn, setWorksIn] = useState(false);
  useZeroGravity(rootRef, stageRef, zeroG);
  useWeightHover(headingRef);   // letters get bolder near the cursor / thumb

  // works section fades up the first time it scrolls into view
  useEffect(() => {
    if (!ready) return;
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setWorksIn(true); io.disconnect(); } }, { threshold: 0.12 });
    io.observe(worksRef.current);
    return () => io.disconnect();
  }, [ready]);

  let wordIndex = 0;   // running index for the staggered word wipe

  return (
    <div className={`home ${ready ? "is-ready" : ""}`} ref={rootRef}>
      <HeatTrail />
      {SITE.heroSidePixels && <HeroField ready={ready} />}
      {ready && <AfkGhost />}
      <NegativeMode active={zeroG} />
      <Header />

      <main>
        {/* ---------- hero ---------- */}
        <section id="home" className="hero">
          {SITE.heroSideWave && <HeroSideWave ready={ready} />}
          {/* camera layer — gets the slow cinematic drift in zero gravity */}
          <div className="hero__stage" ref={stageRef}>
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
          </div>

          <div className="hero__controls">
            {/* square photo + "Based in India" — grows 50% on hover, heat-glitches as the cursor moves */}
            <HeroPhoto data-float="0.5" src={SITE.heroBadge.photo} alt={SITE.heroBadge.alt} caption={SITE.heroBadge.caption} />
            <GravityToggle className="hero__gravity" on={zeroG} onChange={setZeroG} />
          </div>
        </section>

        {/* ---------- selected works ---------- */}
        <section id="works" className={`works ${worksIn ? "is-in" : ""}`} ref={worksRef}>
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

import { useRef, useState } from "react";
import Header from "../../components/Header/Header";
import GravityToggle from "../../components/GravityToggle/GravityToggle";
import HeatTrail from "../../components/HeatTrail/HeatTrail";
import PixelPortrait from "../../components/PixelPortrait/PixelPortrait";
import useZeroGravity from "../../hooks/useZeroGravity";
import useWeightHover from "../../hooks/useWeightHover";
import { SITE } from "../../content/site";
import "./Home.css";

export default function Home({ ready }) {
  const rootRef = useRef(null);
  const stageRef = useRef(null);
  const nameRef = useRef(null);
  const [zeroG, setZeroG] = useState(false);
  useZeroGravity(rootRef, stageRef, zeroG);
  useWeightHover(nameRef);   // letters get bolder near the cursor

  const words = SITE.heading.split(" ");

  return (
    <div className={`home ${ready ? "is-ready" : ""}`} ref={rootRef}>
      <HeatTrail />
      <Header />

      <main id="home" className="hero">
        {/* camera layer — gets the slow cinematic drift in zero gravity */}
        <div className="hero__stage" ref={stageRef}>
          <figure className="hero__portrait" data-float="1.4">
            <PixelPortrait className="hero__img" src={SITE.portrait} alt={SITE.portraitAlt} />
          </figure>

          <div className="hero__intro">
            <h1 className="hero__name" aria-label={SITE.heading} ref={nameRef}>
              {words.map((w, i) => (
                <span key={i} className="hero__word" data-float="0.9" style={{ "--i": i }} aria-hidden="true">
                  <span className="hero__word-inner">
                    {[...w].map((c, j) => (
                      <span key={j} className="hero__char">{c}</span>
                    ))}
                  </span>
                </span>
              ))}
            </h1>

            <p className="hero__bio" data-float="0.6">
              {SITE.bio.map((part, i) =>
                part.em ? (
                  <em key={i} className="hero__em" data-float="0.28">{part.text}</em>
                ) : (
                  <span key={i}>{part.text}</span>
                )
              )}
            </p>
          </div>
        </div>

        <GravityToggle className="hero__gravity" on={zeroG} onChange={setZeroG} />
      </main>
    </div>
  );
}

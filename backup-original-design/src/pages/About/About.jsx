import { useEffect, useState } from "react";
import Header from "../../components/Header/Header";
import HeatTrail from "../../components/HeatTrail/HeatTrail";
import AfkGhost from "../../components/AfkGhost/AfkGhost";
import Footer from "../../components/Footer/Footer";
import PixelButton from "../../components/PixelButton/PixelButton";
import SpinStage from "./SpinStage";
import ClickHint from "../../components/ClickHint/ClickHint";
import { SITE } from "../../content/site";
import "./About.css";

/* =========================================================
   ABOUT PAGE (/about) — content in SITE.aboutPage
   Left (sticks while you scroll): me spinning in a framed box (drag to
   turn it), with a Realistic / Voxel toggle under it that keeps the angle.
   Right (scrolls): Story so far… + Milestones & Wins.
   ========================================================= */
export default function About() {
  const A = SITE.aboutPage;
  const [spin, setSpin] = useState(A.spins[0].id);

  // the page's body clips sideways with overflow-x:hidden, which turns it into a scroll box and stops
  // position:sticky from working; "clip" cuts the same overflow without that, so swap it while we're here
  useEffect(() => {
    const b = document.body, prev = b.style.overflowX;
    b.style.overflowX = "clip";
    return () => { b.style.overflowX = prev; };
  }, []);

  return (
    <div className="aboutpage">
      <HeatTrail />
      <AfkGhost />
      <Header page="about" />
      <main className="about">
        {/* ---- left: sticky spinning me ---- */}
        <aside className="about__side">
          <div className="about__stick">
          <div className="about__frame">
            <i className="about__dot is-tl" /><i className="about__dot is-tr" />
            <i className="about__dot is-bl" /><i className="about__dot is-br" />
            <SpinStage spins={A.spins} active={spin} label={`Me, spinning (${A.spins.find((s) => s.id === spin)?.label}) — drag to turn`} />
          </div>
          <div className="about__toggle" role="tablist" aria-label="How I look">
            {A.spins.map((s) => (
              <PixelButton
                key={s.id}
                role="tab"
                aria-selected={spin === s.id}
                variant={spin === s.id ? "dark" : "light"}
                className="about__tbtn"
                onClick={() => setSpin(s.id)}
              >
                {s.label}
              </PixelButton>
            ))}
          </div>
          </div>
        </aside>

        {/* ---- right: the text that scrolls ---- */}
        <div className="about__body">
          <section className="about__story">
            <h1 className="about__h1">{A.storyTitle}</h1>
            {A.story.map((p, i) => <p key={i} className="about__p">{p}</p>)}
          </section>

          <section className="about__wins" aria-labelledby="about-wins">
            <h2 className="about__h2" id="about-wins">{A.winsTitle}</h2>
            <ol className="about__list">
              {A.wins.map((w, i) => (
                <li key={i} className="about__win">
                  <span className="about__n">{String(i + 1).padStart(2, "0")}</span>
                  <span className="about__name">{w.name}</span>
                  <span className="about__award">{w.award}</span>
                  <span className="about__year">{w.year}</span>
                </li>
              ))}
            </ol>
          </section>
        </div>
      </main>
      <Footer />
      <ClickHint />

    </div>
  );
}

import { useState } from "react";
import Header from "../../components/Header/Header";
import HeatTrail from "../../components/HeatTrail/HeatTrail";
import AfkGhost from "../../components/AfkGhost/AfkGhost";
import Footer from "../../components/Footer/Footer";
import PlayTabs from "../../components/PlayTabs/PlayTabs";
import SpinStage from "./SpinStage";
import ClickHint from "../../components/ClickHint/ClickHint";
import { SITE } from "../../content/site";
import "./About.css";

/* =========================================================
   ABOUT PAGE (/about) — content in SITE.aboutPage
   Rail (stays while you scroll): me spinning (drag to turn), with a
   Realistic / Voxel switch under it that keeps the angle.
   Content: Story so far… + Milestones & Wins.
   ========================================================= */
export default function About() {
  const A = SITE.aboutPage;
  const [spin, setSpin] = useState(A.spins[0].id);

  return (
    <div className="aboutpage">
      {SITE.effects.heatTrail && <HeatTrail />}
      {SITE.effects.ghost && <AfkGhost />}
      <Header page="about" />
      <main className="wrap split about">
        <aside>
          <div className="stick about__me">
            <div className="about__frame">
              <SpinStage spins={A.spins} active={spin} label={`Me, spinning (${A.spins.find((s) => s.id === spin)?.label}), drag to turn`} />
            </div>
            <PlayTabs className="is-row about__looks" tabs={A.spins} active={spin} onChange={setSpin} label="How I look" idPrefix="look" />
          </div>
        </aside>

        <div>
          <section className="about__story">
            <div className="statement"><h1>{A.storyTitle}</h1></div>
            {A.story.map((p, i) => <p key={i} className="copy">{p}</p>)}
          </section>

          <section className="about__wins" aria-labelledby="about-wins">
            <h2 className="title" id="about-wins">{A.winsTitle}</h2>
            <ul className="about__list">
              {A.wins.map((w, i) => (
                <li key={i} className="about__win">
                  <span className="about__name">{w.name}</span>
                  <span>{w.award}</span>
                  <span className="about__year">{w.year}</span>
                </li>
              ))}
            </ul>
          </section>
        </div>
      </main>
      <Footer />
      <ClickHint />
    </div>
  );
}

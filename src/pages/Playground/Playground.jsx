import Header from "../../components/Header/Header";
import HeatTrail from "../../components/HeatTrail/HeatTrail";
import AfkGhost from "../../components/AfkGhost/AfkGhost";
import PlaygroundSection from "../../components/PlaygroundSection/PlaygroundSection";
import Footer from "../../components/Footer/Footer";
import { SITE } from "../../content/site";
import "./Playground.css";

/* =========================================================
   PLAYGROUND PAGE (/playground)
   One section per kind of work (SITE.playgroundPage.sections):
   heading + line, then the same curved, spinning, draggable row
   as the preview on the home page. Footer at the bottom.
   ========================================================= */
export default function Playground() {
  return (
    <div className="pgpage">
      <HeatTrail />
      <AfkGhost />
      <Header page="playground" />
      <main className="pgpage__main">
        {SITE.playgroundPage.sections.map((s) => (
          <PlaygroundSection
            key={s.id}
            id={s.id}
            title={s.title}
            intro={s.intro}
            items={s.items}
            showButton={false}
            linkCards={false}
          />
        ))}
      </main>
      <Footer />
    </div>
  );
}

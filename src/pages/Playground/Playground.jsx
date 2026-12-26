import Header from "../../components/Header/Header";
import HeatTrail from "../../components/HeatTrail/HeatTrail";
import AfkGhost from "../../components/AfkGhost/AfkGhost";
import PlaygroundSection from "../../components/PlaygroundSection/PlaygroundSection";
import Footer from "../../components/Footer/Footer";
import PlayLightbox from "../../components/PlayLightbox/PlayLightbox";
import ClickHint from "../../components/ClickHint/ClickHint";
import LazyMount from "../../components/LazyMount/LazyMount";
import PlayTabs from "../../components/PlayTabs/PlayTabs";
import UiGrid from "../../components/UiGrid/UiGrid";
import { useRef, useState } from "react";
import useWeightHover from "../../hooks/useWeightHover";
import { SITE } from "../../content/site";
import "./Playground.css";

/* =========================================================
   PLAYGROUND PAGE (/playground)
   Top: big heading + line + tabs (SITE.playgroundPage.tabs) — each tab
   has its own heading and line and picks which rows show below.
   Rows: one per kind of work (SITE.playgroundPage.sections), the same
   curved, spinning, draggable row as the home preview. Footer last.
   ========================================================= */
export default function Playground() {
  const P = SITE.playgroundPage;
  // the playground opens on the UI tab (falls back to the first tab if there is no UI tab)
  const [tab, setTab] = useState(P.tabs.some((t) => t.id === P.defaultTab) ? P.defaultTab : (P.tabs.find((t) => t.id === "ui") || P.tabs[0]).id);
  const switched = useRef(false);
  const titleRef = useRef(null);
  useWeightHover(titleRef, ".pghero__char");            // letters get bolder near the cursor, like the home heading                       // only animate on a tab switch (the page has its own entrance)
  const pick = (id) => { if (id !== tab) { switched.current = true; setTab(id); } };
  const cur = P.tabs.find((t) => t.id === tab) || P.tabs[0];
  // rows follow the order written in the tab's `sections` list
  const rows = cur.sections === "all" ? P.sections : cur.sections.map((id) => P.sections.find((s) => s.id === id)).filter(Boolean);
  return (
    <div className="pgpage">
      <HeatTrail />
      <AfkGhost />
      <Header page="playground" />
      <main className="pgpage__main">
        <section className="pghero" aria-labelledby="pghero-title">
          <div className="pghero__text">
            {/* the h1 stays put (the weight hover is attached to it); only its letters swap per tab */}
            <h1 className="pghero__title" id="pghero-title" aria-label={cur.title} ref={titleRef}>
              <span className={`pghero__swap ${switched.current ? "is-switch" : ""}`} key={cur.id} aria-hidden="true">
                {[...cur.title].map((c, i) => <span key={i} className="pghero__char">{c}</span>)}
              </span>
            </h1>
            <p className="pghero__intro">
              <span className={`pghero__swap ${switched.current ? "is-switch" : ""}`} key={cur.id}>{cur.intro}</span>
            </p>
          </div>
          <div className="pghero__tabs">
            <PlayTabs tabs={P.tabs} active={tab} onChange={pick} />
          </div>
        </section>

        <div className={`pgpage__rows ${switched.current ? "is-switch" : ""}`} id="ptab-panel" role="tabpanel" aria-labelledby={`ptab-${cur.id}`} key={cur.id}>
        {rows.length === 0 && <p className="pgpage__empty">{cur.empty}</p>}
        {/* UI tab: every piece in one grid of equal square tiles */}
        {cur.id === "ui" && rows.length > 0 && <UiGrid sections={rows} />}
        {cur.id !== "ui" && rows.map((s) => (
          // each row builds only when it comes near the screen → the page opens light
          <LazyMount key={s.id} minHeight="46vw">
          <PlaygroundSection
            key={s.id}
            id={s.id}
            title={s.title}
            intro={s.intro}
            items={s.items}
            showButton={false}
            linkCards={false}
            compact
            openCards
            badge={s.badge}
          />
          </LazyMount>
        ))}
        </div>
      </main>
      <Footer />
      <PlayLightbox />
      <ClickHint />
    </div>
  );
}

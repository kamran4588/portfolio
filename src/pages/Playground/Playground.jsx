import { useMemo, useRef, useState } from "react";
import Header from "../../components/Header/Header";
import HeatTrail from "../../components/HeatTrail/HeatTrail";
import AfkGhost from "../../components/AfkGhost/AfkGhost";
import Footer from "../../components/Footer/Footer";
import PlayLightbox from "../../components/PlayLightbox/PlayLightbox";
import ClickHint from "../../components/ClickHint/ClickHint";
import PlayTabs from "../../components/PlayTabs/PlayTabs";
import UiGrid from "../../components/UiGrid/UiGrid";
import useWeightHover from "../../hooks/useWeightHover";
import { SITE } from "../../content/site";
import "./Playground.css";

/* =========================================================
   PLAYGROUND PAGE (/playground)
   The filter stays in the rail; each tab has its own title and line
   and picks which sections show (SITE.playgroundPage.tabs / .sections).
   ========================================================= */
export default function Playground() {
  const P = SITE.playgroundPage;
  // opens on the UI tab (falls back to the first tab if there is no UI tab)
  const [tab, setTab] = useState(() => (P.tabs.find((t) => t.id === P.defaultTab) || P.tabs.find((t) => t.id === "ui") || P.tabs[0]).id);
  const titleRef = useRef(null);
  useWeightHover(titleRef, ".pg__char");
  const cur = P.tabs.find((t) => t.id === tab) || P.tabs[0];
  // sections follow the order written in the tab's `sections` list
  const rows = useMemo(() => (cur.sections === "all" ? P.sections : cur.sections.map((id) => P.sections.find((s) => s.id === id)).filter(Boolean)), [cur, P]);

  const pick = (id) => {
    if (id === tab) return;
    setTab(id);
    window.scrollTo({ top: 0, behavior: "instant" });      // the new tab starts at its title
  };

  return (
    <div className="pgpage">
      {SITE.effects.heatTrail && <HeatTrail />}
      {SITE.effects.ghost && <AfkGhost />}
      <Header page="playground" />
      <main className="wrap split pg">
        <div>
          <PlayTabs className="stick pg__tabs" tabs={P.tabs} active={tab} onChange={pick} label="Playground" controls="ptab-panel" />
        </div>

        <div className="pg__panel" id="ptab-panel" role="tabpanel" aria-labelledby={`ptab-${cur.id}`} key={cur.id}>
          <div className="statement">
            {/* the hover weight effect is attached to the h1, letters swap per tab */}
            <h1 className="pg__title" aria-label={cur.title} ref={titleRef}>
              <span aria-hidden="true">{[...cur.title].map((c, i) => <span key={i} className="pg__char">{c}</span>)}</span>
            </h1>
            <p>{cur.intro}</p>
          </div>

          {rows.length === 0 && <p className="copy pg__empty">{cur.empty}</p>}

          {/* UI tab: every piece in one mixed grid */}
          {cur.id === "ui" && rows.length > 0 && <div className="pg__grid"><UiGrid sections={rows} /></div>}

          {cur.id !== "ui" && rows.map((s) => (
            <section key={s.id} id={s.id} className="pg__section">
              <div className="pg__head">
                <div>
                  <h2 className="title">{s.title}</h2>
                  <p className="copy">{s.intro}</p>
                </div>
                {s.badge && <img className="pg__badge" src={s.badge.src} alt={s.badge.alt || ""} onError={(e) => { e.currentTarget.style.display = "none"; }} />}
              </div>
              <UiGrid items={s.items} />
            </section>
          ))}
        </div>
      </main>
      <Footer />
      <PlayLightbox />
      <ClickHint />
    </div>
  );
}

import { useMemo, useRef } from "react";
import { openLightbox } from "../../lib/playLightbox";
import useVideosInView from "../../hooks/useVideosInView";
import "./UiGrid.css";

/* =========================================================
   PIECE GRID — two across; wide pieces take the full row.
   The name sits under each piece. Click → the pop-up (live pieces
   open their working version there).
     <UiGrid items={[…]} />       one section, in the order written
     <UiGrid sections={[…]} />    the UI tab: every piece mixed, with its kind on the right
   ========================================================= */
export const UIG = {
  tags: {                       // section id → kind (a section's own `tag` wins)
    interactions: "Interaction",
    "ui-visual": "UI screen",
    "ui-components": "Component",
    "ui-micro": "Micro-animation",
  },
  wideAbove: 1.4,               // aspect above this → full row
  lead: { tag: "UI screen", count: 3 },   // mixed grid: pinned pieces first, then UI screens up to this many
};
// how a piece sits in its panel: "cover" fills it · "contain" / "frame" shows it whole with room around it
const fitOf = (it) => it.tileFit || (it.fit === "frame" ? "frame" : "cover");

function mix(list) {
  // pinned pieces (`pin: 1`, `pin: 2`… in site.js) always come first, in that order, then pure UI screens fill the rest of the first row
  const pinned = list.filter((t) => t.it.pin).sort((a, b) => Number(a.it.pin) - Number(b.it.pin));   // pin: 1, 2, 3… (true = 1)
  const pool = shuffle(list.filter((t) => t.tag === UIG.lead.tag && !t.it.pin));
  const head = [...pinned, ...pool.slice(0, Math.max(0, UIG.lead.count - pinned.length))];
  // then the rest, picked one by one at random, never the same kind as the one before when there's a choice
  const left = shuffle(list.filter((t) => !head.includes(t))), a = [];
  let last = head.length ? head[head.length - 1].tag : null;
  while (left.length) {
    // prefer the kind with the most pieces left (so no clump at the end), among those unlike the last one
    const counts = {}; left.forEach((t) => { counts[t.tag] = (counts[t.tag] || 0) + 1; });
    const kinds = Object.keys(counts).filter((k) => k !== last);
    const pick = kinds.length ? kinds.sort((x, y) => counts[y] - counts[x] + (Math.random() - 0.5) * 1.5)[0] : last;
    const i = left.findIndex((t) => t.tag === pick);
    a.push(left.splice(i, 1)[0]); last = pick;
  }
  return [...head, ...a];
}
function shuffle(list) {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) { const j = (Math.random() * (i + 1)) | 0; [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

export default function UiGrid({ sections, items }) {
  const gridRef = useRef(null);
  const tiles = useMemo(() => (sections
    ? mix(sections.flatMap((s) => (s.items || []).map((it, i) => ({ it, key: `${s.id}-${i}`, tag: s.tag || UIG.tags[s.id] || s.title }))))
    : items.map((it, i) => ({ it, key: i }))), [sections, items]);
  useVideosInView(gridRef, tiles);

  return (
    <div className="uig" ref={gridRef}>
      {tiles.map(({ it, key, tag }) => {
        const a = Number(it.aspect) || 1, wide = a > UIG.wideAbove;
        return (
          <button
            key={key}
            type="button"
            className={`uig__tile ${wide ? "is-wide" : ""}`}
            {...(it.interactive ? { "data-live": "" } : {})}
            onClick={(e) => openLightbox({ item: it, el: e.currentTarget, kb: e.detail === 0 })}
          >
            <span className={`uig__media is-${fitOf(it)}`} style={{ aspectRatio: wide ? a : !sections && a > 1.2 ? 4 / 3 : 1, background: it.tileBg }}   /* near-4:3 pieces share one height, so rows line up */>
              {(it.poster || it.image) && <img src={it.poster || it.image} alt="" loading="lazy" decoding="async" draggable={false} />}
              {it.video && <video src={it.video} muted loop playsInline preload="none" aria-hidden="true" />}
            </span>
            <span className="uig__cap">
              <span className="uig__name">{it.title}</span>
              {tag && <span className="uig__tag">{tag}</span>}
            </span>
          </button>
        );
      })}
    </div>
  );
}

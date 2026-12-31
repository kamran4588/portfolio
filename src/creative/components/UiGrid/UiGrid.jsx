import { useEffect, useMemo, useRef } from "react";
import { openLightbox, isLightboxOpen, subscribeLightbox } from "../../lib/playLightbox";
import { usePageOpen } from "../../../lib/loader";
import "./UiGrid.css";

/* =========================================================
   UI GRID — the UI tab of the playground
   Every piece sits in an equal square tile (3 across), shown whole
   (a round piece stays round, nothing gets cropped).
   Hover: a pixel-cornered tag fades in at the top left (what kind of
   design it is). The name always sits at the bottom left on a soft white
   fade so it reads on dark pieces too. Click → the same pop-up
   as everywhere else (live pieces open their working version).
   Tags come from each section's `tag` in site.js, or the defaults below.
   ========================================================= */
export const UIG = {
  tags: {                       // section id → tag text (a section's own `tag` wins)
    interactions: "Interaction",
    "ui-visual": "UI screen",
    "ui-components": "Component",
    "ui-micro": "Micro-animation",
  },
  playMargin: "25% 0px",        // videos start a bit before they scroll into view
  // how a piece sits in its square: "cover" fills the whole tile, "contain" shows it whole on a soft blurred
  // backdrop of itself. Default: wide pieces (aspect above `wideAbove`) are contained so nothing important
  // gets cut; everything else fills the tile. An item can set its own `tileFit` in site.js.
  wideAbove: 1.4,
  coverAnyway: ["Keycap globe"],   // wide, but the sphere sits in the middle → fill the tile
  lead: { tag: "UI screen", count: 3 },   // the grid opens with this many pure UI screens (random which), then everything mixed
  darkBelow: 110,               // 0–255: a piece darker than this at the bottom gets a white name and no fade
};
const fitOf = (it) => it.tileFit || (UIG.coverAnyway.includes(it.title) ? "cover" : (Number(it.aspect) || 1) > UIG.wideAbove ? "contain" : "cover");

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

export default function UiGrid({ sections }) {
  const gridRef = useRef(null);
  // opens with a row of pure UI screens, then all the other pieces mixed in a random order (new each visit),
  // trying not to put two of the same kind side by side
  const tiles = useMemo(() => mix(sections.flatMap((s) =>
    (s.items || []).map((it, i) => ({ it, key: `${s.id}-${i}`, tag: s.tag || UIG.tags[s.id] || s.title })))), [sections]);

  // videos only play while their tile is on screen (and once the page itself is in)
  const pageOpen = usePageOpen();
  useEffect(() => {
    if (!pageOpen) return;
    const vids = [...gridRef.current.querySelectorAll("video")];
    if (!("IntersectionObserver" in window)) { vids.forEach((v) => v.play?.().catch(() => {})); return; }
    const seen = new Set();
    const io = new IntersectionObserver((es) => es.forEach((e) => {
      const v = e.target;
      if (e.isIntersecting) { seen.add(v); if (v.preload === "none") v.preload = "auto"; if (!isLightboxOpen()) v.play?.().catch(() => {}); }
      else { seen.delete(v); v.pause?.(); }
    }), { rootMargin: UIG.playMargin });
    vids.forEach((v) => io.observe(v));
    // perf: the grid's videos rest while the pop-up covers them, and pick up again when it closes
    const off = subscribeLightbox(() => {
      const open = isLightboxOpen();
      seen.forEach((v) => { if (open) v.pause?.(); else v.play?.().catch(() => {}); });
    });
    return () => { io.disconnect(); off(); };
  }, [sections, pageOpen]);

  // dark pieces: no white fade, white name. Read from the bottom of each piece's poster/image
  // (an item can force it with `tileDark: true / false` in site.js)
  useEffect(() => {
    let alive = true;
    const els = [...gridRef.current.querySelectorAll(".uig__tile")];
    tiles.forEach(({ it }, i) => {
      const el = els[i]; if (!el) return;
      if (typeof it.tileDark === "boolean") { el.classList.toggle("is-dark", it.tileDark); return; }
      const src = it.poster || it.image; if (!src) return;
      const img = new Image();
      img.onload = () => {
        if (!alive) return;
        try {
          const c = document.createElement("canvas"); c.width = 24; c.height = 24;
          const x = c.getContext("2d", { willReadFrequently: true });
          x.drawImage(img, 0, 0, 24, 24);
          const d = x.getImageData(0, 17, 24, 7).data;          // the bottom strip, where the name sits
          let sum = 0; for (let k = 0; k < d.length; k += 4) sum += 0.2126 * d[k] + 0.7152 * d[k + 1] + 0.0722 * d[k + 2];
          el.classList.toggle("is-dark", sum / (d.length / 4) < UIG.darkBelow);
        } catch { /* ignore */ }
      };
      img.src = src;
    });
    return () => { alive = false; };
  }, [tiles]);

  const open = (it, el, kb) => openLightbox({ item: it, el, kb });

  return (
    <div className="uig" ref={gridRef}>
      {tiles.map(({ it, key, tag }) => (
        <div
          key={key}
          className={`uig__tile is-${fitOf(it)}`}
          role="button"
          tabIndex={0}
          aria-label={`${it.title} — ${tag}`}
          {...(it.interactive ? { "data-live": "" } : {})}
          style={it.tileBg ? { background: it.tileBg } : undefined}   /* a piece can sit on its own colour instead of the blurred copy */
          onClick={(e) => open(it, e.currentTarget)}
          onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); open(it, e.currentTarget, true); } }}
        >
          <span className="uig__tag">{tag}</span>
          {/* contained pieces sit on a blurred copy of themselves, so the square never shows empty bars */}
          {fitOf(it) === "contain" && !it.tileBg && (it.poster || it.image) && <img className="uig__bd" decoding="async" src={it.poster || it.image} alt="" aria-hidden="true" loading="lazy" draggable={false} />}
          <div className="uig__media">
            {it.video
              ? <video src={it.video} poster={it.poster} muted loop playsInline preload="none" draggable={false} aria-hidden="true" />
              : it.image
                ? <img src={it.image} alt="" loading="lazy" decoding="async" draggable={false} />
                : <span className="uig__ph">{it.title}</span>}
          </div>
          <span className="uig__foot"><span className="uig__name">{it.title}</span></span>
        </div>
      ))}
    </div>
  );
}

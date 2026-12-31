import { SITE as BASE } from "../../content/site";

/* =========================================================
   CREATIVE DESIGN — same content as src/content/site.js (edit it there).
   Only the look differs: big titles in capitals, side wave on.
   ========================================================= */
const up = (s) => s.toUpperCase();

export const SITE = {
  ...BASE,

  // hero side effects (true = on, false = off)
  heroSideWave: true,      // soft blue pixel columns waving down both sides — HeroSideWave
  heroSidePixels: false,   // heat-map pixel blobs in the corners — HeroField

  footer: { ...BASE.footer, basedIn: { ...BASE.footer.basedIn, timeZone: null } },   // no clock in this design's footer

  brain: { ...BASE.brain, title: BASE.brain.title.map(up) },
  playground: { ...BASE.playground, title: up(BASE.playground.title) },
  playgroundPage: {
    ...BASE.playgroundPage,
    tabs: BASE.playgroundPage.tabs.map((t) => ({ ...t, label: up(t.label), title: t.id === "coded" ? up(t.title) : t.title })),
    sections: BASE.playgroundPage.sections.map((s) => ({ ...s, title: up(s.title) })),
  },
};

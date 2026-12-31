import { useEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import Loader from "./components/Loader/Loader";
import Home from "./pages/Home/Home";
import Playground from "./pages/Playground/Playground";
import About from "./pages/About/About";
import PageTransition from "./components/PageTransition/PageTransition";
import { runTransition, registerNavigate } from "./lib/pageTransition";
import { enterPage } from "./lib/pageEnter";

// tiny router: /playground → the playground page, /about → the about page, everything else → home.
// Switching pages happens in place (no reload) behind the pixel transition.
const PAGES = { "/playground": "playground", "/about": "about" };
const pageOf = (path) => PAGES[path.replace(/\/+$/, "")] || "home";

// shows in the browser console (F12) so you can confirm the latest files are running
const BUILD = "2026-12-13 · home layout v2 · nav-blend v1 · glass v5 · mobile v6 (nav css-anchored to pill, soft frost) · heat-layer v3 (behind content, steady on scroll) · nav medium (per layout ref) + invert on phone · hero type = figma 1892 · hero heat field v4 · header frost v7 · field ignition wave · ragged bottom · frost v8 · field balanced minimal v2 (sides only) · hero spacing per ref · bg #FFFFFF · works per design · desc wrap · afk ghost v3 (white page only) · negative zero-g v2 (tearing + pixel bursts) · afk ghost on phones (last tap) · no glitch on load · loader scroll lock · cover hover pixels v3 (light top) · brain section v3 (warm → blue, bar follows cursor) · phone: brain touch + steady trail · phone flow v2 · cover touch · ghost ok by brain heading · tighter section gap · phone flow v3 · trail glides with scroll · no ghost from the flow · bigger phone ring · phone trail rides the page · playground section v1 · playground gaps · smaller playground cards · playground pieces · nav opens playground page · jump piece · speed 65 · jump before button · footer + block game v2 (wireframe text) · see-through footer · still skyline · affinity sort v2 · no heat over footer links · sticky-note preview · ragged top + more space · affinity v4 · stakeholder interrupt + deadline sprint · even footer columns · real social links · preview without lane names · email set · email opens Gmail compose · playground page v1.1 (header shown, headings per layout) · 9x finalist skins · UI & interaction row · motion row + voxel · all playground media · one motion row · full playground package · pixel page transition v3 (heat colours, no gaps) · page content enters · sweep bottom → top · light pastel 0.15 · playground: smaller cards + Supercell badge · home preview cards smaller · tighter playground → footer gap · playground pop-up v3 (the box itself pixelates) · bigger pop-up, more blur · playground top spacing + badge align · nav line stretches leaving playground · playground heading + venom tabs · pixel heat venom, 2× tabs gap · crisp venom, grab + pull · venom radius, wraps tabs, clear labels · smooth waving free hand · random grasping · poster design row · slower playground spin + click-to-open hint · playground heading weight hover · pop-up hugs the piece · tabs in a pixel tray (no outline) · UI tab: components / interaction / micro-animations · friendlier lines · UI tab: visual styles on top, no interaction row · top row: UI SCREENS · 5 new screens, pop-up zoom, thumb venom · screens in UI & INTERACTION · mixed order, drag-to-move fix · new UI components · + DVF card, YALA player · tabs: LIVE APP then CODED UI ↗ link · OPEN THE CASE hint on project covers · medicine tracker screen · DVF + YALA in micro · upcoming payments card · dashboard white bg restored · DVF/YALA out of components · HQ payments card · home preview: payments + weather · hero photo badge · grow glitch + HQ photo · caption fits box + ragged edge · hero side pixels off · photo/toggle row spacing · new intro copy · softer photo glitch · smaller EMAIL ME text · footer headline + buttons scaled down · footer text = brain step text size · play button 165x65 · tighter footer→game gap · tap to toggle hero photo · 2 new posters · Croma screen · sound keeps playing across pages · new hero layout (photo on top, 70px heading) · intro text fixed · back to photo bottom-left (70px heading kept) · hero spacing v3 · side pixel wave · sentence-case playground titles · side beat v5: calm bars, pixels fire on the beat · orbit in micro · YALA plays with sound in pop-up · WEB INTERACTIONS row (orbit + sunflower hero + works wall) · YALA sound file · sound starts inside the click · web row: UI challenge in, sunflower out · lazy rows + idle savings · scroll warp OFF · INTERACTIONS row with live pieces · interactions first · UI challenge → micro · orbit v2 · YALA + listening live · home preview: orbit + globe · globe ⇄ listening · works wall live · sunflower loop → micro · interactions alternate wide/square · live pop-up 16:9 · no scrollbars in live pieces · playground cards 454px · works one per row · full-width, always visible · works 88.5vw centred · small cover pixels · page margin back to 40, works 88.5vw · fewer cover pixels · UI tab = square grid, opens first · 3 across, random order, smooth fade · white name on dark · opens with UI screens · inbox rewind first, weather out · live pieces fit, no scroll · first row: inbox, orbit, voice picker · about page v1 · pixel cert pop, spin never still · drag to turn, switch keeps angle · no cert pop · GIVE ME A SPIN hint · perf pass (fixed grid layer, no layout thrash, contained boxes, idle videos) · loader 2× faster, on every page until loaded · no ghost on phones · seamless spin drag (scrubbed video), glitch blend between looks · no stuck look when switching mid-spin · live delivery, row 2 pinned, phones out · live pop-up centred, dashboard in mockup on white (row 3) · live delivery v2 + new demo · milestones & wins replaces live delivery · works rail: pinned sideways scroll, cover + text panel · cards keep their panel while scrolling · lighter panel · back to stacked works (64vw), work 1 video plays on hover · milestones pop-up shown like the original · works back to cover-on-top stack · works: grey panel cards (61vw) · lighter panel, no pixels / hint on video cover, video resets on leave · OPEN THE CASE back, over the whole card · smaller project names, spacing per ref · work text size + spacing per ref v2 · event horizon hero in pin 5, listening unpinned, Dose-T out · event horizon tile 16:9 fit on blur (like orbit) · works wall out · Realistic ⇄ Voxel glitch 2.6s (flicker, tears, split, pixels) · glitch in frames mode too · work 1 = Darpan · Darpan cover: whole video fits (16:9) · smooth loop, instant reset on leave · grey description + domain · nav hides on scroll down in works + playground grid, back on scroll up / at the bottom · same on playground page (back at bottom) · about text sizes + spacing per layout ref · design switch: professional ⇄ creative (in place of zero gravity) · switch stays still · each change plays that design's loader · GitHub in the menu · phones: everything in the menu beside resume";
console.info(`%c[portfolio] ${BUILD}`, "color:#3B5BD9;font-weight:600");

export default function App() {
  // the loader plays when the site opens (on any page) and when changing to this design, and stays up until
  // that page has really loaded, then opens it. Moving between pages inside the site uses the pixel transition.
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(() => pageOf(window.location.pathname));
  const pageRef = useRef(page);
  pageRef.current = page;

  // go to a page inside the site: pixels cover → swap page → pixels clear
  useEffect(() => {
    const show = (url, push) => runTransition(() => {
      if (push) history.pushState(null, "", url.pathname + url.search + url.hash);
      document.documentElement.classList.remove("is-gaming");
      flushSync(() => setPage(pageOf(url.pathname)));
      const target = url.hash && document.getElementById(decodeURIComponent(url.hash.slice(1)));
      if (target) target.scrollIntoView({ behavior: "instant", block: "start" });
      else window.scrollTo({ top: 0, behavior: "instant" });
      enterPage();                                               // the new page's content rises in as the pixels clear
    });
    const go = (href) => {
      const url = new URL(href, window.location.href);
      if (url.origin !== window.location.origin) { window.location.href = url.href; return; }
      if (pageOf(url.pathname) === pageRef.current) {                    // same page: just scroll
        const target = url.hash && document.getElementById(url.hash.slice(1));
        target ? target.scrollIntoView({ behavior: "smooth" }) : window.scrollTo({ top: 0, behavior: "smooth" });
        return;
      }
      show(url, true);
    };
    // every link to another page of the site goes through the transition
    const onClick = (e) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = e.target.closest?.("a[href]");
      if (!a || (a.target && a.target !== "_self") || a.hasAttribute("download")) return;
      const url = new URL(a.getAttribute("href"), window.location.href);
      if (url.origin !== window.location.origin || pageOf(url.pathname) === pageRef.current) return;
      if (/\.(pdf|png|jpe?g|webp|gif|mp4|zip)$/i.test(url.pathname)) return;   // files open normally
      e.preventDefault();
      show(url, true);
    };
    const onPop = () => { if (pageOf(window.location.pathname) !== pageRef.current) show(new URL(window.location.href), false); };
    document.addEventListener("click", onClick);
    window.addEventListener("popstate", onPop);
    const off = registerNavigate(go);
    return () => { document.removeEventListener("click", onClick); window.removeEventListener("popstate", onPop); off(); };
  }, []);

  // while the 0 → 100 loader runs the page can't scroll; afterwards it starts at the top
  useEffect(() => {
    if (!loading) return;
    if ("scrollRestoration" in history) history.scrollRestoration = "manual";
    window.scrollTo(0, 0);
    const html = document.documentElement;
    html.classList.add("is-loading");
    const block = (e) => e.preventDefault();
    const keys = (e) => { if ([" ", "PageDown", "PageUp", "ArrowDown", "ArrowUp", "Home", "End"].includes(e.key)) e.preventDefault(); };
    window.addEventListener("wheel", block, { passive: false });
    window.addEventListener("touchmove", block, { passive: false });
    window.addEventListener("keydown", keys);
    return () => {
      html.classList.remove("is-loading");
      window.removeEventListener("wheel", block);
      window.removeEventListener("touchmove", block);
      window.removeEventListener("keydown", keys);
      window.scrollTo(0, 0);
    };
  }, [loading]);

  return (
    <>
      {loading && <Loader onComplete={() => setLoading(false)} />}
      {page === "playground" ? <Playground key="playground" /> : page === "about" ? <About key="about" /> : <Home key="home" ready={!loading} />}
      <PageTransition />
    </>
  );
}

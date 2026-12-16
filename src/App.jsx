import { useEffect, useState } from "react";
import Loader from "./components/Loader/Loader";
import Home from "./pages/Home/Home";

// shows in the browser console (F12) so you can confirm the latest files are running
const BUILD = "2026-12-13 · home layout v2 · nav-blend v1 · glass v5 · mobile v6 (nav css-anchored to pill, soft frost) · heat-layer v3 (behind content, steady on scroll) · nav medium (per layout ref) + invert on phone · hero type = figma 1892 · hero heat field v4 · header frost v7 · field ignition wave · ragged bottom · frost v8 · field balanced minimal v2 (sides only) · hero spacing per ref · bg #FFFFFF · works per design · desc wrap · afk ghost v3 (white page only) · negative zero-g v2 (tearing + pixel bursts) · afk ghost on phones (last tap) · no glitch on load · loader scroll lock · cover hover pixels v3 (light top) · brain section v3 (warm → blue, bar follows cursor) · phone: brain touch + steady trail · phone flow v2 · cover touch · ghost ok by brain heading · tighter section gap · phone flow v3 · trail glides with scroll · no ghost from the flow · bigger phone ring · phone trail rides the page · playground section v1 · playground gaps · smaller playground cards · playground pieces · nav opens playground page · jump piece · speed 65 · jump before button · footer + block game v2 (wireframe text) · see-through footer · still skyline · affinity sort v2 · no heat over footer links · sticky-note preview · ragged top + more space · affinity v4 · stakeholder interrupt + deadline sprint · even footer columns · real social links · preview without lane names · email set · email opens Gmail compose";
console.info(`%c[portfolio] ${BUILD}`, "color:#3B5BD9;font-weight:600");

export default function App() {
  const [loading, setLoading] = useState(true);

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
      <Home ready={!loading} />
    </>
  );
}

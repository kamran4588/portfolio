import { useState } from "react";
import Loader from "./components/Loader/Loader";
import Home from "./pages/Home/Home";

// shows in the browser console (F12) so you can confirm the latest files are running
const BUILD = "2026-12-13 · home layout v2 · nav-blend v1 · glass v5 · mobile v6 (nav css-anchored to pill, soft frost) · heat-layer v3 (behind content, steady on scroll) · nav medium (per layout ref) + invert on phone · hero type = figma 1892 · hero heat field v4 · header frost v7 · field ignition wave · ragged bottom · frost v8 · field balanced minimal v2 (sides only) · hero spacing per ref · bg #FFFFFF · works per design · desc wrap";
console.info(`%c[portfolio] ${BUILD}`, "color:#3B5BD9;font-weight:600");

export default function App() {
  const [loading, setLoading] = useState(true);

  return (
    <>
      {loading && <Loader onComplete={() => setLoading(false)} />}
      <Home ready={!loading} />
    </>
  );
}

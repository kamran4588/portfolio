import { useState } from "react";
import Loader from "./components/Loader/Loader";
import Home from "./pages/Home/Home";

// shows in the browser console (F12) so you can confirm the latest files are running
const BUILD = "2026-12-13 · heat-cursor v6 (calm glitch + thermal) · brand-tooltip v4 · mobile v1 · portrait-distort v2 (ripple void) · click-ripple v1 · portrait v3 (move-only + glitch) · portrait-fade v1 · weight-hover v3";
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

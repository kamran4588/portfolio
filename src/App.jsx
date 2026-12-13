import { useState } from "react";
import Loader from "./components/Loader/Loader";
import Home from "./pages/Home/Home";

// shows in the browser console (F12) so you can confirm the latest files are running
const BUILD = "2026-12-13 · home layout v2 · nav-blend v1 · glass v5 · mobile v4 (frosted glass pill) · heat-layer v2 (over content) · tap-ripple v1";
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

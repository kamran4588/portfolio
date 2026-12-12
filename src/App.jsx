import { useState } from "react";
import Loader from "./components/Loader/Loader";

export default function App() {
  const [loading, setLoading] = useState(true);

  return (
    <>
      {loading && <Loader onComplete={() => setLoading(false)} />}

      {/* Home screen — we build this next. The class lets it animate in after the loader. */}
      <main className={`home ${loading ? "" : "is-visible"}`}>
        <p>Home screen comes next.</p>
      </main>
    </>
  );
}

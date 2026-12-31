import { useEffect, useRef, useState } from "react";
import "./Loader.css";

/* =========================================================
   LOADER — counts 0 → 100 next to the blue pixel.
   It never shows 100 until the page has really loaded.
   ========================================================= */
const CONFIG = {
  minDuration: 700,      // ms — the count never finishes faster than this
  hold: 120,             // ms — pause on 100
  fade: 280,             // ms — matches Loader.css
  capBeforeLoad: 92,     // the count waits here until everything is in
  giveUpMs: 10000,       // ms — opens anyway if something stalls
};

export default function Loader({ onComplete }) {
  const [n, setN] = useState(0);
  const [done, setDone] = useState(false);
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;

  useEffect(() => {
    let docLoaded = document.readyState === "complete", fontsReady = !document.fonts, forced = false;
    const onLoad = () => { docLoaded = true; };
    window.addEventListener("load", onLoad);
    document.fonts?.ready.then(() => { fontsReady = true; });

    const timers = [setTimeout(() => { forced = true; }, CONFIG.giveUpMs)];
    const start = performance.now();
    let raf = 0;
    const tick = (now) => {
      const cap = forced || (docLoaded && fontsReady) ? 100 : CONFIG.capBeforeLoad;
      const v = Math.min(cap, Math.floor(((now - start) / CONFIG.minDuration) * 100));
      setN(Math.max(0, v));
      if (v < 100) { raf = requestAnimationFrame(tick); return; }
      timers.push(setTimeout(() => setDone(true), CONFIG.hold));
      timers.push(setTimeout(() => onCompleteRef.current?.(), CONFIG.hold + CONFIG.fade));
    };
    raf = requestAnimationFrame(tick);
    return () => { cancelAnimationFrame(raf); timers.forEach(clearTimeout); window.removeEventListener("load", onLoad); };
  }, []);

  return (
    <div className={`loader ${done ? "is-done" : ""}`} role="progressbar" aria-label="Loading portfolio" aria-valuemin={0} aria-valuemax={100} aria-valuenow={n}>
      <div className="loader__in" aria-hidden="true">
        <span className="loader__px" />
        <span className="loader__n">{n}</span>
      </div>
    </div>
  );
}

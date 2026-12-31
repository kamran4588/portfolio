import { useEffect, useRef, useState } from "react";

/* =========================================================
   SCRAMBLE TEXT
   Letters shuffle, then settle left → right.
   Re-runs when `text` changes or `trigger` changes (e.g. hover).
   `ghost` reserves width so the layout doesn't jump.
   ========================================================= */
const CHARS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";

export default function ScrambleText({ text, trigger = 0, ghost, duration = 420, className = "" }) {
  const [display, setDisplay] = useState(text);
  const prev = useRef(text);
  const prevTrigger = useRef(trigger);

  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const from = prev.current;
    const same = from === text && prevTrigger.current === trigger;
    prev.current = text;
    prevTrigger.current = trigger;
    if (same) return;                       // just appeared: stay still, shuffle only on a real change
    if (reduce) { setDisplay(text); return; }

    const len = Math.max(from.length, text.length);
    const start = performance.now();
    let raf = 0;
    let lastSwap = 0;

    const tick = (now) => {
      const p = Math.min(1, (now - start) / duration);
      if (now - lastSwap > 40 || p === 1) {
        lastSwap = now;
        let out = "";
        for (let i = 0; i < len; i++) {
          const target = text[i] ?? "";
          const settleAt = 0.25 + 0.75 * (i / len);
          if (p >= settleAt) out += target;
          else if (target === " ") out += " ";
          else out += CHARS[(Math.random() * CHARS.length) | 0];
        }
        setDisplay(out);
      }
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [text, trigger, duration]);

  return (
    <span className={`scramble ${className}`} style={{ display: "inline-grid" }}>
      {/* invisible ghost holds the width */}
      <span aria-hidden="true" style={{ gridArea: "1 / 1", visibility: "hidden" }}>{ghost ?? text}</span>
      <span aria-hidden="true" style={{ gridArea: "1 / 1" }}>{display}</span>
      <span className="sr-only">{text}</span>
    </span>
  );
}

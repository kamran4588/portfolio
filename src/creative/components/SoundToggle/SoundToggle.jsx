import { useEffect, useRef, useState } from "react";
import ScrambleText from "../ScrambleText/ScrambleText";
import useMagnetic from "../../hooks/useMagnetic";
import { soundOn, soundOff, getFrequencies, isSoundOn } from "../../lib/audioEngine";
import "./SoundToggle.css";

/* =========================================================
   SOUND TOGGLE
   OFF: flat line.  ON: a blob of bars driven by the music.
   The bars also stretch toward the cursor on hover.
   ========================================================= */
const BARS = 24;

export default function SoundToggle(props) {
  // the music lives in a page-independent engine, so a new page's header
  // starts in whatever state the sound is already in
  const [on, setOn] = useState(isSoundOn);
  const [hoverTick, setHoverTick] = useState(0);
  const canvasRef = useRef(null);
  const onRef = useRef(isSoundOn());
  const pointer = useRef({ x: 0, inside: false });

  // the line is pulled toward the cursor (label stays put)
  useMagnetic(canvasRef, { strength: 0.4, radius: 50, max: 10 });

  const toggle = () => {
    const next = !onRef.current;
    onRef.current = next;
    setOn(next);
    next ? soundOn() : soundOff();
  };

  // NOTE: no cleanup on unmount on purpose — switching pages must not stop the music.
  // Only clicking the toggle turns it off.

  /* ---------- waveform loop ---------- */
  useEffect(() => {
    const canvas = canvasRef.current;
    const c2d = canvas.getContext("2d");
    const freq = new Uint8Array(256);
    const heights = new Float32Array(BARS);
    let amp = 0, hover = 0, raf = 0, cssW = 0, cssH = 0, dpr = 1, flatDrawn = false;

    const fit = () => {
      const r = canvas.getBoundingClientRect();
      dpr = Math.min(2, window.devicePixelRatio || 1);
      cssW = r.width; cssH = r.height;
      canvas.width = Math.round(cssW * dpr);
      canvas.height = Math.round(cssH * dpr);
      flatDrawn = false;
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(canvas);

    const draw = (now) => {
      const t = now / 1000;
      amp += ((onRef.current ? 1 : 0) - amp) * 0.07;
      hover += ((pointer.current.inside ? 1 : 0) - hover) * 0.12;
      const hasAudio = getFrequencies(freq);

      // sound off, settled and not hovered → the flat line is already drawn; skip the work
      if (!onRef.current && amp < 0.003 && hover < 0.003) {
        if (!flatDrawn) flatDrawn = true; else { raf = requestAnimationFrame(draw); return; }
      } else flatDrawn = false;
      const ink = getComputedStyle(canvas).color;
      c2d.setTransform(dpr, 0, 0, dpr, 0, 0);
      c2d.clearRect(0, 0, cssW, cssH);
      c2d.fillStyle = ink;

      const mid = cssH / 2;
      const step = cssW / BARS;
      const barW = Math.max(1, step * 0.55);

      for (let i = 0; i < BARS; i++) {
        const u = i / (BARS - 1);
        // map bars across the musical range (log-ish)
        const bin = 2 + Math.floor(Math.pow(u, 1.5) * 90);
        const v = hasAudio ? freq[bin] / 255 : 0;
        const idle = 0.3 + 0.12 * Math.sin(t * 3.2 + i * 0.8);
        // blob shape: fuller toward the right, tapering at the left
        const env = Math.exp(-((u - 0.62) ** 2) / (2 * 0.22 ** 2));
        // cursor pull
        const cx = (i + 0.5) * step;
        const d = (cx - pointer.current.x) / cssW;
        const pull = Math.exp(-(d * d) / 0.05) * hover * 0.45;

        const target = amp * Math.min(1, env * (0.35 + Math.max(v * 1.2, idle)) + pull);
        heights[i] += (target - heights[i]) * 0.35;

        const h = Math.max(1.5 * amp, heights[i] * cssH);
        if (amp > 0.01) {
          c2d.globalAlpha = Math.min(1, amp * 1.4);
          c2d.fillRect(cx - barW / 2, mid - h / 2, barW, h);
        }
      }
      // the flat "off" line fades as the bars appear
      if (amp < 0.99) {
        c2d.globalAlpha = 1 - amp;
        const lw = cssW * 0.78;
        c2d.fillRect((cssW - lw) / 2, mid - 0.75, lw, 1.5);
      }
      c2d.globalAlpha = 1;
      raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);

    return () => { cancelAnimationFrame(raf); ro.disconnect(); };
  }, []);

  const onMove = (e) => {
    const r = canvasRef.current.getBoundingClientRect();
    pointer.current.x = e.clientX - r.left;
  };

  return (
    <button
      type="button"
      className="sound"
      aria-pressed={on}
      aria-label={on ? "Sound on. Turn sound off" : "Sound off. Turn sound on"}
      onClick={toggle}
      onPointerEnter={() => { pointer.current.inside = true; setHoverTick((n) => n + 1); }}
      onPointerLeave={() => { pointer.current.inside = false; }}
      onPointerMove={onMove}
      {...props}
    >
      <ScrambleText className="sound__label" text={on ? "SOUND ON" : "SOUND OFF"} ghost="SOUND OFF" trigger={hoverTick} />
      <canvas ref={canvasRef} className="sound__wave" aria-hidden="true" />
    </button>
  );
}

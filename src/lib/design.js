import { useEffect, useSyncExternalStore } from "react";
import { isSoundOn, playGlitch } from "./audioEngine";
import { SITE } from "../content/site";

/* Which design is showing: "professional" or "creative".
   The choice is remembered in this browser. src/main.jsx does the actual swap. */
export const DESIGNS = ["professional", "creative"];
const KEY = "design";

export function startDesign() {
  let saved = null;
  try { saved = localStorage.getItem(KEY); } catch { /* storage blocked: use the default */ }
  return DESIGNS.includes(saved) ? saved : SITE.design.default;
}
export function rememberDesign(id) {
  try { localStorage.setItem(KEY, id); } catch { /* fine, it just isn't remembered */ }
}

/* The state behind every Professional / Creative switch (the corner one, and the one in the phone menu) */
const listeners = new Set();
const tell = () => listeners.forEach((fn) => fn());
const subscribe = (fn) => { listeners.add(fn); return () => listeners.delete(fn); };
let on = startDesign(), busy = false, swap = async () => false, fetchFirst = () => {};

export const registerDesigns = (change, preload) => { swap = change; fetchFirst = preload; };
export const useDesign = () => useSyncExternalStore(subscribe, () => on);
const other = () => DESIGNS[on === DESIGNS[0] ? 1 : 0];
export const preloadOther = () => fetchFirst(other());     // fetch the other design early, so the click is instant

export async function flipDesign() {
  if (busy) return false;
  busy = true;
  const back = on;
  on = other(); tell();
  if (isSoundOn()) playGlitch(on === "creative" ? "on" : "off");
  const ok = await swap(on);
  if (!ok) { on = back; tell(); }                          // couldn't load (offline): stay where we are
  busy = false;
  return ok;
}

/* The corner switch lives outside both designs, so it can stay perfectly still while they change.
   Each design's home page calls useDesignSwitch(ready) to say "show it here". */
let home = false;
const setHome = (v) => { home = v; tell(); };
export const isHome = () => home;
export const onHomeChange = subscribe;
export function useDesignSwitch(ready) {
  useEffect(() => {
    if (!ready) return;
    setHome(true);
    return () => setHome(false);
  }, [ready]);
}

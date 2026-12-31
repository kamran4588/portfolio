import { useSyncExternalStore } from "react";

/* The site's side of the loader. The loader itself lives in src/loader/ and is already
   counting before any of this code arrives (it is part of index.html). */
const L = typeof window === "undefined" ? null : window.__loader;

export const loader = {
  start: (design, how) => L?.start(design, how),
  rendered: () => L?.rendered(),
  fail: () => L?.fail(),
  cancel: () => L?.cancel(),
  use: (design) => L?.use(design),
  // swap() puts the new page in place. Resolves when it can be shown (or its loader is up, if the network needs longer)
  page: (swap) => (L ? L.page(swap) : Promise.resolve(swap())),
};

// is the page open (loader gone, pictures in)? Videos wait for this, so they never hold up what you see first
export const isPageOpen = () => (L ? L.isOpen() : true);
export const usePageOpen = () => useSyncExternalStore(L ? L.watch : () => () => {}, isPageOpen);

// calls fn once the loader has opened the page
export function onLoaded(fn) {
  if (L?.active()) return L.onDone(fn);
  const t = setTimeout(fn, 0);
  return () => clearTimeout(t);
}

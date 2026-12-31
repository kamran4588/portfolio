import { useCallback, useSyncExternalStore } from "react";

/* true while the media query matches, e.g. useMedia(PHONE) */
export const PHONE = "(max-width: 767px)";     // the width where both designs change to their phone layout
export default function useMedia(query) {
  const subscribe = useCallback((fn) => {
    const m = window.matchMedia(query);
    m.addEventListener("change", fn);
    return () => m.removeEventListener("change", fn);
  }, [query]);
  return useSyncExternalStore(subscribe, () => window.matchMedia(query).matches);
}

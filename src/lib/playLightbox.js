/* Tiny store for the playground pop-up.
   openLightbox({ item, el }) — el is the clicked card (it opens from / closes back into it)
   While it's open the carousels stop and their videos pause. */
let state = null;
const subs = new Set();
export const getLightbox = () => state;
export const isLightboxOpen = () => !!state;
export const openLightbox = (s) => { state = s; subs.forEach((f) => f(state)); };
export const closeLightbox = () => { state = null; subs.forEach((f) => f(state)); };
export const subscribeLightbox = (f) => { subs.add(f); return () => subs.delete(f); };

/* Tiny store for the playground pop-up.
   openLightbox({ item, el }) — el is the clicked card (it opens from / closes back into it)
   While it's open the carousels stop and their videos pause. */
let state = null;
const subs = new Set();
export const getLightbox = () => state;
export const isLightboxOpen = () => !!state;
export const openLightbox = (s) => {
  // pieces with a voice (item.videoSound): start the video RIGHT HERE, inside the click,
  // so every browser (Safari, in-app previews…) allows it to play with sound.
  // The pop-up then adopts this element instead of making its own.
  if (s && s.item && s.item.videoSound) {
    const v = document.createElement("video");
    v.src = s.item.videoSound;
    if (s.item.poster) v.poster = s.item.poster;
    v.loop = true;
    v.playsInline = true;
    v.setAttribute("playsinline", "");
    v.preload = "auto";
    v.draggable = false;
    v.muted = false;
    v.volume = 1;
    s = { ...s, soundVideo: v, soundPlay: v.play() };
    s.soundPlay.catch(() => {});
  }
  state = s;
  subs.forEach((f) => f(state));
};
export const closeLightbox = () => {
  const v = state && state.soundVideo;
  if (v) { v.pause(); v.removeAttribute("src"); v.load(); }   // stop the sound at once
  state = null;
  subs.forEach((f) => f(state));
};
export const subscribeLightbox = (f) => { subs.add(f); return () => subs.delete(f); };

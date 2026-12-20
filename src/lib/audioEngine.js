import { SITE } from "../content/site";

/* =========================================================
   AUDIO ENGINE (singleton)
   ON : play "on" sting → then fade the music in (loops)
   OFF: fade the music out → play "off" sting
   Everything runs through one analyser so the waveform
   can react to whatever is playing.
   ========================================================= */

let ctx = null;
let master = null;
let analyser = null;
const tracks = {};      // { on, music, off } → { el, gain }
let token = 0;          // cancels stale sequences on fast toggling
let warned = false;
let isOn = false;       // is SOUND ON?

function makeTrack(src, loop = false) {
  const el = new Audio();
  el.src = src;
  el.preload = "auto";
  el.loop = loop;
  el.crossOrigin = "anonymous";
  el.addEventListener("error", () => {
    if (!warned) {
      console.warn(`[sound] Could not load ${src}. Check the file is in /public/audio.`);
      warned = true;
    }
  });
  const node = ctx.createMediaElementSource(el);
  const gain = ctx.createGain();
  node.connect(gain).connect(master);
  return { el, gain };
}

function init() {
  if (ctx) return;
  const AC = window.AudioContext || window.webkitAudioContext;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = SITE.audio.volume ?? 0.8;
  analyser = ctx.createAnalyser();
  analyser.fftSize = 512;
  analyser.smoothingTimeConstant = 0.78;
  master.connect(analyser).connect(ctx.destination);

  tracks.on = makeTrack(SITE.audio.on);
  tracks.music = makeTrack(SITE.audio.music, true);
  tracks.off = makeTrack(SITE.audio.off);
  if (SITE.audio.glitchOn) tracks.glitchOn = makeTrack(SITE.audio.glitchOn);
  if (SITE.audio.glitchOff) tracks.glitchOff = makeTrack(SITE.audio.glitchOff);
}

function ramp(gain, to, seconds) {
  const now = ctx.currentTime;
  gain.gain.cancelScheduledValues(now);
  gain.gain.setValueAtTime(gain.gain.value, now);
  gain.gain.linearRampToValueAtTime(to, now + seconds);
}

function playFromStart(track) {
  track.el.currentTime = 0;
  track.gain.gain.cancelScheduledValues(ctx.currentTime);
  track.gain.gain.setValueAtTime(1, ctx.currentTime);
  return track.el.play().catch(() => {});
}

export async function soundOn() {
  init();
  isOn = true;
  const my = ++token;
  await ctx.resume();

  tracks.off.el.pause();
  playFromStart(tracks.on);

  // start the music as the sting finishes (small overlap feels smoother)
  const stingMs = (Number.isFinite(tracks.on.el.duration) ? tracks.on.el.duration : 1.5) * 1000;
  setTimeout(() => {
    if (my !== token) return;
    const m = tracks.music;
    m.gain.gain.setValueAtTime(0, ctx.currentTime);
    m.el.play().catch(() => {});
    ramp(m.gain, 1, 1.4);
  }, Math.max(0, stingMs - 200));
}

export function soundOff() {
  isOn = false;
  if (!ctx) return;
  const my = ++token;

  ramp(tracks.music.gain, 0, 0.8);
  ramp(tracks.on.gain, 0, 0.3);
  setTimeout(() => {
    if (my !== token) return;
    tracks.music.el.pause();   // resumes from here next time
    tracks.on.el.pause();
  }, 850);

  playFromStart(tracks.off);
}

/** Zero-gravity glitch sound ("on" = into the negative, "off" = back). Plays over the music. */
export async function playGlitch(direction) {
  if (SITE.audio.glitchNeedsSoundOn !== false && !isOn) return;
  init();
  await ctx.resume();
  const t = direction === "on" ? tracks.glitchOn : tracks.glitchOff;
  if (t) playFromStart(t);
}

/** Turn the site music down while something else plays sound (e.g. a video in the pop-up). */
export function duck(on) {
  if (!ctx || !master) return;
  const vol = SITE.audio.volume ?? 0.8;
  ramp(master, on ? vol * 0.12 : vol, 0.4);
}

/** Is SOUND ON right now? (the toggle reads this when a new page mounts it) */
export function isSoundOn() {
  return isOn;
}

/** Fills `arr` (Uint8Array(256)) with frequency data. Returns false if audio not started. */
export function getFrequencies(arr) {
  if (!analyser) return false;
  analyser.getByteFrequencyData(arr);
  return true;
}

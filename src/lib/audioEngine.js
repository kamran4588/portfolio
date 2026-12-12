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

/** Fills `arr` (Uint8Array(256)) with frequency data. Returns false if audio not started. */
export function getFrequencies(arr) {
  if (!analyser) return false;
  analyser.getByteFrequencyData(arr);
  return true;
}

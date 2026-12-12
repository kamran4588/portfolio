/* =========================================================
   SITE CONTENT — edit your text, links and file paths here
   ========================================================= */
export const SITE = {
  // header
  brandName: "Mohammad Kamran Siddiqui",
  logo: "/logo.svg",            // replace public/logo.svg with your logo (svg or png)

  // pixel speech bubble when hovering the logo / name
  brandTooltip: ["Save the full name for my mom.", "Just call me Kamran :)"],

  nav: [
    { id: "home",       label: "Home",       href: "#home" },
    { id: "works",      label: "Works",      href: "#works" },
    { id: "about",      label: "About",      href: "#about" },
    { id: "playground", label: "Playground", href: "#playground" },
  ],

  resumeUrl: "/resume.pdf",     // drop resume.pdf into /public — button shows "Coming soon" until then

  // hero
  heading: "Mohd Kamran Siddiqui",
  portrait: "/images/portrait.webp",
  portraitAlt: "Mohammad Kamran Siddiqui, arms crossed, wearing a pink cap and cream knit sweater",

  // bio — parts with `em: true` are shown darker (and float on their own in zero gravity)
  bio: [
    { text: "I’m a " },
    { text: "product designer", em: true },
    { text: " and " },
    { text: "serial overthinker", em: true },
    { text: " chopping messy data into bite-sized chunks until the research clicks and the experience feels like butter." },
  ],

  // sound — put your MP3s in /public/audio with these names
  audio: {
    on:    "/audio/sound-on.mp3",   // 1–2s sting when sound turns on
    music: "/audio/music.mp3",      // main track, loops
    off:   "/audio/sound-off.mp3",  // 1–2s sting when sound turns off
    volume: 0.8,
  },
};

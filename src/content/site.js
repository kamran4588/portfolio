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

  // hero — each string is one line of the big heading
  heroHeading: ["Designer who", "builds from insight"],

  // intro — parts with `em: true` are shown bold (and float on their own in zero gravity)
  intro: [
    { text: "I’m Kamran, a " },
    { text: "product designer", em: true },
    { text: " uncovering friction through actionable research and frictionless products, from raw field notes to validated prototypes that drive real adoption." },
  ],

  // portrait — not on the home page any more; kept for the About page
  portrait: "/images/portrait.webp",
  portraitAlt: "Mohammad Kamran Siddiqui, arms crossed, wearing a pink cap and cream knit sweater",

  // selected works — add a cover image path (e.g. "/images/works/project-1.webp") when ready
  worksTitle: "Selected Works",
  works: [
    { title: "Project Name", domain: "Domain", year: "YEAR", description: "Short description of the project goes here — the problem, your role and the outcome.", cover: null, href: "#" },
    { title: "Project Name", domain: "Domain", year: "YEAR", description: "Short description of the project goes here — the problem, your role and the outcome.", cover: null, href: "#" },
    { title: "Project Name", domain: "Domain", year: "YEAR", description: "Short description of the project goes here — the problem, your role and the outcome.", cover: null, href: "#" },
  ],

  // sound — put your MP3s in /public/audio with these names
  audio: {
    on:    "/audio/sound-on.mp3",   // 1–2s sting when sound turns on
    music: "/audio/music.mp3",      // main track, loops
    off:   "/audio/sound-off.mp3",  // 1–2s sting when sound turns off
    volume: 0.8,
  },
};

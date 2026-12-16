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
    { id: "playground", label: "Playground", href: "/playground" },   // its own page (not the preview section below)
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

  /* ---------- How my brain works (section under Selected Works) ---------- */
  brain: {
    title: ["HOW MY BRAIN", "WORKS"],
    // [text, bold?] parts of the paragraph
    intro: [
      ["Research is noisy, with interviews, data, patterns and edge cases everywhere. I break all of it into ", false],
      ["small, honest bits", true],
      [", then connect the ones that belong together until a clear, meaningful insight shows up.", false],
    ],
    stages: [
      { n: "01", name: "Collect",    text: "I gather everything: interviews, analytics, reviews, competitors and field notes." },
      { n: "02", name: "Break down", text: "I split the mess into small, honest findings, one pixel each." },
      { n: "03", name: "Connect",    text: "I link findings across sources until real patterns start to show." },
      { n: "04", name: "Insight",    text: "I turn the strongest pattern into a clear, actionable design direction." },
    ],
  },

  /* ---------- Playground preview (section under How my brain works) ---------- */
  playground: {
    title: "PLAYGROUND",
    intro: [
      ["Side projects, experiments and ideas I couldn't stop thinking about. ", false],
      ["No briefs, no deadlines", true],
      [", just curiosity with a cursor.", false],
    ],
    href: "/playground",          // where the round arrow button (and the cards) go
    cta: "Open the playground",   // screen-reader label of the arrow button
    // Pieces, in order. Files go in /public/images/playground/
    //   image: a picture or GIF · video: an .mp4 (muted, loops) + poster: its first frame
    //   aspect: width ÷ height of the card (all cards have the same height; leave out for a square)
    //   fit: "cover" fills the whole card · leave out to centre it inside the grey card
    items: [
      { title: "Portfolio hero loop", video: "/images/playground/portfolio-loop.mp4", poster: "/images/playground/portfolio-loop-poster.webp", aspect: 16 / 9, fit: "cover" },
      { title: "Voxel QR avatar", video: "/images/playground/voxel-qr.mp4", poster: "/images/playground/voxel-qr-poster.webp", fit: "cover" },
      { title: "Listening state for a voice input", video: "/images/playground/listening.mp4", poster: "/images/playground/listening-poster.webp", fit: "cover" },
      { title: "Patchlock Kit character sheet", image: "/images/playground/patchlock-kit.webp", aspect: 2576 / 1964, fit: "cover" },
      { title: "JUMP type loop", video: "/images/playground/jump-loop.mp4", poster: "/images/playground/jump-loop-poster.webp", fit: "cover" },
      { title: "Product designer rainbow button", video: "/images/playground/rainbow-button.mp4", poster: "/images/playground/rainbow-button-poster.webp", fit: "cover" },
      { title: "YALA media player", video: "/images/playground/yala-player.mp4", poster: "/images/playground/yala-player-poster.webp", fit: "cover" },
    ],
  },

  /* ---------- Footer (shown at the bottom of every page) ---------- */
  footer: {
    headline: "Bring the mess. I'll bring the design.",
    email: "kf401458@gmail.com",            // the arrow + EMAIL ME buttons open it
    emailLabel: "Email me",
    emailOpen: "gmail",                     // "gmail" = opens a new Gmail email to you (new tab) · "mailapp" = the visitor's mail app
    madeWith: { label: "Made with", text: "Figma to VS Code, with love and lots of pixels." },
    basedIn: {
      label: "Based in",
      place: "Uttar pradesh, IN ·",
      timeZone: null,                       // e.g. "Asia/Kolkata" to show your live local time after the place
      text: "Made with research, coffee and a lot of pixels",
    },
    socials: {
      label: "Find me",
      separator: ".",
      // one array per line (like the design: Linkedin . Behance / Instagram)
      lines: [
        [
          { label: "Linkedin", href: "https://www.linkedin.com/in/mohammad-kamran-siddiqui-043689421" },
          { label: "Behance", href: "https://www.behance.net/kamran5" },
        ],
        [{ label: "Instagram", href: "https://www.instagram.com/kamran_458_/" }],
      ],
    },
  },

  /* ---------- Footer game (the strip at the very bottom) ---------- */
  game: {
    type: "affinity",                       // Affinity sort (settings + words: src/components/BlockGame/games/affinity.js)
    picker: false,
    button: "play",
    buttonHover: null,                       // optional text that swaps in on hover, e.g. "Got a minute?"
    paused: { title: "Taking a research break.", resume: "Resume" },
    again: "Try again",
    top: "Back to top ↑",
  },

  // sound — put your MP3s in /public/audio with these names
  audio: {
    on:    "/audio/sound-on.mp3",   // 1–2s sting when sound turns on
    music: "/audio/music.mp3",      // main track, loops
    off:   "/audio/sound-off.mp3",  // 1–2s sting when sound turns off
    glitchOn:  "/audio/glitch-on.mp3",   // zero gravity ON  (switching into the negative)
    glitchOff: "/audio/glitch-off.mp3",  // zero gravity OFF (switching back)
    glitchNeedsSoundOn: false,           // false: plays even while SOUND OFF · true: only while SOUND ON
    volume: 0.8,
  },
};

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

  /* ---------- Playground PAGE (/playground) — one rotating row per section ---------- */
  // items work exactly like playground.items above (image / video + poster / aspect / fit).
  // Add as many sections as you like; each one gets its own curved carousel.
  playgroundPage: {
    sections: [
      {
        id: "skins",
        title: "9X SUPERCELL MAKE FINALIST",
        intro: "Skins and characters that made it to the final round, nine times over.",
        items: [
          { title: "Patchlock Kit character sheet", image: "/images/playground/patchlock-kit.webp", aspect: 2576 / 1964, fit: "cover" },
          { title: "Sunflower guardian character sheet", image: "/images/playground/skin-sunflower.webp", aspect: 1800 / 1372, fit: "cover" },
          { title: "Phantom Corsair Grom character sheet", image: "/images/playground/skin-phantom-corsair-grom.webp", aspect: 1800 / 1314, fit: "cover" },
          { title: "Feathered mask character sheet", image: "/images/playground/skin-feathered-mask.webp", aspect: 1800 / 1372, fit: "cover" },
          { title: "Felina Janet character sheet", image: "/images/playground/skin-felina-janet.webp", aspect: 1800 / 1372, fit: "cover" },
          { title: "Brainstorm Havoc Sam character sheet", image: "/images/playground/skin-brainstorm-havoc-sam.webp", aspect: 1800 / 1314, fit: "cover" },
          { title: "Clockwork gentleman character sheet", image: "/images/playground/skin-clockwork-gentleman.webp", aspect: 1800 / 1312, fit: "cover" },
          { title: "Sweet Strike Buster character sheet", image: "/images/playground/skin-sweet-strike-buster.webp", aspect: 1800 / 1372, fit: "cover" },
          { title: "Psyche Doc Chuck character sheet", image: "/images/playground/skin-psyche-doc-chuck.webp", aspect: 1800 / 1372, fit: "cover" },
        ],
      },
      {
        id: "ui-interaction",
        title: "UI & INTERACTION",
        intro: "Screens, components and the small moments that make them feel alive.",
        items: [
          { title: "DVF skills card", video: "/images/playground/dvf-prism-card.mp4", poster: "/images/playground/dvf-prism-card-poster.webp", fit: "cover" },
          { title: "Voice setup screen", image: "/images/playground/voice-setup.webp", fit: "cover" },
          { title: "Pixel keycap logo", video: "/images/playground/pixel-keycap.mp4", poster: "/images/playground/pixel-keycap-poster.webp", fit: "cover" },
          { title: "Portfolio hero loop", video: "/images/playground/portfolio-loop.mp4", poster: "/images/playground/portfolio-loop-poster.webp", aspect: 16 / 9, fit: "cover" },
          { title: "Listening state for a voice input", video: "/images/playground/listening.mp4", poster: "/images/playground/listening-poster.webp", fit: "cover" },
          { title: "Reminder time picker", image: "/images/playground/reminder.webp", fit: "cover" },
          { title: "Water-drop button", video: "/images/playground/water-drop-button.mp4", poster: "/images/playground/water-drop-button-poster.webp", fit: "cover" },
          { title: "Phone app flow", video: "/images/playground/shani-phone.mp4", poster: "/images/playground/shani-phone-poster.webp", fit: "cover" },
          { title: "YALA media player", video: "/images/playground/yala-player.mp4", poster: "/images/playground/yala-player-poster.webp", fit: "cover" },
        ],
      },
      {
        id: "motion",
        title: "MOTION GRAPHICS",
        intro: "Loops, type and transitions that refuse to sit still.",
        items: [
          { title: "Carbon Chase ribbon loop", video: "/images/playground/carbon-chase-ribbons.mp4", poster: "/images/playground/carbon-chase-ribbons-poster.webp", fit: "cover" },
          { title: "JUMP type loop", video: "/images/playground/jump-loop.mp4", poster: "/images/playground/jump-loop-poster.webp", fit: "cover" },
          { title: "Logo animation", video: "/images/playground/logo-animation.mp4", poster: "/images/playground/logo-animation-poster.webp", aspect: 16 / 9, fit: "cover" },
          { title: "ILLUSION type loop", video: "/images/playground/illusion-loop.mp4", poster: "/images/playground/illusion-loop-poster.webp", fit: "cover" },
          { title: "Voxel QR avatar", video: "/images/playground/voxel-qr.mp4", poster: "/images/playground/voxel-qr-poster.webp", fit: "cover" },
        ],
      },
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

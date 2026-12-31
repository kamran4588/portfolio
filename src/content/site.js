/* =========================================================
   SITE CONTENT — edit your text, links and file paths here
   ========================================================= */
export const SITE = {
  // header
  brandName: "Mohd Kamran S.",
  logo: "/logo.svg",            // replace public/logo.svg with your logo (svg or png)

  // pixel speech bubble when hovering the logo / name
  brandTooltip: ["Save the full name for my mom.", "Just call me Kamran :)"],

  nav: [
    { id: "home",       label: "Home",       href: "#home" },
    { id: "works",      label: "Works",      href: "#works" },
    { id: "about",      label: "About",      href: "/about" },   // its own page
    { id: "playground", label: "Playground", href: "/playground" },   // its own page (not the preview section below)
    { id: "github",     label: "GitHub",     href: "https://github.com/kamran4588", only: "creative" },   // creative design only (professional has the logo in the hero) · opens in a new tab
  ],

  // phones: the menu beside Resume (pages, GitHub, sound, design switch). This is the label of its last row
  menu: { design: "Design" },

  resumeUrl: "/resume.pdf",     // drop resume.pdf into /public — button shows "Coming soon" until then

  // hero — each string is one line of the big heading
  heroHeading: ["Designer who", "builds from insight"],

  // intro — parts with `em: true` are shown bold (and float on their own in zero gravity)
  intro: [
    { text: "I’m Kamran, a " },
    { text: "product designer", em: true },
    { text: " turning raw research and complex ideas into products with intuitive experiences." },
  ],

  // the line with the green light in the hero. Not looking any more? Set show to false and it disappears
  status: { show: true, text: "Open to internships" },

  // the logos beside it (professional design): "linkedin", "instagram", "github". Their addresses are in footer.socials and nav
  heroSocials: ["linkedin", "instagram", "github"],

  // the switch in the corner of the home page (phones: in the menu): this site has two complete designs.
  //   professional → src/ (App.jsx, components, pages…) · creative → src/creative/
  // Everything in this file (text, links, images) feeds both of them.
  design: {
    default: "professional",               // what a first-time visitor sees: "professional" or "creative"
    labels: { professional: "Professional", creative: "Creative" },
  },

  // extra cursor effects for the professional design (the creative one always has them)
  effects: {
    heatTrail: false,      // heat-map trail behind the cursor
    ghost: false,          // the little ghost that shows up when the cursor rests
  },

  // small square photo in the left column of the hero
  heroBadge: {
    photo: "/images/portrait-square.webp",
    alt: "Mohammad Kamran Siddiqui in a pink cap and cream knit sweater",
    caption: "",                          // a small line under the photo on computers, e.g. "Based in India" (empty = none; the footer says where)
  },

  // portrait — not on the home page any more; kept for the About page
  portrait: "/images/portrait.webp",
  portraitAlt: "Mohammad Kamran Siddiqui, arms crossed, wearing a pink cap and cream knit sweater",

  // selected works — add a cover image path (e.g. "/images/works/project-1.webp") when ready
  worksTitle: "Selected Works",
  works: [
    { title: "Darpan", domain: "Social Impact", year: "2026", description: "Darpan helps citizens and women’s rights NGOs see the full safety picture by turning fragmented reports, filing drops, and legal gaps into a trusted dual-mode workbench.", cover: "/images/works/work-1-poster.webp", video: "/images/works/work-1.mp4", coverAspect: 16 / 9, href: "#" },   // video: paused, plays while hovered · coverAspect 16:9 = the whole video fits, nothing cut
    { title: "Project Name", domain: "Domain", year: "YEAR", description: "Short description of the project goes here — the problem, your role and the outcome.", cover: null, href: "#" },
    { title: "Project Name", domain: "Domain", year: "YEAR", description: "Short description of the project goes here — the problem, your role and the outcome.", cover: null, href: "#" },
  ],

  /* ---------- How my brain works (section under Selected Works) ---------- */
  brain: {
    title: ["How my brain", "works"],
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
    title: "Playground",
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
      { title: "Component orbit", video: "/images/playground/component-orbit.mp4", poster: "/images/playground/component-orbit-poster.webp", interactive: "/interactive/component-orbit.html", aspect: 16 / 9, fit: "cover" },
      { title: "Listening state for a voice input", video: "/images/playground/listening.mp4", poster: "/images/playground/listening-poster.webp", fit: "cover" },
      { title: "Voxel QR avatar", video: "/images/playground/voxel-qr.mp4", poster: "/images/playground/voxel-qr-poster.webp", fit: "cover" },
      { title: "Keycap globe", video: "/images/playground/keycap-globe.mp4", poster: "/images/playground/keycap-globe-poster.webp", interactive: "/interactive/keycap-globe.html", aspect: 16 / 9, fit: "cover" },
      { title: "Upcoming payments card", image: "/images/playground/comp-upcoming-payments-card.webp", fit: "cover" },
      { title: "JUMP type loop", video: "/images/playground/jump-loop.mp4", poster: "/images/playground/jump-loop-poster.webp", fit: "cover" },
      { title: "YALA media player", video: "/images/playground/yala-player.mp4", videoSound: "/images/playground/yala-player-sound.mp4", poster: "/images/playground/yala-player-poster.webp", fit: "cover" },
    ],
  },

  /* ---------- Playground PAGE (/playground) — one rotating row per section ---------- */
  // items work exactly like playground.items above (image / video + poster / aspect / fit).
  // Add as many sections as you like; each one gets its own curved carousel.
  // ---- ABOUT PAGE (/about) ----
  aboutPage: {
    // the spinning me on the left (transparent videos) — the toggle under it switches between them.
    // `sprites`: the same spin as frame sheets — used for drag-to-turn, and as the player in browsers that
    //   can't play the video. `fallback`: animated image shown while those sheets load in such browsers
    spins: [
      { id: "real", label: "Realistic", video: "/images/about/me-spin-real-v2.webm", sprites: "/images/about/frames/real-{n}.webp", fallback: "/images/about/me-spin-real.webp", poster: "/images/about/me-spin-real-poster.webp" },
      { id: "voxel", label: "Voxel", video: "/images/about/me-spin-voxel-v2.webm", sprites: "/images/about/frames/voxel-{n}.webp", fallback: "/images/about/me-spin-voxel.webp", poster: "/images/about/me-spin-voxel-poster.webp" },
    ],
    storyTitle: "Story so far...",
    story: [
      "I’m Mohammad Kamran Siddiqui, a product designer who loves untangling messy problems until they finally feel simple. I spend most of my time digging into how people actually use things, mapping out flows and sweating the tiny details until the whole experience just clicks.",
      "This whole thing started back in 6th grade when I was just making thumbnails for fun. Somewhere along the way, noticing everyday socio-economic friction and real-world gaps like women’s safety that made me want to actually fix things, not just make them look nice. That curiosity pulled me through college briefs, late-night hackathons and side projects like Aiiir, my take on rethinking urban air quality.",
      "I’m also terrible at staying in one lane. One day I’m messing around in Blender and Spline, the next I’m drawing character sheets or trying 2D animation. Lately, I’ve been pairing Design with Vibe coding to push new tech and build games, web pages and live apps that sneak a little micro-productivity into your day.",
      "And when I finally step away from design? Probably trading combos in Mortal Kombat 1 :)",
    ],
    winsTitle: "Milestones & Wins",
    wins: [
      { name: "Google Ideate 3.0 (SVIET)", award: "Best Presentation Award & Top 20", year: "2026" },
      { name: "UX Imperium (NSUT Delhi)", award: "Special Mentioned & Top 5", year: "2026" },
      { name: "AI Fest (CU)", award: "Top 10", year: "2026" },
      { name: "Smart India Hackathon (SIH)", award: "Grand Finale Finalist", year: "2025" },
      { name: "Skin Design (Supercell Make)", award: "9x Finalist", year: "-" },
    ],
  },

  playgroundPage: {
    // heading + line + tabs at the top of the page. Each tab has its own heading and line;
    // `sections` = which rows below it shows ("all" = every row). A tab with no rows shows `empty`.
    tabs: [
      {
        id: "all", label: "All", title: "Playground",
        intro: "Side projects, experiments and ideas I couldn't stop thinking about. No briefs, no deadlines, just curiosity with a cursor.",
        sections: ["skins", "ui-interaction", "motion", "posters"],
      },
      {
        id: "ui", label: "UI", title: "UI work",
        intro: "Screens, systems and the small details that make an interface feel right. Pixel-pushed until it clicks.",
        sections: ["interactions", "ui-visual", "ui-components", "ui-micro"],   // the UI work split three ways
      },
      {
        id: "live", label: "Live app", title: "Live apps",
        intro: "Things you can actually open, tap and break. Designed by me, running on the real internet.",
        sections: [],
        empty: "Cooking. Check back soon.",
      },
      {
        id: "coded", label: "Coded UI", title: "60 days of UI",
        href: "https://mohdkamransiddiqui.vercel.app",   // opens the coded-UI site in a new tab (no panel here)
        intro: "One component a day for 60 days, designed and coded from scratch. Some shipped clean, some shipped weird, all shipped.",
        sections: [],
        empty: "The challenge page is on its way. Check back soon.",
      },
    ],
    sections: [
      {
        id: "skins",
        title: "9x Supercell Make finalist",
        intro: "Skins and characters that made it to the final round, nine times over.",
        // Supercell icon on the right — put your logo file at public/images/playground/supercell-logo.png
        badge: { src: "/images/playground/supercell-logo.png", alt: "Supercell" },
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
        title: "UI & interaction",
        intro: "Screens, components and the small moments that make them feel alive.",
        items: [
          // mixed on purpose: the screens sit between the other pieces, not in one block
          { title: "DVF skills card", video: "/images/playground/dvf-prism-card.mp4", poster: "/images/playground/dvf-prism-card-poster.webp", fit: "cover" },
          { title: "Pixel keycap logo", video: "/images/playground/pixel-keycap.mp4", poster: "/images/playground/pixel-keycap-poster.webp", fit: "cover" },
          { title: "Reminder time picker", image: "/images/playground/screen-reminder.webp", fit: "cover" },
          { title: "Portfolio hero loop", video: "/images/playground/portfolio-loop.mp4", poster: "/images/playground/portfolio-loop-poster.webp", aspect: 16 / 9, fit: "cover" },
          { title: "Listening state for a voice input", video: "/images/playground/listening.mp4", poster: "/images/playground/listening-poster.webp", fit: "cover" },
          { title: "Event horizon hero", video: "/images/playground/event-horizon.mp4", poster: "/images/playground/event-horizon-poster.webp", interactive: "/interactive/event-horizon/index.html", liveViewport: 1600, aspect: 16 / 9, fit: "cover" },
          { title: "Voice setup", image: "/images/playground/screen-voice-setup.webp", fit: "cover" },
          { title: "Water-drop button", video: "/images/playground/water-drop-button.mp4", poster: "/images/playground/water-drop-button-poster.webp", fit: "cover" },
          { title: "AI image workflow dashboard", image: "/images/playground/screen-ai-workflow-dashboard.webp", aspect: 1.29, tileFit: "contain", tileBg: "#FFFFFF", fit: "cover" },   // in its desktop mockup, on white
          { title: "Phone app flow", video: "/images/playground/shani-phone.mp4", poster: "/images/playground/shani-phone-poster.webp", fit: "cover" },
          { title: "YALA media player", video: "/images/playground/yala-player.mp4", videoSound: "/images/playground/yala-player-sound.mp4", poster: "/images/playground/yala-player-poster.webp", fit: "cover" },
        ],
      },
      // ---- UI tab only: the UI work split into three rows (pieces can sit in more than one) ----
      {
        id: "ui-visual",
        title: "UI screens",
        intro: "Full screens, styled down to the last pixel.",
        items: [
          { title: "Reminder time picker", image: "/images/playground/screen-reminder.webp", fit: "cover" },
          { title: "Voice setup", image: "/images/playground/screen-voice-setup.webp", fit: "cover" },
          { title: "AI image workflow dashboard", image: "/images/playground/screen-ai-workflow-dashboard.webp", aspect: 1.29, tileFit: "contain", tileBg: "#FFFFFF", fit: "cover", pin: 7 },   // in its desktop mockup, on white, with room round it
        ],
      },
      {
        id: "ui-components",
        title: "UI components",
        intro: "Little building blocks, made to fit anywhere.",
        items: [
          { title: "BTTC weekly balance card", image: "/images/playground/comp-bttc-weekly-card.webp", fit: "cover" },
          { title: "Wallet account stack", image: "/images/playground/comp-wallet-account-stack.webp", fit: "cover" },
          { title: "Voice picker card", image: "/images/playground/comp-voice-picker-card.webp", fit: "cover", pin: 3 },
          { title: "Bluetooth scanning card", image: "/images/playground/comp-bluetooth-scanning.webp", fit: "cover" },
          { title: "Upcoming payments card", image: "/images/playground/comp-upcoming-payments-card.webp", fit: "cover" },
        ],
      },
      {
        id: "interactions",
        title: "Interactions",
        intro: "Real, working pieces. Open one and play with it.",
        // cover = video; `interactive` = the live, working version that opens in the pop-up
        items: [
          { title: "Milestones & wins", video: "/images/playground/milestones-wins.mp4", poster: "/images/playground/milestones-wins-poster.webp", interactive: "/interactive/milestones-wins/index.html?theme=light", liveViewport: 1600, aspect: 1.96, tileFit: "contain", tileBg: "#FBFBFA", fit: "cover", pin: 6 },   // hover a row → its certificate follows the cursor
          { title: "Inbox rewind clock", video: "/images/playground/inbox-rewind.mp4", poster: "/images/playground/inbox-rewind-poster.webp", interactive: "/interactive/inbox-rewind/index.html", liveAspect: 4 / 5, aspect: 5 / 4, fit: "cover", pin: 1 },   // pin: 1, 2, 3… → fixed spots at the start of the UI grid
          { title: "Component orbit", video: "/images/playground/component-orbit.mp4", poster: "/images/playground/component-orbit-poster.webp", interactive: "/interactive/component-orbit.html", aspect: 16 / 9, fit: "cover", pin: 2 },
          { title: "YALA pixel player", video: "/images/playground/yala-player.mp4", poster: "/images/playground/yala-player-poster.webp", interactive: "/interactive/yala-pixel-player.html", fit: "cover" },
          { title: "Keycap globe", video: "/images/playground/keycap-globe.mp4", poster: "/images/playground/keycap-globe-poster.webp", interactive: "/interactive/keycap-globe.html", aspect: 16 / 9, fit: "cover" },
          { title: "Event horizon hero", video: "/images/playground/event-horizon.mp4", poster: "/images/playground/event-horizon-poster.webp", interactive: "/interactive/event-horizon/index.html", liveViewport: 1600, aspect: 16 / 9, fit: "cover", pin: 5 },   // hold the black hole: the page tears apart, hold again to rewind
          { title: "Listening state for a voice input", video: "/images/playground/listening.mp4", poster: "/images/playground/listening-poster.webp", interactive: "/interactive/voice-listening.html", fit: "cover" },
        ],
      },
      {
        id: "ui-micro",
        title: "Micro-animations",
        intro: "Tiny moves that make a screen feel alive.",
        items: [
          { title: "Water-drop button", video: "/images/playground/water-drop-button.mp4", poster: "/images/playground/water-drop-button-poster.webp", fit: "cover" },
          { title: "Pixel keycap logo", video: "/images/playground/pixel-keycap.mp4", poster: "/images/playground/pixel-keycap-poster.webp", fit: "cover" },
          { title: "DVF skills card", video: "/images/playground/dvf-prism-card.mp4", poster: "/images/playground/dvf-prism-card-poster.webp", fit: "cover", pin: 4 },
          { title: "Portfolio hero loop", video: "/images/playground/portfolio-loop.mp4", poster: "/images/playground/portfolio-loop-poster.webp", aspect: 16 / 9, fit: "cover" },
          { title: "Plan a 3-day UI challenge", video: "/images/playground/ui-challenge-loop.mp4", poster: "/images/playground/ui-challenge-loop-poster.webp", aspect: 16 / 9, fit: "cover" },
        ],
      },
      {
        id: "motion",
        title: "Motion graphics",
        intro: "Loops, type and transitions that refuse to sit still.",
        items: [
          { title: "Carbon Chase ribbon loop", video: "/images/playground/carbon-chase-ribbons.mp4", poster: "/images/playground/carbon-chase-ribbons-poster.webp", fit: "cover" },
          { title: "JUMP type loop", video: "/images/playground/jump-loop.mp4", poster: "/images/playground/jump-loop-poster.webp", fit: "cover" },
          { title: "Logo animation", video: "/images/playground/logo-animation.mp4", poster: "/images/playground/logo-animation-poster.webp", aspect: 16 / 9, fit: "cover" },
          { title: "ILLUSION type loop", video: "/images/playground/illusion-loop.mp4", poster: "/images/playground/illusion-loop-poster.webp", fit: "cover" },
          { title: "Voxel QR avatar", video: "/images/playground/voxel-qr.mp4", poster: "/images/playground/voxel-qr-poster.webp", fit: "cover" },
        ],
      },
      {
        id: "posters",
        title: "Poster design",
        intro: "Loud type, strange characters and big feelings, each squeezed into a single frame.",
        // square posters fill the card; the others sit whole inside it with a margin (fit: "frame")
        items: [
          { title: "The Last Lightkeeper", image: "/images/playground/poster-last-lightkeeper.webp", fit: "frame" },
          { title: "The Catcher", image: "/images/playground/poster-the-catcher.webp", fit: "cover" },
          { title: "Journey", image: "/images/playground/poster-journey.webp", fit: "frame" },
          { title: "Fear of Death", image: "/images/playground/poster-fear-of-death.webp", fit: "frame" },
          { title: "Kamran-458, The Saviour of This World", image: "/images/playground/poster-saviour-of-this-world.webp", fit: "cover" },
          { title: "The Path of Least Resistance", image: "/images/playground/poster-least-resistance.webp", fit: "frame" },
          { title: "The Path of Least Resistance II", image: "/images/playground/poster-least-resistance-2.webp", fit: "frame" },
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
      place: "Uttar Pradesh, IN ·",
      timeZone: "Asia/Kolkata",             // live local time after the place (professional design) · null = no time
      text: "Made with research, coffee and a lot of pixels",   // creative design only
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

# Portfolio Design Notes

## Fonts
- **Geist** for everything (self-hosted variable font, weights 100–900, + italic)
  - Files: `public/fonts/Geist-Variable.woff2`, `Geist-Italic-Variable.woff2`
  - `@font-face` in `src/styles/fonts.css`, preloaded in `index.html`
- **Display / big numbers:** Geist 500–600, tight letter-spacing (-0.02em to -0.06em)
- **Body:** Geist 400
- **Small labels / tags / numbers:** Geist 500 with tabular figures (`font-variant-numeric: tabular-nums`)
- Tokens: `--font-display`, `--font-body`, `--font-label`, `--fw-regular`, `--fw-medium`, `--fw-semibold`

## Colors
- **Background:** `#FFFFFC` (warm off-white) — `--bg`
- **Ink:** `#111111` — `--ink`
- **Heat palette (cold → hot)** — the only accent colours used across the site:
  - `--heat-0` `#1C2541` navy (coldest) — white text on top
  - `--heat-1` `#3B5BD9` blue — white text
  - `--heat-2` `#F5C518` yellow — navy text
  - `--heat-3` `#E0492A` red-orange — white text
  - `--heat-4` `#D8FF00` lime (hottest, use sparingly) — navy text
- Colours behave like a heat map: neighbouring elements share colour, colour shifts in waves.
- All tokens live in `src/styles/tokens.css`. Never hard-code hex values in components.

## Layout
- Invisible column grid: 12 cols desktop (≥1024px), 8 tablet (≥640px), 5 mobile
- Row height = column width × 0.25 (clamped 18–30px)
- Background: fine square grid on every screen — `--grid-cell` 11px, `--grid-line` rgba(0,0,0,.022), 1px
- Lots of white space; elements snap to grid cells
- Components in `src/components/<Name>/<Name>.jsx` + `<Name>.css`

## Animations
- **Loader** (`src/components/Loader`): runs on every visit/reload, ~4s
  - Counts 0 → 100 in chunks of 1–4, irregular rhythm
  - Small chips = most numbers, medium = multiples of 5, large = multiples of 10, giant 100 bottom-right
  - Chips wipe in from a 3px sliver (`clip-path`), coloured by a drifting heat field
  - Waits at 92 until `window.load`
  - Exit: chips wipe out in a left → right wave, then fade, then `onComplete()`
- **Signature motion:** clip-path wipes, `--ease-snap` cubic-bezier(.7,0,.2,1)
- **Entrances after loader:** fade + 12px rise, `--ease-out`, 0.7s
- Always support `prefers-reduced-motion`

## Home screen (`src/pages/Home`)
- **Header** (`components/Header`): logo + name (left), nav (centre), Resume + Sound (right)
  - Whole header is a curved glass lens: content passing under it is pulled up and bent (SVG displacement via `backdrop-filter`)
  - Name hides under 1100px; under 768px the nav moves to a second header row (same plain style + dotted underline as desktop)
- **Nav** (`components/Nav`): plain uppercase text like the prototype — selected = ink, others = dull grey (`--ink-muted`)
  - Dotted underline under the selected link; on click it stretches: leading edge goes first, trailing edge follows (.38s, `--ease-snap`, .14s lag)
  - Clicking smooth-scrolls to the matching section id (`#works`, `#about`, `#playground`) once those sections exist
- **Resume** (`components/ResumeButton`): built on `PixelButton`
  - Opens `/resume.pdf` in a new tab; shows "COMING SOON" until the PDF exists
- **Sound** (`components/SoundToggle` + `lib/audioEngine.js`):
  - ON → `sound-on.mp3` sting, then `music.mp3` fades in and loops
  - OFF → music fades out (resumes from the same spot next time), `sound-off.mp3` plays
  - Line becomes a bar waveform driven by the music (Web Audio analyser), bars lean toward the cursor
  - Label scrambles on toggle + hover
- **Hero (v2, no photo)**: centred heading `SITE.heroHeading` (Geist 600, clamp(40px, 5.55vw, 96px), one line per array item, words wipe in, bold-wave hover) + centred intro `SITE.intro` (bold phrase = `em: true`); zero-gravity toggle right-aligned at the end of the hero (centred on phones)
- **Selected Works** (`#works`): title + 3-column grid of `WorkCard` (2 cols ≤1024px, 1 col on phones); cover 6:5 grey placeholder until `cover` is set; name + "Domain, YEAR" + description; fades up when scrolled into view; cards float lightly in zero gravity
- **Nav scroll spy**: a section becomes active when its top reaches the upper third of the screen
- **Portrait**: removed from home (kept as `PixelPortrait` + `SITE.portrait` for the About page)
- **Zero gravity** (`components/GravityToggle` + `hooks/useZeroGravity.js`):
  - Anything with `data-float="<strength>"` drifts on its own slow path (translate + rotate)
  - Camera layer (`.hero__stage`) gets a slow dolly/pan/roll — cinematic
  - Eases in/out over ~2s; the toggle itself stays still so it's easy to switch off
  - Tweak in `CONFIG` at the top of `useZeroGravity.js`
- **Entrance after loader**: header items drop in (staggered), portrait rises, name wipes in word by word, bio + toggle fade
- **All text/links/file paths**: `src/content/site.js`

## Buttons — `PixelButton` (`src/components/PixelButton`)
- Use for EVERY button/link-button: `<PixelButton href="...">Label</PixelButton>` (link) or `<PixelButton onClick={fn}>Label</PixelButton>` (button)
- Hover / keyboard focus: dense heat-pixel burst, bg steps black → navy → blue (hard steps, no fades),
  then pixels twinkle at 14fps, edges chip, strays spill just outside; on leave it steps back to black
- Variants: `variant="dark"` (default) / `variant="light"`; per-button CSS vars `--px-cell`, `--px-notch`, `--px-bg`, `--px-bg-mid`, `--px-bg-hover`, `--px-fg`
- Timing/density: `CONFIG` at the top of `PixelButton.jsx`

## Cursor effects
- **Heat trail** (`components/HeatTrail`): pixel heat-map cursor on half-squares of the background grid
  - Drawn BEHIND the page (canvas z 0, `main` z 1) with `mix-blend-mode: multiply`: shows on the background and through text, passes under project cards and the zero-gravity toggle
  - Phones: the canvas is sized once to the tallest screen height and only rebuilt on rotation — the address bar sliding in/out while scrolling no longer wipes or jumps the trail
  - Cursor still → small round blob with rings (lime core → yellow → red → blue → navy mesh) with a very subtle glitch: slight ring shimmer, an occasional single stray pixel. Moving = clean trail, no glitch
  - Moving → short tail that fades in ~0.3s; slightly bigger blob when fast
  - Stops exactly at the bottom edge of the header (`data-no-heat`, margin 0)
  - **Click / tap ripple**: a grainy heat ring expands from the click (2.2s), starting warm (red/yellow core) and cooling to blue → navy dust as it spreads; behind content, never in the header; up to 6 at once. Tweak `HEAT.ripple` (life, reach, bandStart/End, grain, heat)
  - Shares its heat field (`heatField`, `heatColor`, `heatJitter`, `onHeatFrame`)
  - Tweak `HEAT` (restRadius, maxRadius, decay, glitch.*)
- **Ripple-void portrait** (`components/PixelPortrait`):
  - Reacts ONLY while the cursor moves (a still cursor leaves the photo clean); movement "energy" opens a void around the cursor, pushing pixels outward; the heat cursor shows through
  - Moving drags pixels along the path: slow = a little, fast = a lot (speed^1.25), stretching past the outline in 5px blocks
  - Stretched blocks get a glitchy heat tint: colours flicker at 14fps, some blocks blink out, stray heat pixels pop along the edges
  - Everything snaps back
  - Tweak `CONFIG` (radius, push, energyGain, energyFade, dragAmount, dragPower, tint, tintFrom, glitch.*)
- **Title weight hover**: 400 (far) → 900 (under cursor), rests at 600
- Phones: heat trail, thermal photo and name weight all follow the thumb (touch events, passive — scrolling still works); fade when the thumb lifts
- All cursor effects are off for reduced motion

## Brand tooltip (`components/BrandTooltip`)
- Hover (or keyboard focus) on the logo / name → dark pixel speech bubble below the logo
  - Stepped pixel corners + stepped tail pointing up at the logo
  - Two lines from `SITE.brandTooltip` in `src/content/site.js` (small grey + larger white)
  - Opens with a fade + ONE short burst (0.3s) of big 12px heat-coloured glitch blocks; closes with a plain fade
  - Stays open while the cursor moves between the name and the bubble (bubble is inside the link; 220ms grace + invisible bridge)
  - Hover area around the logo + name is enlarged by ~14–18px (`.header__brand::after`)
  - Tweak `CONFIG` in `BrandTooltip.jsx` (block, glitchMs, density); position in `BrandTooltip.css`

## Phones (≤767px)
- Header: one row — logo | Resume + Sound
- Nav: floating glass pill at the bottom (`.header__nav-slot` becomes the pill). The visible nav text (`.nav-blend`, difference blend → colours invert against what shows through the glass) is anchored by the SAME CSS as the pill (fixed, left 50%, bottom 18px + safe area, same padding/transition) — no JS positioning on phones, so the two move together when the address bar slides. Chromium: soft frost (56% tint, 5px blur) + gentle rim bend (`makePillMap` bezel .5 / strength .6 / magnify .05, scales 18/20/22); Safari/Firefox frost (55% + 8px); glare + soft shadow; slides up after the loader
- Hero starts 185px from the top; zero-gravity toggle centred; works grid 1 column with room above the pill
- Tap logo/name → toggles the speech bubble; tap elsewhere or wait 4s → closes
- No blue tap flash; double-tap ripples; scrolling never ripples

## Header glass + nav readability (v2)
- Header lens (v5): clear curved glass — content stays visible; strongest at the very top edge (pulled UP into streaks + spread OUTWARD, scale 112/120/128, falloff t⁴), slight RGB fringe, soft smear (1.3 × 3.2), light frost band behind the nav (58%) so passing text turns soft grey and the nav stays readable. Safari/Firefox: 6px blur
- Desktop: the visible nav lives in its own fixed layer (`.nav-blend`, z 101) with `mix-blend-mode: difference`, positioned exactly over an invisible copy in the header (`.header__nav-slot`) → always readable: dark on the page, light over dark text, inverted over heat colours
- Ripples: mouse click ripples; on touch screens only a double-tap ripples (scrolling never does); canvas sized in exact px so ripples stay round on phones
- `touch-action: manipulation` (no double-tap zoom) and `overflow-x: clip` (no sideways scroll)
- Nav weight: medium (500) everywhere, matching the layout reference (`Nav.css`)
- Hero type from Figma (frame width 1892): title Geist SemiBold 99.37 / 121% / 0 → `clamp(40px, 5.252vw, 112px) / 1.21`; subtitle 27.42 / 135% → `clamp(15px, 1.449vw, 31px) / 1.35`. Formula for any Figma size: size ÷ 1892 × 100 = vw

## Hero heat field (`components/HeroField`)
- Ambient pixel heat map around the hero (reference: drifting chunky blocks with negative space around the text), drawn in YOUR heat palette on the 11px background grid
- Blobs drift/morph at 12fps (pixel-art rhythm); chunky 3×3-cell blocks with ragged per-cell edges; red only as scattered specks (like the "ENGINEERED" reference); the coolest band is a small navy "mesh" square
- Negative space: heading + intro (34px clear + 110px fade, uneven edge), toggle + header items (12px + 40px). Phones use a tighter zone so the blobs still show
- Cursor / thumb near a blob: it heats up (blue → yellow → lime) and swells toward you; the heat trail merges into blobs it touches; cools back slowly
- Fades out before Selected Works; only runs while the hero is on screen; skips redraws when nothing changes; still image with reduced motion
- Tweak everything in `FIELD` at the top of `HeroField.jsx` (density, blob size, speed, max heat, hover radius/boost, clear zones, phone values)
- v2: pixels are the cursor trail's size (5.5px, drawn the same way); fewer, only in the corners (`edgeStart` 0.9, `density` 0.44); smooth 30fps drift (`speed` 0.045); no clear zone under the header, so blobs stay visible through the glass while scrolling
- v3 (ENGINEERED look): one 11px grid square per pixel with the 1px grid gap; smooth corner heat + per-square randomness (`dither`, re-rolls via `flicker`) → speckled gradient: scattered navy → blue → yellow core → red/lime specks (`steps`); ragged bottom fade
- v4: clear zone around heading/intro widened (90px + 170px fade), density 0.44; header glass frost +15% (lens tint .68, blur 1.6/3.7)
- header frost v7: lens tint .92 → .8/.78 band, blur 2.4/4.8 — nav readable over the heading, distortion still visible
- hover: only pixels that already show (the corner blobs) heat up; nothing grows near the text — there you only see the normal cursor trail
- hover ignition wave (`FIELD.wave`): touching a corner blob sends a heat wave through the blob's own pixels — hot front with yellow/red/lime sparks, cold navy wake that recovers; repeats every 380ms while you move over it; never leaves the blob
- v5: density 0.38; blobs reach the zero-gravity toggle and end in a random, pixelated edge (`bottomRagged`); header frost v8 (tint .87/.85, blur 3.2/6)
- v6 minimal + balanced: exactly `pixelsPerSide` squares on each side (38 desktop / 14 phone), picked from the drifting noise each frame, so left and right always match; squares under the header rarely chosen
- v7: pixels only in the outer 20% of each side (`sideWidth`), scattered (`dither` 0.55), exact count per side (fixed tie bug + no line along the text)
- Spacing per reference (1892 wide): title cap-top 220, intro 463, zero gravity 640, Selected Works 758, covers 862 — all width-based (vw) so proportions hold on any screen. Background #FFFFFF (glass tints pure white too)
- Selected Works per design (1892): page margin 40 (--pad 2.114vw) · title Medium 51.97 #1C1C1C ls 0 · cards gap 40, covers 577×480 · card title Medium 37.88 #1C1C1C, 36 below cover · domain Medium 17.88 #1C1C1C, top-right 6px above title · description Medium 17.96/23 #313131 — all within 1px of the reference
- Card description wraps at 64% of the card (never runs under "Domain, YEAR"); phones 88%

## AFK ghost (`components/AfkGhost`)
- Mouse rests 4s → a pixel ghost (heat-map style: navy rim → blue → warm core) appears beside the cursor
- A dotted yellow pellet trail brings in 3 heat chunks (yellow, red, lime); each bite heats its core + grows it (NOM 1/3 → 3/3)
- Then NAP TIME: eyes closed, core gently pulses, blue pixel z's drift up
- Any move / click / scroll / key → it dissolves and the cursor heat trail returns (`heatField.afk` pauses the trail while it's out)
- Food comes from the side with more room (flips near the right edge); desktop mouse only; off with reduced motion
- Tweak in `AFK` (delay, sizes, speed, chunk spacing, dissolve times)
- v2: ghost is solid blue (white eyes, navy pupils), cursor-circle size (7→9 pixels), appears exactly where the heat circle was (circle cleared instantly); chunks fly in from 3 random directions along their own dotted pellet paths, eyes follow them
- v3: only appears when the cursor rests on the plain white page (not on cards, images, buttons, links, header, toggle); chunks start on the white page; drawn behind the page content so it never covers the cards

## Zero gravity → negative mode (`components/NegativeMode`)
- Turning zero gravity on: ~0.56s glitch (flicker + sideways-shifted inverted slices, some tinted), then the whole site inverts (`html.is-negative { filter: invert(1) }`) — black page, white text, inverted heat colours. Turning it off glitches back
- Tweak in `NEG` (glitch length, fps, slice count); reduced motion = instant switch, no glitch

## Loader scroll lock
- While the 0 → 100 loader runs the page can't scroll (wheel, touch, keys blocked, `html.is-loading` overflow hidden); after it, the page starts at the top (scroll restoration off)
- v2 glitch: horizontal tearing (bands slide sideways via feOffset backdrop filters — Chrome/Edge; invert-only elsewhere), page jitters sideways, heat-coloured pixel bursts + streaks snapped to the grid (like the Resume / logo glitch). Tweak in `NEG`
- AFK ghost is mouse-only: any touch (thumb scroll) turns it off for the visit, and mouse events faked by touch screens are ignored — it never appears where the thumb stops on phones
- Phones: the ghost appears where the thumb last lifted, 4s after scrolling stops (on a card: the nearest white spot, within ~350px); a new touch dissolves it. Negative-mode glitch only plays when the switch really changes (never on page load / loader)
- Zero-gravity glitch sound: /public/audio/glitch-on.mp3 (sweeps down into the negative + sub thump) and glitch-off.mp3 (sweeps back up + bright tick), ~0.65s, synthesised (bit-crushed noise stutters + pitch zap). Plays through the sound engine (waveform reacts, over the music). Only while SOUND ON — set `audio.glitchNeedsSoundOn: false` in site.js to always play. Replace the MP3s to use your own sounds
- Glitch sounds v2 (soft): each blip is placed on a measured flicker of the visual glitch (14 for on, 16 for off), muffled stutters + rounded tones (lower when the screen goes dark, higher when bright), soft whoosh gliding down/up, soft hum / tiny click ending; nothing above ~4kHz; about half as loud as v1
- Glitch sounds v3 (signal lost): soft static hiss + crackle cutting in/out on each measured flicker, faint 217Hz interference buzz on the dark flickers, static colour drifts down (on) / up (off), tiny hum / click ending, light and level-matched. Plays even with SOUND OFF (`glitchNeedsSoundOn: false`)
- Glitch sounds v4 (zap gravity switch): a light electric zap (fast pitch dive + spark, sometimes zap-zap stutter) on each measured flicker, over a gravity power-shift that dives 320→80Hz (on) / rises 80→320Hz (off) with a phaser whoosh; soft thud (on) / rising ping (off) ending; level-matched, peak ≈ −8dB. Still plays with SOUND OFF
- Glitch sounds v5 (spacey gravity switch): the v4 zaps + gravity shift, now in stereo with a ~1.2s hall reverb, left/right ping-pong echoes and a slow pitch warp in the tail; glitch 0–0.65s in sync, tail fades by ~1.4s (file 1.6s)
- Glitch sounds v6 (soft negative flip): muffled low zaps + soft stutters on each flicker, reversed-reverb swell into the switch (the 'inversion' feel), gentler echoes + hall reverb with a slight warp, soft thud (on) / airy ping (off); nothing above ~3kHz, ~30% quieter peaks than v5

## Selected Works cover hover pixels (`components/CoverPixels`)
- Hover a cover → pixel blocks (~18px, 32 across) build up at its corners / edges (uneven: a fresh mix of strong & light corners each hover, slightly heavier bottom), flicker at 12fps, dissolve on leave
- Colours come from the cover image itself at each block (read at block resolution, matching object-fit: cover), pushed to lighter tints / darker shades; with no image yet they use the placeholder grey
- Keyboard focus on a card triggers it too; reduced motion = no flicker
- Tweak in `CP` (blocks, reach, amount, corner boost, bottom bias, opacity range, tint/shade)
- Note: cover images must be on your own site (/public) for the colours to be read; images from other sites fall back to grey
- v2: only the left/right sides (fading out toward the top, starting 30% down) and the bottom panel; never the top, centre stays clear (reach 2.4 blocks); each image / hover gets its own random strength for left, right, bottom-left, bottom-right
- v3: a light top band is back (CP.top 0.42, thinner); sides run full height, lighter near the top (CP.sideTop 0.45); measured over 12 hovers: top ≈ ¼ of the bottom, ≈ ⅓ of the sides, centre ≈ empty

## How my brain works (`components/BrainSection` + `components/BrainFlow`)
- Under Selected Works. Text in `SITE.brain` (site.js): two-line heading, paragraph with bold words, 4 stages (01 Collect / 02 Break down / 03 Connect / 04 Insight)
- Matched to the 1892 design: heading Medium 51.97 / 68px lines #1C1C1C · paragraph Regular ~23.2 / 35px #323232, bold words SemiBold #171717 · stage titles Regular ~32.8 #1C1C1C · stage text Medium 17.96 / 23 #313131 · stage columns at x 101 / 573 / 986 / 1415 — measured identical at 1892
- Pixel flow: noisy blue cloud (left, tall) → funnel → thin band → twisting yellow double helix (two out-of-phase strands + rungs), heat blue / yellow + tints, ~13.5px pixels with 2px gaps; pixels drift, helix slowly twists (30fps, pauses off-screen)
- Cursor near the flow → pixels are pushed out into a ring around it (phones: while the finger is on it)
- Hover / focus a stage → only its part of the flow stays bright, other stages fade to 32%, a pixel progress bar runs under it
- Tweak in `FLOW` (BrainFlow.jsx): counts, helix period / amplitude / twist, ring radius, dim level, which part each stage lights up
- v2: flow travels left → right (01 → 04): helix twist reversed + a gentle ripple (`FLOW.ripple`) moving left → right through the cloud and band; cursor ring radius 9 → 12 pixels
- v3: colours swapped — left cloud yellow with ~18% red (heat-3), right helix blue; flow ~2× faster (helix twist 0.75, `FLOW.speed` 1.9); cursor ring radius 16; the progress bar's black run follows the cursor across the hovered stage (square by square)
- Phones: tap a stage to highlight it (tap elsewhere to clear), the bar follows the finger, the ring follows the finger over the flow (also while the page scrolls). Desktop ring keeps tracking the cursor while the page scrolls too
- Heat trail (phones): keeps tracking the thumb through the header / nav pill (only skips drawing there) and follows the thumb tighter (`touchSmoothing` 0.8) → no jumps or gaps while scrolling
- Brain section: data-no-afk on the whole section (no ghost there). Phones (flow < 600px wide): bigger (2.1% of width), fewer (42%) and stronger-coloured pixels, a wider + flatter helix (`FLOW.phone`), smaller cursor ring, flow 74vw tall
- Cover pixels on phones: touching a cover (also when the touch starts a scroll) triggers them; they stay ~1.1s after the thumb lifts (`CP.touchHoldMs`)
- AFK ghost in the brain section: allowed by the heading / paragraph, blocked over the pixel flow and the 4 stages (data-no-afk on those two only)
- Gap Selected Works → How my brain works tightened: 331 → ~220px at 1892 (brain padding-top 3.7vw; phones 40px)
- Phone flow v3: closer to the first draft — pixels 1.55% of width (~6px), 72% of the points, helix period 0.3 (~1.5 clear twists), strong colours
- Phone heat trail while scrolling: the point is anchored to the last real finger position and moves exactly with every scroll step (touch events come in bursts during a drag-scroll); after lifting it glides with the momentum scroll for 0.7s (`HEAT.glideMs`), then fades. touchSmoothing 0.62
- Ghost: on phones, if the thumb lifts on a no-ghost zone ([data-no-afk]: the brain flow / stages) there is no ghost at all — it is no longer moved to the nearest white spot next to it. Lifting on the heading / paragraph still brings it.
- Phone flow ring: `FLOW.phone.ringRadius` 8 → 14 (~78px radius on a 390px phone) so the push is visible around a thumb
- Phone heat trail v3 (fixes glitching while scrolling): the heat grid is stuck to the PAGE on touch devices (rows shift with scroll, sub-cell `frac` offset keeps it smooth), the thumb point is locked to its spot on the page once a swipe becomes a scroll, and pointercancel/pointerleave from a scrolling touch no longer switches the trail off. Lifting the thumb: the blob scrolls away with the page and cools (no glide). Desktop unchanged.
- PLAYGROUND section (components/PlaygroundSection, text + pieces in SITE.playground): heading + paragraph styled like the brain section, round pixel arrow button (PixelButton, 55px, right edge 86px from the screen edge) → SITE.playground.href. Carousel: square #F4F5F7 cards 853px at 1892 (gap 69), placed on the inside of a cylinder with CSS 3D (radius 1.55 × width, perspective 1.0 × width) so cards stretch taller towards both edges; auto spin 42px/s to the left, slows on hover, drag / swipe with fling, eases back. Settings: PLAY in PlaygroundSection.jsx. Section id #playground (the nav link scrolls here). No AFK ghost over the carousel.
- Playground spacing: brain → playground gap = works → brain gap (180px at 1892, 160px on phones); paragraph → cards ~85px at 1892 (`PLAY.room` 1.19 + small margin), ~30px on phones
- Playground cards per the new ref: 728px square, 60px gap at 1892 (phones 64vw); the first card starts on the page margin; paragraph → cards ~75px
- Playground pieces: 6 items (portfolio loop 16:9, voxel QR, listening state, Patchlock Kit sheet 2576:1964, rainbow button, YALA player). Cards share one height; `aspect` = width ÷ height sets wider cards. New `video` + `poster` option: muted looping MP4, plays only while its card is on screen and the section is in view. GIFs were converted to MP4 (33 MB → 5 MB total), the sheet to WebP. Files in public/images/playground/.
- Nav PLAYGROUND now opens the playground page (/playground) instead of scrolling; Nav.jsx lets non-# links navigate normally. Preview section id → #playground-preview. Playground cards background #F8F8F8.
- Playground: added JUMP type loop (GIF 3.8 MB → MP4 265 KB) after the rainbow button; PLAY.speed 65, hoverSlow 1 (no slow-down on hover)
- FOOTER v2 (components/Footer, text in SITE.footer — exactly the wireframe text): grey #F8F8F8 footer only (page stays white); headline Medium 75/121% breaking after "bring"; pixel arrow 80×80 + EMAIL ME 247×80 (mailto); columns at 204/871/1467px: Made with · Based in · Find me (Linkedin . Behance / Instagram, dotted nav line on hover).
- BLOCK GAME (components/BlockGame, copy in SITE.game, settings GAME): white 396px strip, 39px pitch; idle skyline keeps dropping pieces; 'play' button 215px. Play: strip grows to full screen, header/nav hide, several pieces fall and ALL move together (← → ↑ ↓ Space, P pause, Esc close; phone tap/swipe + on-screen pad). Rows clear → Insights / Patterns found / Depth + toasts; pauses when scrolled away / tab hidden; game over: Try again / Back to top; best in localStorage.
- Footer + game strip are see-through (page pixel grid shows behind, no solid block). Idle skyline is still — nothing falls until 'play' (`GAME.idleDrops` false; set true to bring the ambient drops back).
- FOOTER GAMES v1: BlockGame is now a shell that runs one of 8 games (components/BlockGame/games/*.js): base (Build the base, + 'Triangulated! ×2'), signal (Signal from noise), affinity (Affinity sort), connect (Connect the dots), stack (Stack the insight), bugbash (Bug bash), flow (User flow), heatmap (Heatmap hunt). SITE.game.type picks the game; SITE.game.picker shows 'Test a game:' buttons above the strip (choice remembered in the browser). Each game file holds its own copy (labels, toasts, pad, game over) + settings S. Best score per game in localStorage. Play label no longer vanishes on hover (swap only with buttonHover). Heat trail / click ripples off over a running game; Esc also closes after game over.
- Footer info (Made with / Based in / Find me) is a no-heat zone, so hovered links stay readable.
- Footer game: only AFFINITY SORT v2 kept (games/affinity.js; others removed, picker off). Notes carry real-sounding research snippets (quotes, numbers, patterns, edge cases) shown beside the falling note; lanes with name + 4-dot progress to a theme; ghost landing preview; Next preview; streak multiplier (×2…×4) for correct notes in a row; theme = notes lift off + lane flash; wrong lane = noise + shake; level ups speed it. Desktop: hover a lane + click (or ← → ↓ Space); phone: tap the lane, drag to steer, swipe down. Still skyline until play.
- Footer strip preview (before play) = a still sticky-note wall: 4 tinted lanes with names, 2×2 notes stacked mostly in their lane colour with a few loose/noise notes (affinity.idleGrid / idleDecor; BlockGame uses a game's own preview when it has one).
- Footer game preview: lane tints end in a random stepped pixel top edge (0–3 blocks, new each time), lane names sit below it; gap from the info row to the game doubled (6.3vw ≈ 120px at 1892).
- Affinity look v3: notes drawn as sticky notes (solid square, folded corner, 'handwriting' lines; noise = navy scribble); lane names as coloured pixel chips (stepped corners); lanes as faint pixel paper (one light block per cell) that brightens on the active lane and flashes on a theme; falling note sways with a soft shadow, dashed landing guide, quote card with stepped corners; '+points' pops, THEME pop + confetti pixels; Next shown as a mini note. Preview strip: flat top across the middle (S.flatTop) breaking into random pixel towers + scattered pixels toward both sides (S.sideRise, S.sideStart).
- Affinity v3.1: notes back to plain pixel blocks (no fold / lines), falling note no longer tilts (crisp pixels); preview top edge + loose pixels on a half-size pixel grid (S.edgePixel 2); 'Back to top' text turns white on its blue hover.
- Affinity v4 twists: STAKEHOLDER INTERRUPT — 25s in, then every 30–40s, two lanes slide and swap places for 10s ('Priorities changed! A ⇄ B', label with countdown), then slide back ('Back to the plan.'); steering follows the lanes. DEADLINE SPRINT — on reaching level 2, 4, 6…: 15s of ×1.6 fall speed and ×2 points, pulsing red frame + countdown bar. Settings in S (interrupt*, sprint*).
- Footer info row: three columns evenly spaced (flex space-between) — equal gaps between them and equal left/right margins (204px at 1892).
- Footer socials: real links (LinkedIn mohammad-kamran-siddiqui-043689421, Behance kamran5, Instagram kamran_458_). Game preview strip shows only the sticky notes (no lane name chips; they still show while playing).
- Footer email: clicking the arrow / EMAIL ME still opens mailto, and also copies the address and shows 'Email copied: … · Open in Gmail ↗' for 6s (for computers without a mail app). Text in SITE.footer.emailCopied / emailGmail.
- Footer email buttons now open a new Gmail email to kf401458@gmail.com in a new tab (SITE.footer.emailOpen 'gmail'; 'mailapp' = mailto). The 'Email copied' note was removed.
- PLAYGROUND PAGE v1 (/playground, pages/Playground): tiny router in App.jsx (loader only on home). Sections from SITE.playgroundPage.sections (id, title, intro, items) — each a <PlaygroundSection> (now reusable via props: id/title/intro/items/href/showButton/linkCards) = same curved spinning draggable row as the home preview; cards are not links on this page. Sideways trackpad / shift+wheel spins a row. Header page prop keeps PLAYGROUND lit (no scroll-spy off home); nav hash links on other pages go to /#section. Spacing: first heading ~260px from top, sections ~1100px apart at 1892.
- Playground page v1.1: header + nav shown at once (Header.css reveal rules also match .pgpage — no loader there); sections exactly as the layout: 6X SUPERCELL MAKE FINALIST · MICRO-INTERACTIONS · MOTION GRAPHICS · MOTION GRAPHICS (same lines as the image).
- Playground page: skins section is now 9X SUPERCELL MAKE FINALIST ('…nine times over.') with 9 character sheets (Patchlock Kit + 8 new WebPs: skin-*.webp in public/images/playground, ~100–180 KB each).
- Playground page row 2 = UI & INTERACTION ('Screens, components and the small moments that make them feel alive.'): DVF card, voice setup, pixel keycap, portfolio loop (16:9), listening, reminder, water-drop button, phone flow, YALA. New files: dvf-prism-card, pixel-keycap, shani-phone, water-drop-button (.mp4 + -poster.webp), voice-setup.webp, reminder.webp.
- Playground page MOTION GRAPHICS row: Carbon Chase ribbon loop, JUMP, logo animation (16:9, from 4K → 1280×720), ILLUSION type loop. New files: carbon-chase-ribbons, logo-animation, illusion-loop (.mp4 + -poster.webp).
- Playground page: the repeated second MOTION GRAPHICS row was removed; voxel QR lives only in the Motion Graphics row (5 pieces). Page = 3 rows: 9X SUPERCELL MAKE FINALIST · UI & INTERACTION · MOTION GRAPHICS.
- Playground cards: if an image / video file can't be found, the card shows the piece's name instead of a blank card (.is-missing). Full playground package re-sent (code + all 37 media files).
- PIXEL PAGE TRANSITION v1 (components/PageTransition, lib/pageTransition.js): pages switch in place (no reload) — App intercepts links to another page of the site + back/forward. Pixels (22px, phones 16px, on the page grid) in the loader's drifting heat colours sweep in left → right with random delay (cover 380ms), hold 110ms while the page swaps underneath, then clear left → right (reveal 420ms). Pixels glitch throughout: flicker, colour swaps, rows slipping sideways; ~16% see-through. Settings: PT in PageTransition.jsx. Reduced motion: instant swap. Nav home-section links from other pages go through navigate().
- Page transition v2: softer + slower (cover 620 / hold 160 / reveal 680 ms, ±200ms jitter, ~2s total); pixels are mixed sizes (1–4 grid squares, packed with no holes), each fades + grows in and shrinks + fades out (220ms ease); glitch reduced to rare colour flickers (2%) and an occasional single band slipping one square for 90ms.
- Page transition v3: all pixels the same size (2 grid squares = 22px, PT.sizes), colour = smooth blend along the drifting heat field (navy → blue → yellow → red → lime), drifting slowly (PT.drift 900); no random colour flicker, no slipping bands (PT.glitch / PT.slipChance = 0).
- Page transition v4: no gaps between pixels (PT.gap 0 — nothing shows through when covered) and solid heat colours in pixel-edged bands (PT.blend false), bands still drift slowly.
- Page transition v5: every pixel its own random heat colour (PT.colors 'random'), each switching to a new random colour every 0.5–1.1s (PT.recolor) — calm motion, no flicker; same size, no gaps. 'bands' mode still available.
- Page transition v6: pastel colours — the heat palette mixed 55% with white (PT.pastel; 0 = full colours).
- Page transition: pastel strength 0.35 (stronger pastel).
- Page switch: transition pixels back to full heat colours (PT.pastel 0, still random per pixel). PAGE ENTER (lib/pageEnter.js): after each switch the on-screen content (hero lines, intro, controls, works title + cards, brain pieces, playground title / intro / button / row, footer) rises 28px + fades in, 75ms apart, starting 320ms after the swap as the pixels clear (ENTER settings).
- Page transition sweeps bottom → top (PT.direction 'up'; also 'down' / 'right' / 'left') for both cover and reveal.
- Page transition colours: soft pastel by lifting HSL lightness (PT.pastel 0.15, lowered from 0.28) with saturation kept, so colours stay vivid, not washed out.
- Playground page: smaller carousel cards (PLAY.pageCard 0.30 vs 0.3848 on home; phones 0.54) and an optional badge icon per section (Supercell on the finalist row: public/images/playground/supercell-logo.png, hidden if missing).
- Home playground preview: cards now the same smaller size as the playground page (PLAY.card 0.30, gap 0.026; phones 0.54 / 0.04).
- Playground → footer gap tightened to match the other section gaps (~142px at 1400): PLAY.room 1.16 (phones 1.22), .play bottom padding 0.9vw, last playground-page section the same.
- Playground page pop-up (PlayLightbox + lib/playLightbox.js): click a card → white panel ~88% × 80% grows out of the card (clip-path morph, slight elastic pop), backdrop dims + blurs, all carousels stop and their videos pause, page scroll locked. Pixel × (top-left), Esc or a click outside shrinks it back into the card. Settings in LB. Clicks are read on the ring (pointer capture); drags never open it. Home preview cards still link to the playground page.
- Pop-up v2: pops from the centre of the page (not the card); edges step on the 11px grid while it grows, a few heat-colour pixels flicker along the edge/inside and fade as it settles, quick sideways glitch jumps + glitch strips (LB.pixels / edge / glitch / glitchPx). Backdrop fades separately so the panel stays solid. Close × ~35% smaller.
- Pop-up v3: the panel itself pixelates — its outline is a ragged, flickering clip-path polygon on the 11px grid (LB.ragged cells deep) that settles into a clean box; heat pixels are drawn on a canvas inside the panel so they stay in the white box; lighter amounts (pixels 0.025, edge 0.18, glitch 0.16, 8px).
- Pop-up v4: panel covers almost the whole screen (LB.margin ≈ 26px gap, 16–32px); the light box fills the panel (side gap LB.side 7vw clears the ×, top/bottom LB.top) and every piece shows whole (contain, LB.fill 80% for framed pieces, 100% for full-bleed ones); media sized absolutely so it never overflows; blur 16px.
- Playground page: navbar → first section tighter (main padding-top 12vw, was 13.7vw). Supercell badge sits out of the flow at the row's bottom-right (bottom = intro line, top just under the heading, 1.6vw in from the edge) so the intro isn't pushed down; phones get 52px right padding so the text clears it.
- Nav: leaving the playground page for a home section (Home / Works / About) now sets the active link first, so the dotted line stretches to it before the transition (same as going to /playground); the home header starts on the section in the URL hash, so nothing jumps on arrival.
- Playground page top: big heading + line + tabs (SITE.playgroundPage.tabs: ALL / UI / CODED UI / LIVE APP, each with its own heading, line and rows; empty tabs show a short line). Sizes from the 1892 layout (101px heading, 44px pixel-cornered tabs on a white tray). Rows below keep their size and spacing. Tabs (PlayTabs): dark pill stretches between tabs on click; hovering another tab grows 'venom' tendrils from the pill that reach for it and follow the pointer, pulling back on leave (VENOM settings). Mouse only; keyboard arrows switch tabs.
- Venom v2: tendrils are pixel art in the heat-map colours (navy at the pill → blue → yellow → red → lime at the tip), whole-px cells (VENOM.cell 5.5 at 1892), flickering tips + loose hot pixels. Hero: line → tabs gap = 2× heading → line (by eye 140 vs 70px at 1892; .pghero__tabs margin 6.68vw); tabs → first row unchanged.
- Venom v3: crisp 3px pixels (VENOM.cell 3), 5 separate fingers that bow apart (VENOM.spread / bow) so the hand reads clearly; the grabbed tab gets patchy hot pixels creeping out from the grip + a small twitch (.is-venom, VENOM.infect*); on click the fingers stay latched (VENOM.pullMs) while the pill stretches over (now .5s, tail .16s), the tendrils being absorbed into the pill as it arrives. Fixed: the pill stretch was being cancelled by a fonts-ready re-measure.
- Venom v4: wakes up within VENOM.radius (80px at 1892) of a tab — no need to be on it (window pointer tracking, mouse only); the nearest other tab in range gets grabbed: fingers wrap it (two over the top edge, two under the bottom, one at the near side; VENOM.grip arc); near the pill but no tab in range → a small claw reaches for the pointer; venom pixels never cover any tab label (text stays clear).
- Venom v5: free reach (pointer near the selected pill, nearer it than any other tab) grows an open hand from the pill edge nearest the pointer (top, bottom or a side), fingers fanned around the pointer, waving and opening/closing (VENOM.claw / wave / splay); every root glides to its new spot (VENOM.glide) so the hand never jumps sides. Grabbing other tabs unchanged.
- Venom v6: free-reach fingers move randomly — each picks a new random sideways / lunge twitch and openness every 0.1–0.5s and eases into it (no synced sine wave).
- Playground page: new last row POSTER DESIGN (5 posters, from the user's files; the PDF rendered to webp). Square posters fill the card (cover); the others use fit 'frame' — whole poster inside the normal card with a margin (84%). Same card height as every row.
- Playground page: carousels spin slower (PLAY.pageSpeed 38 px/s; home preview keeps 65). New ClickHint: a small dark pixel tag '[ CLICK TO OPEN ]' trails the mouse over any openable card; hidden while dragging, over the pop-up, off the cards and on touch screens (HINT settings).
- Playground heading: same weight hover as the home heading (useWeightHover on .pghero__char — letters near the cursor go to 900, far ones to 400, rest 600). The h1 stays mounted; only its letters swap per tab (still works after switching tabs).
- Pop-up v5: the panel hugs the piece — the piece is shown as big as fits on screen in its own shape (aspect from the card's media, refit when the pop-up's media loads), wrapped in a thin white frame with the × in its own row on top. No more full-screen panel or grey side space.
- Tabs sit in one white tray with chunkier pixel corners (--trayn) and a 1px pixel outline (.ptabs__edge) so it reads on the white page; tray padding --tpad (≈10px at 1892), tab corners unchanged.
- Tab tray: outline removed (plain white tray with pixel corners, per request).
- UI tab: three rows — UI COMPONENTS (DVF card, reminder picker, YALA player), INTERACTION DESIGN (phone app flow, voice setup, portfolio loop), MICRO-ANIMATIONS (water-drop button, listening state, pixel keycap). ALL tab keeps the single UI & INTERACTION row (its sections list is explicit now).
- UI tab row lines rewritten to be easy to read: 'Little building blocks, made to fit anywhere.' · 'What happens when you tap, swipe and poke around.' · 'Tiny moves that make a screen feel alive.'
- UI tab: VISUAL STYLES row on top ('Glass, grids and a little 3D, dressed for the mood.' — phone app flow, voice setup, portfolio loop); INTERACTION DESIGN row removed.
- UI tab top row renamed: UI SCREENS — 'Full screens, styled down to the last pixel.'
- UI SCREENS row: only the 5 new screens (weather, reminder, Dose-T, voice setup — 1600px squares; AI workflow dashboard — cropped, 3200px, aspect 1.29). Pop-up zoom: scroll (desktop) / pinch (phone) zooms toward the pointer up to 400%, drag to move when zoomed, double-click / double-tap toggles 250% ↔ 100%; the × row shows the zoom % + Reset once zoomed, and 'Pinch to zoom' on touch screens; the cursor tag reads '[ SCROLL TO ZOOM ]' over the piece and '[ DRAG TO MOVE ]' once zoomed (LB.zoom*). Tabs: on phones the thumb drives the venom (touch near the tabs wakes the hand; it pulls back ~0.35s after lifting).
- ALL tab UI & INTERACTION row: the 5 UI screens added at the front (the new Reminder / Voice setup shots replace the old ones) — 12 pieces.
- UI & INTERACTION row order mixed (screens between the other pieces). Pop-up pan fix: pointerdown preventDefault + dragstart blocked + draggable=false + user-drag none, so the browser never starts its own 'drag the picture' — dragging pans the zoomed piece.
- UI COMPONENTS row (UI tab): only the 4 new components — BTTC weekly balance card, wallet account stack, voice picker card, Bluetooth scanning card.
- UI COMPONENTS row: + DVF skills prism card (from the GIF → mp4) and YALA media player (new video); 6 pieces, stills and videos mixed.
- Tabs order: ALL · UI · LIVE APP · CODED UI ↗. CODED UI is a link tab (href in SITE.playgroundPage.tabs) — opens https://mohdkamransiddiqui.vercel.app in a new tab, arrow keys skip it, the venom can still grab it.
- Home: ClickHint added — '[ OPEN THE CASE ]' trails the mouse over the project cards (same dark pixel tag as CLICK TO OPEN, sizes scale with the screen like the cards).
- OPEN THE CASE hint shows over the project cover only (.work-card__cover), not the title / text.

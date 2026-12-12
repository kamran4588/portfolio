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
- Faint pixel grid lines allowed as texture (`--grid-line`)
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

# Design system

Source of truth for Bloom's look. App screen rules live in `docs/design-system.md`; this file adds the machine-readable tokens and the landing page. Written from run `20261215-2219-bloom-landing`.

## Direction
Bloom is a home workout plan that follows your period, for people who train at home. It should feel girly, warm and sure of itself.
Chosen direction: "28 petals". The cycle is a flower with one petal per day, and petal length is that day's share of your reps, so the picture is also the chart.

## Tokens

```json
{
  "colors": {
    "bg": "#FFF6EC", "surface": "#FFFFFF", "surface-deep": "#FBEADA", "border": "#F0DDC9",
    "text": "#17171F", "text-soft": "#2E2E3A", "muted": "#55555F",
    "blush": "#FF7BA9", "coral": "#FF7F4D", "sun": "#FFC53D", "mint": "#86DCB6", "lilac": "#A292FF", "sky": "#7CC6FF",
    "period": "#C42557", "forest": "#14675A",
    "tint-period": "#FFE3EC", "tint-follicular": "#E3F6EC", "tint-ovulation": "#FFF1CC", "tint-luteal": "#ECE8FF",
    "flat-plan-flower": "#E3C9AF",
    "food-soy": "#7A3E22", "food-crust": "#D9924E", "food-mustard": "#F2B52E",
    "phone-metal": "#D9748F", "phone-metal-light": "#FFD3DE", "phone-metal-dark": "#A8425E",
    "chart-rose": "#A81E49", "chart-rose-fill": "rgba(168,30,73,0.08)", "chart-sun": "#F2B52E",
    "ring-track": "rgba(23,23,31,0.08)",
    "leftover-vite-1": "#646cffaa", "leftover-vite-2": "#61dafbaa", "leftover-vite-3": "#888888"
  },
  "fonts": { "heading": "Nunito Variable", "body": "DM Sans Variable", "body-via-theme": "theme('fontfamily.body')" },
  "type_scale_px": [12, 14, 16, 18, 20, 24, 26, 30, 34, 52, 72],
  "spacing_px": [4, 8, 12, 16, 24, 40, 64, 112],
  "radius_px": [16, 28, 44, 9999],
  "breakpoints_px": [390, 768, 1024, 1440]
}
```

`chart-*` values are used only by the Progress charts. `leftover-vite-*` come from the unused starter file `src/App.css`; do not use them.

Contrast pairs checked (4.5:1 for text):
- ink on cream, white, blush, coral, sun, mint, lilac, sky and every tint
- white on rose, forest and ink
- muted on cream and white

Layout: 1200 px content, 24 px side padding. Landing sections use 64 px padding on phones and 112 px from 1024 px.
Motion: `--ease-out`; 200 ms for feedback. Reduced motion shows the finished state. Landing rules are under its page section.

## Components
- **Button:** one primary (ink pill, "Start my plan"), one quiet (cream pill). Press scales to 0.97; focus ring is global. [L07, L09]
- **Flower (`Petals`):** 28 petals, length from `applyCyclePhaseModifier`. Never draw it with hand-typed lengths. [L02, L04]
- **Cycle wheel:** slider role, arrow keys, Home, End, drag, tap. Pins only when motion is allowed and the window is at least 1200 x 700 px or 1024 x 820 px. [L10]
- **Phone:** rose metal rim, ink bezel, camera pill, side keys, status bar. Never a plain rounded rectangle, never a maker's logo. One size whatever is on the screen: a full phone keeps a 390 x 844 screen, and changing text goes in a `Stack`. Two forms: `TurningPhone`, a 3D render with 25 real angles one degree apart (`phone-*.webp` at rest, `turn-*/00-24.avif`), for a phone that only shows; and the flat `Phone` component for a screen that is live or pans. Screenshots are 390 x 792, which leaves room for the 52 px status bar. [L07, M08]
- **Marker:** `.m-marker`, a flat highlighter behind a few words. At most one per section, only on the point that matters most.
- **Posy, the mascot:** the app's 3D flower character, shown with `PosyClip` (one wave or jump) or `PosyMood` (her mood for a phase, same pairing as the app). One Posy on a screen at a time, never sad, never recoloured or redrawn. Her sheets in `public/landing/posy/` are copies; the model lives with the app. Keep her off plain blush, where her pink petal disappears: put petals, a tint or rose behind her.
- **Moves stage:** Posy does one real exercise on a forest block, picked with outlined pills. Names, sets and cues come from `src/data`. She loops only while on screen, has a Pause button, and starts paused with reduced motion.
- **Late slider:** a native range lined up with the petals, one stop per day. Dashed rose petals are always Bloom's guess, filled rose is marked. The sentences and dates come from `src/domain/cycle.ts`.
- **Food leaf:** Filipino dishes drawn flat on a banana leaf. A picked dish gets a plate and a tick. Names, servings and numbers come from `src/data/foods.ts`.
- **Seal:** sun scalloped sticker with one true fact. One per page. [L12, L05]
- **Tile:** 28 px corners, one flat colour, phone cropped at the bottom. Vary the spans. On phones the tiles sit in one swipe row with the next tile peeking in. [L03]

## Do
- Keep phase colours fixed: period rose, follicular mint, ovulation sun, luteal lilac. Always add a text label or letter.
- Read workout numbers from the domain code, so copy cannot drift from the app.
- Say "may" and "many people" about bodies. Link a source for every health fact.

## Do not
- Emoji as icons, gradients, shadows, glows or glass. The phone's metal rim is the one exception.
- Raw colour values that are not in the tokens block.
- Promise strength, fat loss or balanced hormones. Show a fertile window. Invent reviews, ratings or user counts.

## Page: landing (/welcome)
- Larger type than the app: 72 px and 52 px headings from 1024 px, 40 px and 34 px on phones.
- Scroll motion: a diagram plays its point once (stems grow, lines draw, 8 moves drop to 3). Text never fades in or waits. Mark the block `data-reveal` and the moving part `m-*`.
- Hover motion: only on real pointers, and only to show what something does. Cropped phones pan to the rest of the screen; on tablets they pan as you scroll, and in the phone swipe row they stay still.
- Motion feel: `--glide` for things arriving, `--soft` for things travelling, critically damped springs (`glide.ts`) for anything that follows the pointer or the scroll. Nothing bounces, and nothing jumps to a new speed.
- Phones turn toward a mouse. 3D renders change angle; flat phones tilt up to 18 degrees (the tap calendar 5) and show their edge. Never tilt a flat picture of a 3D phone.
- Petals move as one wave that follows the pointer. Never animate single petals on hover.
- Parts that wait off screen hold a plain start pose, not a paused animation, when there are many of them. Depth slices exist only while a phone is turned. Both kept scrolling smooth.
- One floating Start button. It hides while another Start button, the wheel or anything you use or read closely (tap calendar, moves, late slider, food leaf, install steps, questions) is on screen.
- Styles are scoped under `.landing` in `src/features/landing/landing.css`.
- Screenshots live in `public/landing/` as WebP, which keeps them out of the app's offline cache.

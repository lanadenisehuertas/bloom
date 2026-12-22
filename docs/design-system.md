# Bloom Design System — "Vibrant Block"

Style: **Vibrant & Block-based + Flat Mobile (touch-first)**. Colour blocks carry the
hierarchy. No shadows anywhere. Big numerals are the signature move.

## Palette (all pairings verified >= 4.5:1 WCAG AA)

| Token | Hex | Text on it |
|---|---|---|
| `cream` (page bg) | #FFF6EC | ink |
| `cream-deep` (inner surface) | #FBEADA | ink |
| `cream-edge` (track/border) | #F0DDC9 | ink |
| `ink` / `ink-900` | #17171F | white |
| `ink-500` (muted on neutral) | #55555F | — |
| `blush` | #FF7BA9 | **ink** |
| `coral` | #FF7F4D | **ink** |
| `sun` | #FFC53D | **ink** |
| `mint` | #86DCB6 | **ink** |
| `lilac` | #A292FF | **ink** |
| `sky` | #7CC6FF | **ink** |
| `rose` | #C42557 | **white** |
| `forest` | #14675A | **white** |

**Never hand-pick text colour on a block.** Use `<Card tone="...">` — it applies the
correct foreground automatically. For secondary text use `TONE_MUTED[tone]`.

## Type

- Display: **Nunito Variable** (`font-display`), weight 800 for headings/numerals.
- Body: **DM Sans Variable** (`font-body`), 400/500/700.
- Both self-hosted via `@fontsource-variable/*` — this is an offline-first PWA, so
  no CDN font loading.

Scale: `text-[40px]` hero title on Today · `text-numeral` (48px) hero numerals · `text-numeral-sm` (32px) stat numerals ·
`text-3xl` screen title · `text-xl` card title · `text-[15px]` body · `text-label` (13px)
secondary · `text-micro` (11px, uppercase, tracked) pill labels.

Add `.numerals` to any changing number so tabular figures prevent layout jitter.

## Shape & space

- Cards: `rounded-block` (28px), padding `p-5`.
- Chips/inner surfaces: `rounded-chip` (16px). Buttons/pills: `rounded-full`.
- Gap between blocks: `space-y-4` / `gap-3`.
- **No shadows, no gradients, no glows.** Separation comes from colour only. White/cream
  blocks on the cream page get a 2px `border-cream-edge` hairline (`edgeFor(tone)` in `tones.ts`).

## Components

- `<Card tone>` — the block. Tones above.
- `<Button variant>` — `primary` (dark pill, one per screen), `onColor` (white pill on a
  coloured block), `secondary` (cream), `ghost` (underlined text).
- `<StatTile tone icon value label>` — big numeral block.
- `<Pill>` — eyebrow label chip; pass its own bg (e.g. `bg-ink-900/10`, `bg-white/20`).
- `<Modal open onClose title>` — bottom sheet; has Escape, `role="dialog"`, close button.
  **Don't render your own title heading inside it** — pass `title`.
- `<Tabs>` — cream track, dark active pill.
- `<WeekStrip logs>` (Today) — seven day circles, filled `forest` once a workout is logged,
  `mint` for a Minimum Viable Day; the whole strip links to `/week`.
- `<ProgressRing value label>` — pass `trackClass`/`barClass` to tint per block.

## Screen recipe

1. `<header>`: small muted eyebrow (day/context) + `font-display text-3xl font-extrabold` title.
2. One **hero block** in a saturated tone (`forest` / `rose`) holding the screen's primary action.
3. Supporting content in lighter tones — vary colour between adjacent blocks, never repeat
   the same tone twice in a row.
4. Exactly **one** `primary` button per screen.

## Motion

One easing family (`--ease-out`, `--ease-spring` in `index.css`), three layers only:

- **Entrance:** a tab's blocks rise in once (360ms, 40ms stagger, `.route-stage`). The tab also resets to the top. The sticky action bar never animates.
- **Feedback:** press scale on buttons and tiles. Set chips `.pop` when ticked. Sheets slide up (`.sheet-in`). The nav's sun block slides to the active tab.
- **Signature:** the cycle ring draws its phase arcs, then the today dot lands (`CycleRing`). A logged session opens five petals (`BloomBurst`).

**Takeovers** are full-screen modes: they grow in (`.takeover-in`) and leave faster (`.takeover-out`). There are three:

- **WelcomeSplash:** once a day, before she has trained.
  - The forest block opens out of a circle (`.iris-open`), Posy waves, then lines rise in order (`.stagger`).
  - It shows today's plan, her own reason in quotes, her streak, and buttons for "Let's go", "Just 10 minutes" and "Not now".
- **FocusSession:** the guided workout.
  - One move at a time. Moves slide in the direction of travel (`.slide-in-next` / `.slide-in-prev`).
  - A big sun "Set N done" button. Between sets, the rest ring fills the screen, with +15s and skip.
  - Timed moves get a start/pause clock that ticks the set off when it ends.
- **Celebration:** after logging. Petals fall once (`.petal-fall`), Posy jumps, the streak counts up (`useCountUp`).

`.nudge` makes the single start button breathe 3 times, then stop. It's an invitation, not a nag.
All sheets and takeovers portal to `<body>`. Block entrances use fill-mode `backwards`, so no transform stays behind to trap a fixed child.

Gauges move instead of jumping: water fill, sets progress, rest timer drain (linear, because it is a clock).
Everything has a finished still state, and `prefers-reduced-motion` collapses it all.

## Cycle model (`domain/cycle.ts`)

- **"Period started this day"** fills her learned period length (default 5). The day after a period becomes "Add to period (it ran longer)". A middle day offers "Period ended this day". Every edit has an undo toast.
- **`phaseOnDate` is the single source for any date's phase:**
  - Logged days are menstrual.
  - Past cycles use their own real length.
  - Future cycles repeat her average, and predicted periods show as dashed rose.
  - A late period slides the prediction to tomorrow. Past two weeks late, the data counts as stale and the phase is estimated.
- **Learning:**
  - Averages come from her last 6 plausible cycles (18 to 45 days). Gaps from a forgotten period are ignored.
  - Period length comes from finished periods only.
  - Ovulation is rounded from length minus 14.
- **Training effect:**
  - Menstrual: reps cut 30%, recovery swap offered, 75s rest.
  - Follicular: overload nudge, 45s rest.
  - Ovulation: test day, 60s rest.
  - Early luteal: normal, 60s rest.
  - Late luteal (last 7 days): reps cut 15%, 75s rest.
- No fertile window by design. Calendar ovulation estimates are unreliable, and this is not a contraception tool.

## Non-negotiables

- Touch targets >= 48px; 8px+ between them.
- Every icon-only control needs `aria-label`; decorative icons get `aria-hidden="true"`.
- Inputs: `rounded-chip border-2 border-cream-edge bg-white px-4 py-3 min-h-[48px]`, always
  with a visible `<label>` (never placeholder-only).
- Focus ring is global (`:focus-visible` in index.css) — never remove it.
- `prefers-reduced-motion` is handled globally; micro-transitions 200ms, see Motion.
- No emoji as icons — lucide-react only.

## Posy, the mascot

A soft 3D flower character: five plump petals in the block colours (blush, sun, sky, lilac, coral),
a round cream face, one smooth, chubby mint body with stubby arms and legs, and white and coral trainers. Nothing sits on her chest. She is
the only 3D thing in the app; every other surface stays flat.

- **Use `<Posy mood size greet tappable />`**, not `Mascot` directly. `Mascot` shows one picture; `Posy` animates her.
- **Mood comes from `mascotMood()`** (`src/domain/mascot.ts`): logged session first, then rest day, phase and time of day. Never set a mood at random.
- **Reactions play once** and return to the mood: wave (hello), jump (finished set or session), sip (water), giggle (tap), nod (saved). Trigger them with `posyReact()` right after the user's action.
- **She is never sad, hurt or disappointed.** A missed day changes nothing about her.
- **Exercises:** give her `move={posyMoveFor(exercise.id)}`. Every exercise has its own movement, with the equipment it really uses. Add a movement whenever an exercise is added.
- **Timers:** on a timed move she moves only while the clock runs and holds still when it is paused. Between sets she drinks water until the rest ends.
- **Opening:** `OpeningScreen` plays once per launch (petals open, then a wave; under 2 seconds; tap to skip). `index.html` shows her as a bud in the same spot while the app loads.
- One large Posy per screen. Below 72px she is shown as a portrait.
- Her pictures are made from the 3D model in `scripts/posy`. Don't draw over them; change the model.
- Reduced motion skips the opening and shows one still picture for every mood and exercise.

# Canary design identity

This file describes the design system as it is built in the presentation website ([`website/`](../website/)). Brand, voice and logo rules are in [`IDENTITY.md`](IDENTITY.md); the logo files are described in [`README.md`](README.md).

The code is the source of truth. If the code and this file disagree, update this file.

| | |
| --- | --- |
| Stack | Next.js 16 (App Router, static export), Tailwind CSS v4, Motion (`motion/react`), Lenis, React Three Fiber with drei |
| Tokens | [`website/app/globals.css`](../website/app/globals.css) (`@theme`) |
| Copy | [`website/lib/i18n.ts`](../website/lib/i18n.ts) |
| Facts and sources | [`website/lib/site.ts`](../website/lib/site.ts) |
| Shared UI | [`website/components/ui/`](../website/components/ui/) |
| Sections | [`website/components/sections/`](../website/components/sections/), assembled in [`website/components/Landing.tsx`](../website/components/Landing.tsx) |
| 3D | [`website/components/three/`](../website/components/three/) |
| Colour scheme | Light only (`color-scheme: light`). A dark theme is not decided yet. |

## Colour tokens

All 14 colour tokens in `@theme`. Tailwind turns each into utilities (`bg-paper`, `text-ink-2`, and so on). Hex values for OKLCH tokens are approximate.

| Token | Value in `globals.css` | OKLCH | Hex | Role | Where it is used |
| --- | --- | --- | --- | --- | --- |
| `--color-paper` | `oklch(0.985 0.002 260)` | same | `#f9fafb` | Main light ground. Text on ink buttons. Outline of chart dots. | Hero, Proof, water chain, Savings, Specs, `body`, chart. Also the viewport `themeColor`. |
| `--color-mist` | `oklch(0.958 0.004 260)` | same | `#eff1f4` | Second light ground, for object-first sections. | Air and water stories, Film, Colours; the gap ring around swatches. |
| `--color-ink` | `oklch(0.21 0.012 265)` | same | `#16181e` | Primary text on light grounds. Chart line. The "Without automatic shutoff" bar. Active "Close the lid" button. Logo outline and wordmark on light. | Everywhere on light grounds. |
| `--color-ink-2` | `oklch(0.5 0.012 265)` | same | `#60636a` | Secondary text on light grounds: leads, labels, notes, nav links at rest. | Everywhere on light grounds. |
| `--color-night` | `oklch(0.155 0.008 265)` | same | `#0b0c10` | Dark ground. | Why, Offline, System, Call to action, Footer; film frame; icon discs in Offline. |
| `--color-night-2` | `oklch(0.205 0.01 265)` | same | `#15171c` | Raised surface on night. | Defined, not used. |
| `--color-snow` | `oklch(0.965 0.003 265)` | same | `#f2f3f5` | Primary text on night. Logo outline and wordmark on night (inline logo). | Night sections, nav over night, language switch. |
| `--color-snow-2` | `oklch(0.72 0.01 265)` | same | `#a1a5ab` | Secondary text on night. | Night sections, nav links over night. |
| `--color-canary` | `#f2c417` | `oklch(0.837 0.168 91)` | `#f2c417` | Brand and primary action. | Pill, logo bird, lit water-chain discs, "With Canary" bar, Offline icons, text selection (60%), focus ring on night. |
| `--color-canary-deep` | `oklch(0.58 0.13 85)` | same | `#9d7200` | Focus ring and text caret on light grounds. | `globals.css` only. |
| `--color-oled` | `#62cdff` | `oklch(0.805 0.121 231)` | `#62cdff` | Pixel colour of the air sensor's OLED screen. | Never referenced by name. The same value is hard-coded as `OLED_INK` in `three/oledDraw.ts` and as the glow `rgb(98 205 255 / 0.18)` in `Sections.tsx`. |
| `--color-calm` | `#898c92` | `oklch(0.639 0.010 264)` | `#898c92` | Device state: calm. | Defined, not used. |
| `--color-warn` | `#e69825` | `oklch(0.741 0.150 70)` | `#e69825` | Device state: warning. | Defined, not used. |
| `--color-danger` | `#b32322` | `oklch(0.499 0.180 27)` | `#b32322` | Device state: alarm. | One place: the dot on the smoke chart at the first second the buzzer sounded. |

Other `@theme` tokens: `--font-sans` (Inter), `--ease-out-expo`, `--ease-in-soft` (see [Motion](#motion)).

### Colour values outside the tokens

| Value | Where | What it is |
| --- | --- | --- |
| `oklch(0.86 0.16 92)` (about `#f7cd3a`) | `Pill` hover | A lighter canary for hover. |
| `color-mix(in oklch, var(--color-canary) 60%, transparent)` | `::selection` | Selection highlight, with ink text. |
| `oklch(0.7 0.01 265 / 0.7)` | `html` scrollbar | Thin scrollbar thumb. |
| `#050507` | Offline OLED bezel | Near-black frame around the screen, darker than night. |
| `#1c2230` | `three/Studio.tsx` contact shadow | Blue-grey shadow under the 3D models. |
| `#f3f2ee`, `#3b3e44`, `#f2c417`, `#8ec5e8`, `#9fb59a`, `#ef7f6a` | `sections/Colours.tsx` `PLA` | Enclosure swatches: Cold white, Graphite, Canary yellow, Sky, Sage, Coral. Product colours, not UI colours. |
| `#38d46a`, `#ffb020`, `#ff3b30` | `three/AirNode.tsx` `LED` | The 3D model's RGB LED: normal, warning, danger. |
| `#f2c417` | `three/kit.ts` `HIGHLIGHT` | The glow on a focused 3D part. Same value as `--color-canary`. |

### Contrast

Computed from the hex values above (WCAG 2 ratio).

| Pair | Ratio | Use |
| --- | --- | --- |
| ink on paper | 17.0:1 | Body and headlines |
| ink-2 on paper | 5.8:1 | Secondary text |
| ink-2 on mist | 5.3:1 | Secondary text in stories and Colours |
| snow on night | 17.6:1 | Text on night |
| snow-2 on night | 7.9:1 | Secondary text on night |
| ink on canary | 10.7:1 | Pill label, icons on lit discs |
| canary on night | 11.8:1 | Pill on night, Offline icons, focus ring on night |
| canary-deep on paper | 4.2:1 | Focus ring (needs 3:1) |
| canary on paper | 1.6:1 | Never text, never a thin line |
| danger on paper | 6.3:1 | Chart alarm dot |
| calm on paper | 3.2:1 | Not used yet |
| warn on paper | 2.3:1 | Not used yet. Below 3:1: never alone as text or a thin line. |

## Grounds

There are three grounds: **paper**, **mist** and **night**. Each section sets its background and a `data-ground` attribute.

- `data-ground` takes only `paper` or `night`. Mist sections are tagged `paper`, because the attribute only says "light or dark".
- The nav reads the ground under it (`document.elementsFromPoint(8, 26)`) and switches between a paper bar with ink text and a night bar with snow text.
- The focus ring reads it too: canary-deep on light, canary on night.

### Order on the page

| # | Section | Anchor | `data-ground` | Background | Height rule |
| --- | --- | --- | --- | --- | --- |
| 1 | Hero | `#top` (on `main`) | paper | paper | Own rule: `min-h-[max(100dvh,36rem)]` |
| 2 | Why (fire figures) | | night | night | `.section` |
| 3 | Air story | `#air` | paper | mist | Pinned: `100dvh + 8 × 95dvh` |
| 4 | Proof | `#proof` | paper | paper | `.section` |
| 5 | Film | `#film` | paper | mist | `.section` with `min-h-0` (not a full screen) |
| 6 | Offline | | night | night | `.section` |
| 7 | Water story | `#water` | paper | mist | Pinned: `100dvh + 3 × 95dvh` |
| 8 | Water chain | | paper | paper | `.section` |
| 9 | Savings | `#savings` | paper | paper | `.section` |
| 10 | Colours | `#colours` | paper | mist | `.section` |
| 11 | System | | night | night | `.section` |
| 12 | Specs | | paper | paper | `.section` |
| 13 | Call to action | `#pilot` | night | night | `.section` |
| | Footer | | night | night | Not a section |

How the grounds are used:

- **Mist** holds the object: the two scroll stories, the film and the colour picker.
- **Paper** holds reading and evidence: hero, proof, chain, savings, specs.
- **Night** holds statements: the fire figures, "No Wi-Fi? Still loud.", the whole-building system, and the call to action, which runs into the footer.

Two light sections touch only once with the same ground: the water chain and Savings are both paper.

## Type scale

One family: **Inter**, through `next/font/google`, subsets `latin` and `latin-ext`, with the `opsz` (optical size) axis, `display: swap`. It is self-hosted at build time. `font-optical-sizing: auto` is on.

Base text (`body`): `1.0625rem` (17 px), line height 1.5, tracking `-0.01em`. `h1`, `h2` and `h3` are weight 600 with `text-wrap: balance`. Paragraphs use `text-wrap: pretty`.

| Class | Size | Line height | Tracking | Use |
| --- | --- | --- | --- | --- |
| `.display` | `clamp(2.75rem, 7.2vw, 6rem)` | 1.02 | `-0.038em` | Hero title, call-to-action title |
| `.headline` | `clamp(2.25rem, 5.2vw, 4.25rem)` | 1.04 | `-0.034em` | Section titles, story captions, the Why punchline |
| `.lead` | `clamp(1.1875rem, 1.7vw, 1.375rem)` | 1.42 | `-0.014em` | The line under a headline |
| `.title` | `clamp(1.5rem, 2.4vw, 2rem)` | 1.12 | `-0.022em` | Step titles, spec column heads, the proof caption |
| `.small` | `0.875rem` | 1.45 | `-0.003em` | Notes, labels above controls, footnotes, sources |
| `.tnum` | | | | `font-variant-numeric: tabular-nums` for numbers that change or line up |

Sizes set in place, outside the classes:

| Where | Size |
| --- | --- |
| Hero title (EN, DE) | `clamp(2.75rem, min(7.2vw, 10.5dvh), 6rem)`: also limited by screen height |
| Hero title (RO) | `clamp(2.5rem, min(6vw, 9.5dvh), 5.25rem)`: the Romanian title is longer |
| Hero line | `clamp(1.125rem, min(1.7vw, 3dvh), 1.5rem)`, line height 1.35 |
| Hero sensor names | `clamp(1.125rem, 1.9vw, 1.625rem)`, weight 600 |
| Why paragraphs | `clamp(1.75rem, 3.7vw, 3.25rem)`, weight 600, line height 1.12, tracking `-0.03em` |
| Savings figures | `clamp(3rem, min(7vw, 11dvh), 5.5rem)`, weight 600, tracking `-0.04em` |
| Buttons and segments | `0.9375rem` (small: `0.8125rem`); pill `1.0625rem` |
| Nav links | `0.8125rem` |
| Chart labels | 13 px (marks), 12 px (axis ends) |

Weights in use: 400 (body), 500 (labels, controls, links), 600 (headings, pill, figures). The pattern: the bigger the type, the tighter the tracking and the line height.

## Spacing and the one-screen rhythm

### Content width: `.wrap`

`width: 100%`, `max-width: 75rem`, centred, side padding `clamp(1.25rem, 4vw, 2.5rem)`.

### One screen per section: `.section`

```css
.section {
  display: flex;
  min-height: 100vh;
  min-height: 100dvh;
  flex-direction: column;
  justify-content: center;
  padding-top: calc(3.25rem + clamp(2.5rem, 7dvh, 5rem));
  padding-bottom: clamp(2.5rem, 7dvh, 5rem);
  scroll-margin-top: -3.5rem;
}
```

- Each section is at least one screen tall (`dvh`, with `vh` as a fallback). Its content is centred vertically in the space below the fixed nav (3.25rem). Taller content just grows.
- `html` has `scroll-padding-top: 3.5rem`; `.section` cancels it with `scroll-margin-top: -3.5rem`. A link jump lands on the section's top edge, under the translucent nav.
- Not every section follows it: the Hero has its own one-screen rule, the two stories are pinned and several screens tall, and the Film drops the minimum height (`min-h-0`).

### Vertical steps inside a section

| Between | Space |
| --- | --- |
| Headline and lead | `mt-5` (1.25rem); `mt-4` in story captions and Colours; `mt-6` in the call to action |
| Lead and the first control or figure | `mt-8` to `mt-12` (2 to 3rem) |
| Large blocks (chart, chain, screenshots, step lists) | `mt-14` to `mt-20` (3.5 to 5rem) |
| Content and its note or footnote | usually `mt-4` to `mt-8` |

### Measure

Headlines are capped in characters (`max-w-[12ch]` to `max-w-[18ch]`), so they break the same way in every language. Leads are capped at `34rem` to `46rem`; notes at `40rem` to `44rem`.

### Breakpoints

Tailwind defaults: `sm` 40rem, `md` 48rem, `lg` 64rem. Nav links appear at `md`. The stories put the caption beside the 3D view at `lg`; below that, the caption sits under it in a `19rem` row.

## Radii

| Radius | Where |
| --- | --- |
| Full (`rounded-full`) | Pill, segmented track and thumb, swatches, icon discs, "Look inside" button, film buttons, savings bars |
| 28 px | Offline OLED bezel |
| 22 px | Film frame |
| 1.5rem (24 px) | Hero sensor cards (the shape of their focus outline) |
| `clamp(14px, 2.4vw, 30px)` | Phone screenshot in System |
| 14 px | Console screenshot in System |
| 10 px | Chart focus area, chart tooltip, readings table |
| 6 px | Focus ring (`:focus-visible`), OLED screen inside the bezel |

### Nested radius rule

Inner radius = outer radius minus the padding between them, never below 0.

Where it holds in the site:

- **Segmented control:** a full-round track with 3 px padding holds a full-round thumb.
- **Watch-the-film button:** 48 px tall (radius 24 px) with 8 px left padding holds a 32 px disc (radius 16 px). 24 − 8 = 16.
- **Film frame:** the videos fill the frame with no padding and are clipped by it, so they share its 22 px radius.

Where it does not hold: the Offline OLED bezel is 28 px with `clamp(1rem, 3vw, 2rem)` of padding, but the screen inside is a fixed 6 px. By the rule it would be 12 px at the smallest padding and 0 at the largest.

## Borders as alpha colours

Hairlines are black or white at low alpha, never a solid grey, so they sit on any ground.

| On | Value | Where |
| --- | --- | --- |
| Light | `black/5` | Readings table rows |
| Light | `black/10` | Spec rows, Savings facts rule, readings table frame |
| Light | `black/12` | Water-chain discs, swatch chips |
| Light | `rgb(0 0 0 / 0.14)` | Chart baseline |
| Light | `rgb(0 0 0 / 0.24)`, dashed 3 3 | Chart event lines |
| Light | `rgb(0 0 0 / 0.3)`, dashed 5 4 | Chart warning level |
| Light | `0 1px 0 rgb(0 0 0 / 0.07)` | Nav bottom hairline, once scrolled |
| Night | `white/12` | System step tops, footer top |
| Night | `white/14` | Offline discs and their connecting line |
| Night | `0 1px 0 rgb(255 255 255 / 0.08)` | Nav bottom hairline over night, once scrolled |
| Night | 1 px ring at `white/0.06` to `white/0.14` | Around the OLED bezel and the screenshots |

Tinted fills follow the same rule: segmented track `black/6.5` (`white/12` on night), "Look inside" button `black/5.5` (`black/9` on hover), savings bar track `black/7`, film buttons `white/16` (`white/26` on hover).

`globals.css` also defines a `.rule` class (black 0.1, white 0.12 on night). No component uses it.

## Elevation and depth

There are no cards. Depth comes from a few shadows, translucency and the 3D scenes.

| Level | Treatment | Where |
| --- | --- | --- |
| Raised control on light | `0 1px 2px rgb(0 0 0 / 0.08), 0 2px 8px rgb(0 0 0 / 0.06)` | Segmented thumb |
| Floating label on light | `0 1px 2px rgb(0 0 0 / 0.08), 0 6px 20px rgb(0 0 0 / 0.1)`, white | Chart tooltip |
| Object on night | 1 px white ring plus a large soft black shadow: `0 30px 80–90px rgb(0 0 0 / 0.55–0.6)`; the OLED bezel uses `0 40px 100px rgb(0 0 0 / 0.6)` | Screenshots, OLED bezel |
| Light source | `0 0 60px rgb(98 205 255 / 0.18)` | Glow around the OLED screen |
| Translucent bar | `backdrop-blur-xl backdrop-saturate-150` over `paper/75` or `night/72` | Nav, film buttons (`white/16`) |
| Pressed chip | `inset 0 1px 1px rgb(255 255 255 / 0.45), inset 0 -2px 4px rgb(0 0 0 / 0.12)` | Swatch chips |
| 3D | Contact shadow under each model (`#1c2230`, opacity 0.4, blur 2.4) and soft studio light | Product scenes |

On night, depth comes from white rings and dark shadows, not from lighter surfaces. `--color-night-2` exists for a raised surface but is not used.

Stacking: the nav is `z-50`; the shared WebGL canvas is fixed, full-screen, `z-10`, transparent and `pointer-events: none`; the chart tooltip is `z-10` inside its box.

## Device states and colour-vision deficiency

The site shows three device states: calm, warning and alarm.

`globals.css` defines three state tokens with this comment: "Device states, as the node's LED and the charts show them. Validated for CVD on paper."

| State | Token | Hex | On paper | Word on the site (EN / RO / DE) |
| --- | --- | --- | --- | --- |
| Calm | `--color-calm` | `#898c92` | 3.2:1 | Calm / Liniște / Ruhig |
| Warning | `--color-warn` | `#e69825` | 2.3:1 | Warning / Avertizare / Warnung |
| Alarm | `--color-danger` | `#b32322` | 6.3:1 | Alarm / Alarmă / Alarm |

How states are shown today:

- **Chart:** one ink line for every state. Only the first alarm second on the smoke run gets a `danger` dot. The state is given in words: in the tooltip, in the readings table ("Sensor showed") and in the chart's marks ("Smoke arrives", "Alarm sounds", "Warning level").
- **OLED screen:** the words WARNING and DANGER in large type. Danger also blinks (inverts every 500 ms).
- **3D LED:** green `#38d46a`, amber `#ffb020`, red `#ff3b30`, matching the copy "The light shows green, amber or red at a glance."

Rules:

- Never show a state by colour alone. Pair it with a word, a shape or a position.
- `warn` is below 3:1 on paper. Don't use it alone for text or thin lines there.
- State colours on night: not decided yet.

## Components

### Nav (`sections/Nav.tsx`)

- Fixed at the top, `3.25rem` tall, three columns: logo (left), section links (centre, from `md`), small pill (right).
- Background: a separate translucent layer with blur, `paper/75` or `night/72`, picked from the ground under the bar. The background fades in 300 ms; the text colour (ink or snow) switches at once.
- A bottom hairline appears once the page has scrolled more than 8 px.
- Links: Air, Water, Proof, Savings, Colours, at `0.8125rem`, ink-2 (snow-2 on night), turning ink (snow) on hover in 150 ms.
- The logo link goes to `#top` and is labelled "Canary, back to top". The bird hops on hover and focus.
- No mobile menu: below `md` the bar shows the logo and the pill only.

### Pill CTA (`ui/controls.tsx` `Pill`)

- The one primary action: "Request a pilot". It appears in the nav (small) and in the hero, both linking to `#pilot`, and in the call to action, where it opens an email with a prefilled subject and body.
- Canary ground, ink text, weight 600, full radius. The same yellow pill on every ground.
- Sizes: default `h-12 px-6`, `1.0625rem`; small `h-8 px-3.5`, `0.8125rem`, with `.hit` to grow the tap area.
- Hover: lighter canary `oklch(0.86 0.16 92)`. Press: `scale(0.97)`. Both 100 ms, ease-out.
- Not decided yet: the pilot contact address. The site uses a reserved placeholder.

### "More" link (`MoreLink`)

- A text link with a chevron: "See how it works". Weight 500, `1.0625rem`, ink (snow on night).
- Hover: underline, and the chevron moves 2 px to the right in 150 ms. The same chevron nudge is used on the hero sensor names.

### Segmented control (`Segmented`)

- A pill track with a sliding white thumb. Used for the proof runs, the savings inputs, the sensor switch and parts list in Colours, and the language switch in the footer.
- Track: `black/6.5`, 3 px padding (`white/12` on night). Thumb: white with a small shadow (`white/20` on night).
- The thumb slides between options with a spring (`bounce: 0`, 0.35 s), using a shared `layoutId`. Label colour changes in 150 ms.
- Sizes: default `h-9 px-4`, `0.9375rem`; small `h-7 px-3`, `0.8125rem`.
- It is a `radiogroup`. Arrow keys move the choice; only the chosen option is a tab stop. With nothing chosen, the first option takes focus. Each option can carry its own `lang` and an accessible name (EN / RO / DE are read as "English", "Română", "Deutsch").

### Swatches (`Swatches`)

- Six round PLA chips, 36 px, with `.hit`. A radio group with the same keyboard model as the segmented control. Each chip has the colour name as its label and tooltip.
- Chosen: a 2 px mist gap, then a 2 px ink ring. Hover: a 2 px ring at `black/18`. Press: `scale(0.95)`. All 150 ms.
- Picking a swatch recolours the 3D shell. The colour eases over about half a second.

### Footnote refs (`Ref`)

- A superscript number at `0.55em`, weight 500, 70% opacity, full on hover.
- It links to `#source-n` in the footer and is labelled "Source n". The sources sit in a closed `<details>`; the link opens it first, so the jump lands on a visible item.
- Numbers come from the order of `SOURCES` in `lib/site.ts`. Every public figure on the site has one.

### 3D product stage and rig framing (`three/Stage.tsx`, `ui/Scene3D.tsx`, `three/Studio.tsx`, `three/scenes.tsx`)

- **One canvas.** The page has a single WebGL canvas, fixed and full-screen, transparent, `pointer-events: none`, hidden from assistive tech. Each `Scene3D` slot in the page is a drei `<View>`: the canvas draws that slot's scene into the slot's rectangle.
- **Lazy.** three.js loads only when a slot is within half a screen of the viewport (`useNear`), and scenes far away are unmounted. Text paints first.
- **Fallback.** Without WebGL, each slot shows the real product photo (multiply blend). In the stories, a line under it says so.
- **Colour.** Renderer uses Khronos PBR Neutral tone mapping (exposure 1.05), so the PLA colours look like their swatches. Pixel ratio 1 to 1.75.
- **Light.** `Studio`: a soft ambient and one key light, an environment built from five rectangular light panels (no downloaded HDR), and a blue-grey contact shadow.
- **Rig framing.** `Rig` frames a box (`w` × `h`) around a target point, seen from a direction, at any aspect ratio: the camera distance is whichever of width or height needs more room. When the pose changes, the camera eases towards it (exponential, rate 3.5 per second), so scroll-driven framing never jumps. Field of view: 26° (24° for the hero cards).
- **Framing rules in the scenes:**
  - Leave room under the case for its shadow to fade before the slot's edge.
  - In the stories, the camera closes in only once the parts are nearly seated, so falling parts never leave the frame.
  - In Colours, the frame is sized for the worst angle (a corner pointing at the camera) plus the shadow, so the model never touches the edge however far it is turned.
- **Hero cards.** Each sensor rises into place once (1.6 s, ease-out). It turns about 0.4 rad towards the visitor while its card is hovered or focused. Pressing the card scales it to 0.98.
- **Colours.** Drag to turn the model all the way round its upright axis. There is no tilt, because tilting would make the case taller than the frame. "Look inside" makes the shell see-through. A part can then be picked on the model (a drag of more than 8 px doesn't count) or from the parts row. The picked part lifts and glows towards canary yellow, and the section's headline and lead become its name, model and job.

### Exploded-view stories (`sections/Stories.tsx`, `lib/story.ts`)

- A pinned stage: the section is `100dvh` plus `95dvh` per step. A sticky, screen-high box holds the 3D view and the caption. The scroll position inside the section drives the scene.
- Caption and scene get separate grid cells, so the canvas never draws over the words. From `lg`, the caption is a `23rem` column on the left; below that, a `19rem` row under the scene.
- **Air story, 8 steps:** "Four sensors.", carbon monoxide, gas, smoke and dust, presence, then "One small box." (the case closes), "It warns on its own." (the screen wakes: normal, then warning), and "Sure before it sounds." (danger, blinking). Parts float in mid-air with a slow drift. The part being described lifts and glows. Each part travels to its seat across first, then down, so it clears the wall before it drops in.
- **Water story, 3 steps:** "Finds the leak.", "Shuts the water.", "Stays shut." The sensor assembles, a puddle reaches the probe, the valve closes, and it stays closed while the floor dries.
- **Captions:** only one at a time. The new caption rises 14 px out of a 6 px blur in 0.65 s; the old one leaves upwards in 0.22 s.
- **Water chain:** after the water story, a paper section shows the shutoff path: Probe, Controller, Switch, Valve. A line draws itself as the list scrolls up the screen (spring: stiffness 120, damping 28). Each stop lights in canary when the line reaches it. The switch knob slides across, and the valve lever swings a quarter turn shut.
- For assistive tech the sticky box is hidden. Each story has a visually hidden `h2` and an ordered list of all its steps.

### Recording chart (`chart/RecordingChart.tsx`)

- Data: `website/data/recordings.json`, the air sensor's own readings at 1 per second (firmware 1.1.0). Three runs: smoke, cooking, gas.
- Drawn as SVG at the measured pixel width; 340 px tall, 260 px below 560 px wide.
- One ink line (2 px) over an ink area at 7%. Each run keeps its own vertical scale: smoke 0 to 1,800 µg/m³, cooking 0 to 100 µg/m³, gas 0 to 2,000 (a raw sensor value with no unit).
- Marks, at most two per run: dashed event lines ("Smoke arrives", "Alarm sounds", "Gas let out"), a shaded window ("Cooking"), and a dashed "Warning level" line on the cooking and gas runs, where the point is that the reading stayed under it. A `danger` dot marks the first alarm second on the smoke run.
- The x axis shows only the start (0) and the end (seconds, or minutes for long runs).
- Inspecting: pointer or touch picks the nearest sample and shows a crosshair and a white tooltip (value, second, state). The chart is focusable: Left and Right move one sample, Shift moves ten, Escape clears. Each reading is announced.
- The run's caption above the chart is a live region. "Show the readings as a table" opens the full data with a sticky header.

### Savings results (`sections/Sections.tsx` `Savings`)

- Two segmented controls: the leak ("Tap" or "Washing machine") and how long it ran ("1 hour", "A night", "A weekend").
- Two results side by side: "Without automatic shutoff" (ink bar) and "With Canary" (canary bar). Each has a large tabular figure in litres, a bathtub comparison, and an 8 px (`h-2`) full-round bar on a `black/7` track. The bar length is the result's share of the larger one. A tiny result keeps a visible sliver (0.8%).
- The figures count up while the bars fill (1.1 s) when the results first come into view, and again after every change. On the server and under reduced motion they show the final values.
- A hidden live region reads the final figures once, not mid-count.
- The note under the results gives the flow rate with its source, and the assumption: "We assume the valve takes 15 more to close." Two insurance facts follow, each with a footnote.

### Film player (`sections/Film.tsx`)

- A 22 px rounded night frame with a muted preview loop (`canary-trailer.mp4`, poster image) and the full film (`canary-film.mp4`) stacked in the same place. Both load nothing until needed (`preload="none"`).
- The preview plays while at least 35% of the frame is in view and pauses when it leaves. A pause the visitor chose sticks. Under reduced motion it never autoplays.
- A 44 px frosted round button (bottom right) plays or pauses the preview.
- "Watch the film 1:30" swaps in the full film with sound and controls, in the same frame (300 ms crossfade), and moves focus to it. From `md` this button sits on the frame, frosted; on phones it sits under the frame as an ink pill.
- A caption below says the film is in English, with captions.

### Other parts

- **Why counter:** the three sentences rise word by word. The four IGSU figures count up from 0 over 2.6 s. Each figure keeps its final width, so nothing reflows; screen readers get the final value.
- **Offline OLED:** the air sensor's own screen, drawn from the firmware's layout at true pixel scale (`image-rendering: pixelated`), in a near-black bezel. It shows "No WiFi", "Hub lost" and DANGER, inverting every 500 ms.
- **Specs table:** an ARIA table. Two columns from `md`; below that each row stacks and repeats the column name.
- **Icons (`ui/icons.tsx`):** one line set on a 24 grid with 2 px round strokes, to sit beside semibold text. Paths follow Lucide (ISC); the valve and relay are drawn for Canary. The "Look inside" icon uses a 1.75 stroke.

## Motion

### Easings

| Name | Value | Use |
| --- | --- | --- |
| Expo out (`--ease-out-expo`) | `cubic-bezier(0.16, 1, 0.3, 1)` | Everything that arrives: words, captions, Offline steps, counting figures |
| Soft in (`--ease-in-soft`) | `cubic-bezier(0.4, 0, 1, 1)` | Everything that leaves: caption exit, Colours row exit, the bird settling back. Same curve as Tailwind's `ease-in`. |
| Hop | `cubic-bezier(0.34, 1.56, 0.64, 1)` | The logo bird only (the one overshoot) |
| Fill | `cubic-bezier(0.25, 0.8, 0.3, 1)` | Savings figures and bars |
| Swap in | `cubic-bezier(0.2, 0.8, 0.2, 1)` | Colours row (swatches or parts) arriving |
| Tailwind `ease-out` | `cubic-bezier(0, 0, 0.2, 1)` | Pill, chevron nudge, card press, Colours headline arriving |
| Tailwind default | `cubic-bezier(0.4, 0, 0.2, 1)` | Colour transitions with no easing class |
| Spring | `bounce: 0`, 0.35 s | Segmented thumb |
| 3D | cubic ease-out and ease-in-out; exponential damping | Parts, camera, hover turn, shell colour |

The two easing tokens are never used by name. Their curves are written inline (`[0.16, 1, 0.3, 1]` in Motion, `cubic-bezier(...)` in CSS).

### Durations

| What | Duration |
| --- | --- |
| Pill hover and press; film play/pause button | 100 ms |
| Segmented label colour, swatch ring and press, nav link colour, chevron nudge, card press, "Look inside", "Watch the film" | 150 ms |
| Footer sources chevron | 200 ms |
| Colours headline swap | in 200 ms after 90 ms; out 140 ms (opacity and a 4 px blur) |
| Colours row swap | in 0.2 s (rises 6 px); out 0.14 s |
| Nav ground change; film crossfade | 300 ms |
| Logo bird | hop 0.32 s; back 0.18 s |
| Segmented thumb | spring, 0.35 s |
| Story caption | in 0.65 s; out 0.22 s |
| Colours model swap (3D) | 0.5 s |
| Words rising (Why) | 1.1 s each, 45 ms apart |
| Offline steps | 0.9 s each, 0.35 s apart; connecting line 1.6 s |
| Savings count and bars | 1.1 s |
| Hero sensors rising (3D) | 1.6 s, after 0.3 s (air) or 0.45 s (water) |
| Why figures counting | 2.6 s, after 0.35 s |
| OLED danger blink | 500 ms per phase |

### Frequent actions barely move

The more often something is used, the less it moves:

- Buttons, swatches and links: colour changes and a press of 0.95 to 0.98 scale, in 100 to 150 ms. Nothing bounces. The only slide is the segmented thumb, with no overshoot.
- Switching language is instant: every language ships in the page, so there is no reload or transition.
- Hover on a hero card turns the 3D model slightly; it never jumps.
- Large motion is kept for things that happen once (entrances) or that the visitor drives (scroll stories, the water chain).

### Lenis smooth scroll

- Started in `Landing.tsx`: `new Lenis({ autoRaf: true, anchors: true, lerp: 0.12 })`.
- It weights wheel scrolling. Touch keeps its native feel. In-page links glide and land where the CSS scroll margins say.
- While Lenis runs, `html.lenis` turns CSS `scroll-behavior` off, so the two don't fight.
- Scrollable boxes inside the page opt out: the readings table (`data-lenis-prevent`) and the parts row in Colours (`data-lenis-prevent-horizontal`).
- Under reduced motion Lenis is not started at all.

### Entrance animations (`ui/entrance.ts`)

- `useEntrance` plays an entrance the first time an element scrolls into view, when its top passes 22% above the bottom of the screen.
- The rendered page is the default state. The entrance runs only for elements that start below the fold, with JavaScript on and reduced motion off. Anything already on screen at load stays as rendered.
- Built-in entrance `WORDS`: each word rises `0.45em` out of a 10 px blur, 1.1 s, 45 ms apart.
- `Offline` adds two: steps slide in 16 px from the left out of an 8 px blur, and the line between them grows from the top.

### Reduced motion

`Landing` wraps the page in `<MotionConfig reducedMotion="user">`, and passes a `calm` flag (from `useReducedMotion`) to every section with motion.

| Element | Normal | Reduced motion |
| --- | --- | --- |
| Page scroll | Lenis | Native; CSS `scroll-behavior: auto` |
| Entrances (words, Offline steps) | Play once | Content as rendered |
| Story captions | Rise out of a blur | Fade only |
| Air story 3D | Parts explode, tour, assemble | Assembled from the start; the shell is see-through for the first five steps; no drift |
| Water story 3D | Assembles | Assembled; the puddle and valve still follow the scroll |
| Water chain | Draws with the scroll | Fully lit |
| Why figures, Savings figures | Count up | Final values |
| Hero sensors | Rise in, turn on hover | Still |
| Colours model swap | Rises and scales in | Instant |
| Colours headline swap | Fade and blur | Fade, no blur |
| Parts row | Scrolls smoothly to the picked part | Jumps |
| Film preview | Autoplays muted in view | Doesn't autoplay; the play button works |
| Offline OLED | Blinks | Still |
| Logo bird | Hops | Still |
| Segmented thumb | Slides | Motion drops the slide (layout animation) |

## Accessibility, as implemented

- **Language:** `<html lang>` matches the route and changes with the language switch. Each language option carries its own `lang`.
- **Focus:** `:focus-visible` draws a 2 px canary-deep outline, 3 px offset, 6 px radius; canary on night grounds.
- **Hit areas:** `.hit` adds an invisible 8 px on every side, without moving layout. Used on the small pill, swatches, the logo links and the footer sources toggle. The film buttons and "Look inside" are 44 px; default segments are 36 px. The small segments of the language switch are 28 px, with no extra hit area.
- **Radio groups:** segmented controls and swatches are `radiogroup`s with arrow keys and one tab stop.
- **Toggle:** "Look inside" uses `aria-pressed`.
- **Live regions:** the proof caption, the chart reading under the cursor, the savings results (final values only) and the Colours selection.
- **Chart:** keyboard inspection and a full data table.
- **Stories:** the visual stage is hidden; a hidden `h2` and ordered list carry the steps.
- **3D:** each slot is `role="img"` with a label (for example "Air sensor, Cold white"). The canvas itself is hidden. Without WebGL, real photos with alt text replace it.
- **Moving numbers:** screen readers get the final figure; the counting copy is hidden.
- **Colour is never alone:** chart states, OLED states and the LED are always named in words.
- **Contrast:** see [Contrast](#contrast).
- **Reduced motion:** see the table above.
- **Without JavaScript:** the root page forwards to `/en/` with a meta refresh and shows links to all three languages. Entrances leave content visible. Figures render at their final values. The 3D slots stay empty: the photo fallback appears only once JavaScript has found that WebGL is missing.
- **Film:** the preview is muted and hidden from assistive tech; the full film has native controls, a label and takes focus when opened.

## Internationalisation

- **Languages:** English, Romanian, German, at `/en/`, `/ro/` and `/de/` (static export, `generateStaticParams`, `dynamicParams = false`). The root `/` forwards by browser language, defaulting to English.
- **Metadata:** title and description per language; canonical and `hreflang` alternates, with `x-default` pointing at `/`. URLs are relative because no production domain is set. Production domain: not decided yet.
- **One dictionary type:** `Dict` is the type of the English dictionary. Romanian and German must have the same keys, or the build fails.
- **Switching:** all three dictionaries ship in the page. The switch is instant and updates `<html lang>`, the document title and the URL (keeping the hash).
- **Placeholders and numbers:** `{n}` slots are filled in order by `fill()`. Numbers use `Intl.NumberFormat` with `en-GB`, `ro-RO` and `de-DE`.
- **Romanian** uses full diacritics (ă, â, î, ș, ț). Inter is loaded with `latin-ext` for them.
- **German runs longer.** Counted over every string in `i18n.ts`: English 8,096 characters, Romanian 8,691 (+7%), German 9,254 (+14%). German also has long compounds, such as "Eigentümergemeinschaften" and "Wohngebäudeversicherungen".
- How the layout absorbs length:
  - headlines are capped in `ch` and balanced (`text-wrap: balance`); paragraphs use `text-wrap: pretty`;
  - controls wrap (`flex-wrap`);
  - the parts row in Colours scrolls sideways, with faded edges;
  - the specs table stacks on narrow screens;
  - the hero title is limited by screen height as well as width.
- The only per-language layout rule is a smaller hero title for Romanian. There is no German-specific rule, and no `hyphens` setting.
- **Screenshots** exist in English and Romanian. The German page shows the English ones and says so ("Bildschirmfotos aus der englischen Version.").
- **Film** is in English in every language, and each caption says so.

## How to add a new section

1. **Write the copy first.** Add keys to the `en` dictionary in `website/lib/i18n.ts`, then to `ro` and `de`. Follow [`IDENTITY.md`](IDENTITY.md). Put public figures in `website/lib/site.ts`, add the source to `SOURCES`, and cite it with `<Ref>`.
2. **Pick a ground.** Use `<section data-ground="paper|night" className="section bg-paper|bg-mist|bg-night">`. Mist is for object-first sections and is tagged `paper`. On night, use `text-snow` and `text-snow-2`. Check the neighbours in [Order on the page](#order-on-the-page).
3. **Lay it out with the classes.** Content goes in `.wrap`. Use `h2.headline` with a `max-w-[..ch]`, `.lead` in ink-2 (snow-2 on night), and `.small` for notes. Use the spacing steps above.
4. **Reuse the components.** Use `Pill`, `MoreLink`, `Segmented`, `Swatches`, `Ref` and the icons in `ui/icons.tsx`. Don't add a second primary action.
5. **Use the tokens.** Take colours from `@theme`. Borders are black or white at low alpha. Radii follow the nested-radius rule.
6. **Motion.** Use `useEntrance` with the expo curve for arrivals. Controls get 100 to 150 ms. Make the section work with `calm`, under reduced motion and without JavaScript: render the finished state by default.
7. **3D.** Use `Scene3D` with a `label` and a photo `fallback`. Never add a second canvas.
8. **Accessibility.** Give it a heading (hidden if the design has none), a keyboard path, a live region for numbers that change, and words next to every state colour.
9. **Navigation.** Add an `id`, and a nav link only if it is a main stop. Check that a jump lands with the content clear of the nav.
10. **Check** at 320 px wide, on a short laptop screen, in German, with reduced motion on and with WebGL off.

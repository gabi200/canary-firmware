# Canary brand kit

| Document | What it covers |
| --- | --- |
| [IDENTITY.md](IDENTITY.md) | Brand identity: audience, promise, positioning, personality, voice, product names, logo usage, colour roles, typography, imagery, motion character, words to use and avoid |
| [DESIGN.md](DESIGN.md) | Design identity as built in the website: tokens, grounds, type scale, spacing, radii, borders, depth, components, motion, accessibility, i18n |
| [Logo kit](#files) (this file) | The logo files, colours, construction, clear space and minimum sizes, website use, and how to regenerate |

A yellow canary in flight, crossing a house-roofed shield, with the wordmark CANARY to its right.
Every file here is generated from `scripts/geometry.mjs`. Do not edit the SVGs or PNGs by hand: change the geometry and rebuild (see the last section).

## Files

| File | What it is | Colours |
| --- | --- | --- |
| `mark-light.svg` | Mark, for light grounds | bird `#f2c417`, outline `#16181e` |
| `mark-dark.svg` | Mark, for dark grounds | bird `#f2c417`, outline `#ffffff` |
| `mark-mono.svg` | Mark, one colour | `currentColor` |
| `lockup-light.svg` | Mark + wordmark, horizontal, for light grounds | bird `#f2c417`, outline and wordmark `#16181e` |
| `lockup-dark.svg` | Same, for dark grounds | bird `#f2c417`, outline and wordmark `#ffffff` |
| `lockup-mono.svg` | Same, one colour | `currentColor` |
| `favicon.svg` | Small-size mark, adapts to the colour scheme with `@media (prefers-color-scheme: dark)` | bird `#f2c417`, outline `#16181e` (light) / `#ffffff` (dark) |
| `app-icon.svg` | Vector master of the app icon: small-size mark on a square ground, opaque | ground `#0b0c10`, bird `#f2c417`, outline `#ffffff` |
| `ico/favicon.ico` | 16, 32 and 48 px PNG entries, small-size mark on a rounded tile (works on light and dark tab bars) | as `app-icon.svg` |
| `png/favicon-16.png`, `-32`, `-48` | The ICO entries as separate files | as above |
| `png/apple-touch-icon.png` | 180 x 180, opaque (RGB, no alpha channel) | as above |
| `png/icon-192.png`, `png/icon-512.png` | Web manifest icons, rounded tile on transparent | as above |
| `png/maskable-512.png` | Web manifest maskable icon, opaque, mark inside the centre 80% circle | as above |
| `png/app-icon-1024.png` | Store and launcher master: 1024 x 1024, opaque RGB, square corners (iOS rounds them) | as above |
| `png/app-icon-1024-foreground.png` | Android adaptive icon foreground, transparent, mark inside the 66/108 safe circle | bird `#f2c417`, outline `#ffffff` |

Android adaptive icon background: solid `#0b0c10`.

The SVGs have tight viewBoxes (no padding) and no font, bitmap, stroke, mask or filter: every shape is a filled path.

## Colours

| Name | Hex | Source |
| --- | --- | --- |
| Canary (bird) | `#f2c417` | `--color-canary` in `website/app/globals.css`, about `oklch(0.837 0.168 91)` |
| Ink (outline and wordmark on light) | `#16181e` | `--color-ink: oklch(0.21 0.012 265)` |
| White (outline and wordmark on dark) | `#ffffff` | |
| Night (app icon ground, Android background) | `#0b0c10` | `--color-night: oklch(0.155 0.008 265)` |
| Paper (manifest theme and background) | `#f9fafb` | `--color-paper: oklch(0.985 0.002 260)` |

The bird is always canary yellow, except in the mono files. The yellow in the source render measured about `#ffc42a` (`oklch(0.851 0.165 85)`): slightly lighter and warmer than the site token. The kit uses the token, so the logo matches the site.

Yellow on a light ground is low in contrast, as with any yellow logo: the ink outline and wordmark carry the logo there. Do not darken the bird to compensate; use the mono files if a single dark colour is needed.

## Construction

Units are pixels of the 2720 x 1530 source render, shifted by (-250, -380). The mark is 712 x 728 units; the lockup is 2164 x 728.

- **Stroke:** roof and walls are one stroke weight, 42 units (5.8% of the mark height).
- **Roof:** pitch 0.63 (32.2 degrees), mitred apex, square-cut eave on the right. The chimney is 74 units wide, on the right slope.
- **Walls:** vertical, then a circular arc (centreline radius 434), then a straight line meeting the axis at 30 degrees, so the tip is 120 degrees.
- **Gap:** 33 units of clear space around the bird, where it crosses the shield, and between the wing and the head.
- **Bird:** two pieces with 12 nodes in total. The wing's top edge and the tail's top edge are straight lines.
- **Wordmark:** "CANARY" in Montserrat (SIL Open Font License 1.1), outlined. The weight is interpolated between SemiBold and Bold (about 631), so the stems are 42 units, the same as the shield stroke. Cap height 210 units (29% of the logo height), tracking 0.034 em. The gap from the mark to the C is 85 units, about 2 strokes. The cap height is centred on the mark.

**Small-size mark** (`favicon.svg`, ICO, all app icons): at 16 to 48 px the 42-unit outline and the thin fragment of the left wall smear. This variant has:

- a 90-unit stroke;
- a 60-unit gap;
- no left-wall fragment;
- a taller, wider chimney;
- a longer eave.

The bird is unchanged, except in the 16 px ICO entry: there the slit between wing and head is under a pixel, so it is filled (`BIRD_SLIT` in `geometry.mjs`). `favicon.svg` cannot vary by size and keeps the slit.

## Clear space and minimum sizes

Let **x** be the wordmark's cap height: 29% of the logo's height (210 units). Keep at least **x** of empty space on every side of the mark and of the lockup. For example, a lockup 32 px tall needs 9 px of clear space all round.

| Use | Minimum |
| --- | --- |
| Lockup, on screen | 24 px tall (about 72 px wide) |
| Lockup, in print | 25 mm wide |
| Full mark, on screen | 24 px tall |
| Below that | Use the small-size mark (`favicon.svg`), down to 16 px |

## On the website

| Website file | Brand source |
| --- | --- |
| `website/app/icon.svg` | `favicon.svg` |
| `website/app/favicon.ico` | `ico/favicon.ico` |
| `website/app/apple-icon.png` | `png/apple-touch-icon.png` |
| `website/public/icon-192.png`, `icon-512.png`, `maskable-512.png` | `png/` |
| `website/app/manifest.webmanifest` | Lists the three `public/` icons |
| `website/components/ui/Logo.tsx` | Inline lockup: bird in `var(--color-canary)`, shield and wordmark in `currentColor` |

Next.js turns the `app/` files into the `<link>` tags.

## Regenerate

```sh
export PATH=/opt/homebrew/bin:$PATH   # Node 22.2 or later
node brand/scripts/build.mjs
```

`build.mjs` writes every SVG, renders the PNGs in Playwright Chromium through a canvas, and packs the ICO. Opaque icons are written as RGB with no alpha channel.

By default it loads Playwright from `docs/prezentare/video/capture/node_modules/playwright`. Set `PLAYWRIGHT=/path/to/node_modules/playwright` to use another copy.

After a rebuild, copy the files into the website:

```sh
cp brand/favicon.svg website/app/icon.svg
cp brand/ico/favicon.ico website/app/favicon.ico
cp brand/png/apple-touch-icon.png website/app/apple-icon.png
cp brand/png/icon-192.png brand/png/icon-512.png brand/png/maskable-512.png website/public/
```

If the lockup paths change, paste the two `d` attributes from `lockup-light.svg` into `Logo.tsx`: the first is the bird, the second is the shield and wordmark.

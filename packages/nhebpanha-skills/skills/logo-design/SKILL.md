---
name: logo-design
description: Design, generate, vectorize and animate logos as clean hand-written SVG. Covers new marks and monograms, faithful raster-to-vector traces of an existing PNG logo with a measured fidelity check, light/dark and monochrome variants, favicons and app icons, and animated or seasonal versions (Christmas hat, snow, sparkles) built as accessible, dependency-free components. Use whenever someone asks to create, generate, redraw, vectorize, trace, recolor, animate or decorate a logo, brand mark, monogram, wordmark or favicon, or to add a holiday or seasonal touch to a site logo, even if they never say "SVG".
license: MIT
metadata:
  version: "1.0.0"
  author: Nheb Panha
  category: Design
  tags: logo, svg, branding, animation, vectorize, favicon, accessibility
---

# Logo design

A logo is code that ships on every page. A good logo deliverable is a vector that matches its
source, reads on light and dark backgrounds from 16px to hero size, costs no extra requests or
libraries, and never moves for people who asked for less motion. This skill gets you there and
makes you prove each of those with numbers and renders, not adjectives.

## When to use

- Creating a new mark, monogram, wordmark or app icon.
- Turning an existing PNG or JPG logo into SVG without changing it (trace or redraw).
- Variants: monochrome, inverted, dark mode, favicon, app and social icons.
- Animated or seasonal versions of an existing logo: holiday decorations, entrance or hover motion.

## Ground rules, and why

- **Draw in SVG code, not with image generators.** A hand-written path is sharp at every size,
  recolors with CSS, animates, diffs in review and weighs a few KB. A generated bitmap can't be
  themed or edited and may carry rights questions. If the user wants generated imagery for
  something else, keep it out of the mark.
- **An existing logo is not yours to improve.** Keep its shape, proportions, canvas and position.
  Decorations sit on or around the mark and never replace part of it. If you believe the mark
  itself should change, propose it and show both; don't slip it in.
- **Original work only.** Don't imitate another brand's mark or trade dress. If a concept looks
  close to a well-known logo, say so and move away from it.
- **Look at what you made.** "Matches the original", "readable at 16px" and "works in dark mode"
  are claims; back each one with a render or a measurement. The scripts below make that cheap.

## Workflow

### 1. Brief

Find out, asking only for what you can't infer from the project:

- The name, what it stands for, the audience.
- Where it appears: favicon (16-32px), header (24-40px), footer, hero (128-512px), print, social.
- The backgrounds it sits on (light, dark, brand color, photos) and the brand colors.
- Existing assets: search the repo (`public/`, `assets/`, `static/`, favicon links in the HTML head)
  and every place the logo is used, so you can replace them all consistently.
- Constraints: framework, server rendering, "no new dependencies", accessibility requirements.

### 2. Get the mark into SVG

| Source | What to do |
| --- | --- |
| Clean, flat PNG (transparent or solid background), about 200px or larger | Trace with `scripts/trace-logo.mjs` and verify (see `references/vectorize.md`) |
| Low resolution, JPEG noise, or pure geometry (perfect circles, bars) | Redraw on a grid with the raster as a reference; trace only to measure your redraw |
| Gradients, photos, textures | Keep that part raster (WebP/AVIF); vectorize only the flat parts |
| Already SVG | Clean it: remove editor metadata, merge shapes, keep a `viewBox`, round to 1 decimal, use `currentColor` |
| A new logo | Build it on a grid (see `references/construction.md`) |

```bash
node scripts/trace-logo.mjs public/logo.png --out mark.svg --diff mark-diff.png
```

The report gives `meanEdgeErrorPx` (average distance between the traced and original outlines),
`maxPixelError`, `iou`, the outline and hole counts, `inkColor` and the path size. A faithful trace
has `meanEdgeErrorPx` at or below 0.25 (usually under 0.1), and its diff shows only speckle along
the edges. Also check that `inkColor`, the outline count and the hole count match what you see:
the gate only proves the trace matches the ink map, not that the right thing was treated as ink.
In practice, a 350px logo traced to 64 points and a 2.1 KB path, with a mean edge error of 0.06px.

### 3. Make it adapt to where it's shown

- Fill with `currentColor` or a CSS variable, so the mark follows the theme's text color. Offer
  explicit variants for fixed surfaces: the original colors on the surface it was designed for,
  and a dark-on-light version.
- Graphics need at least 3:1 contrast against every background they sit on (WCAG 1.4.11).
- In forced-colors (Windows High Contrast) mode, draw the mark in `CanvasText` and hide decorations.
- When the SVG replaces an existing image, keep the source canvas (`viewBox="0 0 w h"`). It then
  drops into the same box with the same framing. For icons, crop to a square (`--square`).

### 4. Check the size ladder

```bash
node scripts/render-check.mjs mark.svg                    # 16-256px, light and dark rows
```

Look for counters closing up, strokes under about 1px at 16px, wasted padding at small sizes
(crop it for the favicon), and decoration turning into noise. Simplify for small sizes rather
than shrinking detail: give the favicon its own geometry, or hide detail by size (step 5).

### 5. Animated or seasonal variants (optional)

Read `references/animation.md`, and start from `assets/SeasonalLogo.vue` (Vue 3: a mark with a
Santa hat, settled and falling snow, golden sparkles, theming, size tiers and accessibility).
The rules that matter most:

- **Layer order:** background particles, then the mark, then attached props (hat, snow cap),
  then foreground particles, then sparkles. The mark stays fully readable.
- **Motion:** animate only `transform` and `opacity`. Use long, eased loops with staggered
  durations and negative delays, so the motion is already under way when the page loads.
  Positions are fixed numbers, never `Math.random()`, so server and browser render the same markup.
- **Pivots:** place each part with an SVG `transform` attribute on a parent `<g>`, and animate a
  child with CSS. The child's local origin is then the pivot (a hat brim, a pompom's knot).
- **Small sizes:** container queries on the component's own width hide extra particles and
  enlarge the rest. A 24px header logo gets 4 flakes, not 16.
- **Respect people:** with `prefers-reduced-motion`, show a designed still frame. Provide an
  `animated` switch, pause animations while off screen, and give every instance its own
  gradient and clip ids. Continuous motion in persistent UI should be possible to turn off
  (WCAG 2.2.2), so expose a switch that the site can wire to a control.
- **Seasons:** a site setting (`auto | <season> | off`) plus a date window, resolved once in
  server-shared state, with a per-instance override.

### 6. Integrate

- Replace every existing use (header, footer, admin, emails if they inline it) with the new
  component or SVG, keeping the existing size, tile and ring classes so the layout doesn't move.
- Next to visible text (a link that already says the name), mark the logo decorative
  (`aria-hidden="true"`). On its own, give it `role="img"` and an `aria-label`.
- Inline the SVG when it needs theme color, animation or interaction. Use `<img src="mark.svg">`
  for a static mark where caching across pages matters.
- Don't add animation or SVG libraries for this; CSS and a few lines of script cover it.

### 7. Verify, then report

- Traced marks: the report numbers, plus the diff image you inspected.
- `render-check.mjs` sheets: sizes by themes, animation frames (`--time 300,1200,4000`), and
  the still frame (`--reduced-motion`).
- The running app: no console errors or warnings, no duplicate ids, `document.getAnimations()`
  returns 0 with reduced motion, and off-screen instances are paused.
- The project's own type check, tests and production build. Then grep the built CSS for your
  critical rules (container queries, reduced motion, forced colors), since minifiers rewrite them.
- Size: a mark path is usually under 4 KB; an animated component about 5-6 KB gzipped.

Report what changed, the files, usage examples, the measured results, and anything you could not
verify (for example, a framework mode the project doesn't use).

## Pitfalls that cost real time

- **Curve fitting** overshoots next to long straight edges, and anti-aliasing bevels square
  corners. `trace-logo.mjs` clamps tangents and rebuilds corners; do the same if you fit by hand.
- **Pixel IoU** swings on small marks when half-covered edge pixels flip. Judge by the mean edge
  distance and the diff instead.
- **Headless Chrome doesn't advance CSS animations**, so a plain screenshot always shows time 0.
  Seek every animation to a time first (`render-check.mjs --time` does).
- **`checkVisibility()`** reports children of a `display: none` SVG group as visible. To count
  what is shown, walk up the ancestors.
- **CSS transforms on SVG children** rotate around the local origin (0,0), not the element's
  center, unless you set `transform-box: fill-box`.
- **Duplicate ids** break gradients and clip paths when the logo appears twice (header and footer).
  Use per-instance ids (`useId()` in Vue 3.5 or React 18).
- **Vue scoped CSS:** `:global(.dark) .x` unscopes the whole selector and drops `.x`. Prefer
  non-scoped CSS with prefixed class names, with base rules in `:where()` so utility classes win.
- **Vue Boolean props** become `false` when absent. Declare `default: undefined` for a tri-state
  "on / off / follow the site setting".
- **`container-type: inline-size`** needs a definite width, or the element collapses to zero.
- **Glows near the canvas edge** turn into hard lines once small sizes scale them up. Keep
  sparkles about 40 units (on a 350 canvas) from the edges.
- **Dependent parts** (the shadow under a hat) must appear and move with their owner.
- **White decorations on a white mark** disappear. Give fur and snow a subtle edge stroke and shading.

## Files

- `scripts/trace-logo.mjs`: PNG to SVG path, with a fidelity report and a diff image.
  `node scripts/trace-logo.mjs --help`. Needs Node 18+, no dependencies.
- `scripts/render-check.mjs`: screenshots of an SVG or HTML page across sizes, themes and
  animation times, a reduced-motion still, and transparent PNG export for icons.
  Needs Node 18+ and Chrome, Edge or Chromium.
- `assets/SeasonalLogo.vue`: a Vue 3 component template with a placeholder mark and Christmas
  decorations. Replace `MARK`, re-fit `HAT` and `SNOW_CAP`, then check it with render-check.
- `references/vectorize.md`: tracing in depth, reading the report, multi-color logos, fixes.
- `references/construction.md`: building new marks, color, lockups, favicons and icon exports.
- `references/animation.md`: animated and seasonal variants, patterns, accessibility, framework notes.

The scripts are helpers. Read them before running, as you would any script.

## Done when

- The mark matches its source (measured) or the approved design, as one clean SVG.
- It reads at every size it is used, on every background, including forced colors.
- Motion, if any, is smooth, pauses off screen, and stops for reduced motion.
- Every place that showed the old logo shows the new one, the build passes, and you have looked
  at the renders.

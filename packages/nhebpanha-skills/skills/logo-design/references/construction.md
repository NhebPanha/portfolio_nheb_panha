# Building a new mark

Use this when there is no logo yet, or when a trace showed that redrawing is the better path.

## Concept first, briefly

- Offer two or three directions, not ten: a **monogram** (initials, or one letter of the name
  in its own script), a **symbol** (one idea from what the brand does), a **wordmark** (the name
  set in a distinctive way). Describe each in a sentence before drawing.
- Check every direction at 16px early. If it only works large, it isn't a logo yet.
- Respect the script you draw in. For Khmer, Thai, Arabic or other scripts, keep the letter's
  structure (its head, stems, subscripts) intact, and ask a native reader to confirm it reads.

## Canvas and grid

- **Icon-first marks:** `viewBox="0 0 64 64"` with coordinates on whole or half units, so edges
  land on pixels at 16, 32 and 64px.
- **Detailed marks:** `viewBox="0 0 512 512"`, or keep a traced source's own canvas.
- Leave a margin (about 1/8 of the canvas) unless the mark is meant to bleed. Keyline shapes help
  optical balance: a circle reads smaller than a square of the same width, so draw it about 6% larger.

## Geometry that survives small sizes

- Build from primitives (`rect`, `circle`, arcs), then merge them into one path for the final file.
- Strokes: at least 1/16 of the canvas (4 units on a 64 grid) to stay visible at 16px.
- Counters (enclosed spaces) at least as wide as the strokes around them, or they fill in.
- Optical overshoot: round and pointed parts go 2-3% beyond the flat lines they should align with.
- Diagonals read heavier than verticals: thin them slightly.
- Convert strokes to filled shapes in the final mark, so it scales and recolors like the rest.

## Letterforms

Don't rely on a web font at runtime: the mark would change whenever the font fails to load.
Either construct the letters geometrically, or outline glyphs from a font whose license allows
use in a logo (check it). Outline with a font tool (for example fontTools or opentype.js), then
adjust spacing by eye: logo letterspacing is optical, not metric.

## Color

- Design in one color first. A mark that needs color to work is fragile.
- One brand color plus a neutral is plenty. Check 3:1 contrast against every background it sits on.
- Dark mode is not a blind inversion: lighten saturated colors and drop pure black outlines.
- Keep a monochrome version (`currentColor`) for favicons, print, and forced-colors mode.

## Writing the SVG

```svg
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" role="img" aria-label="Acme">
  <path fill="currentColor" d="M8 8h20v48H8zM36 8h20L36 56z"/>
</svg>
```

- Use `H`/`V` for straight runs, `A` for true arcs, and relative commands for small details.
- Round to 1 decimal on large canvases, 2 on a 64 grid. Drop editor metadata, ids nobody
  references, and empty groups.
- Bake transforms into the coordinates in the final file. Keep transforms only on parts you animate.
- A single-color mark is usually under 2 KB, a detailed one under 4 KB.

## Lockups and clear space

- Mark only, mark + name horizontal, mark + name stacked. Fix the gap and the relative scale
  once, in the SVG, rather than leaving it to CSS on each page.
- Clear space: at least the stroke width or the height of a letter, on all sides.
- Minimum size: the size where the size-ladder check still reads; document it.

## Deliverables and exports

| File | How |
| --- | --- |
| `mark.svg` (`currentColor`) | the master |
| `mark-color.svg` | the brand colors on the surface it was designed for |
| `favicon.svg` | square crop, with a dark-mode style inside (below) |
| `favicon-32.png`, `apple-touch-icon.png` (180) | `render-check.mjs mark.svg --sizes 180 --bg transparent --ink "#4f46e5" --out apple-touch-icon.png` |
| Social image 1200 x 630 | an HTML page with the lockup, captured with `render-check.mjs page.html --width 1200 --height 630` |
| Maskable app icon | keep the mark inside the central 80% safe zone, on a solid background |

Apple touch icons look best on a solid background color rather than transparent.

```svg
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
  <style>path { fill: #0f172a } @media (prefers-color-scheme: dark) { path { fill: #f8fafc } }</style>
  <path d="..."/>
</svg>
```

```html
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="icon" href="/favicon-32.png" sizes="32x32" type="image/png">
<link rel="apple-touch-icon" href="/apple-touch-icon.png">
```

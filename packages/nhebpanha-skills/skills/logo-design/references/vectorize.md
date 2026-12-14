# Vectorizing an existing logo

Use this when a logo exists only as a bitmap and must become SVG without changing.

## Trace or redraw?

Trace when the source is a clean, flat raster that is large enough. Every edge then carries real
information, and tracing preserves the designer's exact curves. Redraw when:

- the source is small (under about 150px across the mark): its edges are mostly anti-aliasing,
  so a trace comes out soft and blobby;
- it is a JPEG or was upscaled: noise and blur become bumps and rounded corners;
- it is built from obvious primitives (perfect circles, straight bars, equal stroke widths):
  `<circle>`, `<rect>` and arcs are exact and smaller than any trace.

When you redraw, trace anyway and compare: the trace is your ruler.

## Prepare the source

- Find the largest original: search the repo and ask for the design file. Never trace a favicon
  when a 1000px PNG exists somewhere.
- PNG with transparency is ideal. A solid background works too: the script detects dark ink on
  light (or the reverse) from the corner pixels.
- Don't resize before tracing. Resampling softens corners.

## Run it

```bash
node scripts/trace-logo.mjs logo.png --out mark.svg --diff mark-diff.png
```

| Option | Use it when |
| --- | --- |
| `--tolerance 0.3` (default) | the default suits most marks. Use 0.5-0.7 for a smaller path when detail allows, 0.2 for tiny detail |
| `--corner 38` | sharp corners come out rounded: lower it (30). Curves come out kinked: raise it (45) |
| `--threshold 0.5` | thin light-on-dark strokes look too thin: 0.4. Ink spreads too far: 0.6 |
| `--mode alpha\|dark\|light` | the automatic choice traced the background instead of the mark |
| `--color "#hex" --color-range 120` | multi-color logos: one run per color (below) |
| `--min-area 4` | specks or JPEG noise show up as tiny outlines |
| `--crop`, `--square` | a tight or square viewBox, for icons. By default the source canvas is kept |
| `--max-edge-error 0.25` | the pass/fail gate (exit code 2 above it) |

## Read the report

```json
{ "mode": "alpha", "inkColor": "#ffffff", "outlines": 1, "holes": 0, "points": 64,
  "pathBytes": 2124, "iou": 0.99747, "maxPixelError": 0.373, "meanEdgeErrorPx": 0.062 }
```

- `meanEdgeErrorPx`: the average distance between the traced and original outlines. Under 0.1
  is excellent, up to 0.25 is fine, above that look at the diff.
- `maxPixelError`: the worst single pixel, from 0 to 1. Up to about 0.5 is normal on
  anti-aliased edges. Near 1 means a feature was added or lost: find it in the diff.
- `iou`: the overlap of the two shapes. It is informational: on small marks, a handful of
  half-covered edge pixels swing it by 0.005, so don't gate on it.
- `outlines` and `holes`: compare them with what you see. `outlines` counts every closed outline,
  holes included: a ring next to a square gives 3 outlines, 1 of them a hole; a "B" gives 3 with 2
  holes. A missing hole means a counter filled in: lower `--threshold`.
- `inkColor`: should be the mark's color. If it's the background color, the mode is inverted.
- `pathBytes`: most marks land between 1 and 4 KB. Much more suggests noise: raise
  `--tolerance` or `--min-area`.

## Read the diff image

White is ink in both, black is empty in both. Magenta is only in the original (the trace lost
it), green is only in the trace (the trace added it). Single-pixel speckle along edges is normal.
Look for:

| What you see | Fix |
| --- | --- |
| A magenta run along a thin stroke | lower `--tolerance`, or `--threshold 0.4` |
| Magenta or green wedges at corners | lower `--corner`; if the source corner is blurry, redraw it |
| Green blobs in empty space | `--min-area` larger; check `--mode` |
| A whole region inverted | wrong `--mode` |

## Multi-color logos

Trace each color as its own layer, then stack them in the same viewBox:

```bash
node scripts/trace-logo.mjs logo.png --color "#d0202a" --out red.svg
node scripts/trace-logo.mjs logo.png --color "#1e293b" --out ink.svg
```

- Set `--color-range` to about half the RGB distance between this color and its nearest
  neighbor in the logo. Too large and neighbors bleed in; too small and edges thin out.
- Layers that touch can show a hairline gap where both edges are anti-aliased. Trace the lower
  layer slightly fatter (`--threshold 0.4`), or trace the whole silhouette once (alpha mode) as
  the bottom layer and put the colored layers on top.
- Gradients don't trace. Rebuild them as `<linearGradient>` over a traced silhouette, matching
  the colors you sample at the ends.

## After tracing

- Paste the `d` into your component or SVG and keep `fill-rule="evenodd"`: the script writes
  holes as separate outlines.
- Keep the source canvas when the SVG replaces an existing image, so the framing is identical.
  Use `--square` for favicons and app icons.
- Set the fill to `currentColor` or the brand color, then run `scripts/render-check.mjs` over
  the size ladder and both themes before you call it done.

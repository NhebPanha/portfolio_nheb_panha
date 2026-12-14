# Animated and seasonal logo variants

The patterns below come from `assets/SeasonalLogo.vue`: a mark with a Santa hat, settled and
falling snow, and golden sparkles. Read the asset alongside this file. It is the working version
of every snippet here.

## Contents

1. Principles
2. Structure and layers
3. Placing and pivoting parts
4. Motion recipes
5. Small sizes: detail tiers
6. Theming
7. Accessibility and performance
8. Turning seasons on and off
9. Framework notes
10. Verifying motion
11. Motif ideas by season

## 1. Principles

- The mark is the content; decoration is a guest. Never cover more of the mark than an
  accessory would (a hat on a head, snow on a ledge).
- Keep the source canvas, so the animated version drops in where the static one was.
- Calm beats busy: long loops (2.5-13s), eased, staggered. The motion should read as ambience,
  not as something asking for attention.
- Animate only `transform` and `opacity`. They never trigger layout, and each frame repaints
  only a small SVG.
- Use fixed numbers for every position, duration and delay. `Math.random()` gives different
  markup on the server and in the browser, which breaks hydration and makes renders unrepeatable.

## 2. Structure and layers

```html
<span class="seasonal-logo" data-surface="auto">          <!-- size + container for tiers -->
  <svg class="sl-svg" viewBox="0 0 350 350" role="img" aria-label="Acme">
    <defs> gradients, clipPath of the mark, <path id> symbols — ids unique per instance </defs>
    <g class="sl-decor"> back snow </g>                     <!-- 1. behind -->
    <path class="sl-glyph" d="MARK"/>                       <!-- 2. the mark -->
    <g class="sl-decor"> seat shadow (clipped to the mark), snow cap, hat </g>   <!-- 3. attached -->
    <g class="sl-decor"> front snow </g>                    <!-- 4. a few, in front -->
    <g class="sl-decor"> sparkles </g>                      <!-- 5. on top -->
  </svg>
</span>
```

Render the decorations with `v-if` (or `&&` in React) so that switching them off removes them
from the DOM entirely.

## 3. Placing and pivoting parts

CSS transforms on SVG children rotate and scale around the local origin (0,0). So place each
part with an SVG `transform` attribute on a parent group, draw the part around (0,0), and
animate a child with CSS. The origin is then the pivot.

```html
<g transform="translate(125 78) rotate(-12) scale(0.9)">   <!-- HAT anchor: brim centre -->
  <g class="sl-hat-drop">                                   <!-- entrance -->
    <g class="sl-hat-sway"> … hat drawn around (0,0) …      <!-- sways around the brim -->
      <g transform="translate(49 -21)">                      <!-- the knot at the tip -->
        <g class="sl-pompom"><circle cx="2.5" cy="7" r="10.5"/></g>   <!-- swings from the knot -->
      </g>
    </g>
  </g>
</g>
```

- A clip path is read in the user space of the element that references it. To clip a moving
  part to the mark, put `clip-path` on an untransformed outer group and the transform inside it.
- Size accessories against what they sit on: a brim about 1.3x the width of the flat top reads as
  "worn". Keep every part inside the canvas, including while it moves.

## 4. Motion recipes

**Falling particles.** Use three nested groups, so each concern stays independent: x position
(attribute), fall (CSS), drift and spin (CSS), and size (CSS).

```html
<g transform="translate(28 0)">
  <g class="sl-fall" style="--sl-rest: 64px; --sl-o: .9; animation-duration: 9.5s; animation-delay: -.95s">
    <g class="sl-sway" style="--sl-sway: 7px; animation-duration: 3.4s; animation-delay: -.34s">
      <g class="sl-flake-size"><circle r="3.6" class="sl-dot"/></g>
    </g>
  </g>
</g>
```

```css
.sl-fall { transform: translateY(var(--sl-rest)); opacity: var(--sl-o); animation: sl-fall 10s linear infinite; }
.sl-sway { animation: sl-sway 4s ease-in-out infinite alternate; }
@keyframes sl-fall {
  0%   { transform: translateY(-24px); opacity: 0; }
  10%  { opacity: var(--sl-o, 1); }
  85%  { opacity: var(--sl-o, 1); }
  100% { transform: translateY(374px); opacity: 0; }
}
@keyframes sl-sway {
  from { transform: translateX(calc(var(--sl-sway) * -1)) rotate(-24deg); }
  to   { transform: translateX(var(--sl-sway)) rotate(24deg); }
}
```

- The negative delay (`-duration × phase`) starts each particle part-way through its fall, so
  the scene is full on the first frame.
- `--sl-rest` is the particle's position when it stands still (reduced motion). Choose these
  positions as a composition, spread evenly and away from the mark's key strokes.
- Use two depths: small, slow, fainter particles behind the mark, and a few larger, faster ones
  in front.

**Twinkle** (sparkles): mostly invisible, a quick scale-and-rotate flash, staggered.

```css
@keyframes sl-twinkle {
  0%, 100% { transform: scale(0) rotate(0deg); opacity: 0; }
  14% { opacity: 1; }
  24% { transform: scale(1) rotate(45deg); opacity: 1; }
  46% { transform: scale(0) rotate(90deg); opacity: 0; }
}
```

**Prop sway with secondary motion:** the hat rotates ±2.5° over about 5s (alternate), and the
pompom swings ±11° over about 2.6s. Mismatched periods keep the motion from looking mechanical.

**Entrance:** drop the hat in once, `cubic-bezier(0.34, 1.56, 0.64, 1)` over 0.9s with `both`
fill. Anything that depends on it, like the shadow under the brim, fades in only as it lands
(`animation-delay` of about 0.7s). Otherwise the shadow sits on an empty head.

## 5. Small sizes: detail tiers

Respond to the component's own width with container queries, whatever sets that width:

```css
.seasonal-logo { container-type: inline-size; }       /* needs a definite width */
@container (max-width: 119.98px) { .sl-t3 { display: none } .sl-svg { --sl-flake-scale: 1.6 } }
@container (max-width: 55.98px)  { .sl-t2 { display: none } .sl-svg { --sl-flake-scale: 2.6 } }
.sl-flake-size { transform: scale(var(--sl-flake-scale, 1)); }
```

Tier 1 always shows, tier 2 from 56px, tier 3 from 120px. Particles that stay at small sizes get
larger, so they remain visible rather than turning to sub-pixel noise. Scaled-up glows must
still fit inside the canvas, so keep sparkles about 40 units (on 350) from the edges.

## 6. Theming

```css
.seasonal-logo { --sl-ink: currentColor; --sl-snow: #9fb3cb; --sl-edge: rgb(15 23 42 / .16);
  --sl-gold-hi: #fde68a; --sl-gold: #f59e0b; --sl-gold-lo: #b45309; }
.seasonal-logo[data-surface='dark'], .dark .seasonal-logo[data-surface='auto'] {
  --sl-snow: #f8fafc; --sl-edge: rgb(100 116 139 / .45); --sl-gold-hi: #fffbeb; --sl-gold: #fcd34d; --sl-gold-lo: #f59e0b; }
.seasonal-logo[data-surface='dark'] { --sl-ink: #fff; }
```

- `surface="auto"` follows the site theme. `dark` and `light` are for fixed tiles, where the
  tile's color, not the page's, decides.
- White snow disappears on a white page, so light surfaces get icy blue snow and deeper gold.
- White fur on a white mark disappears too, so give it an edge stroke (`--sl-edge`) and a
  shaded gradient.
- Gradient stops can read variables: `<stop style="stop-color: var(--sl-gold)"/>`.

## 7. Accessibility and performance

- **Reduced motion:** `@media (prefers-reduced-motion: reduce) { .seasonal-logo * { animation: none !important } }`.
  Each element's resting transform then applies, so design that still frame deliberately.
- **An `animated` switch:** `data-motion="off"` applies the same rule.
- **Pause off screen:** an `IntersectionObserver` (created in `onMounted`/`useEffect`, never
  during server rendering) toggles a class that sets `animation-play-state: paused !important`.
  A footer logo then costs nothing until it is scrolled into view.
- **Continuous motion in persistent UI** (a header) should be possible to stop (WCAG 2.2.2).
  Expose a site-wide switch (section 8) that a settings control can flip.
- **Forced colors:** draw the mark in `CanvasText` and hide `.sl-decor`.
- **Naming:** next to visible text, make the SVG `aria-hidden="true"`. Otherwise give it
  `role="img"` and `aria-label`. Avoid `<title>`: it shows a tooltip.
- **Unique ids per instance**, sanitized for `url(#…)`: `const uid = 'sl' + useId().replace(/[^\w-]/g, '')`.
- **Specificity:** keep base sizing in `:where(.seasonal-logo)`, so `w-8 h-8` or any class
  on the component wins.

## 8. Turning seasons on and off

Keep the date logic pure and testable, apart from the framework:

```ts
// shared/seasonal.ts
export type Season = 'christmas'
export const seasonOn = (d: Date): Season | null =>
  d.getMonth() === 11 || (d.getMonth() === 0 && d.getDate() <= 6) ? 'christmas' : null   // 1 Dec - 6 Jan
export const resolveSeason = (setting: unknown, d: Date): Season | null => {
  const s = String(setting ?? '').trim().toLowerCase()
  if (['off', 'false', '0', 'none'].includes(s)) return null
  if (['christmas', 'on', 'true', '1'].includes(s)) return 'christmas'
  return seasonOn(d)                                   // "auto" and anything unknown
}
```

```ts
// Nuxt: composables/useSeasonalLogo.ts. useState computes it once on the server and reuses that
// value in the browser, so the two always agree, even across midnight on the last day.
export const useSeasonalLogo = () => {
  const season = useState('seasonal-logo', () => resolveSeason(useRuntimeConfig().public.seasonalLogo, new Date()))
  const enabled = computed({ get: () => season.value !== null, set: (on: boolean) => { season.value = on ? 'christmas' : null } })
  return { season, enabled }
}
```

- Site-wide: `NUXT_PUBLIC_SEASONAL_LOGO=auto|christmas|off`, with `runtimeConfig.public.seasonalLogo: 'auto'`.
- Per instance: `decorations` prop, true/false, or absent to follow the site. In Vue, declare
  `default: undefined`, or absent Boolean props become false.
- Unit-test the window edges: 30 Nov 23:59, 1 Dec 00:00, 6 Jan 23:59, 7 Jan 00:00.
- In Next.js or other React frameworks, resolve the season on the server and pass it down
  (props or context), never from `new Date()` during client render.

## 9. Framework notes

- **Vue 3.5+:** use `useId()`. Write CSS non-scoped with prefixed classes: `:global(.dark) .x`
  in scoped CSS becomes `.dark` alone. Bind style variables with `:style="{ '--sl-rest': '64px' }"`.
- **React 18+:** use `useId()` (its ids contain characters such as `:` or `«` that break
  `url(#…)`, so sanitize them), set up the IntersectionObserver
  in `useEffect`, use a global stylesheet or CSS module for keyframes, and set custom properties
  with `style={{ ['--sl-rest' as string]: '64px' }}`.
- **Plain HTML:** inline the SVG, with a `<style>` inside it for keyframes. As
  `<img src="logo.svg">`, CSS animations still run, but the image can't follow the page's
  theme, be paused by script, or be read by assistive technology beyond its `alt`.

## 10. Verifying motion

```bash
node scripts/render-check.mjs page.html --time 300,1200,4000 --width 1100 --height 320
node scripts/render-check.mjs page.html --reduced-motion
```

- 300ms catches entrance problems (a shadow visible before the hat lands); 1200ms the settled
  pose; later times the loop. Compare frames: particles must move between them.
- For a component, server-render it to HTML (for example with `@vue/server-renderer`) next to
  its CSS, and run render-check on that page. Render it twice and compare the strings: they must
  be identical.
- In the running app (browser console or a DevTools-protocol script):
  - `document.getAnimations().length` returns 0 with reduced motion;
  - off-screen instances carry the paused class;
  - `[...document.querySelectorAll('[id]')]` has no duplicate ids;
  - visible particle counts come from walking up the ancestors for `display: none`
    (`checkVisibility()` misreports SVG children of hidden groups).

## 11. Motif ideas by season

| Season | Attached motif | Ambient motion | Palette |
| --- | --- | --- | --- |
| Christmas | Santa hat, snow cap | falling snow, gold sparkles | red, white, gold |
| New Year | party hat or ribbon | confetti, sparkles | gold, the brand color |
| Khmer, Lunar or Thai New Year | a small lantern or flower garland | drifting petals | red, gold, local colors |
| Halloween | a small witch hat | a bat crossing once, slowly | orange, purple, black |
| Valentine's Day | a small heart on a stroke | rising hearts | rose, red |

Keep motifs small, attached and respectful: check the meaning of colors and symbols in the
audience's culture, and keep religious symbols off a logo unless the brand already uses them.

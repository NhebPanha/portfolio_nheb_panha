<template>
  <span
    ref="root"
    class="seasonal-logo"
    :class="{ 'is-paused': !inView }"
    :style="sizeStyle"
    :data-surface="surface"
    :data-motion="animated ? undefined : 'off'"
  >
    <svg
      class="sl-svg"
      viewBox="0 0 350 350"
      :role="decorative ? undefined : 'img'"
      :aria-label="decorative ? undefined : label"
      :aria-hidden="decorative ? 'true' : undefined"
      focusable="false"
    >
      <defs v-if="showDecorations">
        <clipPath :id="id('mark')"><path :d="MARK" /></clipPath>
        <linearGradient :id="id('red')" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stop-color="#f2454a" />
          <stop offset="0.55" stop-color="#d0202a" />
          <stop offset="1" stop-color="#8a0f19" />
        </linearGradient>
        <linearGradient :id="id('fur')" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="#ffffff" />
          <stop offset="0.65" stop-color="#f3f6fa" />
          <stop offset="1" stop-color="#d3dce8" />
        </linearGradient>
        <radialGradient :id="id('pom')" cx="0.36" cy="0.32" r="0.72">
          <stop offset="0" stop-color="#ffffff" />
          <stop offset="0.62" stop-color="#f1f5f9" />
          <stop offset="1" stop-color="#c9d3e0" />
        </radialGradient>
        <radialGradient :id="id('seat')">
          <stop offset="0" stop-color="#0f172a" stop-opacity="0.32" />
          <stop offset="1" stop-color="#0f172a" stop-opacity="0" />
        </radialGradient>
        <linearGradient :id="id('gold')" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" style="stop-color: var(--sl-gold-hi)" />
          <stop offset="0.5" style="stop-color: var(--sl-gold)" />
          <stop offset="1" style="stop-color: var(--sl-gold-lo)" />
        </linearGradient>
        <radialGradient :id="id('glow')">
          <stop offset="0" style="stop-color: var(--sl-glow); stop-opacity: var(--sl-glow-opacity)" />
          <stop offset="1" style="stop-color: var(--sl-glow); stop-opacity: 0" />
        </radialGradient>
        <path :id="id('star')" :d="STAR" />
        <path :id="id('crystal')" :d="CRYSTAL" class="sl-crystal" />
      </defs>

      <!-- Snow behind the mark -->
      <g v-if="showDecorations" class="sl-decor sl-snow" aria-hidden="true">
        <g v-for="(f, i) in BACK_FLAKES" :key="`b${i}`" :class="tierClass(f.tier)" :transform="`translate(${f.x} 0)`">
          <g class="sl-fall" :style="flakeStyle(f)">
            <g class="sl-sway" :style="swayStyle(f)">
              <g class="sl-flake-size">
                <circle :r="f.r" class="sl-dot" />
              </g>
            </g>
          </g>
        </g>
      </g>

      <!-- The mark itself: never covered by more than an accessory -->
      <path class="sl-glyph" :d="MARK" />

      <g v-if="showDecorations" class="sl-decor" aria-hidden="true">
        <!-- Soft shadow where the hat sits, only on the mark -->
        <g class="sl-seat" :clip-path="`url(#${id('mark')})`">
          <g :transform="hatTransform">
            <ellipse cx="-8" cy="19" rx="50" ry="12" :fill="`url(#${id('seat')})`" />
          </g>
        </g>

        <!-- Snow settled on a flat top of the mark (SNOW_CAP) -->
        <g :transform="snowCapTransform">
          <path
            class="sl-fur"
            :fill="`url(#${id('fur')})`"
            d="M-26.6 3.7C-27.3 -2.9 -22.3 -7.9 -15.6 -7.1C-11.8 -12.1 -3.6 -12.5 0.6 -9.1C5.6 -12.9 14.4 -12.1 18.4 -7.1C24 -7.1 27.8 -2.7 27 3.7C26.8 5.7 25.6 6.7 24 6.7C22 6.7 21.6 12.1 18.4 12.1C15.2 12.1 15.2 6.7 11.8 6.7L-8.8 6.7C-11.8 6.7 -11.4 9.9 -14.4 9.9C-17.4 9.9 -17.2 6.7 -20.2 6.7L-23.8 6.7C-25.4 6.7 -26.4 5.3 -26.6 3.7Z"
          />
        </g>

        <!-- Santa hat (HAT: its origin is the centre of the brim) -->
        <g :transform="hatTransform">
          <g class="sl-hat-drop">
            <g class="sl-hat-sway">
              <path
                :fill="`url(#${id('red')})`"
                d="M-37 -3C-36 -24 -29 -42 -14 -52C0 -61 22 -61 38 -48C46 -41 51 -32 53 -22L45 -20C42 -29 35 -36 24 -37C27 -25 31 -13 36 -3Z"
              />
              <!-- fold shading under the flop and down the right side -->
              <path
                fill="#5c0710"
                opacity="0.42"
                d="M24 -37C35 -36 42 -29 45 -20L49 -21C46 -32 38 -41 26 -43C25 -41 24.5 -39 24 -37ZM24 -37C27 -25 31 -13 36 -3L28 -3C26 -14 25 -26 24 -37Z"
              />
              <!-- highlight -->
              <path fill="#ffffff" opacity="0.2" d="M-30 -6C-29 -24 -22 -40 -9 -48C-19 -37 -24 -22 -24 -6Z" />
              <!-- fur brim -->
              <path
                class="sl-fur"
                :fill="`url(#${id('fur')})`"
                d="M-44 0C-44 -6.5 -40 -10 -34 -10.5Q-29 -13 -23 -11Q-17 -13.6 -11 -11Q-5 -13.6 1 -11Q7 -13.6 13 -11Q19 -13.6 25 -11Q31 -13 35 -10.5C41 -10 44 -6 44 0C44 6 41 10 35 10.5Q31 13 25 11Q19 13.6 13 11Q7 13.6 1 11Q-5 13.6 -11 11Q-17 13.6 -23 11Q-29 13 -34 10.5C-40 10 -44 6.5 -44 0Z"
              />
              <path
                class="sl-fur-texture"
                d="M-31 -2.5q2 -2 4 0M-17 2q2 -2 4 0M-3 -3q2 -2 4 0M11 1.5q2 -2 4 0M25 -2q2 -2 4 0"
              />
              <!-- pompom, hanging from the tip -->
              <g transform="translate(49 -21)">
                <g class="sl-pompom">
                  <circle class="sl-fur" cx="2.5" cy="7" r="10.5" :fill="`url(#${id('pom')})`" />
                </g>
              </g>
            </g>
          </g>
        </g>
      </g>

      <!-- Snow in front of the mark -->
      <g v-if="showDecorations" class="sl-decor sl-snow" aria-hidden="true">
        <g v-for="(f, i) in FRONT_FLAKES" :key="`f${i}`" :class="tierClass(f.tier)" :transform="`translate(${f.x} 0)`">
          <g class="sl-fall" :style="flakeStyle(f)">
            <g class="sl-sway" :style="swayStyle(f)">
              <g class="sl-flake-size">
                <use v-if="f.crystal" :href="`#${id('crystal')}`" :transform="`scale(${f.r / 9})`" />
                <circle v-else :r="f.r" class="sl-dot" />
              </g>
            </g>
          </g>
        </g>
      </g>

      <!-- Golden sparkles -->
      <g v-if="showDecorations" class="sl-decor" aria-hidden="true">
        <g
          v-for="(s, i) in SPARKLES"
          :key="`s${i}`"
          :class="tierClass(s.tier)"
          :transform="`translate(${s.x} ${s.y}) scale(${s.size})`"
        >
          <g class="sl-sparkle-size">
            <g class="sl-twinkle" :style="{ animationDuration: `${s.dur}s`, animationDelay: `${-s.dur * s.phase}s` }">
              <circle r="19" :fill="`url(#${id('glow')})`" />
              <use :href="`#${id('star')}`" :fill="`url(#${id('gold')})`" />
            </g>
          </g>
        </g>
      </g>
    </svg>
  </span>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, useId } from 'vue'

/**
 * A logo mark with optional Christmas decorations: a Santa hat, settled and falling snow, golden sparkles.
 * Template from the logo-design skill. To use it:
 *   1. Replace MARK with your mark as one path on the 350 x 350 canvas (scripts/trace-logo.mjs makes one).
 *   2. Move HAT and SNOW_CAP onto flat tops of your mark, then check with scripts/render-check.mjs.
 *   3. Drive `decorations` from a site setting or the date (references/animation.md).
 *
 *   <SeasonalLogo />                                  64px, follows the theme, decorated
 *   <SeasonalLogo size="2rem" surface="dark" decorative class="rounded-lg bg-zinc-900 p-1" />
 *   <SeasonalLogo :size="160" :decorations="false" /> the plain mark
 *
 * Inline SVG and CSS only: no images or libraries. Motion uses only transform and opacity, pauses
 * off screen and stops for visitors who prefer reduced motion. Vue 3.5+ (useId), SSR-safe.
 */
type Surface = 'auto' | 'dark' | 'light'

const props = withDefaults(defineProps<{
  /** Width and height: a number of px or a CSS length. Leave it out to size with classes or --sl-size (default 4rem). */
  size?: number | string
  /**
   * What the logo sits on. auto: the mark uses the text color and the snow follows the site theme;
   * dark: the original white mark (for dark tiles); light: a dark mark (for light tiles).
   */
  surface?: Surface
  /** Show the seasonal decorations. */
  decorations?: boolean
  /** false: a still logo. Reduced-motion visitors always get a still logo. */
  animated?: boolean
  /** Accessible name. */
  label?: string
  /** Hide from assistive technology, e.g. inside a link that already shows the name. */
  decorative?: boolean
}>(), {
  size: undefined,
  surface: 'auto',
  decorations: true,
  animated: true,
  label: 'Logo',
  decorative: false,
})

const showDecorations = computed(() => props.decorations)

const sizeStyle = computed(() => {
  if (props.size === undefined || props.size === '') return undefined
  return { '--sl-size': typeof props.size === 'number' ? `${props.size}px` : props.size }
})

// Ids must be unique per instance (header and footer both show the logo). useId is SSR-stable.
const uid = `sl${useId().replace(/[^\w-]/g, '')}`
const id = (name: string) => `${uid}-${name}`

// Pause the animations while the logo is off screen.
const root = ref<HTMLElement | null>(null)
const inView = ref(true)
let observer: IntersectionObserver | undefined
onMounted(() => {
  if (!root.value || typeof IntersectionObserver === 'undefined') return
  observer = new IntersectionObserver(([entry]) => { inView.value = entry?.isIntersecting ?? true }, { rootMargin: '48px' })
  observer.observe(root.value)
})
onBeforeUnmount(() => observer?.disconnect())

/* ---------------------------------------------------------------------------------------------
 * Artwork. Everything is in the 350 x 350 canvas. Positions are fixed (no Math.random), so server
 * and browser render the same markup.
 * ------------------------------------------------------------------------------------------ */

/**
 * The mark: one path on the 350 x 350 canvas (fill-rule nonzero). This placeholder is a geometric "N";
 * replace it with your own. A traced mark keeps its source canvas, so it drops in where the old image was.
 */
const MARK = 'M100 80H150V280H100ZM200 80H250V280H200ZM100 80H150L250 280H200Z'

/**
 * Where the accessories sit on the mark. Re-fit them whenever MARK changes, and look at the result.
 *   HAT       centre of the brim, on a flat top. At scale 1 the brim is 88 units wide: about 1.3x the top
 *             it sits on reads as "worn". Keep the crown and pompom inside the canvas (y > 8).
 *   SNOW_CAP  centre and width of another flat top (the cap overhangs it slightly).
 */
const HAT = { x: 125, y: 78, rotate: -12, scale: 0.9 }
const SNOW_CAP = { x: 225, y: 80, width: 50 }
const hatTransform = `translate(${HAT.x} ${HAT.y}) rotate(${HAT.rotate}) scale(${HAT.scale})`
const snowCapTransform = `translate(${SNOW_CAP.x} ${SNOW_CAP.y}) scale(${(SNOW_CAP.width / 46.7).toFixed(3)})`

/** Four-point sparkle, radius 14. */
const STAR = 'M0 -14C1.6 -4.2 4.2 -1.6 14 0C4.2 1.6 1.6 4.2 0 14C-1.6 4.2 -4.2 1.6 -14 0C-4.2 -1.6 -1.6 -4.2 0 -14Z'

/** Six-armed snow crystal, radius 9 (stroked). */
const CRYSTAL = 'M0 0L0 -9M0 -5.2l-2.26 -2.26M0 -5.2l2.26 -2.26M0 0L7.79 -4.5M4.5 -2.6l0.83 -3.09M4.5 -2.6l3.09 0.83M0 0L7.79 4.5M4.5 2.6l3.09 -0.83M4.5 2.6l0.83 3.09M0 0L0 9M0 5.2l2.26 2.26M0 5.2l-2.26 2.26M0 0L-7.79 4.5M-4.5 2.6l-0.83 3.09M-4.5 2.6l-3.09 -0.83M0 0L-7.79 -4.5M-4.5 -2.6l-3.09 0.83M-4.5 -2.6l-0.83 -3.09'

/**
 * Detail tiers keep small logos calm: tier 1 always shows, tier 2 from 56px wide, tier 3 from 120px.
 * Smaller logos draw the remaining flakes and sparkles larger (see the @container rules).
 */
type Tier = 1 | 2 | 3
interface Flake {
  /** x position */ x: number
  /** resting y, used when the logo is still */ y: number
  /** radius */ r: number
  /** seconds per fall */ dur: number
  /** 0..1, where in its fall the flake starts */ phase: number
  /** sideways drift in units, and seconds per drift */ sway: number
  swayDur: number
  /** base opacity */ o: number
  tier: Tier
  crystal?: boolean
}
interface Sparkle { x: number; y: number; size: number; dur: number; phase: number; tier: Tier }

const BACK_FLAKES: readonly Flake[] = [
  { x: 28, y: 64, r: 3.6, dur: 9.5, phase: 0.1, sway: 7, swayDur: 3.4, o: 0.9, tier: 1 },
  { x: 62, y: 182, r: 2.6, dur: 11, phase: 0.55, sway: 6, swayDur: 4.1, o: 0.7, tier: 3 },
  { x: 84, y: 296, r: 3.2, dur: 10, phase: 0.82, sway: 8, swayDur: 3.7, o: 0.8, tier: 2 },
  { x: 118, y: 30, r: 2.4, dur: 12.5, phase: 0.32, sway: 5, swayDur: 4.4, o: 0.65, tier: 3 },
  { x: 150, y: 322, r: 3.8, dur: 8.8, phase: 0.68, sway: 9, swayDur: 3.2, o: 0.9, tier: 1 },
  { x: 182, y: 120, r: 2.5, dur: 11.8, phase: 0.21, sway: 6, swayDur: 4.6, o: 0.7, tier: 3 },
  { x: 222, y: 18, r: 3, dur: 10.4, phase: 0.47, sway: 7, swayDur: 3.9, o: 0.8, tier: 2 },
  { x: 262, y: 306, r: 2.6, dur: 12, phase: 0.9, sway: 6, swayDur: 4.2, o: 0.7, tier: 3 },
  { x: 292, y: 92, r: 4, dur: 9, phase: 0.38, sway: 9, swayDur: 3.5, o: 0.9, tier: 1 },
  { x: 318, y: 214, r: 3, dur: 10.8, phase: 0.62, sway: 7, swayDur: 4, o: 0.8, tier: 2 },
  { x: 334, y: 38, r: 2.4, dur: 12.8, phase: 0.05, sway: 5, swayDur: 4.8, o: 0.65, tier: 3 },
  { x: 46, y: 250, r: 2.8, dur: 11.2, phase: 0.74, sway: 6, swayDur: 3.8, o: 0.7, tier: 3 },
]

const FRONT_FLAKES: readonly Flake[] = [
  { x: 74, y: 150, r: 9, dur: 7.2, phase: 0.15, sway: 10, swayDur: 3.1, o: 0.95, tier: 1, crystal: true },
  { x: 278, y: 252, r: 8, dur: 8.1, phase: 0.6, sway: 9, swayDur: 3.6, o: 0.9, tier: 2, crystal: true },
  { x: 306, y: 160, r: 4.5, dur: 6.4, phase: 0.42, sway: 8, swayDur: 2.9, o: 0.9, tier: 3 },
  { x: 196, y: 316, r: 7, dur: 7.6, phase: 0.85, sway: 8, swayDur: 3.3, o: 0.85, tier: 3, crystal: true },
]

const SPARKLES: readonly Sparkle[] = [
  // Kept 40+ units from the edges: small logos draw sparkles up to 1.9x, and a clipped glow shows a hard edge.
  { x: 226, y: 42, size: 1, dur: 2.8, phase: 0, tier: 1 },
  { x: 284, y: 198, size: 0.9, dur: 3.1, phase: 0.7, tier: 1 },
  { x: 64, y: 110, size: 0.8, dur: 3.4, phase: 0.45, tier: 2 },
  { x: 74, y: 40, size: 0.6, dur: 3.6, phase: 0.6, tier: 2 },
  { x: 96, y: 304, size: 0.7, dur: 3.8, phase: 0.25, tier: 3 },
  { x: 304, y: 56, size: 0.65, dur: 4.2, phase: 0.85, tier: 3 },
]

const tierClass = (tier: Tier) => (tier === 1 ? undefined : `sl-t${tier}`)

const flakeStyle = (f: Flake) => ({
  '--sl-rest': `${f.y}px`,
  '--sl-o': String(f.o),
  animationDuration: `${f.dur}s`,
  // A negative delay starts each flake part-way through its fall, so the snow is already falling on load.
  animationDelay: `${-f.dur * f.phase}s`,
})

const swayStyle = (f: Flake) => ({
  '--sl-sway': `${f.sway}px`,
  animationDuration: `${f.swayDur}s`,
  animationDelay: `${-f.swayDur * f.phase}s`,
})
</script>

<style>
/* Not scoped: every class is prefixed (sl-), and :where() keeps the base rules at zero specificity
   so utility classes (w-8, h-12, p-1, ...) on the component always win. */
:where(.seasonal-logo) {
  display: inline-block;
  flex-shrink: 0;
  vertical-align: middle;
  width: var(--sl-size, 4rem);
  height: var(--sl-size, 4rem);
  line-height: 0;
}

.seasonal-logo {
  /* The detail tiers below respond to the logo's own width, whatever sets it. */
  container-type: inline-size;
  contain: layout paint;

  --sl-ink: currentColor;
  /* Light surfaces: icy snow and deeper gold, so both read on white. */
  --sl-snow: #9fb3cb;
  --sl-edge: rgb(15 23 42 / 0.16);
  --sl-gold-hi: #fde68a;
  --sl-gold: #f59e0b;
  --sl-gold-lo: #b45309;
  --sl-glow: #fbbf24;
  --sl-glow-opacity: 0.4;
}

/* Dark surfaces: white snow and brighter gold. */
.seasonal-logo[data-surface='dark'],
.dark .seasonal-logo[data-surface='auto'] {
  --sl-snow: #f8fafc;
  --sl-edge: rgb(100 116 139 / 0.45);
  --sl-gold-hi: #fffbeb;
  --sl-gold: #fcd34d;
  --sl-gold-lo: #f59e0b;
  --sl-glow-opacity: 0.55;
}
.seasonal-logo[data-surface='dark'] { --sl-ink: #ffffff; }
.seasonal-logo[data-surface='light'] { --sl-ink: #0f172a; }

.sl-svg {
  display: block;
  width: 100%;
  height: 100%;
  overflow: hidden;
  --sl-flake-scale: 1;
  --sl-sparkle-scale: 1;
}

.sl-glyph { fill: var(--sl-ink); }
.sl-fur { stroke: var(--sl-edge); stroke-width: 1.4; }
.sl-fur-texture { fill: none; stroke: #c3cfdd; stroke-width: 1.3; stroke-linecap: round; opacity: 0.8; }
.sl-dot { fill: var(--sl-snow); }
.sl-crystal { fill: none; stroke: var(--sl-snow); stroke-width: 1.7; stroke-linecap: round; }

/* ----- Detail tiers by rendered width ----- */
@container (max-width: 119.98px) {
  .sl-t3 { display: none; }
  .sl-svg { --sl-flake-scale: 1.6; --sl-sparkle-scale: 1.3; }
}
@container (max-width: 55.98px) {
  .sl-t2 { display: none; }
  .sl-svg { --sl-flake-scale: 2.6; --sl-sparkle-scale: 1.9; }
}

/* ----- Motion: transform and opacity only ----- */
/* Resting state (also what reduced-motion visitors see). */
.sl-fall { transform: translateY(var(--sl-rest, 0px)); opacity: var(--sl-o, 1); }
.sl-flake-size { transform: scale(var(--sl-flake-scale)); }
.sl-sparkle-size { transform: scale(var(--sl-sparkle-scale)); }
.sl-twinkle { transform: scale(0.85); }

.sl-fall { animation: sl-fall 10s linear infinite; }
.sl-sway { animation: sl-sway 4s ease-in-out infinite alternate; }
.sl-twinkle { animation: sl-twinkle 3s ease-in-out infinite; }
.sl-hat-drop { animation: sl-hat-drop 0.9s cubic-bezier(0.34, 1.56, 0.64, 1) 0.15s both; }
.sl-hat-sway { animation: sl-hat-sway 4.8s ease-in-out infinite alternate; }
/* The shadow appears as the hat lands. */
.sl-seat { animation: sl-seat-in 0.4s ease-out 0.7s both; }
.sl-pompom { animation: sl-pompom 2.6s ease-in-out infinite alternate; }

@keyframes sl-fall {
  0% { transform: translateY(-24px); opacity: 0; }
  10% { opacity: var(--sl-o, 1); }
  85% { opacity: var(--sl-o, 1); }
  100% { transform: translateY(374px); opacity: 0; }
}
@keyframes sl-sway {
  from { transform: translateX(calc(var(--sl-sway, 6px) * -1)) rotate(-24deg); }
  to { transform: translateX(var(--sl-sway, 6px)) rotate(24deg); }
}
@keyframes sl-twinkle {
  0%, 100% { transform: scale(0) rotate(0deg); opacity: 0; }
  14% { opacity: 1; }
  24% { transform: scale(1) rotate(45deg); opacity: 1; }
  46% { transform: scale(0) rotate(90deg); opacity: 0; }
}
@keyframes sl-hat-drop {
  from { transform: translateY(-56px) rotate(-14deg); opacity: 0; }
  55% { opacity: 1; }
  to { transform: none; opacity: 1; }
}
@keyframes sl-seat-in {
  from { opacity: 0; }
  to { opacity: 1; }
}
@keyframes sl-hat-sway {
  from { transform: rotate(-2.5deg); }
  to { transform: rotate(2.5deg); }
}
@keyframes sl-pompom {
  from { transform: rotate(-10deg); }
  to { transform: rotate(12deg); }
}

.seasonal-logo.is-paused * { animation-play-state: paused !important; }

.seasonal-logo[data-motion='off'] * { animation: none !important; }
@media (prefers-reduced-motion: reduce) {
  .seasonal-logo * { animation: none !important; }
}

/* Windows High Contrast and other forced-color modes: the plain mark in the system text color. */
@media (forced-colors: active) {
  .sl-glyph { fill: CanvasText; }
  .sl-decor { display: none; }
}
</style>

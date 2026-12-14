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
        <clipPath :id="id('mark')"><path :d="GLYPH" /></clipPath>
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

      <!-- The original mark, traced from logo_test.png -->
      <path class="sl-glyph" :d="GLYPH" />

      <g v-if="showDecorations" class="sl-decor" aria-hidden="true">
        <!-- Soft shadow where the hat sits, only on the mark -->
        <g class="sl-seat" :clip-path="`url(#${id('mark')})`">
          <ellipse cx="132" cy="84" rx="50" ry="12" transform="rotate(-12 132 84)" :fill="`url(#${id('seat')})`" />
        </g>

        <!-- Snow settled on the right stem -->
        <path
          class="sl-fur"
          :fill="`url(#${id('fur')})`"
          d="M196.6 71.2C195.9 64.6 200.9 59.6 207.6 60.4C211.4 55.4 219.6 55 223.8 58.4C228.8 54.6 237.6 55.4 241.6 60.4C247.2 60.4 251 64.8 250.2 71.2C250 73.2 248.8 74.2 247.2 74.2C245.2 74.2 244.8 79.6 241.6 79.6C238.4 79.6 238.4 74.2 235 74.2L214.4 74.2C211.4 74.2 211.8 77.4 208.8 77.4C205.8 77.4 206 74.2 203 74.2L199.4 74.2C197.8 74.2 196.8 72.8 196.6 71.2Z"
        />

        <!-- Santa hat on the left arm -->
        <g transform="translate(136 64) rotate(-12)">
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
import { useSeasonalLogo } from '~/composables/useSeasonalLogo'

/**
 * The Nheb Panha mark (the Khmer letter ប, traced from /logo_test.png into one vector path),
 * with optional seasonal decorations: a Santa hat, settled and falling snow, and golden sparkles.
 *
 *   <SeasonalLogo />                                  64px, follows the theme, decorated in season
 *   <SeasonalLogo size="2rem" surface="dark" decorative class="rounded-lg bg-zinc-900 p-1" />
 *   <SeasonalLogo :size="160" :decorations="false" /> the plain mark, always
 *
 * Everything is inline SVG and CSS: no images, scripts or libraries. Motion uses only transform
 * and opacity, pauses off screen, and stops for visitors who prefer reduced motion.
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
  /** Force the decorations on or off. Leave it out to follow the site setting (NUXT_PUBLIC_SEASONAL_LOGO). */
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
  decorations: undefined,
  animated: true,
  label: 'Nheb Panha',
  decorative: false,
})

const { enabled: seasonOn } = useSeasonalLogo()
const showDecorations = computed(() => props.decorations ?? seasonOn.value)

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
 * Artwork. Coordinates are in the original 350 x 350 canvas, so the mark keeps its exact place
 * and size. Positions are fixed (no Math.random), so server and browser render the same markup.
 * ------------------------------------------------------------------------------------------ */

/** The mark, traced from logo_test.png (IoU 0.997 with the original alpha channel). */
const GLYPH = 'M170.5 67.8C170.6 67.9 170.8 68.2 170.8 68.5C170.9 74.7 170.6 98.8 170.6 104.8L134.3 104.8L134.3 112.1L170.8 124.9C170.8 129.6 170.9 148.6 170.8 153.5C170.8 153.8 170.6 154 170.5 154.1C170.3 154.1 169.9 154.2 169.5 154.2C168.5 154.3 166.2 154.1 164.5 154.4C162.8 154.7 160.8 155.3 159.5 156C158.2 156.8 157.1 158.2 156.5 158.9C156.1 159.4 155.9 159.8 155.8 160.5C155.5 168.6 154.9 196.7 154.7 207.5C154.6 214.7 154.6 220.3 154.7 225.5C154.8 230.7 155.1 235.5 155.4 238.5C155.6 240.5 156 242.2 156.3 243.5C156.6 244.7 156.8 245.5 157.5 246.4C158.2 247.3 159.3 248.2 160.5 248.9C161.7 249.7 163.2 250.3 164.5 250.8C165.8 251.3 167.2 251.6 168.5 251.8C169.8 252 170.9 252.1 172.5 252.1C175.5 252.1 183.5 252.1 186.5 251.9C188.1 251.8 189.2 251.5 190.5 251C191.8 250.5 193.5 249.6 194.5 249C195.4 248.4 195.8 248 196.5 247.3C197.2 246.6 198.5 245.9 198.5 244.5C199.1 214.5 199.6 97 199.8 67.5L246.5 67.5C246.8 87.8 248.2 165 248.5 189.5C248.6 199.5 248.6 206 248.5 214.5C248.4 223 248 234.7 247.7 240.5C247.5 244.1 247.1 247.3 246.8 249.5C246.5 251.1 246.2 252.2 245.7 253.5C245.2 254.8 244.4 256.2 243.6 257.5C242.8 258.8 241.8 260.3 240.8 261.5C239.8 262.8 239 263.8 237.5 265C235.5 266.7 231.2 270.1 228.5 271.8C225.9 273.6 223.7 274.5 221.5 275.5C219.3 276.5 218 277.2 215.5 277.8C212 278.7 204.7 280.2 200.5 280.9C196.5 281.5 194.2 281.7 190.5 281.9C186.8 282.2 183.3 282.5 178.5 282.5C172.7 282.5 161.7 282.3 155.5 281.8C149.9 281.4 145 280.4 141.5 279.7C138.6 279.1 136.3 278.3 134.5 277.7C132.9 277.1 132.1 276.8 130.5 276C128.8 275.2 126.3 273.9 124.5 272.7C122.7 271.5 120.9 270.1 119.5 268.9C118.1 267.7 117.4 266.9 116.2 265.5C115 264.1 113.6 262.3 112.4 260.5C111.2 258.7 109.9 256 109.2 254.5C108.6 253.3 108.3 252.3 108 251.5C107.8 250.7 107.8 250.3 107.8 249.5C107.7 240.2 107.3 210.3 107.2 195.5C107.1 181.5 107.1 167.5 107.3 160.5C107.4 157.7 107.7 155.5 108.3 153.5C108.9 151.5 110 149.9 111 148.5C112 147.1 113 146.2 114.5 145.2C116 144.2 119.3 142.9 120.3 142.5C119.1 142.1 116.3 141 113.5 140.3C110.4 139.5 103.5 137.9 101.5 137.5L101.5 67.5C112.8 67.5 158 67.4 169.5 67.5C169.9 67.5 170.3 67.8 170.5 67.8Z'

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

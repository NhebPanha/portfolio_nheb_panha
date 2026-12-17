/**
 * Math for the cursor spotlight (app/composables/useCursorSpotlight.ts, used by
 * app/components/portfolio/ProfileImageReveal.vue). No DOM and no Vue, so it is unit-tested
 * in tests/spotlight.test.ts.
 */

/** The spotlight's radius stays within this range, in CSS px. */
export const SPOTLIGHT_MIN_RADIUS = 100
export const SPOTLIGHT_MAX_RADIUS = 150

/** Default radius as a share of the element's width, before it is kept within the range. */
export const SPOTLIGHT_WIDTH_SHARE = 0.36

/**
 * Share of the radius that is fully clear; from there the mask fades out to the edge.
 * Keep in step with the mask gradient in ProfileImageReveal.vue (`#000 55%`).
 */
export const SPOTLIGHT_SOLID = 0.55

const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v))

/**
 * Spotlight radius for an element `width` px wide: `preferred` when given, otherwise
 * 36% of the width, always within 100–150px.
 */
export function spotlightRadius(width: number, preferred?: number): number {
  const wanted = preferred ?? width * SPOTLIGHT_WIDTH_SHARE
  return clamp(Number.isFinite(wanted) ? wanted : SPOTLIGHT_MIN_RADIUS, SPOTLIGHT_MIN_RADIUS, SPOTLIGHT_MAX_RADIUS)
}

/**
 * Radius that clears the whole `w` x `h` element from (x, y): the farthest corner has to
 * sit inside the fully clear core, not in the soft edge.
 */
export function coverRadius(x: number, y: number, w: number, h: number): number {
  const dx = Math.max(x, w - x)
  const dy = Math.max(y, h - y)
  return Math.hypot(dx, dy) / SPOTLIGHT_SOLID + 1
}

/**
 * Eases `current` toward `target`, independent of the frame rate: after `dt` seconds the
 * remaining distance has shrunk by e^(-rate * dt). A rate of 10 covers ~63% in 0.1s.
 */
export function approach(current: number, target: number, rate: number, dt: number): number {
  if (!(dt > 0) || !(rate > 0)) return current
  return target + (current - target) * Math.exp(-rate * dt)
}

/** Distances under this many px count as arrived, so the animation loop can stop. */
export const SETTLE_PX = 0.1

export type Press = { x: number; y: number; t: number }

/** A press counts as a tap when it ends close to where it began and soon after it began. */
export function isTap(start: Press, end: Press, maxMove = 10, maxMs = 500): boolean {
  return Math.hypot(end.x - start.x, end.y - start.y) <= maxMove && end.t - start.t <= maxMs
}

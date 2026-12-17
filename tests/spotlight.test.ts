import { describe, expect, it } from 'vitest'
import {
  approach,
  coverRadius,
  isTap,
  SPOTLIGHT_MAX_RADIUS,
  SPOTLIGHT_MIN_RADIUS,
  SPOTLIGHT_SOLID,
  spotlightRadius,
} from '#shared/spotlight'

describe('spotlightRadius: 36% of the width, within 100–150px', () => {
  it.each([
    [384, 138.24], // the hero portrait on desktop
    [300, 108],
  ])('%ipx wide -> %fpx', (width, radius) => {
    expect(spotlightRadius(width)).toBeCloseTo(radius, 5)
  })

  it.each([0, 120, 200])('never under 100 when the photo is small (%ipx)', (width) => {
    expect(spotlightRadius(width)).toBe(SPOTLIGHT_MIN_RADIUS)
  })

  it.each([600, 1200, 10_000])('never over 150 when the photo is large (%ipx)', (width) => {
    expect(spotlightRadius(width)).toBe(SPOTLIGHT_MAX_RADIUS)
  })

  it('keeps a preferred radius within the range too', () => {
    expect(spotlightRadius(384, 120)).toBe(120)
    expect(spotlightRadius(384, 40)).toBe(100)
    expect(spotlightRadius(384, 400)).toBe(150)
  })

  it('falls back to the minimum for a width that is not a number', () => {
    expect(spotlightRadius(Number.NaN)).toBe(SPOTLIGHT_MIN_RADIUS)
    expect(spotlightRadius(384, Number.NaN)).toBe(SPOTLIGHT_MIN_RADIUS)
  })
})

describe('coverRadius: the solid core reaches the farthest corner', () => {
  const corners = (w: number, h: number) => [[0, 0], [w, 0], [0, h], [w, h]] as const

  it.each([
    [192, 192, 384, 384], // centre
    [10, 10, 384, 384], // near a corner
    [384, 200, 384, 384], // on the right edge
    [50, 400, 300, 500], // tall frame
  ])('from (%i, %i) in %ix%i', (x, y, w, h) => {
    const solid = coverRadius(x, y, w, h) * SPOTLIGHT_SOLID
    for (const [cx, cy] of corners(w, h)) expect(Math.hypot(cx - x, cy - y)).toBeLessThan(solid)
  })

  it('needs a larger radius from a corner than from the centre', () => {
    expect(coverRadius(0, 0, 384, 384)).toBeGreaterThan(coverRadius(192, 192, 384, 384))
  })
})

describe('approach: frame-rate independent easing', () => {
  it('moves toward the target without passing it', () => {
    const next = approach(0, 100, 10, 1 / 60)
    expect(next).toBeGreaterThan(0)
    expect(next).toBeLessThan(100)
  })

  it('ends at the same place in one long step or many short ones', () => {
    let v = 0
    for (let i = 0; i < 6; i++) v = approach(v, 100, 12, 1 / 60)
    expect(v).toBeCloseTo(approach(0, 100, 12, 6 / 60), 10)
  })

  it('covers about 63% of the way after 1/rate seconds', () => {
    expect(approach(0, 100, 10, 0.1)).toBeCloseTo(100 * (1 - Math.exp(-1)), 10)
  })

  it('works in both directions', () => {
    expect(approach(150, 0, 8, 0.05)).toBeLessThan(150)
    expect(approach(150, 0, 8, 0.05)).toBeGreaterThan(0)
  })

  it.each([0, -0.016, Number.NaN])('stays put for a time step of %s', (dt) => {
    expect(approach(42, 100, 10, dt)).toBe(42)
  })

  it('stays put for a rate that is not positive', () => {
    expect(approach(42, 100, 0, 0.016)).toBe(42)
  })
})

describe('isTap', () => {
  const start = { x: 100, y: 100, t: 1000 }

  it('accepts a short press that barely moved', () => {
    expect(isTap(start, { x: 104, y: 97, t: 1180 })).toBe(true)
  })

  it('rejects a drag', () => {
    expect(isTap(start, { x: 140, y: 100, t: 1150 })).toBe(false)
  })

  it('rejects a long press', () => {
    expect(isTap(start, { x: 100, y: 100, t: 1700 })).toBe(false)
  })

  it('uses the limits it is given', () => {
    expect(isTap(start, { x: 120, y: 100, t: 1900 }, 25, 1000)).toBe(true)
  })
})

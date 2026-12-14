import { describe, expect, it } from 'vitest'
import { parseSeasonalSetting, resolveSeason, seasonOn } from '#shared/seasonal'

// Dates use the local calendar (new Date(y, monthIndex, d)), like seasonOn itself.
const day = (y: number, month: number, d: number, h = 12, min = 0) => new Date(y, month - 1, d, h, min)

describe('parseSeasonalSetting (NUXT_PUBLIC_SEASONAL_LOGO)', () => {
  it.each([undefined, null, '', 'auto', ' AUTO ', 'halloween', 42])('%s -> auto', (v) => {
    expect(parseSeasonalSetting(v)).toBe('auto')
  })
  it.each(['off', 'OFF', ' false ', '0', 'none', 'no', 'disabled'])('%s -> off', (v) => {
    expect(parseSeasonalSetting(v)).toBe('off')
  })
  it.each(['christmas', ' Christmas ', 'on', 'true', '1', 'yes', 'enabled'])('%s -> christmas', (v) => {
    expect(parseSeasonalSetting(v)).toBe('christmas')
  })
})

describe('seasonOn: Christmas runs 1 December to 6 January', () => {
  it.each([
    [day(2026, 12, 1, 0, 0), 'christmas'],
    [day(2026, 12, 14), 'christmas'],
    [day(2026, 12, 25), 'christmas'],
    [day(2026, 12, 31, 23, 59), 'christmas'],
    [day(2027, 1, 1, 0, 0), 'christmas'],
    [day(2027, 1, 6, 23, 59), 'christmas'],
  ])('%s is in season', (date, season) => {
    expect(seasonOn(date)).toBe(season)
  })
  it.each([day(2026, 11, 30, 23, 59), day(2027, 1, 7, 0, 0), day(2026, 7, 15), day(2026, 2, 1)])('%s is not', (date) => {
    expect(seasonOn(date)).toBeNull()
  })
})

describe('resolveSeason', () => {
  it('follows the date on auto', () => {
    expect(resolveSeason('auto', day(2026, 12, 14))).toBe('christmas')
    expect(resolveSeason(undefined, day(2026, 3, 10))).toBeNull()
  })
  it('lets the setting force the decorations on or off', () => {
    expect(resolveSeason('christmas', day(2026, 7, 1))).toBe('christmas')
    expect(resolveSeason('on', day(2026, 7, 1))).toBe('christmas')
    expect(resolveSeason('off', day(2026, 12, 25))).toBeNull()
  })
})

/**
 * Seasonal decorations for the site logo (app/components/SeasonalLogo.vue).
 *
 * The site-wide switch is NUXT_PUBLIC_SEASONAL_LOGO:
 *   auto       (default) decorate during each season's dates
 *   christmas  always show the Christmas decorations
 *   off        never decorate
 * A component can still force decorations on or off with its `decorations` prop.
 */
export const SEASONS = ['christmas'] as const
export type Season = (typeof SEASONS)[number]
export type SeasonalSetting = 'auto' | 'off' | Season

const OFF = new Set(['off', 'none', 'false', '0', 'no', 'disabled'])
const ON = new Set(['on', 'true', '1', 'yes', 'enabled'])

/** Reads the setting leniently: unknown or empty values mean "auto". "on" means the current default season. */
export const parseSeasonalSetting = (value: unknown): SeasonalSetting => {
  const v = String(value ?? '').trim().toLowerCase()
  if (OFF.has(v)) return 'off'
  if (ON.has(v)) return 'christmas'
  return (SEASONS as readonly string[]).includes(v) ? (v as Season) : 'auto'
}

/** Christmas runs from 1 December to 6 January (Epiphany), inclusive, by the given date's local calendar. */
export const seasonOn = (date: Date): Season | null => {
  const month = date.getMonth() + 1
  const day = date.getDate()
  if (month === 12 || (month === 1 && day <= 6)) return 'christmas'
  return null
}

/** The season to decorate for, or null for the plain logo. */
export const resolveSeason = (setting: unknown, date: Date): Season | null => {
  const s = parseSeasonalSetting(setting)
  if (s === 'off') return null
  if (s === 'auto') return seasonOn(date)
  return s
}

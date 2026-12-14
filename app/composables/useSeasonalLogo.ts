import { computed } from 'vue'
import { resolveSeason, seasonOn, type Season } from '#shared/seasonal'

/**
 * The season every <SeasonalLogo> is decorated for (null = the plain logo).
 *
 * It comes from NUXT_PUBLIC_SEASONAL_LOGO (auto | christmas | off) and, for "auto", today's date.
 * useState computes it once and, with server rendering, carries the server's answer to the
 * browser, so the server HTML and the hydrated page always agree.
 *
 *   const { enabled } = useSeasonalLogo()
 *   enabled.value = false   // turn the decorations off everywhere, e.g. from a settings toggle
 */
export const useSeasonalLogo = () => {
  const setting = useRuntimeConfig().public.seasonalLogo
  const season = useState<Season | null>('seasonal-logo', () => resolveSeason(setting, new Date()))

  const enabled = computed<boolean>({
    get: () => season.value !== null,
    set: (on) => { season.value = on ? (seasonOn(new Date()) ?? 'christmas') : null },
  })

  return { season, enabled }
}

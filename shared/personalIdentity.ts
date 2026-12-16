/**
 * Public identity facts used by the portfolio UI and its structured data.
 * Keep identifiers stable when adding localized pages or sibling site domains.
 */
export const PERSONAL_IDENTITY = {
  name: 'Nheb Panha',
  jobTitle: 'Flutter & Full-Stack Developer',
  description:
    'Flutter and full-stack developer based in Phnom Penh, Cambodia. Builds cross-platform mobile apps and web platforms with Flutter, Nuxt, Laravel and Supabase.',
  url: 'https://nhebpanha.cyou/',
  image: 'https://nhebpanha.cyou/image/panha_portrait.jpg',
  location: {
    city: 'Phnom Penh',
    country: 'Cambodia',
    countryCode: 'KH',
  },
  github: 'https://github.com/panhanheb',
} as const

export const PERSONAL_ENTITY_ID = `${PERSONAL_IDENTITY.url}#person`
export const WEBSITE_ENTITY_ID = `${PERSONAL_IDENTITY.url}#website`

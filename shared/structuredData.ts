import { PERSONAL_IDENTITY, PERSONAL_ENTITY_ID, WEBSITE_ENTITY_ID } from './personalIdentity'

export interface JsonLdNode {
  '@type': string
  '@id'?: string
  [property: string]: unknown
}

export interface JsonLdGraph {
  '@context': 'https://schema.org'
  '@graph': JsonLdNode[]
}

export interface PersonalPageGraphOptions {
  url: string
  language: string
  title: string
  description: string
  pageType?: string
  mainEntityId?: string
  nodes?: JsonLdNode[]
}

/** Build a page graph with the same Person and WebSite entity definitions everywhere. */
export const createPersonalPageGraph = (options: PersonalPageGraphOptions): JsonLdGraph => {
  const person: JsonLdNode = {
    '@type': 'Person',
    '@id': PERSONAL_ENTITY_ID,
    name: PERSONAL_IDENTITY.name,
    url: PERSONAL_IDENTITY.url,
    jobTitle: PERSONAL_IDENTITY.jobTitle,
    description: PERSONAL_IDENTITY.description,
    image: PERSONAL_IDENTITY.image,
    sameAs: [PERSONAL_IDENTITY.github],
    address: {
      '@type': 'PostalAddress',
      addressLocality: PERSONAL_IDENTITY.location.city,
      addressCountry: PERSONAL_IDENTITY.location.countryCode,
    },
  }

  const website: JsonLdNode = {
    '@type': 'WebSite',
    '@id': WEBSITE_ENTITY_ID,
    url: PERSONAL_IDENTITY.url,
    name: PERSONAL_IDENTITY.name,
    description: PERSONAL_IDENTITY.description,
    inLanguage: ['en', 'km'],
    publisher: { '@id': PERSONAL_ENTITY_ID },
  }

  const page: JsonLdNode = {
    '@type': options.pageType ?? 'WebPage',
    '@id': `${options.url}#webpage`,
    url: options.url,
    name: options.title,
    description: options.description,
    inLanguage: options.language,
    isPartOf: { '@id': WEBSITE_ENTITY_ID },
    author: { '@id': PERSONAL_ENTITY_ID },
    ...(options.mainEntityId ? { mainEntity: { '@id': options.mainEntityId } } : {}),
  }

  return {
    '@context': 'https://schema.org',
    '@graph': [person, website, page, ...(options.nodes ?? [])],
  }
}

export const createBreadcrumbNode = (
  pageUrl: string,
  crumbs: Array<{ name: string; url: string }>,
): JsonLdNode => ({
  '@type': 'BreadcrumbList',
  '@id': `${pageUrl}#breadcrumb`,
  itemListElement: crumbs.map((crumb, index) => ({
    '@type': 'ListItem',
    position: index + 1,
    name: crumb.name,
    item: crumb.url,
  })),
})

export const createItemListNode = (
  id: string,
  name: string,
  items: Array<{ name: string; id: string }>,
): JsonLdNode => ({
  '@type': 'ItemList',
  '@id': id,
  name,
  numberOfItems: items.length,
  itemListElement: items.map((item, index) => ({
    '@type': 'ListItem',
    position: index + 1,
    name: item.name,
    item: { '@id': item.id },
  })),
})

/** Safe for embedding as an inline script in an HTML document. */
export const serializeJsonLd = (graph: JsonLdGraph): string =>
  JSON.stringify(graph).replace(/[<>&\u2028\u2029]/g, char => ({
    '<': '\\u003c',
    '>': '\\u003e',
    '&': '\\u0026',
    '\u2028': '\\u2028',
    '\u2029': '\\u2029',
  })[char]!)

import { describe, expect, it } from 'vitest'
import { PERSONAL_ENTITY_ID, WEBSITE_ENTITY_ID } from '#shared/personalIdentity'
import { createBreadcrumbNode, createPersonalPageGraph, serializeJsonLd } from '#shared/structuredData'

describe('personal structured data', () => {
  it('keeps Person and WebSite identifiers stable across language domains', () => {
    const en = createPersonalPageGraph({
      url: 'https://nhebpanha.cyou/',
      language: 'en',
      title: 'Nheb Panha',
      description: 'Portfolio',
    })
    const km = createPersonalPageGraph({
      url: 'https://km.nhebpanha.cyou/',
      language: 'km',
      title: 'Nheb Panha',
      description: 'Portfolio',
    })

    expect(en['@graph'][0]?.['@id']).toBe(PERSONAL_ENTITY_ID)
    expect(km['@graph'][0]?.['@id']).toBe(PERSONAL_ENTITY_ID)
    expect(en['@graph'][1]?.['@id']).toBe(WEBSITE_ENTITY_ID)
    expect(km['@graph'][1]?.['@id']).toBe(WEBSITE_ENTITY_ID)
    expect(en['@graph'][0]?.sameAs).toEqual(['https://github.com/panhanheb'])
  })

  it('serializes valid JSON while escaping markup delimiters', () => {
    const graph = createPersonalPageGraph({
      url: 'https://nhebpanha.cyou/',
      language: 'en',
      title: '</script><script>alert(1)</script>',
      description: 'Portfolio & projects',
    })
    const serialized = serializeJsonLd(graph)

    expect(serialized).not.toContain('</script>')
    expect(serialized).toContain('\\u003c/script\\u003e')
    expect(JSON.parse(serialized)).toEqual(graph)
  })

  it('creates ordered breadcrumb list items with page URLs', () => {
    const breadcrumbs = createBreadcrumbNode('https://nhebpanha.cyou/about', [
      { name: 'Home', url: 'https://nhebpanha.cyou/' },
      { name: 'About', url: 'https://nhebpanha.cyou/about' },
    ])

    expect(breadcrumbs['@type']).toBe('BreadcrumbList')
    expect(breadcrumbs.itemListElement).toEqual([
      { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://nhebpanha.cyou/' },
      { '@type': 'ListItem', position: 2, name: 'About', item: 'https://nhebpanha.cyou/about' },
    ])
  })
})

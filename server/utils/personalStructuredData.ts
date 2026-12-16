import type { H3Event } from 'h3'
import { CLI_PACKAGE } from '#shared/registry'
import { DOCS_SEO } from '#shared/docs'
import { SEO, docsOrigin, isDocsHost, isSkillsHost, skillsOrigin, type Locale } from '#shared/locale'
import { PERSONAL_ENTITY_ID, PERSONAL_IDENTITY, WEBSITE_ENTITY_ID } from '#shared/personalIdentity'
import type { JsonLdGraph, JsonLdNode } from '#shared/structuredData'
import { createBreadcrumbNode, createItemListNode, createPersonalPageGraph } from '#shared/structuredData'
import { SKILLS_SEO, type SkillSummary } from '#shared/skills'
import { docsIndex, findDocPage, type DocsData } from './docsCore'
import { loadDocs } from './docs'
import { getPortfolioContext } from './portfolio'
import { loadRegistry } from './skillRegistry'
import { messages } from '~/i18n/messages'

const trimPath = (path: string) => path.replace(/\/+$/, '') || '/'
const slugify = (text: string) => text.normalize('NFKD').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
const fragment = (text: string) => `${slugify(text) || 'item'}-${Array.from(text).map(char => char.codePointAt(0)!.toString(16)).join('-') || 'empty'}`
const ref = (id: string) => ({ '@id': id })
const isDate = (value?: string | null): value is string => Boolean(value && /^\d{4}-\d{2}-\d{2}(?:T.*)?$/.test(value))

const absoluteAsset = (origin: string, value?: string | null) => {
  if (!value) return undefined
  try {
    const url = new URL(value, origin)
    return ['https:', 'http:'].includes(url.protocol) ? url.href : undefined
  } catch {
    return undefined
  }
}

const pageGraph = ({ lang, ...options }: {
  url: string
  lang: string
  title: string
  description: string
  pageType?: string
  mainEntityId?: string
  nodes?: JsonLdNode[]
}) => createPersonalPageGraph({ ...options, language: lang })

const portfolioGraph = async (event: H3Event, path: string, locale: Locale, origin: string): Promise<JsonLdGraph | null> => {
  if (path !== '/' && path !== '/about' && path !== '/services') return null
  const context = await getPortfolioContext(event).catch(() => null)
  const url = `${origin}${path}`

  if (path === '/') {
    const title = SEO[locale].title
    const description = SEO[locale].description
    const nodes: JsonLdNode[] = []

    const projects = context?.projects ?? []
    const projectNodes = projects.map((project, index) => {
      const id = `${url}#project-${fragment(project.id || `${project.title}-${index + 1}`)}`
      const image = absoluteAsset(origin, project.image)
      const node: JsonLdNode = {
        '@type': 'CreativeWork',
        '@id': id,
        name: project.title,
        description: project.description,
        genre: project.category,
        creator: ref(PERSONAL_ENTITY_ID),
        ...(project.tags.length ? { keywords: project.tags } : {}),
        ...(image ? { image } : {}),
      }
      nodes.push(node)
      return { name: project.title, id }
    })
    nodes.push(createItemListNode(`${url}#projects`, 'Selected projects', projectNodes))

    const skillTerms = [...new Set((context?.content.skills.groups ?? []).flatMap(group => group.items.map(item => item.name)))].filter(Boolean)
    const skills = skillTerms.map(name => {
      const id = `${url}#skill-${fragment(name)}`
      nodes.push({ '@type': 'DefinedTerm', '@id': id, name, inDefinedTermSet: `${url}#technical-skills` })
      return { name, id }
    })
    nodes.push(createItemListNode(`${url}#technical-skills`, 'Technical skills', skills))

    const posts = context?.posts ?? []
    const blogId = `${url}#blog`
    const postItems = posts.filter(post => post.title && post.slug).map((post, index) => {
      const id = `${url}#blog-post-${fragment(post.id || `${post.slug}-${index + 1}`)}`
      const image = absoluteAsset(origin, post.cover_image)
      const node: JsonLdNode = {
        '@type': 'BlogPosting',
        '@id': id,
        headline: post.title,
        description: post.summary,
        articleSection: post.category,
        author: post.author === PERSONAL_IDENTITY.name ? ref(PERSONAL_ENTITY_ID) : { '@type': 'Person', name: post.author },
        publisher: ref(PERSONAL_ENTITY_ID),
        isPartOf: ref(blogId),
        mainEntityOfPage: `${url}#webpage`,
        ...(post.tags.length ? { keywords: post.tags } : {}),
        ...(isDate(post.published_at) ? { datePublished: post.published_at } : {}),
        ...(image ? { image } : {}),
      }
      nodes.push(node)
      return { name: post.title, id }
    })
    nodes.push({
      '@type': 'Blog',
      '@id': blogId,
      name: 'Writing by Nheb Panha',
      url: `${url}#blog`,
      publisher: ref(PERSONAL_ENTITY_ID),
      blogPost: postItems.map(post => ref(post.id)),
    })

    return pageGraph({ url, lang: locale, title, description, mainEntityId: PERSONAL_ENTITY_ID, nodes })
  }

  if (path === '/about') {
    const title = messages[locale].footer.aboutMe
    const description = context?.content.hero.intro ?? SEO[locale].description
    const nodes = [createBreadcrumbNode(url, [
      { name: messages[locale].footer.home, url: `${origin}/` },
      { name: title, url },
    ])]
    return pageGraph({ url, lang: locale, title, description, pageType: 'ProfilePage', mainEntityId: PERSONAL_ENTITY_ID, nodes })
  }

  const title = messages[locale].footer.services
  const services = context?.content.about.services ?? []
  const serviceNodes: JsonLdNode[] = services.map((service, index) => ({
    '@type': 'Service',
    '@id': `${url}#service-${fragment(`${service.title}-${index + 1}`)}`,
    name: service.title,
    description: service.body,
    provider: ref(PERSONAL_ENTITY_ID),
  }))
  const items = services.map((service, index) => ({ name: service.title, id: `${url}#service-${fragment(`${service.title}-${index + 1}`)}` }))
  const nodes = [
    ...serviceNodes,
    createItemListNode(`${url}#services`, 'Services', items),
    createBreadcrumbNode(url, [
      { name: messages[locale].footer.home, url: `${origin}/` },
      { name: title, url },
    ]),
  ]
  return pageGraph({ url, lang: locale, title, description: SEO[locale].description, pageType: 'CollectionPage', nodes })
}

const skillArticle = (summary: SkillSummary, url: string, origin: string): JsonLdNode => ({
  '@type': 'TechArticle',
  '@id': `${url}#article`,
  url,
  headline: summary.title,
  description: summary.description,
  author: summary.author === PERSONAL_IDENTITY.name ? ref(PERSONAL_ENTITY_ID) : { '@type': 'Person', name: summary.author },
  publisher: ref(PERSONAL_ENTITY_ID),
  isPartOf: ref(WEBSITE_ENTITY_ID),
  inLanguage: 'en',
  isAccessibleForFree: true,
  learningResourceType: 'Agent skill guide',
  ...(summary.tags.length ? { keywords: summary.tags } : {}),
  ...(isDate(summary.publishedAt) ? { datePublished: summary.publishedAt } : {}),
  ...(isDate(summary.updatedAt) ? { dateModified: summary.updatedAt } : {}),
  ...(absoluteAsset(origin, summary.coverImage) ? { image: absoluteAsset(origin, summary.coverImage) } : {}),
})

const skillsGraph = async (event: H3Event, path: string): Promise<JsonLdGraph | null> => {
  if (path === '/dashboard' || path.startsWith('/dashboard/') || path === '/search') return null
  const config = useRuntimeConfig(event)
  const host = getRequestHost(event, { xForwardedHost: true })
  const protocol = `${getRequestProtocol(event, { xForwardedProto: true })}:`
  const origin = skillsOrigin({ host, protocol }, config.public.siteUrl || undefined)
  const url = `${origin}${path}`
  const registry = await loadRegistry(event).catch(() => null)
  if (!registry) return null

  if (path === '/') {
    const listed = registry.skills.filter(skill => skill.listed)
    const nodes = listed.map(skill => skillArticle(skill.summary, `${origin}/${skill.summary.slug}`, origin))
    nodes.push(createItemListNode(`${url}#skills`, 'Agent skills', listed.map(skill => ({
      name: skill.summary.title,
      id: `${origin}/${skill.summary.slug}#article`,
    }))))
    return pageGraph({
      url,
      lang: 'en',
      title: SKILLS_SEO.title,
      description: SKILLS_SEO.description,
      pageType: 'CollectionPage',
      nodes,
    })
  }

  if (path === '/about') {
    const title = 'About Nheb Panha Skills'
    const pageNodes = [createBreadcrumbNode(url, [
      { name: 'Skills', url: `${origin}/` },
      { name: 'About', url },
    ])]
    return pageGraph({ url, lang: 'en', title, description: 'About the Agent Skills registry and its author, Nheb Panha.', pageType: 'AboutPage', nodes: pageNodes })
  }

  if (path === '/docs') {
    const title = 'Panha Skills CLI documentation'
    const packageId = `${url}#software-source-code`
    const nodes: JsonLdNode[] = [
      {
        '@type': 'SoftwareSourceCode',
        '@id': packageId,
        name: CLI_PACKAGE,
        version: '1.0.0',
        description: 'Install Agent Skills from the Nheb Panha Skills registry into supported AI coding agents.',
        codeRepository: 'https://github.com/panhanheb/portfolio_nheb_panha/tree/main/packages/cli',
        programmingLanguage: 'JavaScript',
        runtimePlatform: 'Node.js',
        license: 'https://opensource.org/license/mit',
        author: ref(PERSONAL_ENTITY_ID),
        isPartOf: ref(WEBSITE_ENTITY_ID),
        softwareHelp: url,
      },
      createBreadcrumbNode(url, [
        { name: 'Skills', url: `${origin}/` },
        { name: 'CLI documentation', url },
      ]),
    ]
    return pageGraph({ url, lang: 'en', title, description: `CLI reference and usage documentation for ${CLI_PACKAGE}.`, mainEntityId: packageId, nodes })
  }

  const slug = path.slice(1)
  if (!slug || slug.includes('/')) return null
  const skill = registry.skills.find(item => item.summary.slug === slug && item.listed)
  if (!skill) return null
  const title = skill.summary.title
  const article = skillArticle(skill.summary, url, origin)
  const nodes = [article, createBreadcrumbNode(url, [
    { name: 'Skills', url: `${origin}/` },
    { name: title, url },
  ])]
  return pageGraph({
    url,
    lang: 'en',
    title,
    description: skill.summary.description,
    pageType: 'WebPage',
    mainEntityId: `${url}#article`,
    nodes,
  })
}

const docsGraph = async (event: H3Event, path: string): Promise<JsonLdGraph | null> => {
  const config = useRuntimeConfig(event)
  const host = getRequestHost(event, { xForwardedHost: true })
  const protocol = `${getRequestProtocol(event, { xForwardedProto: true })}:`
  const origin = docsOrigin({ host, protocol }, config.public.siteUrl || undefined)
  const data = await loadDocs(event).catch(() => null) as DocsData | null
  if (!data) return null
  const index = docsIndex(data)

  if (path === '/') {
    const url = `${origin}/`
    const allPages = index.sections.flatMap(section => section.topics.flatMap(topic => topic.pages.map(page => ({
      topic,
      page,
      url: `${origin}/${topic.slug}/${page.slug}`,
    }))))
    const nodes: JsonLdNode[] = allPages.map(({ topic, page, url: articleUrl }) => ({
      '@type': 'TechArticle',
      '@id': `${articleUrl}#article`,
      url: articleUrl,
      headline: page.title,
      description: page.summary || topic.description,
      author: ref(PERSONAL_ENTITY_ID),
      publisher: ref(PERSONAL_ENTITY_ID),
      inLanguage: 'en',
      isAccessibleForFree: true,
      ...(isDate(page.updatedAt) ? { dateModified: page.updatedAt } : {}),
      ...(topic.tags.length ? { keywords: topic.tags } : {}),
    }))
    nodes.push(createItemListNode(`${url}#documentation`, 'Developer documentation', allPages.map(item => ({ name: item.page.title, id: `${item.url}#article` }))))
    return pageGraph({ url, lang: 'en', title: DOCS_SEO.title, description: DOCS_SEO.description, pageType: 'CollectionPage', nodes })
  }

  const parts = path.replace(/^\/+|\/+$/g, '').split('/').filter(Boolean)
  if (!parts.length || parts.length > 2) return null
  const topic = data.topics.find(item => item.slug === parts[0] && item.pages.length > 0)
  if (!topic) return null
  const pageSlug = parts[1] ?? topic.pages[0]!.slug
  const found = findDocPage(data, topic.slug, pageSlug)
  if (!found) return null
  const { page } = found
  const canonicalUrl = `${origin}/${topic.slug}/${page.slug}`
  const articleId = `${canonicalUrl}#article`
  const title = page === topic.pages[0] ? topic.title : `${page.title} - ${topic.title}`
  const description = page.summary || topic.description || DOCS_SEO.description
  const article: JsonLdNode = {
    '@type': 'TechArticle',
    '@id': articleId,
    url: canonicalUrl,
    headline: title,
    description,
    author: ref(PERSONAL_ENTITY_ID),
    publisher: ref(PERSONAL_ENTITY_ID),
    isPartOf: ref(WEBSITE_ENTITY_ID),
    inLanguage: 'en',
    isAccessibleForFree: true,
    articleSection: topic.title,
    ...(topic.tags.length ? { keywords: topic.tags } : {}),
    ...(isDate(page.updatedAt) ? { dateModified: page.updatedAt } : {}),
    ...(absoluteAsset(origin, topic.coverImage) ? { image: absoluteAsset(origin, topic.coverImage) } : {}),
  }
  const nodes = [article, createBreadcrumbNode(canonicalUrl, [
    { name: 'Docs', url: `${origin}/` },
    { name: topic.title, url: `${origin}/${topic.slug}` },
    { name: page.title, url: canonicalUrl },
  ])]
  return pageGraph({ url: canonicalUrl, lang: 'en', title, description, pageType: 'WebPage', mainEntityId: articleId, nodes })
}

/** Structured data for the public route represented by this HTTP request. */
export const personalStructuredDataForRequest = async (event: H3Event): Promise<JsonLdGraph | null> => {
  const path = trimPath(event.path.split(/[?#]/)[0] || '/')
  const host = getRequestHost(event, { xForwardedHost: true })

  if (isSkillsHost(host)) return skillsGraph(event, path)
  if (isDocsHost(host)) return docsGraph(event, path)

  const protocol = `${getRequestProtocol(event, { xForwardedProto: true })}:`
  const { locale, origins } = getSiteLocale(event)
  const origin = origins[locale] || `${protocol}//${host}`
  return portfolioGraph(event, path, locale, origin)
}

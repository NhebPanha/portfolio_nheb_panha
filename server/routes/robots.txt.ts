import { docsOrigin, isDocsHost, isSkillsHost, skillsOrigin } from '#shared/locale'

const crawlerRules = (disallow = '') => ['*', 'Googlebot', 'Bingbot', 'OAI-SearchBot']
  .map(agent => `User-agent: ${agent}\nAllow: /${disallow ? `\nDisallow: ${disallow}` : ''}`)
  .join('\n\n')

/** robots.txt per domain, pointing at that domain's sitemap. */
export default defineEventHandler(event => {
  setHeader(event, 'content-type', 'text/plain; charset=utf-8')
  const host = getRequestHost(event, { xForwardedHost: true })
  if (isSkillsHost(host)) {
    const protocol = getRequestProtocol(event, { xForwardedProto: true }) + ':'
    const siteUrl = useRuntimeConfig(event).public.siteUrl as string | undefined
    return `${crawlerRules('/dashboard')}\n\nSitemap: ${skillsOrigin({ host, protocol }, siteUrl || undefined)}/sitemap.xml\n`
  }
  if (isDocsHost(host)) {
    const protocol = getRequestProtocol(event, { xForwardedProto: true }) + ':'
    const siteUrl = useRuntimeConfig(event).public.siteUrl as string | undefined
    return `${crawlerRules()}\n\nSitemap: ${docsOrigin({ host, protocol }, siteUrl || undefined)}/sitemap.xml\n`
  }
  const { origin } = getSiteLocale(event)
  return `${crawlerRules('/admin')}\n\nSitemap: ${origin}/sitemap.xml\n`
})

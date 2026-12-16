import { PERSONAL_IDENTITY } from '#shared/personalIdentity'

export interface LlmsBuildInput {
  origin: string
  enOrigin: string
  kmOrigin: string
  skillsSiteOrigin: string
  docsSiteOrigin: string
  projects: Array<{ title: string; category: string; description: string; tags: string[]; demo_url?: string }>
  posts: Array<{ title: string; category: string; summary: string; slug: string; published_at?: string; tags: string[] }>
  skills: Array<{ slug: string; name: string; description: string; category?: string }>
  docs: Array<{ title: string; topicSlug: string; pageSlug: string; description?: string }>
  experiences: Array<{ role: string; company: string; period: string; location: string; summary?: string }>
  skillTerms: string[]
}

export const isValidHttpUrl = (value?: string | null): value is string => {
  if (!value) return false
  try {
    const parsed = new URL(value)
    return parsed.protocol === 'https:' || parsed.protocol === 'http:'
  } catch {
    return false
  }
}

const formatLink = (label: string, url: string, description?: string) => {
  if (!isValidHttpUrl(url)) return null
  return description ? `- [${label}](${url}): ${description}` : `- [${label}](${url})`
}

export const buildLlmsTxt = (input: LlmsBuildInput): string => {
  const lines: string[] = [
    `# ${PERSONAL_IDENTITY.name}`,
    '',
    `> ${PERSONAL_IDENTITY.jobTitle} based in ${PERSONAL_IDENTITY.location.city}, ${PERSONAL_IDENTITY.location.country}. ${PERSONAL_IDENTITY.description}`,
    '',
    '## Core Pages',
    formatLink('Home', `${input.origin}/`, 'Portfolio overview, selected projects, and contact'),
    formatLink('About', `${input.origin}/about`, 'Background, experience, and technical skills'),
    formatLink('Services', `${input.origin}/services`, 'Mobile, web, and full-stack development services'),
    formatLink('English Site', `${input.enOrigin}/`, 'Primary English portfolio'),
    formatLink('Khmer Site', `${input.kmOrigin}/`, 'Khmer localized portfolio'),
    formatLink('GitHub', PERSONAL_IDENTITY.github, 'Open-source repositories and packages'),
    '',
    '## Platforms & Hubs',
    formatLink('AI Agent Skills', `${input.skillsSiteOrigin}/`, 'Installable AI agent skills registry and CLI'),
    formatLink('Developer Docs', `${input.docsSiteOrigin}/`, 'Technical documentation and guides'),
    formatLink('Full Context (llms-full.txt)', `${input.origin}/llms-full.txt`, 'Extended Markdown summary of projects, articles, skills, and docs'),
  ].filter((line): line is string => line !== null)

  if (input.projects.length) {
    lines.push('', '## Selected Projects')
    for (const project of input.projects.slice(0, 8)) {
      const targetUrl = isValidHttpUrl(project.demo_url) ? project.demo_url : `${input.origin}/`
      const line = formatLink(project.title, targetUrl, `${project.category} — ${project.description}`)
      if (line) lines.push(line)
    }
  }

  if (input.skills.length) {
    lines.push('', '## AI Agent Skills')
    for (const skill of input.skills.slice(0, 10)) {
      const line = formatLink(skill.name, `${input.skillsSiteOrigin}/${skill.slug}`, skill.description)
      if (line) lines.push(line)
    }
  }

  if (input.posts.length) {
    lines.push('', '## Blog Articles')
    for (const post of input.posts.slice(0, 8)) {
      const line = formatLink(post.title, `${input.origin}/`, post.summary)
      if (line) lines.push(line)
    }
  }

  if (input.docs.length) {
    lines.push('', '## Documentation')
    for (const doc of input.docs.slice(0, 10)) {
      const line = formatLink(doc.title, `${input.docsSiteOrigin}/${doc.topicSlug}/${doc.pageSlug}`, doc.description)
      if (line) lines.push(line)
    }
  }

  return `${lines.join('\n')}\n`
}

export const buildLlmsFullTxt = (input: LlmsBuildInput): string => {
  const lines: string[] = [
    `# ${PERSONAL_IDENTITY.name} — Full Context`,
    '',
    `> ${PERSONAL_IDENTITY.jobTitle} (${PERSONAL_IDENTITY.location.city}, ${PERSONAL_IDENTITY.location.country})`,
    '',
    PERSONAL_IDENTITY.description,
    '',
    '## Canonical & Localized Domains',
    formatLink('English Portfolio', `${input.enOrigin}/`),
    formatLink('Khmer Portfolio', `${input.kmOrigin}/`),
    formatLink('AI Agent Skills Hub', `${input.skillsSiteOrigin}/`),
    formatLink('Developer Documentation', `${input.docsSiteOrigin}/`),
    formatLink('GitHub Profile', PERSONAL_IDENTITY.github),
  ].filter((line): line is string => line !== null)

  if (input.skillTerms.length) {
    lines.push('', '## Technical Stack', '', input.skillTerms.join(', '))
  }

  if (input.experiences.length) {
    lines.push('', '## Experience')
    for (const exp of input.experiences) {
      lines.push(`- **${exp.role}** at ${exp.company} (${exp.period}, ${exp.location})${exp.summary ? `: ${exp.summary}` : ''}`)
    }
  }

  if (input.projects.length) {
    lines.push('', '## Projects')
    for (const project of input.projects) {
      const targetUrl = isValidHttpUrl(project.demo_url) ? project.demo_url : `${input.origin}/`
      const tags = project.tags.length ? ` [${project.tags.join(', ')}]` : ''
      const line = formatLink(project.title, targetUrl, `${project.category} — ${project.description}${tags}`)
      if (line) lines.push(line)
    }
  }

  if (input.skills.length) {
    lines.push('', '## AI Agent Skills')
    for (const skill of input.skills) {
      const category = skill.category ? ` (${skill.category})` : ''
      const line = formatLink(`${skill.name}${category}`, `${input.skillsSiteOrigin}/${skill.slug}`, skill.description)
      if (line) lines.push(line)
    }
  }

  if (input.posts.length) {
    lines.push('', '## Blog Articles')
    for (const post of input.posts) {
      const date = post.published_at ? ` (${post.published_at.slice(0, 10)})` : ''
      const line = formatLink(`${post.title}${date}`, `${input.origin}/`, `${post.category} — ${post.summary}`)
      if (line) lines.push(line)
    }
  }

  if (input.docs.length) {
    lines.push('', '## Documentation')
    for (const doc of input.docs) {
      const line = formatLink(doc.title, `${input.docsSiteOrigin}/${doc.topicSlug}/${doc.pageSlug}`, doc.description)
      if (line) lines.push(line)
    }
  }

  return `${lines.join('\n')}\n`
}

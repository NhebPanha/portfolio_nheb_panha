import { describe, expect, it } from 'vitest'
import { buildLlmsFullTxt, buildLlmsTxt, isValidHttpUrl, type LlmsBuildInput } from '../server/utils/llmsCore'

const sampleInput: LlmsBuildInput = {
  origin: 'https://nhebpanha.cyou',
  enOrigin: 'https://nhebpanha.cyou',
  kmOrigin: 'https://km.nhebpanha.cyou',
  skillsSiteOrigin: 'https://skill.nhebpanha.cyou',
  docsSiteOrigin: 'https://doc.nhebpanha.cyou',
  projects: [
    {
      title: 'Red Ant Express',
      category: 'Mobile App',
      description: 'Delivery and logistics mobile app built with Flutter.',
      tags: ['Flutter', 'Dart'],
      demo_url: 'https://nhebpanha.cyou/#projects',
    },
  ],
  posts: [
    {
      title: 'Building Offline-First Flutter Apps',
      category: 'Flutter',
      summary: 'Patterns for local persistence and sync.',
      slug: 'offline-first-flutter',
      published_at: '2026-01-15T00:00:00Z',
      tags: ['Flutter'],
    },
  ],
  skills: [
    {
      slug: 'flutter-development',
      name: 'Flutter Development',
      description: 'Cross-platform Flutter architecture and state management.',
      category: 'Mobile',
    },
  ],
  docs: [
    {
      title: 'Getting Started',
      topicSlug: 'cli',
      pageSlug: 'getting-started',
      description: 'Install and run the skills CLI.',



      
    },
  ],
  experiences: [
    {
      role: 'Flutter & Full-Stack Developer',
      company: 'Freelance',
      period: '2022 - Present',
      location: 'Phnom Penh, Cambodia',
      summary: 'Building mobile and web applications.',
    },
  ],
  skillTerms: ['Flutter', 'Dart', 'Nuxt', 'Laravel', 'Supabase'],
}

describe('llms.txt and llms-full.txt builders', () => {
  it('validates HTTP/HTTPS URLs and rejects invalid or unsafe URLs', () => {
    expect(isValidHttpUrl('https://nhebpanha.cyou/')).toBe(true)
    expect(isValidHttpUrl('http://localhost:3000/llms.txt')).toBe(true)
    expect(isValidHttpUrl('javascript:alert(1)')).toBe(false)
    expect(isValidHttpUrl('/relative/path')).toBe(false)
    expect(isValidHttpUrl('')).toBe(false)
  })

  it('builds valid Markdown for /llms.txt with EN/KM domains and public resources', () => {
    const output = buildLlmsTxt(sampleInput)

    expect(output).toContain('# Nheb Panha')
    expect(output).toContain('https://nhebpanha.cyou/')
    expect(output).toContain('https://km.nhebpanha.cyou/')
    expect(output).toContain('https://skill.nhebpanha.cyou/flutter-development')
    expect(output).toContain('https://doc.nhebpanha.cyou/cli/getting-started')
    expect(output).toContain('Red Ant Express')
    expect(output).toContain('Building Offline-First Flutter Apps')
    expect(output).not.toContain('/admin')
    expect(output).not.toContain('/dashboard')
  })

  it('builds extended Markdown for /llms-full.txt including experience and stack', () => {
    const output = buildLlmsFullTxt(sampleInput)

    expect(output).toContain('# Nheb Panha — Full Context')
    expect(output).toContain('## Technical Stack')
    expect(output).toContain('Flutter, Dart, Nuxt, Laravel, Supabase')
    expect(output).toContain('## Experience')
    expect(output).toContain('**Flutter & Full-Stack Developer** at Freelance')
    expect(output).not.toContain('/admin')
    expect(output).not.toContain('/dashboard')
  })
})

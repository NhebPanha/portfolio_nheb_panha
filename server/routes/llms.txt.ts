import { buildLlmsTxt, collectLlmsInput } from '../utils/llms'

/**
 * Concise AI-friendly site index (/llms.txt) in UTF-8 Markdown plain text.
 */
export default defineEventHandler(async event => {
  setHeader(event, 'content-type', 'text/plain; charset=utf-8')
  const input = await collectLlmsInput(event)
  return buildLlmsTxt(input)
})

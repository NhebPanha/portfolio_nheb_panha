import { buildLlmsFullTxt, collectLlmsInput } from '../utils/llms'

/**
 * Extended AI-friendly site context (/llms-full.txt) in UTF-8 Markdown plain text.
 */
export default defineEventHandler(async event => {
  setHeader(event, 'content-type', 'text/plain; charset=utf-8')
  const input = await collectLlmsInput(event)
  return buildLlmsFullTxt(input)
})

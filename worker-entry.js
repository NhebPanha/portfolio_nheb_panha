import app from './.output/server/index.mjs'

const CANONICAL_HOST = 'nhebpanha.cyou'
const WWW_HOST = `www.${CANONICAL_HOST}`

export default {
  fetch(request, env, context) {
    const url = new URL(request.url)

    if (url.hostname.toLowerCase() === WWW_HOST) {
      url.protocol = 'https:'
      url.hostname = CANONICAL_HOST
      url.port = ''
      return Response.redirect(url.toString(), 308)
    }

    return app.fetch(request, env, context)
  },
}

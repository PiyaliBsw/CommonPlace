import { Buffer } from 'node:buffer'
import process from 'node:process'

export async function handler(req, res) {
  const backendApiUrl = process.env.BACKEND_API_URL
  if (!backendApiUrl) {
    return res.status(503).json({
      error: 'Backend API is not configured. Set BACKEND_API_URL in Vercel to your Express API origin.',
    })
  }

  try {
    const backend = new URL(backendApiUrl)
    if (!['http:', 'https:'].includes(backend.protocol)) {
      return res.status(500).json({ error: 'BACKEND_API_URL must be an HTTP or HTTPS origin.' })
    }

    const headers = new Headers()
    for (const name of ['accept', 'content-type', 'cookie', 'user-agent', 'x-forwarded-for']) {
      const value = req.headers?.[name]
      if (typeof value === 'string') headers.set(name, value)
    }

    let body
    if (!['GET', 'HEAD'].includes(req.method) && req.body !== undefined) {
      body = typeof req.body === 'string' || Buffer.isBuffer(req.body)
        ? req.body
        : JSON.stringify(req.body)
    }

    const upstream = await fetch(new URL(req.url, backend.origin), {
      method: req.method,
      headers,
      body,
      redirect: 'manual',
    })

    res.statusCode = upstream.status
    for (const name of ['content-type', 'cache-control']) {
      const value = upstream.headers.get(name)
      if (value) res.setHeader(name, value)
    }
    const cookies = typeof upstream.headers.getSetCookie === 'function'
      ? upstream.headers.getSetCookie()
      : [upstream.headers.get('set-cookie')].filter(Boolean)
    if (cookies.length > 0) res.setHeader('set-cookie', cookies)

    if (upstream.status === 204 || upstream.status === 304) return res.end()
    return res.end(Buffer.from(await upstream.arrayBuffer()))
  } catch (error) {
    console.error('Vercel API proxy failed', { name: error?.name })
    return res.status(502).json({
      error: 'Could not reach the backend API. Check BACKEND_API_URL and confirm the API server is running.',
    })
  }
}

export default handler

import { afterEach, describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { handler } from '../../api/[...path].js'

const originalBackendUrl = process.env.BACKEND_API_URL
const originalFetch = globalThis.fetch

afterEach(() => {
  if (originalBackendUrl === undefined) delete process.env.BACKEND_API_URL
  else process.env.BACKEND_API_URL = originalBackendUrl
  globalThis.fetch = originalFetch
})

function createResponse() {
  return {
    headers: {},
    status(code) {
      this.statusCode = code
      return this
    },
    json(payload) {
      this.body = payload
      return this
    },
    setHeader(name, value) {
      this.headers[name.toLowerCase()] = value
    },
    end(body) {
      this.body = body
      return this
    },
  }
}

describe('Vercel API proxy', () => {
  it('returns a clear JSON configuration error when the backend URL is missing', async () => {
    delete process.env.BACKEND_API_URL
    const response = createResponse()

    await handler({ method: 'GET', url: '/api/health', headers: {} }, response)

    assert.equal(response.statusCode, 503)
    assert.match(response.body.error, /BACKEND_API_URL/)
  })

  it('forwards API requests, cookies, and upstream responses', async () => {
    process.env.BACKEND_API_URL = 'https://api.example.test'
    let upstreamRequest
    globalThis.fetch = async (url, options) => {
      upstreamRequest = { url: String(url), options }
      return new Response('{"status":"ok"}', {
        status: 200,
        headers: {
          'content-type': 'application/json',
          'set-cookie': 'blog_session=session-token; HttpOnly; SameSite=Strict',
        },
      })
    }
    const response = createResponse()

    await handler({
      method: 'POST',
      url: '/api/auth/signin',
      headers: { cookie: 'blog_session=old-token', 'content-type': 'application/json' },
      body: { email: 'writer@example.com', password: 'example-password' },
    }, response)

    assert.equal(upstreamRequest.url, 'https://api.example.test/api/auth/signin')
    assert.equal(upstreamRequest.options.headers.get('cookie'), 'blog_session=old-token')
    assert.equal(upstreamRequest.options.body, JSON.stringify({
      email: 'writer@example.com',
      password: 'example-password',
    }))
    assert.equal(response.statusCode, 200)
    assert.equal(response.headers['content-type'], 'application/json')
    assert.deepEqual(response.headers['set-cookie'], [
      'blog_session=session-token; HttpOnly; SameSite=Strict',
    ])
    assert.equal(response.body.toString(), '{"status":"ok"}')
  })
})

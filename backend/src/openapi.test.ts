import { describe, expect, it } from 'vitest'
import { createApp } from './app.js'

describe('OpenAPI', () => {
  it('serves OpenAPI 3 document at /openapi.json', async () => {
    const app = createApp()
    const res = await app.request('/openapi.json', { method: 'GET' })
    expect(res.status).toBe(200)
    const doc = (await res.json()) as {
      openapi: string
      paths: Record<string, unknown>
    }
    expect(doc.openapi).toMatch(/^3\./)
    expect(doc.paths).toHaveProperty('/api/v1/ingest')
    expect(doc.paths).toHaveProperty('/api/v1/trends')
  })

  it('serves Scalar HTML at /docs', async () => {
    const app = createApp()
    const res = await app.request('/docs', { method: 'GET' })
    expect(res.status).toBe(200)
    expect(res.headers.get('content-type')).toContain('text/html')
    const html = await res.text()
    expect(html).toContain('scalar')
  })

  it('sets X-Request-ID on responses and echoes client-provided value', async () => {
    const app = createApp()
    const res = await app.request('/', {
      method: 'GET',
      headers: { 'X-Request-ID': 'client-req-99' },
    })
    expect(res.status).toBe(200)
    expect(res.headers.get('x-request-id')).toBe('client-req-99')
  })

  it('generates X-Request-ID when the client omits it', async () => {
    const app = createApp()
    const res = await app.request('/', { method: 'GET' })
    expect(res.status).toBe(200)
    const id = res.headers.get('x-request-id')
    expect(id).toBeTruthy()
    expect(id!.length).toBeGreaterThan(8)
  })
})

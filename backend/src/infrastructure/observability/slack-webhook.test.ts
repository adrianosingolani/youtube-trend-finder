import { afterEach, describe, expect, it, vi } from 'vitest'
import { notifySlackIngestAlert } from './slack-webhook.js'

describe('notifySlackIngestAlert', () => {
  afterEach(() => {
    delete process.env.SLACK_WEBHOOK_URL
    vi.unstubAllGlobals()
    vi.restoreAllMocks()
  })

  it('does nothing when SLACK_WEBHOOK_URL is unset', async () => {
    delete process.env.SLACK_WEBHOOK_URL
    const fetchSpy = vi.spyOn(globalThis, 'fetch')
    await notifySlackIngestAlert({ summary: 'noop' })
    expect(fetchSpy).not.toHaveBeenCalled()
  })

  it('POSTs JSON body to the webhook URL when set', async () => {
    process.env.SLACK_WEBHOOK_URL = 'https://hooks.slack.com/services/test/fake/url'

    const fetchMock = vi.fn().mockResolvedValue(new Response('', { status: 200 }))
    vi.stubGlobal('fetch', fetchMock)

    await notifySlackIngestAlert({ summary: 'Ingest failed', reqId: 'req-abc' })

    expect(fetchMock).toHaveBeenCalledTimes(1)
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit]
    expect(url).toBe(process.env.SLACK_WEBHOOK_URL)
    expect(init.method).toBe('POST')
    expect(init.headers).toMatchObject({ 'Content-Type': 'application/json' })
    const body = JSON.parse(init.body as string) as { text: string }
    expect(body.text).toContain('Ingest failed')
    expect(body.text).toContain('req-abc')
  })
})

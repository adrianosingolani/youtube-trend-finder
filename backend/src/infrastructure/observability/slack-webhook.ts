import { logger } from '../../logger.js'

export type SlackIngestAlertInput = {
  summary: string
  detail?: string
  reqId?: string
}

/**
 * Posts a short message to an Incoming Webhook when `SLACK_WEBHOOK_URL` is set.
 * Failures are logged and swallowed so alerts never break the request path.
 */
export async function notifySlackIngestAlert(input: SlackIngestAlertInput): Promise<void> {
  const url = process.env.SLACK_WEBHOOK_URL
  if (url === undefined || url === '') return

  const parts = [`*YouTube Trend Finder* — ${input.summary}`]
  if (input.reqId !== undefined && input.reqId !== '') {
    parts.push(`reqId: \`${input.reqId}\``)
  }
  if (input.detail !== undefined && input.detail !== '') {
    parts.push(input.detail)
  }
  const text = parts.join('\n')

  try {
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text }),
    })
    if (!res.ok) {
      logger.warn(
        { status: res.status, statusText: res.statusText },
        'slack_webhook_non_ok',
      )
    }
  } catch (err) {
    logger.error({ err }, 'slack_webhook_failed')
  }
}

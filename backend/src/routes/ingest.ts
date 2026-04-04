import type { Context } from 'hono'
import type { Logger } from 'pino'
import type { z } from 'zod'
import type { AppEnv } from '../app-env.js'
import type { IngestTrendsService } from '../application/ingest-trends.service.js'
import { notifySlackIngestAlert } from '../infrastructure/observability/slack-webhook.js'
import { logger as rootLogger } from '../logger.js'
import { IngestRequestSchema } from '../schemas.js'

export type IngestPayload = z.infer<typeof IngestRequestSchema>

/** Shared handler after auth and JSON validation (OpenAPI route). */
export async function runIngestAndRespond(
  c: Context<AppEnv>,
  ingestService: IngestTrendsService,
  payload: IngestPayload,
  requestLog: Logger = rootLogger,
) {
  const reqId = c.get('reqId')

  try {
    const result = await ingestService.run(payload, { logger: requestLog })

    switch (result.kind) {
      case 'success':
        return c.json({ message: 'Ingested' as const, reportId: result.reportId }, 201)
      case 'llm_failed':
        await notifySlackIngestAlert({ summary: 'Ingest: LLM chain failed', reqId })
        return c.json(
          {
            error:
              'The AI service did not return a usable result. Retry later or check server logs for provider errors.',
          },
          502,
        )
      case 'ai_parse_failed':
        await notifySlackIngestAlert({ summary: 'Ingest: AI output parse/validate failed', reqId })
        return c.json(
          {
            error:
              'The AI response could not be parsed or validated as structured trend data. Check logs for the raw model output.',
          },
          502,
        )
      case 'cardinality_too_low':
        await notifySlackIngestAlert({
          summary: 'Ingest: too few trends from AI',
          detail: `count=${String(result.count)}`,
          reqId,
        })
        return c.json(
          {
            error:
              'The AI returned fewer than three trends; a daily report requires between three and five trends.',
          },
          422,
        )
      default: {
        const _exhaustive: never = result
        return _exhaustive
      }
    }
  } catch (err) {
    requestLog.error({ err }, 'ingest_unhandled_error')
    await notifySlackIngestAlert({
      summary: 'Ingest: unexpected error',
      detail: err instanceof Error ? err.message : String(err),
      reqId,
    })
    return c.json(
      {
        error:
          'An unexpected error occurred while processing ingest. Check server logs for details.',
      },
      500,
    )
  }
}

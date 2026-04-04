import { OpenAPIHono } from '@hono/zod-openapi'
import { Scalar } from '@scalar/hono-api-reference'
import type { AppEnv } from './app-env.js'
import { createIngestTrendsService, createListTrendReportsService } from './composition.js'
import { logger } from './logger.js'
import { requestContextMiddleware } from './middleware/request-context.js'
import { registerIngestOpenApiRoute } from './routes/ingest-openapi.js'
import { registerTrendsOpenApiRoute } from './routes/trends-openapi.js'

export function createApp(): OpenAPIHono<AppEnv> {
  const app = new OpenAPIHono<AppEnv>({
    defaultHook: (result, c) => {
      if (!result.success) {
        const reqId = c.get('reqId')
        logger.child({ reqId }).error({ err: result.error }, 'request_validation_failed')
        const message =
          result.target === 'query'
            ? 'Invalid query parameters. Use limit (1–100, default 7) and offset (≥ 0).'
            : 'Invalid request body. Send Content-Type: application/json with a payload that matches the schema.'
        return c.json({ error: message }, 400)
      }
    },
  })

  app.use('*', requestContextMiddleware)

  app.openAPIRegistry.registerComponent('securitySchemes', 'ApiKey', {
    type: 'apiKey',
    in: 'header',
    name: 'X-API-Key',
  })

  const ingestService = createIngestTrendsService()
  registerIngestOpenApiRoute(app, ingestService)

  const listTrendReportsService = createListTrendReportsService()
  registerTrendsOpenApiRoute(app, listTrendReportsService)

  app.doc('/openapi.json', (c) => ({
    openapi: '3.0.0',
    info: {
      title: 'YouTube Market Intelligence API',
      version: '1.0.0',
    },
    servers: [
      {
        url: new URL(c.req.url).origin,
        description: 'Current server',
      },
    ],
  }))

  app.get(
    '/docs',
    Scalar((c) => ({
      pageTitle: 'YouTube Market Intelligence API',
      url: new URL('/openapi.json', c.req.url).href,
    })),
  )

  app.get('/', (c) => c.text('Hello Hono!'))

  return app
}

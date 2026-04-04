import { createRoute, z, type OpenAPIHono } from '@hono/zod-openapi'
import type { AppEnv } from '../app-env.js'
import type { ListTrendReportsService } from '../application/list-trend-reports.service.js'
import { logger } from '../logger.js'
import { DailyTrendReportSchema, TrendsQuerySchema } from '../schemas.js'

const ErrorBodySchema = z
  .object({
    error: z.string(),
  })
  .openapi('TrendsErrorBody')

export const trendsListOpenApiRoute = createRoute({
  method: 'get',
  path: '/api/v1/trends',
  tags: ['Trends'],
  summary: 'List daily trend reports',
  description:
    'Returns recent trend reports (newest first), each with 3–5 trends and the YouTube videos linked to each trend.',
  request: {
    query: TrendsQuerySchema,
  },
  responses: {
    200: {
      content: {
        'application/json': {
          schema: z.array(DailyTrendReportSchema),
        },
      },
      description: 'Paginated list of daily reports',
    },
    400: {
      content: {
        'application/json': {
          schema: ErrorBodySchema,
        },
      },
      description: 'Invalid query parameters',
    },
    500: {
      content: {
        'application/json': {
          schema: ErrorBodySchema,
        },
      },
      description: 'Unexpected server or database error',
    },
  },
})

export function registerTrendsOpenApiRoute(
  app: OpenAPIHono<AppEnv>,
  listTrendReports: ListTrendReportsService,
): void {
  app.openapi(trendsListOpenApiRoute, async (c) => {
    const reqId = c.get('reqId')
    const log = logger.child({ reqId })

    try {
      const { limit, offset } = c.req.valid('query')
      const reports = await listTrendReports.run({ limit, offset })
      return c.json(reports, 200)
    } catch (err) {
      log.error({ err }, 'trends_list_failed')
      return c.json(
        { error: 'Failed to load trend reports. Check server logs for details.' },
        500,
      )
    }
  })
}

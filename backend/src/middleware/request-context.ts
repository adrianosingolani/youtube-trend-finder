import { randomUUID } from 'node:crypto'
import type { MiddlewareHandler } from 'hono'
import { logger } from '../logger.js'

const REQ_ID_HEADER = 'x-request-id'

export const requestContextMiddleware: MiddlewareHandler = async (c, next) => {
  const incoming = c.req.header(REQ_ID_HEADER)
  const reqId = incoming !== undefined && incoming !== '' ? incoming : randomUUID()
  c.set('reqId', reqId)
  c.header('X-Request-ID', reqId)

  const start = Date.now()
  try {
    await next()
  } finally {
    logger.info(
      {
        reqId,
        method: c.req.method,
        path: c.req.path,
        status: c.res.status,
        durationMs: Date.now() - start,
      },
      'http_request',
    )
  }
}

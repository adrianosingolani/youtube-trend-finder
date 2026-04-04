/** Hono context bindings shared across routes and middleware. */
export type AppEnv = {
  Variables: {
    reqId: string
  }
}

import { parseTraceparent, type TraceContext } from '../logger/trace'
import { createLogger } from '../logger'
import { sessionStore } from '../cache/session'

export async function getSession (headers: Record<string, string | undefined>, token: string) {
  const ctx: TraceContext | null = parseTraceparent(headers)
  const log = createLogger('auth-service', ctx)
  const session = await sessionStore.get(token, ctx)
  log.info('session lookup', { hit: session !== null })
  return { session, traceparent: headers.traceparent }
}

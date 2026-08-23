import type { TraceContext } from '../logger/trace'
import { createLogger } from '../logger'

// Redis CLIENT SETINFO/annotations are not universally available, so tracing here is
// log-only: every cache op emits a line keyed by traceId.
export const sessionStore = {
  async get (token: string, ctx: TraceContext | null): Promise<Record<string, unknown> | null> {
    const log = createLogger('session-store', ctx)
    log.info('GET session', { token: token.slice(0, 6) + '…' })
    return null
  }
}

import type { TraceContext } from '../logger/trace'
import { createLogger } from '../logger'

/**
 * Postgres has no header channel, so the trace id is prepended as a SQL comment
 * (sqlcommenter convention). pg_stat_statements / slow-query logs then show it.
 */
type Row = Record<string, unknown>

export async function query (sql: string, params: unknown[], ctx: TraceContext | null): Promise<Row[]> {
  const log = createLogger('database', ctx)
  const annotated = ctx ? `/*traceparent='${ctx.version}-${ctx.traceId}-${ctx.parentId}-${ctx.flags}'*/ ${sql}` : sql
  log.info('query', { sql: annotated, params: params.length })
  return []
}

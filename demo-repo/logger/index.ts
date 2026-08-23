import type { TraceContext } from './trace'

export interface LogFields { traceId?: string; spanId?: string; [k: string]: unknown }

/** Structured logger: every line carries traceId/spanId so logs from all services join on one key. */
export function createLogger (service: string, ctx: TraceContext | null) {
  const base: LogFields = { service }
  if (ctx) { base.traceId = ctx.traceId; base.spanId = ctx.parentId }
  const emit = (level: string, msg: string, fields: LogFields = {}) =>
    process.stdout.write(JSON.stringify({ level, time: Date.now(), ...base, ...fields, msg }) + '\n')
  return {
    info: (msg: string, f?: LogFields) => emit('info', msg, f),
    warn: (msg: string, f?: LogFields) => emit('warn', msg, f),
    error: (msg: string, f?: LogFields) => emit('error', msg, f)
  }
}

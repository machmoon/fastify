import { formatTraceparent, childSpan, type TraceContext } from '../logger/trace'

export interface Envelope<T> {
  type: string
  payload: T
  traceparent?: string
  tracestate?: string
  publishedAt: number
}

const listeners = new Map<string, Array<(e: Envelope<unknown>) => void>>()

/** Async hop: the trace rides inside the envelope, since there are no HTTP headers here. */
export async function publish<T> (type: string, payload: T, ctx: TraceContext | null) {
  const env: Envelope<T> = { type, payload, publishedAt: Date.now() }
  if (ctx) { const span = childSpan(ctx); env.traceparent = formatTraceparent(span); env.tracestate = span.state }
  for (const fn of listeners.get(type) ?? []) fn(env)
}

export function subscribe<T> (type: string, fn: (e: Envelope<T>) => void) {
  listeners.set(type, [...(listeners.get(type) ?? []), fn as (e: Envelope<unknown>) => void])
}

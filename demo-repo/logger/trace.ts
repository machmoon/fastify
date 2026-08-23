// Shared W3C Trace Context helpers used by every service in demo-repo.
// Mirrors lib/req-id-gen-factory.js in the gateway so both sides parse identically.

export interface TraceContext {
  version: string
  traceId: string
  parentId: string
  flags: string
  sampled: boolean
  state?: string
}

const TRACEPARENT_RE = /^([\da-f]{2})-([\da-f]{32})-([\da-f]{16})-([\da-f]{2})$/

export function parseTraceparent (headers: Record<string, string | undefined>): TraceContext | null {
  const raw = headers.traceparent
  if (!raw) return null
  const m = TRACEPARENT_RE.exec(raw.trim().toLowerCase())
  if (!m) return null
  const [, version, traceId, parentId, flags] = m
  if (version === 'ff' || /^0+$/.test(traceId) || /^0+$/.test(parentId)) return null
  return { version, traceId, parentId, flags, sampled: (parseInt(flags, 16) & 1) === 1, state: headers.tracestate }
}

export function formatTraceparent (ctx: TraceContext): string {
  return `${ctx.version}-${ctx.traceId}-${ctx.parentId}-${ctx.flags}`
}

/** Start a child span: same trace, fresh parent-id, flags preserved. */
export function childSpan (ctx: TraceContext): TraceContext {
  const bytes = new Uint8Array(8)
  crypto.getRandomValues(bytes)
  const parentId = Array.from(bytes, b => b.toString(16).padStart(2, '0')).join('')
  return { ...ctx, parentId }
}

/** Headers to attach to any outbound HTTP call made on behalf of `ctx`. */
export function outboundHeaders (ctx: TraceContext | null): Record<string, string> {
  if (!ctx) return {}
  const span = childSpan(ctx)
  const h: Record<string, string> = { traceparent: formatTraceparent(span) }
  if (span.state) h.tracestate = span.state
  return h
}

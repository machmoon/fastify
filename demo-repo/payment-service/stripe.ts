import { outboundHeaders, type TraceContext } from '../logger/trace'
import { createLogger } from '../logger'

const STRIPE_URL = process.env.STRIPE_URL ?? 'https://api.stripe.com/v1'

/** Stripe accepts arbitrary metadata; we stash the trace id so a charge can be joined back to our logs. */
export async function charge (input: { amount: number; orderId: string }, ctx: TraceContext | null) {
  const log = createLogger('payment-service', ctx)
  const body = new URLSearchParams({ amount: String(input.amount), currency: 'usd', 'metadata[order_id]': input.orderId })
  if (ctx) body.set('metadata[trace_id]', ctx.traceId)
  const res = await fetch(`${STRIPE_URL}/payment_intents`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${process.env.STRIPE_KEY}`, ...outboundHeaders(ctx) },
    body
  })
  const json = await res.json() as { id: string }
  log.info('payment intent created', { paymentId: json.id })
  return json
}

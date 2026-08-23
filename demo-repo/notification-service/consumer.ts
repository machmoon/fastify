import { subscribe } from '../event-bus/publisher'
import { parseTraceparent } from '../logger/trace'
import { createLogger } from '../logger'

// Consumers rebuild the TraceContext from the envelope so notification logs share the
// same traceId as the order that produced them.
subscribe<{ orderId: string; userId: string }>('order.created', (env) => {
  const ctx = parseTraceparent({ traceparent: env.traceparent, tracestate: env.tracestate })
  const log = createLogger('notification-service', ctx)
  log.info('sending order confirmation', { orderId: env.payload.orderId, userId: env.payload.userId })
})

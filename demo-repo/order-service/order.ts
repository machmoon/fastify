import { parseTraceparent } from '../logger/trace'
import { createLogger } from '../logger'
import { query } from '../database/client'
import { charge } from '../payment-service/stripe'
import { publish } from '../event-bus/publisher'

type Headers = Record<string, string | undefined>

export async function createOrder (headers: Headers, input: { userId: string; total: number }) {
  const ctx = parseTraceparent(headers)
  const log = createLogger('order-service', ctx)
  const [order] = await query('insert into orders (user_id, total) values ($1, $2) returning id', [input.userId, input.total], ctx)
  const payment = await charge({ amount: input.total, orderId: order.id as string }, ctx)
  await publish('order.created', { orderId: order.id, userId: input.userId, paymentId: payment.id }, ctx)
  log.info('order created', { orderId: order.id })
  return { id: order.id, paymentId: payment.id }
}

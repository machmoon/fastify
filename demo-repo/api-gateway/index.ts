import Fastify from 'fastify'
import { registerTraceRoutes } from './router/trace'

const app = Fastify({ logger: true })
// No requestIdHeader: request.id now comes from the inbound traceparent when present.
registerTraceRoutes(app, {
  auth: process.env.AUTH_URL ?? 'http://auth-service:3001',
  user: process.env.USER_URL ?? 'http://user-service:3002',
  product: process.env.PRODUCT_URL ?? 'http://product-service:3003',
  order: process.env.ORDER_URL ?? 'http://order-service:3004'
})
app.listen({ port: 3000, host: '0.0.0.0' })

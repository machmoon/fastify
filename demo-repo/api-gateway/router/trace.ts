// Gateway-side glue: reads the TraceContext Fastify now exposes on the request and
// forwards it to every downstream service call.
import type { FastifyInstance, FastifyRequest } from 'fastify'
import { outboundHeaders } from '../../logger/trace'

export async function forward (req: FastifyRequest, url: string, init: RequestInit = {}): Promise<Response> {
  const headers = new Headers(init.headers)
  for (const [k, v] of Object.entries(outboundHeaders(req.traceContext))) headers.set(k, v)
  return fetch(url, { ...init, headers })
}

export function registerTraceRoutes (app: FastifyInstance, services: Record<string, string>) {
  app.get('/auth/session', (req) => forward(req, `${services.auth}/session`).then(r => r.json()))
  app.get('/users/:id', (req) => forward(req, `${services.user}/users/${(req.params as any).id}`).then(r => r.json()))
  app.get('/products/:id', (req) => forward(req, `${services.product}/products/${(req.params as any).id}`).then(r => r.json()))
  app.post('/orders', (req) => forward(req, `${services.order}/orders`, { method: 'POST', body: JSON.stringify(req.body) }).then(r => r.json()))
}

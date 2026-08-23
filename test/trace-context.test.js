'use strict'

const { test } = require('node:test')
const Fastify = require('..')
const { parseTraceContext } = require('../lib/req-id-gen-factory')

const TRACEPARENT = '00-4bf92f3577b34da6a3ce929d0e0e4736-00f067aa0ba902b7-01'

test('parseTraceContext accepts a valid header and rejects invalid ones', (t) => {
  t.plan(6)
  t.assert.deepStrictEqual(parseTraceContext({ traceparent: TRACEPARENT, tracestate: 'vendor=a' }), {
    version: '00',
    traceId: '4bf92f3577b34da6a3ce929d0e0e4736',
    parentId: '00f067aa0ba902b7',
    flags: '01',
    sampled: true,
    state: 'vendor=a'
  })
  t.assert.strictEqual(parseTraceContext({}), null)
  t.assert.strictEqual(parseTraceContext({ traceparent: 'garbage' }), null)
  t.assert.strictEqual(parseTraceContext({ traceparent: 'ff-4bf92f3577b34da6a3ce929d0e0e4736-00f067aa0ba902b7-01' }), null, 'version ff is forbidden')
  t.assert.strictEqual(parseTraceContext({ traceparent: '00-00000000000000000000000000000000-00f067aa0ba902b7-01' }), null, 'all-zero trace-id is invalid')
  t.assert.strictEqual(parseTraceContext({ traceparent: '00-4bf92f3577b34da6a3ce929d0e0e4736-0000000000000000-00' }), null, 'all-zero parent-id is invalid')
})

test('request.id defaults to the traceparent trace-id', async (t) => {
  t.plan(3)
  const fastify = Fastify()
  fastify.get('/', (req, reply) => {
    t.assert.strictEqual(req.id, '4bf92f3577b34da6a3ce929d0e0e4736')
    t.assert.strictEqual(req.traceContext.parentId, '00f067aa0ba902b7')
    reply.send({})
  })
  const res = await fastify.inject({ method: 'GET', url: '/', headers: { traceparent: TRACEPARENT } })
  t.assert.strictEqual(res.statusCode, 200)
})

test('a malformed traceparent falls back to the generated id and traceContext is null', async (t) => {
  t.plan(2)
  const fastify = Fastify()
  fastify.get('/', (req, reply) => {
    t.assert.match(req.id, /^req-/)
    t.assert.strictEqual(req.traceContext, null)
    reply.send({})
  })
  await fastify.inject({ method: 'GET', url: '/', headers: { traceparent: 'nope' } })
})

test('an explicit requestIdHeader still takes precedence over traceparent', async (t) => {
  t.plan(1)
  const fastify = Fastify({ requestIdHeader: 'x-request-id' })
  fastify.get('/', (req, reply) => {
    t.assert.strictEqual(req.id, 'abc')
    reply.send({})
  })
  await fastify.inject({ method: 'GET', url: '/', headers: { traceparent: TRACEPARENT, 'x-request-id': 'abc' } })
})

test('traceparent and tracestate are echoed on the response', async (t) => {
  t.plan(3)
  const fastify = Fastify()
  fastify.get('/', (req, reply) => reply.send({}))
  const res = await fastify.inject({ method: 'GET', url: '/', headers: { traceparent: TRACEPARENT, tracestate: 'vendor=a' } })
  t.assert.strictEqual(res.headers.traceparent, TRACEPARENT)
  t.assert.strictEqual(res.headers.tracestate, 'vendor=a')
  const plain = await fastify.inject({ method: 'GET', url: '/' })
  t.assert.strictEqual(plain.headers.traceparent, undefined)
})

test('a handler-set traceparent is not overwritten', async (t) => {
  t.plan(1)
  const fastify = Fastify()
  const child = '00-4bf92f3577b34da6a3ce929d0e0e4736-b7ad6b7169203331-01'
  fastify.get('/', (req, reply) => reply.header('traceparent', child).send({}))
  const res = await fastify.inject({ method: 'GET', url: '/', headers: { traceparent: TRACEPARENT } })
  t.assert.strictEqual(res.headers.traceparent, child)
})

test('trace ids are echoed on errors and 404s too', async (t) => {
  t.plan(2)
  const fastify = Fastify()
  fastify.get('/boom', () => { throw new Error('boom') })
  const err = await fastify.inject({ method: 'GET', url: '/boom', headers: { traceparent: TRACEPARENT } })
  t.assert.strictEqual(err.headers.traceparent, TRACEPARENT)
  const missing = await fastify.inject({ method: 'GET', url: '/missing', headers: { traceparent: TRACEPARENT } })
  t.assert.strictEqual(missing.headers.traceparent, TRACEPARENT)
})

test('the request logger is bound with traceId and spanId', async (t) => {
  t.plan(2)
  const lines = []
  const fastify = Fastify({
    loggerInstance: {
      level: 'info',
      info (o) { lines.push(o) },
      error () {},
      debug () {},
      fatal () {},
      warn () {},
      trace () {},
      child (bindings) { return { ...this, bindings } }
    }
  })
  fastify.get('/', (req, reply) => {
    t.assert.strictEqual(req.log.bindings.traceId, '4bf92f3577b34da6a3ce929d0e0e4736')
    t.assert.strictEqual(req.log.bindings.spanId, '00f067aa0ba902b7')
    reply.send({})
  })
  await fastify.inject({ method: 'GET', url: '/', headers: { traceparent: TRACEPARENT } })
})

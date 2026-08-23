'use strict'

const { kGenReqId } = require('./symbols.js')

// W3C Trace Context: version "-" trace-id(32 hex) "-" parent-id(16 hex) "-" flags(2 hex)
const TRACEPARENT_RE = /^([\da-f]{2})-([\da-f]{32})-([\da-f]{16})-([\da-f]{2})$/
const ALL_ZERO_TRACE = '0'.repeat(32)
const ALL_ZERO_PARENT = '0'.repeat(16)

/**
 * @typedef {Object} TraceContext
 * @property {string} version
 * @property {string} traceId
 * @property {string} parentId
 * @property {string} flags
 * @property {boolean} sampled
 * @property {string|undefined} state  raw `tracestate` header, if any
 */

/**
 * Parse the incoming `traceparent` / `tracestate` headers.
 * Returns null when the header is missing or malformed so callers can fall back
 * to a locally generated id (spec §3.2.2.4: invalid traceparent MUST be ignored).
 *
 * @param {Object} headers
 * @returns {TraceContext|null}
 */
function parseTraceContext (headers) {
  const raw = headers.traceparent
  if (typeof raw !== 'string') return null
  const m = TRACEPARENT_RE.exec(raw.trim().toLowerCase())
  if (m === null) return null
  const [, version, traceId, parentId, flags] = m
  if (version === 'ff' || traceId === ALL_ZERO_TRACE || parentId === ALL_ZERO_PARENT) return null
  const state = typeof headers.tracestate === 'string' ? headers.tracestate : undefined
  return { version, traceId, parentId, flags, sampled: (parseInt(flags, 16) & 1) === 1, state }
}

/**
 * @callback GenerateRequestId
 * @param {Object} req
 * @returns {string}
 */

/**
 * @param {string} [requestIdHeader]
 * @param {GenerateRequestId} [optGenReqId]
 * @returns {GenerateRequestId}
 */
function reqIdGenFactory (requestIdHeader, optGenReqId) {
  const genReqId = optGenReqId || buildDefaultGenReqId()

  if (requestIdHeader) {
    return buildOptionalHeaderReqId(requestIdHeader, genReqId)
  }

  return buildTraceparentReqId(genReqId)
}

function getGenReqId (contextServer, req) {
  // direct symbol access skips the `genReqId` getter indirection
  return contextServer[kGenReqId](req)
}

function buildDefaultGenReqId () {
  // 2,147,483,647 (2^31 − 1) stands for max SMI value (an internal optimization of V8).
  // With this upper bound, if you'll be generating 1k ids/sec, you're going to hit it in ~25 days.
  // This is very likely to happen in real-world applications, hence the limit is enforced.
  // Growing beyond this value will make the id generation slower and cause a deopt.
  // In the worst cases, it will become a float, losing accuracy.
  const maxInt = 2147483647

  let nextReqId = 0
  return function defaultGenReqId () {
    nextReqId = (nextReqId + 1) & maxInt
    return `req-${nextReqId.toString(36)}`
  }
}

function buildOptionalHeaderReqId (requestIdHeader, genReqId) {
  return function (req) {
    return req.headers[requestIdHeader] || genReqId(req)
  }
}

// When no explicit request-id header is configured, a valid W3C `traceparent`
// wins over the locally generated counter so that the id logged by Fastify is the
// same trace id the upstream caller (and every downstream service) will log.
function buildTraceparentReqId (genReqId) {
  return function (req) {
    const ctx = parseTraceContext(req.headers)
    return ctx !== null ? ctx.traceId : genReqId(req)
  }
}

module.exports = {
  getGenReqId,
  parseTraceContext,
  reqIdGenFactory
}

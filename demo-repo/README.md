# demo-repo

Reference microservice topology fronted by the Fastify API gateway in this fork.
Each directory is one node of the system architecture diagram consumed by the
blast-radius visualizer. Everything here is intentionally small: the point is the
wiring between services, not the business logic.

Trace propagation contract (this PR):

* The gateway derives `request.id` from the inbound W3C `traceparent` and re-emits
  `traceparent` on every outbound call and on the response.
* Every service accepts `TraceContext` via `demo-repo/logger/trace.ts` and forwards it
  to whatever it calls next (HTTP, Redis, Postgres, S3, Stripe, the event bus).
* Async work (event bus consumers) carries the context inside the message envelope.

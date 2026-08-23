import type { TraceContext } from '../logger/trace'
import { createLogger } from '../logger'

const BUCKET = process.env.ASSETS_BUCKET ?? 'demo-assets'

/** S3 requests get the trace id as `x-amz-meta-trace-id` so access logs can be joined too. */
export async function signedAssetUrl (key: string, ctx: TraceContext | null): Promise<string> {
  const log = createLogger('storage', ctx)
  const meta = ctx ? `&x-amz-meta-trace-id=${ctx.traceId}` : ''
  log.info('sign asset url', { key })
  return `https://${BUCKET}.s3.amazonaws.com/${key}?X-Amz-Expires=300${meta}`
}

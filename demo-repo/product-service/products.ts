import { parseTraceparent } from '../logger/trace'
import { createLogger } from '../logger'
import { query } from '../database/client'
import { signedAssetUrl } from '../storage/assets'

export async function getProduct (headers: Record<string, string | undefined>, id: string) {
  const ctx = parseTraceparent(headers)
  const log = createLogger('product-service', ctx)
  const [product] = await query('select id, name, image_key from products where id = $1', [id], ctx)
  if (!product) return null
  const image = await signedAssetUrl(product.image_key as string, ctx)
  log.info('product fetched', { id })
  return { ...product, image }
}

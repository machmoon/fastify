import { parseTraceparent } from '../logger/trace'
import { createLogger } from '../logger'
import { query } from '../database/client'

export async function getUser (headers: Record<string, string | undefined>, id: string) {
  const ctx = parseTraceparent(headers)
  const log = createLogger('user-service', ctx)
  const rows = await query('select id, email from users where id = $1', [id], ctx)
  log.info('user fetched', { found: rows.length === 1 })
  return rows[0] ?? null
}

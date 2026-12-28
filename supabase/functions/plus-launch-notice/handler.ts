/**
 * One-time notice request for the opening of Plus applications.
 *
 * GET without a bearer only says the feature is available, so the page can hide
 * it where this function is not deployed. A signed-in account reads, records or
 * withdraws its own request; no address is accepted from or returned to the browser.
 */
import { authenticateBearer } from '../_shared/auth.ts'
import type { DbClient } from '../_shared/db.ts'
import {
  headerValue,
  jsonResult,
  methodNotAllowed,
  unauthorized,
  type HandlerRequest,
  type HandlerResult,
} from '../_shared/http.ts'

const TABLE = 'plus_launch_notice'

function noStore(result: HandlerResult): HandlerResult {
  return { ...result, headers: { ...result.headers, 'Cache-Control': 'private, no-store' } }
}

const unavailable = () => noStore(jsonResult(503, { error: 'launch notice unavailable' }))
const registered = (value: boolean) => noStore(jsonResult(200, { registered: value }))

export async function handlePlusLaunchNotice(
  req: HandlerRequest,
  deps: { db: DbClient },
): Promise<HandlerResult> {
  if (!['GET', 'PUT', 'DELETE'].includes(req.method)) {
    return noStore(methodNotAllowed('GET, PUT, DELETE'))
  }
  const authorization = headerValue(req.headers, 'authorization')
  if (req.method === 'GET' && !authorization) return registered(false)

  try {
    const userId = await authenticateBearer(deps.db, authorization)
    if (!userId) return noStore(unauthorized())

    if (req.method === 'GET') {
      const { data, error } = await deps.db.from(TABLE).select('user_id').eq('user_id', userId).maybeSingle()
      return error ? unavailable() : registered(data !== null)
    }
    const { error } = req.method === 'PUT'
      ? await deps.db.from(TABLE).upsert({ user_id: userId }, { onConflict: 'user_id', ignoreDuplicates: true })
      : await deps.db.from(TABLE).delete().eq('user_id', userId)
    return error ? unavailable() : registered(req.method === 'PUT')
  } catch {
    return unavailable()
  }
}

/**
 * Authenticated Plus one-time Pass checkout via Paddle Billing v2.
 *
 * GET returns the public fail-closed gate status, client token, consent revision,
 * and available pass plans (30-day / 90-day). POST verifies the Supabase Bearer
 * JWT, confirms the user is not already an active Plus member, and creates a
 * server-authoritative Paddle transaction binding `user_id`, `plan_code`, and
 * `consent_revision` in `custom_data`.
 */
import { authenticateBearer } from '../_shared/auth.ts'
import { isProviderEnvironmentAligned, type Env, type PaddleEnv } from '../_shared/env.ts'
import {
  headerValue,
  jsonResult,
  methodNotAllowed,
  unauthorized,
  type HandlerRequest,
  type HandlerResult,
} from '../_shared/http.ts'
import { resolvePlusMembershipAccess, type PlusMembershipAccess } from '../_shared/membership.ts'
import type { DbClient } from '../_shared/db.ts'
import {
  isPaddlePassPlanCode,
  PADDLE_PASS_PLAN_LIST,
  type PaddlePassPlanCode,
} from '../../../src/lib/payments/paddle/plans.ts'
import { PADDLE_URLS } from '../../../src/lib/payments/paddle/urls.ts'

export interface PaddleTransactionCreator {
  (params: {
    apiBaseUrl: string
    apiKey: string
    priceId: string
    userId: string
    planCode: PaddlePassPlanCode
    consentRevision: string
  }): Promise<{ ok: true; transactionId: string } | { ok: false }>
}

export interface PlusPaddleCheckoutDeps {
  env: Env
  db: DbClient
  membershipAccessFor: (userId: string) => Promise<PlusMembershipAccess>
  createTransaction: PaddleTransactionCreator
}

type OpenPaddleEnv = Env & {
  paddleCheckoutAdmitted: true
  paddleEnv: PaddleEnv
  paddleApiKey: string
  paddleClientToken: string
  paddlePriceId30d: string
  paddlePriceId90d: string
  plusConsentRevision: string
}

function noStore(result: HandlerResult): HandlerResult {
  return { ...result, headers: { ...result.headers, 'Cache-Control': 'private, no-store' } }
}

function paddleCheckoutOpen(env: Env): env is OpenPaddleEnv {
  return Boolean(
    env.paddleCheckoutAdmitted &&
    env.paddleEnv &&
    env.paddleApiKey &&
    env.paddleClientToken &&
    env.paddlePriceId30d &&
    env.paddlePriceId90d &&
    env.plusConsentRevision &&
    isProviderEnvironmentAligned(env.deploymentEnv, env.paddleEnv, 'live', 'sandbox'),
  )
}

function priceIdForPlan(env: OpenPaddleEnv, planCode: PaddlePassPlanCode): string {
  return planCode === 'plus_pass_30d' ? env.paddlePriceId30d : env.paddlePriceId90d
}

function parseCheckoutBody(bodyText: string): { planCode?: unknown; consentRevision?: unknown } {
  try {
    const parsed = JSON.parse(bodyText) as { planCode?: unknown; consentRevision?: unknown } | null
    return parsed && typeof parsed === 'object' ? parsed : {}
  } catch {
    return {}
  }
}

export async function fetchCreatePaddleTransaction(params: {
  apiBaseUrl: string
  apiKey: string
  priceId: string
  userId: string
  planCode: PaddlePassPlanCode
  consentRevision: string
}): Promise<{ ok: true; transactionId: string } | { ok: false }> {
  try {
    const response = await fetch(`${params.apiBaseUrl}/transactions`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${params.apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        items: [{ price_id: params.priceId, quantity: 1 }],
        custom_data: {
          user_id: params.userId,
          plan_code: params.planCode,
          consent_revision: params.consentRevision,
        },
      }),
    })
    if (!response.ok) return { ok: false }
    const json = (await response.json()) as { data?: { id?: unknown } }
    const transactionId = typeof json?.data?.id === 'string' && json.data.id.trim()
      ? json.data.id.trim()
      : null
    return transactionId ? { ok: true, transactionId } : { ok: false }
  } catch {
    return { ok: false }
  }
}

export async function handlePlusPaddleCheckout(
  req: HandlerRequest,
  deps: PlusPaddleCheckoutDeps,
): Promise<HandlerResult> {
  if (req.method === 'GET') {
    if (!paddleCheckoutOpen(deps.env)) {
      return noStore(jsonResult(200, {
        open: false,
        environment: null,
        clientToken: null,
        consentRevision: null,
        plans: [],
      }))
    }
    return noStore(jsonResult(200, {
      open: true,
      environment: deps.env.paddleEnv,
      clientToken: deps.env.paddleClientToken,
      consentRevision: deps.env.plusConsentRevision,
      plans: PADDLE_PASS_PLAN_LIST,
    }))
  }
  if (req.method !== 'POST') return noStore(methodNotAllowed('POST'))

  const userId = await authenticateBearer(deps.db, headerValue(req.headers, 'authorization'))
  if (!userId) return noStore(unauthorized())

  const { env } = deps
  if (!paddleCheckoutOpen(env)) {
    return noStore(jsonResult(503, { error: 'paddle checkout closed' }))
  }

  const body = parseCheckoutBody(req.bodyText)
  if (body.consentRevision !== env.plusConsentRevision) {
    return noStore(jsonResult(400, { error: 'consent required' }))
  }
  if (!isPaddlePassPlanCode(body.planCode)) {
    return noStore(jsonResult(400, { error: 'invalid plan' }))
  }

  const access = await deps.membershipAccessFor(userId)
  if (access === 'active') return noStore(jsonResult(409, { error: 'already a member' }))
  if (access === 'unavailable') {
    return noStore(jsonResult(503, { error: 'membership access unavailable' }))
  }

  const created = await deps.createTransaction({
    apiBaseUrl: PADDLE_URLS[env.paddleEnv].api,
    apiKey: env.paddleApiKey,
    priceId: priceIdForPlan(env, body.planCode),
    userId,
    planCode: body.planCode,
    consentRevision: env.plusConsentRevision,
  })
  if (!created.ok) {
    return noStore(jsonResult(503, { error: 'paddle checkout unavailable' }))
  }

  return noStore(jsonResult(200, {
    transactionId: created.transactionId,
    environment: env.paddleEnv,
    planCode: body.planCode,
  }))
}

export function plusPaddleCheckoutDeps(env: Env, db: DbClient): PlusPaddleCheckoutDeps {
  return {
    env,
    db,
    membershipAccessFor: (id) => resolvePlusMembershipAccess(db, id),
    createTransaction: fetchCreatePaddleTransaction,
  }
}

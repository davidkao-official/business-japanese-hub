/**
 * Paddle Billing v2 webhook handler for Plus one-time Passes.
 *
 * Self-verifies the `Paddle-Signature` HMAC-SHA256 header against the raw body,
 * validates price-to-plan bindings against server env, records an idempotent
 * receipt in `plus_membership_paddle_receipt`, and writes normalized lifecycle
 * events through `record_plus_membership_event`.
 */
import { isProviderEnvironmentAligned, type Env, type PaddleEnv } from '../_shared/env.ts'
import {
  headerValue,
  jsonResult,
  methodNotAllowed,
  type HandlerRequest,
  type HandlerResult,
} from '../_shared/http.ts'
import type { DbClient } from '../_shared/db.ts'
import type { Logger } from '../_shared/log.ts'
import { resolvePlusMembershipAccess } from '../_shared/membership.ts'
import { sha256Hex } from '../../../src/lib/payments/crypto.ts'
import { passPeriodFor } from '../../../src/lib/payments/paddle/plans.ts'
import { verifyPaddleSignature } from '../../../src/lib/payments/paddle/signature.ts'
import { parsePaddleWebhookEvent } from '../../../src/lib/payments/paddle/webhook.ts'

export interface PaddleWebhookDeps {
  env: Env
  db: DbClient
  log: Logger
  now: () => Date
}

type ConfiguredPaddleWebhookEnv = Env & {
  paddleEnv: PaddleEnv
  paddleWebhookSecret: string
  paddlePriceId30d: string
  paddlePriceId90d: string
}

function isWebhookConfigured(env: Env): env is ConfiguredPaddleWebhookEnv {
  return Boolean(
    env.paddleEnv &&
    env.paddleWebhookSecret &&
    env.paddlePriceId30d &&
    env.paddlePriceId90d &&
    isProviderEnvironmentAligned(env.deploymentEnv, env.paddleEnv, 'live', 'sandbox'),
  )
}

export async function handlePaddleWebhook(
  req: HandlerRequest,
  deps: PaddleWebhookDeps,
): Promise<HandlerResult> {
  if (req.method !== 'POST') return methodNotAllowed('POST')

  const { env, db, log } = deps
  if (!isWebhookConfigured(env)) {
    return jsonResult(503, { error: 'paddle webhook not configured' })
  }

  const signatureHeader = headerValue(req.headers, 'paddle-signature')
  const valid = await verifyPaddleSignature({
    header: signatureHeader,
    rawBody: req.bodyText,
    secret: env.paddleWebhookSecret,
    nowSeconds: Math.floor(deps.now().getTime() / 1000),
  })
  if (!valid) {
    log.error({}, 'paddle webhook signature verification failed')
    return jsonResult(401, { error: 'invalid signature' })
  }

  const event = parsePaddleWebhookEvent(req.bodyText, {
    priceId30d: env.paddlePriceId30d,
    priceId90d: env.paddlePriceId90d,
  })
  if (!event) {
    return jsonResult(400, { error: 'malformed webhook payload' })
  }
  if (event.kind === 'ignored') {
    log.info({ eventId: event.eventId, eventType: event.eventType, reason: event.reason }, 'paddle webhook ignored')
    return jsonResult(200, { received: true, ignored: true })
  }

  const factsSha256 = await sha256Hex(req.bodyText)
  const sourceSystem = `paddle_billing:${env.paddleEnv}`

  if (event.kind === 'pass-completed') {
    const { start, end } = passPeriodFor(event.occurredAt, event.planCode)
    const receipt = await db.rpc('record_plus_paddle_receipt', {
      p_source_event_id: event.eventId,
      p_environment: env.paddleEnv,
      p_transaction_id: event.transactionId,
      p_customer_id: event.customerId,
      p_user_id: event.userId,
      p_plan_code: event.planCode,
      p_kind: 'pass_completed',
      p_consent_revision: event.consentRevision,
      p_price_id: event.priceId,
      p_currency_code: event.currencyCode,
      p_total_amount_minor: event.totalAmountMinor,
      p_occurred_at: event.occurredAt.toISOString(),
      p_period_start: start.toISOString(),
      p_period_end: end.toISOString(),
      p_facts_sha256: factsSha256,
    })
    if (receipt.error) {
      log.error({ eventId: event.eventId }, 'paddle receipt insert failed')
      return jsonResult(500, { error: 'retry' })
    }
    const receiptStatus = String(receipt.data ?? '')
    if (receiptStatus === 'conflict') {
      log.error({ eventId: event.eventId }, 'paddle receipt conflict')
      return jsonResult(200, { received: true, status: 'conflict' })
    }
    if (receiptStatus === 'replayed') {
      const existing = await db
        .from('plus_membership_paddle_receipt')
        .select('lifecycle_result')
        .eq('source_event_id', event.eventId)
        .maybeSingle()
      if (existing.error) return jsonResult(500, { error: 'retry' })
      if (existing.data?.lifecycle_result != null) {
        return jsonResult(200, { received: true, status: 'replayed' })
      }
    }

    const written = await db.rpc('record_plus_membership_event', {
      p_source_system: sourceSystem,
      p_source_customer_id: event.customerId,
      p_source_subscription_id: event.transactionId,
      p_source_event_id: event.eventId,
      p_user_id: event.userId,
      p_plan_code: event.planCode,
      p_event_type: 'membership_started',
      p_occurred_at: event.occurredAt.toISOString(),
      p_period_start: start.toISOString(),
      p_period_end: end.toISOString(),
      p_cancel_at_period_end: true,
      p_metadata: {
        provider: 'paddle',
        transaction_id: event.transactionId,
        price_id: event.priceId,
        currency_code: event.currencyCode,
        total_amount_minor: event.totalAmountMinor,
        consent_revision: event.consentRevision,
      },
    })
    if (written.error) {
      log.error({ eventId: event.eventId }, 'paddle membership event write failed')
      return jsonResult(500, { error: 'retry' })
    }
    const lifecycleResult = String(written.data ?? '')
    if (!['applied', 'replayed', 'stale', 'conflict'].includes(lifecycleResult)) {
      return jsonResult(500, { error: 'retry' })
    }
    const saved = await db.rpc('set_plus_paddle_receipt_result', {
      p_source_event_id: event.eventId,
      p_result: lifecycleResult,
    })
    if (saved.error) return jsonResult(500, { error: 'retry' })

    const access = await resolvePlusMembershipAccess(db, event.userId)
    log.info({ eventId: event.eventId, planCode: event.planCode, access }, 'paddle pass access granted')
    return jsonResult(200, { received: true, status: lifecycleResult })
  }

  // Refund / chargeback adjustment: bind back to the original completed pass receipt.
  const original = await db
    .from('plus_membership_paddle_receipt')
    .select('user_id,plan_code,consent_revision,price_id,currency_code,total_amount_minor,period_start,period_end,customer_id')
    .eq('transaction_id', event.transactionId)
    .eq('environment', env.paddleEnv)
    .eq('kind', 'pass_completed')
    .maybeSingle()

  if (original.error) return jsonResult(500, { error: 'retry' })
  if (!original.data) {
    log.info({ eventId: event.eventId, transactionId: event.transactionId }, 'paddle adjustment for unknown pass ignored')
    return jsonResult(200, { received: true, ignored: true })
  }

  const orig = original.data as unknown as {
    user_id: string
    plan_code: string
    consent_revision: string
    price_id: string
    currency_code: string
    total_amount_minor: number
    period_start: string
    period_end: string
    customer_id: string
  }

  const receipt = await db.rpc('record_plus_paddle_receipt', {
    p_source_event_id: event.eventId,
    p_environment: env.paddleEnv,
    p_transaction_id: event.transactionId,
    p_customer_id: orig.customer_id,
    p_user_id: orig.user_id,
    p_plan_code: orig.plan_code,
    p_kind: event.action,
    p_consent_revision: orig.consent_revision,
    p_price_id: orig.price_id,
    p_currency_code: orig.currency_code,
    p_total_amount_minor: orig.total_amount_minor,
    p_occurred_at: event.occurredAt.toISOString(),
    p_period_start: orig.period_start,
    p_period_end: orig.period_end,
    p_facts_sha256: factsSha256,
  })
  if (receipt.error) return jsonResult(500, { error: 'retry' })
  if (String(receipt.data ?? '') === 'conflict') return jsonResult(200, { received: true, status: 'conflict' })

  const written = await db.rpc('record_plus_membership_event', {
    p_source_system: sourceSystem,
    p_source_customer_id: orig.customer_id,
    p_source_subscription_id: event.transactionId,
    p_source_event_id: event.eventId,
    p_user_id: orig.user_id,
    p_plan_code: orig.plan_code,
    p_event_type: event.action === 'refund' ? 'membership_refunded' : 'membership_disputed',
    p_occurred_at: event.occurredAt.toISOString(),
    p_period_start: orig.period_start,
    p_period_end: orig.period_end,
    p_cancel_at_period_end: true,
    p_metadata: {
      provider: 'paddle',
      adjustment_id: event.adjustmentId,
      transaction_id: event.transactionId,
      action: event.action,
    },
  })
  if (written.error) return jsonResult(500, { error: 'retry' })

  const lifecycleResult = String(written.data ?? '')
  if (!['applied', 'replayed', 'stale', 'conflict'].includes(lifecycleResult)) {
    return jsonResult(500, { error: 'retry' })
  }
  const saved = await db.rpc('set_plus_paddle_receipt_result', {
    p_source_event_id: event.eventId,
    p_result: lifecycleResult,
  })
  if (saved.error) return jsonResult(500, { error: 'retry' })

  return jsonResult(200, { received: true, status: lifecycleResult })
}

export function paddleWebhookDeps(env: Env, db: DbClient, log: Logger): PaddleWebhookDeps {
  return { env, db, log, now: () => new Date() }
}

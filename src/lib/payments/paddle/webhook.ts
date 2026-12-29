/**
 * Pure parser and validator for Paddle Billing v2 webhook payloads.
 *
 * Only server-recognized price IDs and valid custom_data bindings can map into
 * Plus membership lifecycle events; anything unexpected is ignored cleanly.
 */

import { isPaddlePassPlanCode, type PaddlePassPlanCode } from './plans.ts'

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

export interface PaddlePriceBinding {
  readonly priceId30d: string
  readonly priceId90d: string
}

export type ParsedPaddleWebhookEvent =
  | {
      kind: 'pass-completed'
      eventId: string
      transactionId: string
      customerId: string
      userId: string
      planCode: PaddlePassPlanCode
      consentRevision: string
      priceId: string
      currencyCode: string
      totalAmountMinor: number
      occurredAt: Date
    }
  | {
      kind: 'pass-adjustment'
      eventId: string
      adjustmentId: string
      transactionId: string
      customerId: string
      action: 'refund' | 'chargeback'
      occurredAt: Date
    }
  | {
      kind: 'ignored'
      eventId: string
      eventType: string
      reason: string
    }

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function planCodeForPriceId(
  priceId: string,
  binding: PaddlePriceBinding,
): PaddlePassPlanCode | null {
  if (priceId === binding.priceId30d) return 'plus_pass_30d'
  if (priceId === binding.priceId90d) return 'plus_pass_90d'
  return null
}

function parseIsoDate(value: unknown): Date | null {
  if (typeof value !== 'string') return null
  const ms = Date.parse(value)
  return Number.isFinite(ms) ? new Date(ms) : null
}

export function parsePaddleWebhookEvent(
  rawBody: string,
  priceBinding: PaddlePriceBinding,
): ParsedPaddleWebhookEvent | null {
  let root: unknown
  try {
    root = JSON.parse(rawBody)
  } catch {
    return null
  }
  if (!isRecord(root)) return null

  const eventId = typeof root.event_id === 'string' && root.event_id.trim() ? root.event_id.trim() : null
  const eventType = typeof root.event_type === 'string' && root.event_type.trim() ? root.event_type.trim() : null
  const occurredAt = parseIsoDate(root.occurred_at)
  const data = root.data
  if (!eventId || !eventType || !occurredAt || !isRecord(data)) return null

  if (eventType === 'transaction.completed') {
    if (data.status !== 'completed') {
      return { kind: 'ignored', eventId, eventType, reason: 'transaction not completed' }
    }
    const transactionId = typeof data.id === 'string' && data.id.trim() ? data.id.trim() : null
    const customerId = typeof data.customer_id === 'string' && data.customer_id.trim()
      ? data.customer_id.trim()
      : transactionId
    const customData = isRecord(data.custom_data) ? data.custom_data : null
    const userId = typeof customData?.user_id === 'string' ? customData.user_id.trim() : ''
    const claimedPlanCode = customData?.plan_code
    const consentRevision = typeof customData?.consent_revision === 'string'
      ? customData.consent_revision.trim()
      : ''

    if (!transactionId || !customerId || !UUID_RE.test(userId) || !isPaddlePassPlanCode(claimedPlanCode) || !consentRevision) {
      return { kind: 'ignored', eventId, eventType, reason: 'missing or invalid custom_data binding' }
    }

    const items = Array.isArray(data.items) ? data.items : []
    if (items.length !== 1 || !isRecord(items[0])) {
      return { kind: 'ignored', eventId, eventType, reason: 'expected exactly one pass line item' }
    }
    const firstItem = items[0]
    const quantity = typeof firstItem.quantity === 'number' ? firstItem.quantity : 0
    const price = isRecord(firstItem.price) ? firstItem.price : null
    const priceId = typeof price?.id === 'string' ? price.id.trim() : ''
    const boundPlanCode = planCodeForPriceId(priceId, priceBinding)
    if (quantity !== 1 || !boundPlanCode || boundPlanCode !== claimedPlanCode) {
      return { kind: 'ignored', eventId, eventType, reason: 'price_id does not match claimed pass plan' }
    }

    const details = isRecord(data.details) ? data.details : null
    const totals = isRecord(details?.totals) ? details.totals : null
    const totalRaw = typeof totals?.total === 'string' ? totals.total : ''
    const totalAmountMinor = /^\d+$/.test(totalRaw) ? Number.parseInt(totalRaw, 10) : 0
    const currencyCode = typeof data.currency_code === 'string' && data.currency_code.trim()
      ? data.currency_code.trim().toUpperCase()
      : 'USD'

    return {
      kind: 'pass-completed',
      eventId,
      transactionId,
      customerId,
      userId,
      planCode: boundPlanCode,
      consentRevision,
      priceId,
      currencyCode,
      totalAmountMinor,
      occurredAt,
    }
  }

  if (eventType === 'adjustment.created') {
    const action = data.action
    const status = data.status
    const adjustmentId = typeof data.id === 'string' && data.id.trim() ? data.id.trim() : null
    const transactionId = typeof data.transaction_id === 'string' && data.transaction_id.trim() ? data.transaction_id.trim() : null
    const customerId = typeof data.customer_id === 'string' && data.customer_id.trim() ? data.customer_id.trim() : transactionId
    if ((action !== 'refund' && action !== 'chargeback') || status !== 'approved' || !adjustmentId || !transactionId || !customerId) {
      return { kind: 'ignored', eventId, eventType, reason: 'non-terminal or non-refund adjustment' }
    }
    return {
      kind: 'pass-adjustment',
      eventId,
      adjustmentId,
      transactionId,
      customerId,
      action,
      occurredAt,
    }
  }

  return { kind: 'ignored', eventId, eventType, reason: 'unhandled event type' }
}

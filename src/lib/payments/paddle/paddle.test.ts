import { describe, expect, it } from 'vitest'
import { isPaddlePassPlanCode, passPeriodFor } from './plans.ts'
import { parsePaddleSignatureHeader, signPaddlePayload, verifyPaddleSignature } from './signature.ts'
import { parsePaddleWebhookEvent } from './webhook.ts'

const PRICE_BINDING = {
  priceId30d: 'pri_test_30d',
  priceId90d: 'pri_test_90d',
}

describe('Paddle one-time Plus Pass plans', () => {
  it('recognizes only admitted pass plan codes', () => {
    expect(isPaddlePassPlanCode('plus_pass_30d')).toBe(true)
    expect(isPaddlePassPlanCode('plus_pass_90d')).toBe(true)
    expect(isPaddlePassPlanCode('plus_early_access_monthly')).toBe(false)
    expect(isPaddlePassPlanCode('')).toBe(false)
  })

  it('computes exact 30-day and 90-day UTC windows', () => {
    const start = new Date('2026-12-29T00:00:00.000Z')
    const p30 = passPeriodFor(start, 'plus_pass_30d')
    expect(p30.start.toISOString()).toBe('2026-12-29T00:00:00.000Z')
    expect(p30.end.toISOString()).toBe('2027-01-28T00:00:00.000Z')

    const p90 = passPeriodFor(start, 'plus_pass_90d')
    expect(p90.end.toISOString()).toBe('2027-03-29T00:00:00.000Z')
  })
})

describe('Paddle Billing v2 webhook signature verification', () => {
  const secret = 'pdl_ntfset_test_secret_123456'
  const rawBody = '{"event_id":"evt_1","event_type":"transaction.completed"}'
  const now = 1798500000

  it('verifies a valid signature within replay tolerance', async () => {
    const header = await signPaddlePayload(rawBody, secret, now - 30)
    const parsed = parsePaddleSignatureHeader(header)
    expect(parsed?.ts).toBe(now - 30)
    expect(await verifyPaddleSignature({ header, rawBody, secret, nowSeconds: now })).toBe(true)
  })

  it('rejects tampered payloads, wrong secrets, and stale timestamps', async () => {
    const header = await signPaddlePayload(rawBody, secret, now)
    expect(await verifyPaddleSignature({ header, rawBody: `${rawBody} `, secret, nowSeconds: now })).toBe(false)
    expect(await verifyPaddleSignature({ header, rawBody, secret: 'wrong-secret', nowSeconds: now })).toBe(false)
    expect(await verifyPaddleSignature({ header, rawBody, secret, nowSeconds: now + 301 })).toBe(false)
  })
})

describe('Paddle Billing v2 webhook parser', () => {
  const validUserId = '11111111-2222-3333-4444-555555555555'

  it('parses a valid 90-day pass transaction.completed payload', () => {
    const body = JSON.stringify({
      event_id: 'evt_01test90d',
      event_type: 'transaction.completed',
      occurred_at: '2026-12-29T01:00:00.000Z',
      data: {
        id: 'txn_01test90d',
        status: 'completed',
        customer_id: 'ctm_01test',
        currency_code: 'USD',
        custom_data: {
          user_id: validUserId,
          plan_code: 'plus_pass_90d',
          consent_revision: 'paddle-v1',
        },
        items: [{ quantity: 1, price: { id: 'pri_test_90d' } }],
        details: { totals: { total: '2499' } },
      },
    })

    const parsed = parsePaddleWebhookEvent(body, PRICE_BINDING)
    expect(parsed?.kind).toBe('pass-completed')
    if (parsed?.kind === 'pass-completed') {
      expect(parsed.planCode).toBe('plus_pass_90d')
      expect(parsed.userId).toBe(validUserId)
      expect(parsed.totalAmountMinor).toBe(2499)
      expect(parsed.currencyCode).toBe('USD')
    }
  })

  it('ignores mismatched price_id vs claimed plan_code (prevents price spoofing)', () => {
    const body = JSON.stringify({
      event_id: 'evt_spoof',
      event_type: 'transaction.completed',
      occurred_at: '2026-12-29T01:00:00.000Z',
      data: {
        id: 'txn_spoof',
        status: 'completed',
        customer_id: 'ctm_01test',
        currency_code: 'USD',
        custom_data: {
          user_id: validUserId,
          plan_code: 'plus_pass_90d',
          consent_revision: 'paddle-v1',
        },
        items: [{ quantity: 1, price: { id: 'pri_test_30d' } }],
        details: { totals: { total: '999' } },
      },
    })

    const parsed = parsePaddleWebhookEvent(body, PRICE_BINDING)
    expect(parsed?.kind).toBe('ignored')
  })

  it('parses an approved refund adjustment.created payload', () => {
    const body = JSON.stringify({
      event_id: 'evt_ref_1',
      event_type: 'adjustment.created',
      occurred_at: '2026-12-30T02:00:00.000Z',
      data: {
        id: 'adj_01',
        action: 'refund',
        status: 'approved',
        transaction_id: 'txn_01test90d',
        customer_id: 'ctm_01test',
      },
    })

    const parsed = parsePaddleWebhookEvent(body, PRICE_BINDING)
    expect(parsed?.kind).toBe('pass-adjustment')
    if (parsed?.kind === 'pass-adjustment') {
      expect(parsed.action).toBe('refund')
      expect(parsed.transactionId).toBe('txn_01test90d')
    }
  })
})

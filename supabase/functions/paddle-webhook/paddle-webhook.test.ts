import { describe, expect, it, vi } from 'vitest'
import type { DbClient } from '../_shared/db.ts'
import type { HandlerRequest } from '../_shared/http.ts'
import { createSanitizedLogger } from '../_shared/log.ts'
import { testEnv } from '../_shared/testing.ts'
import { signPaddlePayload } from '../../../src/lib/payments/paddle/signature.ts'
import { handlePaddleWebhook } from './handler.ts'

const SECRET = 'pdl_ntfset_test_secret_abc'
const USER_ID = '11111111-2222-3333-4444-555555555555'
const NOW = new Date('2026-12-29T01:01:00.000Z')

function webhookEnv() {
  return {
    ...testEnv({ deploymentEnv: 'staging' }),
    paddleEnv: 'sandbox' as const,
    paddleWebhookSecret: SECRET,
    paddlePriceId30d: 'pri_test_30d',
    paddlePriceId90d: 'pri_test_90d',
  }
}

describe('handlePaddleWebhook', () => {
  it('rejects requests with invalid Paddle-Signature', async () => {
    const req: HandlerRequest = {
      method: 'POST',
      url: 'https://example.test/paddle-webhook',
      headers: { 'paddle-signature': 'ts=1798500000;h1=0000000000000000000000000000000000000000000000000000000000000000' },
      bodyText: '{}',
    }
    const res = await handlePaddleWebhook(req, {
      env: webhookEnv(),
      db: { from: vi.fn(), rpc: vi.fn(), auth: { getUser: vi.fn() } } as unknown as DbClient,
      log: createSanitizedLogger(),
      now: () => NOW,
    })
    expect(res.status).toBe(401)
  })

  it('grants a 30-day non-renewing Plus Pass on verified transaction.completed', async () => {
    const rawBody = JSON.stringify({
      event_id: 'evt_pass_30d_1',
      event_type: 'transaction.completed',
      occurred_at: '2026-12-29T01:00:00.000Z',
      data: {
        id: 'txn_pass_30d_1',
        status: 'completed',
        customer_id: 'ctm_1',
        currency_code: 'USD',
        custom_data: {
          user_id: USER_ID,
          plan_code: 'plus_pass_30d',
          consent_revision: 'paddle-v1',
        },
        items: [{ quantity: 1, price: { id: 'pri_test_30d' } }],
        details: { totals: { total: '999' } },
      },
    })
    const sig = await signPaddlePayload(rawBody, SECRET, Math.floor(NOW.getTime() / 1000))
    const rpc = vi.fn().mockImplementation(async (fn: string) => {
      if (fn === 'record_plus_paddle_receipt') return { data: 'recorded', error: null }
      if (fn === 'record_plus_membership_event') return { data: 'applied', error: null }
      if (fn === 'set_plus_paddle_receipt_result') return { data: null, error: null }
      if (fn === 'resolve_plus_membership_access') return { data: 'active', error: null }
      return { data: null, error: null }
    })
    const db = {
      from: vi.fn(),
      rpc,
      auth: { getUser: vi.fn() },
    } as unknown as DbClient

    const res = await handlePaddleWebhook(
      {
        method: 'POST',
        url: 'https://example.test/paddle-webhook',
        headers: { 'paddle-signature': sig },
        bodyText: rawBody,
      },
      { env: webhookEnv(), db, log: createSanitizedLogger(), now: () => NOW },
    )

    expect(res.status).toBe(200)
    expect(JSON.parse(res.body)).toEqual({ received: true, status: 'applied' })
    expect(rpc).toHaveBeenCalledWith('record_plus_membership_event', expect.objectContaining({
      p_source_system: 'paddle_billing:sandbox',
      p_user_id: USER_ID,
      p_plan_code: 'plus_pass_30d',
      p_event_type: 'membership_started',
      p_cancel_at_period_end: true,
      p_period_start: '2026-12-29T01:00:00.000Z',
      p_period_end: '2027-01-28T01:00:00.000Z',
    }))
  })
})

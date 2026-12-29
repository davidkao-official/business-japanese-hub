import { describe, expect, it, vi } from 'vitest'
import type { DbClient } from '../_shared/db.ts'
import type { HandlerRequest } from '../_shared/http.ts'
import { testEnv } from '../_shared/testing.ts'
import { handlePlusPaddleCheckout } from './handler.ts'

function paddleEnv(overrides: Partial<ReturnType<typeof testEnv>> = {}) {
  return {
    ...testEnv({ deploymentEnv: 'staging', plusConsentRevision: 'paddle-v1' }),
    paddleCheckoutAdmitted: true,
    paddleEnv: 'sandbox' as const,
    paddleApiKey: 'pdl_sdbx_apikey_test',
    paddleClientToken: 'test_client_token_123',
    paddlePriceId30d: 'pri_test_30d',
    paddlePriceId90d: 'pri_test_90d',
    ...overrides,
  }
}

function makeDb(userId: string | null = '11111111-2222-3333-4444-555555555555'): DbClient {
  return {
    from: vi.fn(),
    rpc: vi.fn(),
    auth: {
      getUser: vi.fn().mockResolvedValue({
        data: { user: userId ? { id: userId } : null },
        error: userId ? null : { message: 'invalid token' },
      }),
    },
  } as unknown as DbClient
}

function req(method: 'GET' | 'POST', body?: Record<string, unknown>, auth?: string): HandlerRequest {
  return {
    method,
    url: 'https://example.test/plus-paddle-checkout',
    headers: auth ? { authorization: auth } : {},
    bodyText: body ? JSON.stringify(body) : '',
  }
}

describe('handlePlusPaddleCheckout', () => {
  it('fails closed on GET when gate or env alignment is missing', async () => {
    const res = await handlePlusPaddleCheckout(req('GET'), {
      env: paddleEnv({ paddleCheckoutAdmitted: false }),
      db: makeDb(),
      membershipAccessFor: async () => 'none',
      createTransaction: vi.fn(),
    })
    expect(res.status).toBe(200)
    expect(JSON.parse(res.body)).toEqual({
      open: false,
      environment: null,
      clientToken: null,
      consentRevision: null,
      plans: [],
    })
  })

  it('returns 30-day and 90-day pass plans when admitted and aligned', async () => {
    const res = await handlePlusPaddleCheckout(req('GET'), {
      env: paddleEnv(),
      db: makeDb(),
      membershipAccessFor: async () => 'none',
      createTransaction: vi.fn(),
    })
    expect(res.status).toBe(200)
    const parsed = JSON.parse(res.body)
    expect(parsed.open).toBe(true)
    expect(parsed.environment).toBe('sandbox')
    expect(parsed.clientToken).toBe('test_client_token_123')
    expect(parsed.plans).toHaveLength(2)
  })

  it('rejects live/staging environment mismatch (fail closed)', async () => {
    const res = await handlePlusPaddleCheckout(req('GET'), {
      env: paddleEnv({ deploymentEnv: 'production', paddleEnv: 'sandbox' }),
      db: makeDb(),
      membershipAccessFor: async () => 'none',
      createTransaction: vi.fn(),
    })
    expect(JSON.parse(res.body).open).toBe(false)
  })

  it('creates a server-bound Paddle transaction for authenticated non-member', async () => {
    const createTransaction = vi.fn().mockResolvedValue({ ok: true, transactionId: 'txn_01abc' })
    const res = await handlePlusPaddleCheckout(
      req('POST', { planCode: 'plus_pass_90d', consentRevision: 'paddle-v1' }, 'Bearer jwt-123'),
      {
        env: paddleEnv(),
        db: makeDb(),
        membershipAccessFor: async () => 'none',
        createTransaction,
      },
    )
    expect(res.status).toBe(200)
    expect(JSON.parse(res.body)).toEqual({
      transactionId: 'txn_01abc',
      environment: 'sandbox',
      planCode: 'plus_pass_90d',
    })
    expect(createTransaction).toHaveBeenCalledWith(expect.objectContaining({
      priceId: 'pri_test_90d',
      planCode: 'plus_pass_90d',
      consentRevision: 'paddle-v1',
    }))
  })

  it('returns 409 when user already holds active Plus access', async () => {
    const res = await handlePlusPaddleCheckout(
      req('POST', { planCode: 'plus_pass_30d', consentRevision: 'paddle-v1' }, 'Bearer jwt-123'),
      {
        env: paddleEnv(),
        db: makeDb(),
        membershipAccessFor: async () => 'active',
        createTransaction: vi.fn(),
      },
    )
    expect(res.status).toBe(409)
  })
})

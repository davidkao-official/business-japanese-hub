/**
 * Browser-side client for Paddle Billing v2 one-time Plus Pass checkout.
 *
 * The server controls the open/closed gate, client token, consent revision,
 * and transaction creation. Paid access is granted ONLY by the verified
 * `paddle-webhook` Edge Function, never by browser checkout callbacks.
 */

import { functionsBaseUrl } from './access'
import {
  isPaddlePassPlanCode,
  type PaddlePassPlanCode,
  type PaddlePassPlanSpec,
} from '../payments/paddle/plans'
import { PADDLE_URLS, type PaddleEnv } from '../payments/paddle/urls'

export interface PaddleCheckoutConfig {
  readonly environment: PaddleEnv
  readonly clientToken: string
  readonly consentRevision: string
  readonly plans: readonly PaddlePassPlanSpec[]
}

export type PaddlePassCheckoutStart =
  | { kind: 'checkout'; transactionId: string }
  | { kind: 'already-member' }
  | { kind: 'closed' }
  | { kind: 'failed' }

function isPaddleEnv(value: unknown): value is PaddleEnv {
  return value === 'sandbox' || value === 'live'
}

function isPlanSpec(value: unknown): value is PaddlePassPlanSpec {
  if (typeof value !== 'object' || value === null) return false
  const plan = value as Record<string, unknown>
  return (
    isPaddlePassPlanCode(plan.planCode) &&
    (plan.durationDays === 30 || plan.durationDays === 90) &&
    typeof plan.displayPriceTwd === 'number' &&
    typeof plan.displayPriceUsd === 'string'
  )
}

/** Returns server-admitted Paddle config, or null whenever closed or unreachable. */
export async function fetchPaddleCheckoutConfig(
  fetchImpl: typeof fetch = fetch,
): Promise<PaddleCheckoutConfig | null> {
  const baseUrl = functionsBaseUrl()
  if (!baseUrl) return null
  try {
    const response = await fetchImpl(`${baseUrl}/plus-paddle-checkout`, {
      method: 'GET',
      cache: 'no-store',
    })
    if (!response.ok) return null
    const body = (await response.json()) as {
      open?: unknown
      environment?: unknown
      clientToken?: unknown
      consentRevision?: unknown
      plans?: unknown
    }
    if (
      body?.open !== true ||
      !isPaddleEnv(body.environment) ||
      typeof body.clientToken !== 'string' ||
      !body.clientToken.trim() ||
      typeof body.consentRevision !== 'string' ||
      !body.consentRevision.trim() ||
      !Array.isArray(body.plans)
    ) {
      return null
    }
    const plans = body.plans.filter(isPlanSpec)
    if (plans.length === 0) return null
    return {
      environment: body.environment,
      clientToken: body.clientToken,
      consentRevision: body.consentRevision,
      plans,
    }
  } catch {
    return null
  }
}

/** Creates one authenticated, server-bound Paddle transaction for a pass plan. */
export async function startPaddlePassCheckout(
  getAccessToken: () => Promise<string | null>,
  planCode: PaddlePassPlanCode,
  consentRevision: string,
  fetchImpl: typeof fetch = fetch,
): Promise<PaddlePassCheckoutStart> {
  const baseUrl = functionsBaseUrl()
  try {
    const token = await getAccessToken()
    if (!token || !baseUrl) return { kind: 'failed' }

    const response = await fetchImpl(`${baseUrl}/plus-paddle-checkout`, {
      method: 'POST',
      cache: 'no-store',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ planCode, consentRevision }),
    })

    if (response.status === 409) return { kind: 'already-member' }
    if (response.status === 503) {
      const body = (await response.json().catch(() => null)) as { error?: unknown } | null
      return body?.error === 'paddle checkout closed' ? { kind: 'closed' } : { kind: 'failed' }
    }
    if (!response.ok) return { kind: 'failed' }

    const body = (await response.json()) as { transactionId?: unknown }
    if (typeof body?.transactionId !== 'string' || !body.transactionId.trim()) {
      return { kind: 'failed' }
    }
    return { kind: 'checkout', transactionId: body.transactionId.trim() }
  } catch {
    return { kind: 'failed' }
  }
}

interface PaddleJsGlobal {
  Environment?: { set: (env: 'sandbox' | 'production') => void }
  Initialize: (options: {
    token: string
    eventCallback?: (event: { name?: string }) => void
  }) => void
  Checkout: {
    open: (options: { transactionId: string }) => void
  }
}

declare global {
  interface Window {
    Paddle?: PaddleJsGlobal
  }
}

let paddleScriptPromise: Promise<PaddleJsGlobal | null> | null = null

function loadPaddleScript(environment: PaddleEnv): Promise<PaddleJsGlobal | null> {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return Promise.resolve(null)
  }
  if (window.Paddle) return Promise.resolve(window.Paddle)
  if (paddleScriptPromise) return paddleScriptPromise

  paddleScriptPromise = new Promise((resolve) => {
    const existing = document.querySelector<HTMLScriptElement>('script[data-paddle-js="v2"]')
    if (existing) {
      existing.addEventListener('load', () => resolve(window.Paddle ?? null), { once: true })
      existing.addEventListener('error', () => { paddleScriptPromise = null; resolve(null) }, { once: true })
      return
    }
    const script = document.createElement('script')
    script.src = PADDLE_URLS[environment].script
    script.async = true
    script.dataset.paddleJs = 'v2'
    script.onload = () => resolve(window.Paddle ?? null)
    script.onerror = () => {
      paddleScriptPromise = null
      resolve(null)
    }
    document.head.appendChild(script)
  })
  return paddleScriptPromise
}

/** Opens the Paddle v2 overlay checkout for a server-created transaction. */
export async function openPaddleOverlayCheckout(params: {
  environment: PaddleEnv
  clientToken: string
  transactionId: string
  onCompleted: () => void
  onClosed?: () => void
}): Promise<boolean> {
  const paddle = await loadPaddleScript(params.environment)
  if (!paddle) return false
  if (params.environment === 'sandbox') {
    paddle.Environment?.set('sandbox')
  }
  paddle.Initialize({
    token: params.clientToken,
    eventCallback: (event) => {
      if (event?.name === 'checkout.completed') params.onCompleted()
      else if (event?.name === 'checkout.closed') params.onClosed?.()
    },
  })
  paddle.Checkout.open({ transactionId: params.transactionId })
  return true
}

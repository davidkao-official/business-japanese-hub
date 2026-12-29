/**
 * Server-authoritative Paddle one-time Plus Pass catalog.
 *
 * Passes grant a fixed non-renewing access window (30 days or 90 days) and
 * map onto the existing provider-neutral `plus_membership_event` lifecycle
 * with `cancel_at_period_end = true`.
 */

export type PaddlePassPlanCode = 'plus_pass_30d' | 'plus_pass_90d'

export interface PaddlePassPlanSpec {
  readonly planCode: PaddlePassPlanCode
  readonly durationDays: 30 | 90
  readonly displayPriceTwd: number
  readonly displayPriceUsd: string
}

export const PADDLE_PASS_PLANS: Readonly<Record<PaddlePassPlanCode, PaddlePassPlanSpec>> = {
  plus_pass_30d: {
    planCode: 'plus_pass_30d',
    durationDays: 30,
    displayPriceTwd: 299,
    displayPriceUsd: '9.99',
  },
  plus_pass_90d: {
    planCode: 'plus_pass_90d',
    durationDays: 90,
    displayPriceTwd: 799,
    displayPriceUsd: '24.99',
  },
}

export const PADDLE_PASS_PLAN_LIST: readonly PaddlePassPlanSpec[] = [
  PADDLE_PASS_PLANS.plus_pass_30d,
  PADDLE_PASS_PLANS.plus_pass_90d,
]

export function isPaddlePassPlanCode(value: unknown): value is PaddlePassPlanCode {
  return value === 'plus_pass_30d' || value === 'plus_pass_90d'
}

const MS_PER_DAY = 24 * 60 * 60 * 1000

/** Deterministic UTC access window for a one-time Plus Pass purchase. */
export function passPeriodFor(
  occurredAt: Date,
  planCode: PaddlePassPlanCode,
): { start: Date; end: Date } {
  const days = PADDLE_PASS_PLANS[planCode].durationDays
  const start = new Date(occurredAt.getTime())
  const end = new Date(occurredAt.getTime() + days * MS_PER_DAY)
  return { start, end }
}

import { useEffect, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { useAuth } from '@business-japanese-hub/platform-auth'
import { AuthPanel } from '../components/AuthPanel'
import { PlusAccessBoundary } from '../components/PlusAccessBoundary'
import { PlusLaunchNotice } from '../components/PlusLaunchNotice'
import { PlusPrice } from '../components/PlusPrice'
import { useLocale, useStrings } from '../i18n/strings'
import { trackFunnelStep, useFunnelStep } from '../lib/analytics/funnel'
import { cancelPlusMembership, type PlusCancelResult } from '../lib/membership/cancel'
import { startPlusCheckout, submitHostedCheckout } from '../lib/membership/checkout'
import { useMembershipAccess } from '../lib/membership/MembershipAccessContext'
import {
  openPaddleOverlayCheckout,
  startPaddlePassCheckout,
  type PaddleCheckoutConfig,
} from '../lib/membership/paddleCheckout'
import { usePaddleCheckoutConfig } from '../lib/membership/usePaddleCheckoutConfig'
import { usePlusCheckoutRevision } from '../lib/membership/usePlusCheckoutRevision'
import type { PaddlePassPlanCode } from '../lib/payments/paddle/plans'
import { useDocumentTitle } from '../lib/useDocumentTitle'
import { PRODUCT_MODES } from './productModes'

export function PlusPage() {
  const locale = useLocale()
  const strings = useStrings()
  const plus = strings.plus
  const { user } = useAuth()
  const { state: membership } = useMembershipAccess()
  const consentRevision = usePlusCheckoutRevision()
  const paddleConfig = usePaddleCheckoutConfig()
  const checkoutOpen = consentRevision !== null || paddleConfig !== null
  const { opening, marked, ending } = plus.headline
  useDocumentTitle(`${strings.app.name} Plus`)
  useFunnelStep('plus_viewed')

  return (
    <section className="page plus-page" aria-labelledby="plus-title">
      <div className="plus-hero">
        <div className="plus-hero__copy">
          <p className="plus-page__eyebrow">Business Japanese Hub Plus・{plus.eyebrow}</p>
          <h1 className="page__title" id="plus-title" aria-label={[...opening, ...marked, ...ending].join('')}>
            {opening.map((phrase) => <span className="phrase" key={phrase}>{phrase}</span>)}
            {marked.map((phrase, index) => (
              <span className="phrase" key={phrase}>
                <mark className="marker">{phrase}</mark>
                {index === marked.length - 1 ? ending[0] : null}
              </span>
            ))}
            {ending.slice(1).map((phrase) => <span className="phrase" key={phrase}>{phrase}</span>)}
          </h1>
          <p className="page__lead">{plus.lead}</p>
          {/* An open checkout owns the page's one primary action. */}
          <Link className={checkoutOpen ? 'btn page__action' : 'btn btn--primary page__action'} to="/practice/web-test/spi">
            {plus.startFree}
          </Link>
        </div>
        <PlusPrice checkoutOpen={checkoutOpen} />
      </div>

      <section className="plus-availability" aria-labelledby="plus-availability-title">
        <h2 id="plus-availability-title">{checkoutOpen ? plus.priceStatus.open : plus.availabilityTitle}</h2>
        {checkoutOpen ? null : <p>{plus.availabilityBody}</p>}
        {paddleConfig
          ? <PlusPaddlePassPanel config={paddleConfig} />
          : <PlusCheckoutPanel consentRevision={consentRevision} />}
        {checkoutOpen || membership.kind === 'active-member' || membership.kind === 'checking' ? null : <PlusLaunchNotice key={`notice-${user?.id ?? 'signed-out'}`} />}
        {/* Keyed by account so one user's cancel result never shows to the next. */}
        <PlusCancelPanel key={user?.id ?? 'signed-out'} />
      </section>

      <section className="plus-questions" aria-labelledby="plus-questions-title">
        <h2 id="plus-questions-title">{plus.learningSystemTitle}</h2>
        <p>{plus.learningSystemBody}</p>
        <ul>
          {plus.questions.map((item) => (
            <li key={item.question}>
              <p className="plus-questions__question">{item.question}</p>
              <h3>{item.title}</h3>
              <p>{item.body}</p>
            </li>
          ))}
        </ul>
      </section>

      <section className="plus-value" aria-labelledby="plus-value-title">
        <h2 id="plus-value-title">{plus.valueTitle}</h2>
        <div className="plus-value__grid">
          <article>
            <p className="plus-value__label" lang={locale}>
              {plus.freeTitle}
            </p>
            <p>{plus.freeBody}</p>
          </article>
          <article>
            <p className="plus-value__label" lang={locale}>
              {plus.plusTitle}
            </p>
            <p>{plus.plusBody}</p>
          </article>
        </div>
      </section>

      <PlusAccessBoundary access="public">
        <nav className="plus-free-links" aria-label={strings.learningModes.navigationLabel}>
          {PRODUCT_MODES.map((mode) => (
            <Link key={mode.id} to={mode.href}>
              <span lang={strings.learningModes.modes[mode.id].title === mode.label ? 'en' : locale}>{strings.learningModes.modes[mode.id].title}</span>
              <span>{strings.learningModes.modes[mode.id].summary}</span>
            </Link>
          ))}
        </nav>
      </PlusAccessBoundary>

      <section className="plus-audience" aria-labelledby="plus-audience-title">
        <div>
          <h2 id="plus-audience-title">{plus.audienceTitle}</h2>
          <p>{plus.audienceBody}</p>
        </div>
        <div className="plus-journey">
          <h3>{plus.journeyTitle}</h3>
          <ol>
            {plus.journeySteps.map((step) => (
              <li key={step}>{step}</li>
            ))}
          </ol>
        </div>
      </section>

      <section className="plus-membership" aria-labelledby="plus-membership-title">
        <div className="plus-membership__intro">
          <h2 id="plus-membership-title">{plus.accessTitle}</h2>
          <p>{plus.accessBody}</p>
        </div>
        <PlusAccessBoundary
          preview={<PlusSurfaceList title={plus.previewTitle} body={plus.previewBody} />}
        >
          <PlusSurfaceList title={plus.plusTitle} body={plus.plusBody} />
        </PlusAccessBoundary>
      </section>
    </section>
  )
}

/**
 * Plus checkout call to action. It stays absent unless the server reports the
 * checkout gate open, so production is unchanged while the gate is shut.
 */
const PAYMENT_RECHECK_LIMIT = 12
const PAYMENT_RECHECK_MS = 5000

function PlusCheckoutPanel({ consentRevision }: { consentRevision: string | null }) {
  const checkout = useStrings().plus.checkout
  const { state, retry } = useMembershipAccess()
  const { getAccessToken } = useAuth()
  const location = useLocation()
  const returned = new URLSearchParams(location.search).get('checkout') === 'returned'
  const [agreed, setAgreed] = useState(false)
  const [busy, setBusy] = useState(false)
  const [closed, setClosed] = useState(false)
  const [failed, setFailed] = useState(false)
  const [subscriptionOpen, setSubscriptionOpen] = useState(false)

  // After ECPay, re-check access a bounded number of times. The next check is
  // scheduled only once the previous lookup has answered, so a slow lookup is
  // never cancelled by the following retry.
  const [recheckCount, setRecheckCount] = useState(0)
  const awaitingPaymentResult = returned && state.kind !== 'active-member' &&
    state.kind !== 'signed-out' && recheckCount < PAYMENT_RECHECK_LIMIT
  useEffect(() => {
    if (!awaitingPaymentResult || state.kind === 'checking') return
    const timer = setTimeout(() => {
      setRecheckCount((count) => count + 1)
      retry()
    }, PAYMENT_RECHECK_MS)
    return () => clearTimeout(timer)
  }, [awaitingPaymentResult, state.kind, retry])

  if (!consentRevision) return null

  if (state.kind === 'signed-out') {
    return (
      <div className="plus-checkout">
        <p>{checkout.signInPrompt}</p>
        <AuthPanel />
      </div>
    )
  }

  if (awaitingPaymentResult) {
    return (
      <div className="plus-checkout">
        <h3>{checkout.returnedTitle}</h3>
        <p>{checkout.returnedBody}</p>
      </div>
    )
  }

  if (state.kind === 'active-member') {
    return <p className="plus-checkout">{checkout.alreadyMember}</p>
  }

  if (state.kind !== 'non-member') return null

  const start = async () => {
    if (busy) return
    setBusy(true)
    setClosed(false)
    setFailed(false)
    setSubscriptionOpen(false)
    const result = await startPlusCheckout(getAccessToken, consentRevision)
    if (result.kind === 'redirect') {
      trackFunnelStep('plus_checkout_started')
      submitHostedCheckout(result.action, result.fields)
    } else if (result.kind === 'already-member') {
      retry()
    } else if (result.kind === 'subscription-open') {
      setSubscriptionOpen(true)
    } else if (result.kind === 'closed') {
      setClosed(true)
    } else {
      setFailed(true)
    }
    setBusy(false)
  }

  return (
    <div className="plus-checkout">
      <h3>{checkout.openTitle}</h3>
      <p>{checkout.openBody}</p>
      <label className="plus-checkout__consent check-row">
        <input
          type="checkbox"
          checked={agreed}
          onChange={(event) => setAgreed(event.target.checked)}
        />
        <span>{checkout.consent}</span>
      </label>
      {subscriptionOpen ? <p role="alert">{checkout.subscriptionOpen}</p> : null}
      {closed ? <p>{checkout.closed}</p> : null}
      {failed ? <p role="alert">{checkout.failed}</p> : null}
      <button
        type="button"
        className="btn btn--primary"
        disabled={!agreed || busy}
        onClick={() => void start()}
      >
        {busy ? checkout.starting : checkout.cta}
      </button>
    </div>
  )
}

/**
 * Paddle one-time Pass checkout (30-day / 90-day, non-renewing). Paid access is
 * granted only after the verified `paddle-webhook` records the membership event.
 */
function PlusPaddlePassPanel({ config }: { config: PaddleCheckoutConfig }) {
  const strings = useStrings().plus
  const checkout = strings.checkout
  const pass = strings.paddlePass
  const { state, retry } = useMembershipAccess()
  const { getAccessToken } = useAuth()
  const [selectedPlan, setSelectedPlan] = useState<PaddlePassPlanCode>(
    config.plans[0]?.planCode ?? 'plus_pass_30d',
  )
  const [agreed, setAgreed] = useState(false)
  const [busy, setBusy] = useState(false)
  const [closed, setClosed] = useState(false)
  const [failed, setFailed] = useState(false)
  const [completed, setCompleted] = useState(false)
  const [recheckCount, setRecheckCount] = useState(0)

  const awaitingPaymentResult = completed && state.kind !== 'active-member' &&
    state.kind !== 'signed-out' && recheckCount < PAYMENT_RECHECK_LIMIT
  useEffect(() => {
    if (!awaitingPaymentResult || state.kind === 'checking') return
    const timer = setTimeout(() => {
      setRecheckCount((count) => count + 1)
      retry()
    }, PAYMENT_RECHECK_MS)
    return () => clearTimeout(timer)
  }, [awaitingPaymentResult, state.kind, retry])

  if (state.kind === 'signed-out') {
    return (
      <div className="plus-checkout">
        <p>{checkout.signInPrompt}</p>
        <AuthPanel />
      </div>
    )
  }

  if (awaitingPaymentResult) {
    return (
      <div className="plus-checkout">
        <h3>{checkout.returnedTitle}</h3>
        <p>{checkout.returnedBody}</p>
      </div>
    )
  }

  if (state.kind === 'active-member') {
    return <p className="plus-checkout">{checkout.alreadyMember}</p>
  }

  if (state.kind !== 'non-member') return null

  const start = async () => {
    if (busy) return
    setBusy(true)
    setClosed(false)
    setFailed(false)
    const result = await startPaddlePassCheckout(getAccessToken, selectedPlan, config.consentRevision)
    if (result.kind === 'checkout') {
      trackFunnelStep('plus_checkout_started')
      const opened = await openPaddleOverlayCheckout({
        environment: config.environment,
        clientToken: config.clientToken,
        transactionId: result.transactionId,
        onCompleted: () => {
          setCompleted(true)
          setRecheckCount(0)
          retry()
        },
      })
      if (!opened) setFailed(true)
    } else if (result.kind === 'already-member') {
      retry()
    } else if (result.kind === 'closed') {
      setClosed(true)
    } else {
      setFailed(true)
    }
    setBusy(false)
  }

  return (
    <div className="plus-checkout">
      <h3>{pass.openTitle}</h3>
      <p>{pass.openBody}</p>
      <fieldset className="plus-pass-options">
        <legend>{pass.planGroupLabel}</legend>
        {config.plans.map((plan) => {
          const isSelected = selectedPlan === plan.planCode
          const title = plan.planCode === 'plus_pass_90d' ? pass.plan90dTitle : pass.plan30dTitle
          const detail = plan.planCode === 'plus_pass_90d' ? pass.plan90dDetail : pass.plan30dDetail
          return (
            <label
              key={plan.planCode}
              className={isSelected ? 'plus-pass-option plus-pass-option--selected' : 'plus-pass-option'}
            >
              <input
                type="radio"
                name="plus-paddle-pass"
                value={plan.planCode}
                checked={isSelected}
                onChange={() => setSelectedPlan(plan.planCode)}
              />
              <span className="plus-pass-option__title">{title}</span>
              <span className="plus-pass-option__detail">{detail}</span>
            </label>
          )
        })}
      </fieldset>
      <label className="plus-checkout__consent check-row">
        <input
          type="checkbox"
          checked={agreed}
          onChange={(event) => setAgreed(event.target.checked)}
        />
        <span>{pass.consent}</span>
      </label>
      {closed ? <p>{checkout.closed}</p> : null}
      {failed ? <p role="alert">{checkout.failed}</p> : null}
      <button
        type="button"
        className="btn btn--primary"
        disabled={!agreed || busy}
        onClick={() => void start()}
      >
        {busy ? pass.starting : pass.cta}
      </button>
    </div>
  )
}

/**
 * Cancellation is separate from the checkout gate: an active member needs it
 * even while subscriptions are closed. Access stays until the paid period ends,
 * so a successful cancellation does not re-check membership.
 */
function PlusCancelPanel() {
  const cancel = useStrings().plus.cancel
  const locale = useLocale()
  const { state, subscription, retry } = useMembershipAccess()
  const { getAccessToken } = useAuth()
  const [confirming, setConfirming] = useState(false)
  const [busy, setBusy] = useState(false)
  const [result, setResult] = useState<PlusCancelResult | null>(null)
  // Read the clock once for this render tree instead of calling Date.now()
  // during render.
  const [now] = useState(() => Date.now())

  const isMember = state.kind === 'active-member'
  // Unknown or unavailable access keeps the previous behaviour: only an active
  // member sees the panel, unless a local cancel result already exists.
  if (!result && !isMember && state.kind !== 'non-member') return null

  const confirm = async () => {
    if (busy) return
    setBusy(true)
    setResult(await cancelPlusMembership(getAccessToken))
    setConfirming(false)
    setBusy(false)
  }

  // A date that has already passed means no paid time remains, so the panel
  // must not promise future access.
  const untilText = (value: string | null): string | null => {
    if (!value) return null
    const date = new Date(value)
    if (Number.isNaN(date.getTime()) || date.getTime() <= now) return null
    return cancel.doneUntil.replace(
      '{date}',
      new Intl.DateTimeFormat(locale, {
        dateStyle: 'long',
        timeZone: 'Asia/Taipei',
      }).format(date),
    )
  }

  if (result) {
    const doneText = result.kind === 'canceled' ? untilText(result.accessUntil) ?? cancel.done : null
    return (
      <div className="plus-checkout plus-cancel">
        <h3>{cancel.title}</h3>
        <p>{cancel.body}</p>
        {doneText ? (
          <p>{doneText}</p>
        ) : result.kind === 'no-subscription' ? (
          <p>{cancel.noSubscription}</p>
        ) : confirming ? (
          <>
            <p>{cancel.confirm}</p>
            <button
              type="button"
              className="btn btn--secondary"
              disabled={busy}
              onClick={() => void confirm()}
            >
              {busy ? cancel.busy : cancel.confirmCta}
            </button>
            <button
              type="button"
              className="btn btn--secondary"
              disabled={busy}
              onClick={() => setConfirming(false)}
            >
              {cancel.back}
            </button>
          </>
        ) : (
          <>
            {result.kind === 'failed' && <p role="alert">{cancel.failed}</p>}
            <button type="button" className="btn btn--secondary" onClick={() => setConfirming(true)}>
              {cancel.cta}
            </button>
          </>
        )}
      </div>
    )
  }

  // The server confirmed there is no subscription.
  if (subscription === null) return null

  // Only an active member can be promised the remaining period: a later
  // revocation or refund can end a non-member's access early.
  if (subscription && subscription !== 'unavailable' && subscription.status === 'canceled') {
    const doneText = isMember ? untilText(subscription.accessUntil) : null
    if (!doneText) return null
    return (
      <div className="plus-checkout plus-cancel">
        <h3>{cancel.title}</h3>
        <p>{cancel.body}</p>
        <p>{doneText}</p>
      </div>
    )
  }

  // Without the field (an older deployment) only an active member sees the
  // panel, exactly as before.
  if (subscription === undefined && !isMember) return null

  return (
    <div className="plus-checkout plus-cancel">
      <h3>{cancel.title}</h3>
      <p>{cancel.body}</p>
      {subscription === 'unavailable' && (
        <div className="plus-cancel__notice" role="status">
          <span aria-hidden="true">?</span>
          <p>{cancel.statusUnavailable}</p>
          <button type="button" className="btn btn--secondary" onClick={retry}>
            {cancel.retry}
          </button>
        </div>
      )}
      {confirming ? (
        <>
          <p>{cancel.confirm}</p>
          <button
            type="button"
            className="btn btn--secondary"
            disabled={busy}
            onClick={() => void confirm()}
          >
            {busy ? cancel.busy : cancel.confirmCta}
          </button>
          <button
            type="button"
            className="btn btn--secondary"
            disabled={busy}
            onClick={() => setConfirming(false)}
          >
            {cancel.back}
          </button>
        </>
      ) : (
        <>
          {!isMember && subscription !== 'unavailable' && <p>{cancel.lapsedNote}</p>}
          <button type="button" className="btn btn--secondary" onClick={() => setConfirming(true)}>
            {cancel.cta}
          </button>
        </>
      )}
    </div>
  )
}

function PlusSurfaceList({ title, body }: { title: string; body: string }) {
  const locale = useLocale()
  const plus = useStrings().plus

  return (
    <div className="plus-surfaces">
      <h3>{title}</h3>
      <p>{body}</p>
      <ul>
        {plus.surfaces.map((surface) => (
          <li key={surface.title}>
            <strong lang={locale}>{surface.title}</strong>
            <span>{surface.body}</span>
          </li>
        ))}
      </ul>
    </div>
  )
}

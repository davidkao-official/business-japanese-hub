import { useEffect, useRef, useState } from 'react'
import { useAuth } from '@business-japanese-hub/platform-auth'
import { useStrings } from '../i18n/strings'
import { trackFunnelStep } from '../lib/analytics/funnel'
import { fetchLaunchNotice, setLaunchNotice, type LaunchNoticeState } from '../lib/membership/launchNotice'
import { AuthPanel } from './AuthPanel'

/**
 * Lets an account ask for one email when Plus applications open. Mount it keyed
 * by account. It stays hidden until the server confirms the feature is available.
 */
export function PlusLaunchNotice() {
  const notice = useStrings().plus.launchNotice
  const { user, loading, getAccessToken } = useAuth()
  const signedIn = user !== null
  const [state, setState] = useState<LaunchNoticeState>('unavailable')
  const [signingIn, setSigningIn] = useState(false)
  const [busy, setBusy] = useState(false)
  const [failed, setFailed] = useState(false)
  const signInRef = useRef<HTMLDivElement>(null)

  // The button that opened the form is gone, so the first field takes the focus.
  useEffect(() => {
    if (signingIn) signInRef.current?.querySelector('input')?.focus()
  }, [signingIn])

  useEffect(() => {
    if (loading) return
    let cancelled = false
    void fetchLaunchNotice(signedIn ? getAccessToken : undefined).then((next) => {
      if (!cancelled) setState(next)
    })
    return () => {
      cancelled = true
    }
  }, [loading, signedIn, getAccessToken])

  if (state === 'unavailable') return null

  const registered = state === 'registered'
  const change = async () => {
    if (busy) return
    setBusy(true)
    setFailed(false)
    const next = await setLaunchNotice(!registered, getAccessToken)
    if (next === 'unavailable') setFailed(true)
    else setState(next)
    if (next === 'registered') trackFunnelStep('plus_launch_notice_registered')
    setBusy(false)
  }

  return (
    <div className="plus-checkout">
      <h3>{notice.title}</h3>
      <p>{notice.body}</p>
      {registered ? <p className="notice notice--success" role="status">{notice.registered}</p> : null}
      {failed ? <p className="notice notice--error" role="alert">{notice.failed}</p> : null}
      {signedIn ? (
        <button type="button" className="btn btn--secondary" disabled={busy} onClick={() => void change()}>
          {busy ? notice.busy : registered ? notice.withdraw : notice.register}
        </button>
      ) : signingIn ? (
        <div ref={signInRef}><AuthPanel onCancel={() => setSigningIn(false)} /></div>
      ) : (
        <button type="button" className="btn btn--secondary" onClick={() => setSigningIn(true)}>
          {notice.signIn}
        </button>
      )}
    </div>
  )
}

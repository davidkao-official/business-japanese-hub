import { useEffect, useId, useRef, useState } from 'react'
import { useAuth } from '@business-japanese-hub/platform-auth'
import { useStrings } from '../i18n/strings'
import { AuthPanel } from './AuthPanel'

export interface AccountControlProps {
  /** Optional UI-only controlled state for shells that own the account panel. */
  open?: boolean
  onOpenChange?: (open: boolean) => void
  /** Header entry: one ログイン／アカウント button whose panel holds the rest (§5.3). */
  compact?: boolean
}

export function AccountControl({ open: controlledOpen, onOpenChange, compact = false }: AccountControlProps = {}) {
  const strings = useStrings()
  const { user, loading, signOut } = useAuth()
  const [uncontrolledOpen, setUncontrolledOpen] = useState(false)
  const [signingOut, setSigningOut] = useState(false)
  const [signOutFailed, setSignOutFailed] = useState(false)
  const panelId = useId()
  const panelRef = useRef<HTMLDivElement>(null)
  const triggerRef = useRef<HTMLButtonElement>(null)
  const open = controlledOpen ?? uncontrolledOpen

  // An in-flow panel (mobile menu, Book access notice) can open below the fold; bring the form into view.
  // The header's absolutely positioned popover is left alone so the page doesn't jump.
  useEffect(() => {
    const panel = panelRef.current
    if (!open || !panel || window.getComputedStyle(panel).position !== 'static') return
    const reduceMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    panel.scrollIntoView?.({ block: 'nearest', behavior: reduceMotion ? 'auto' : 'smooth' })
  }, [open])
  useEffect(() => {
    if (!compact || !open) return
    const handleKeyDown = (event: KeyboardEvent) => {
      // Escape also cancels a Japanese IME conversion; leave that to the field.
      if (event.key !== 'Escape' || event.isComposing) return
      onOpenChange?.(false)
      setUncontrolledOpen(false)
      triggerRef.current?.focus()
    }
    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [compact, open, onOpenChange])

  const setOpen = (nextOpen: boolean) => {
    onOpenChange?.(nextOpen)
    if (controlledOpen === undefined) setUncontrolledOpen(nextOpen)
  }

  const closeToTrigger = () => {
    setOpen(false)
    triggerRef.current?.focus()
  }

  const handleSignOut = async () => {
    setSigningOut(true)
    setSignOutFailed(false)
    try {
      await signOut()
      if (compact) closeToTrigger()
    } catch {
      setSignOutFailed(true)
    } finally {
      setSigningOut(false)
    }
  }

  if (compact) {
    return (
      <div className="account-control account-control--compact">
        <button
          ref={triggerRef}
          className="btn btn--ghost"
          type="button"
          aria-expanded={open}
          aria-controls={open ? panelId : undefined}
          onClick={() => setOpen(!open)}
          disabled={loading}
        >
          {user ? strings.auth.account : strings.auth.signIn}
        </button>
        {open && (
          <div className="account-control__panel" id={panelId} ref={panelRef}>
            {user ? (
              <section className="auth-panel" aria-label={strings.auth.account}>
                {user.email && <span className="account-control__identity">{user.email}</span>}
                <button className="btn btn--ghost" type="button" onClick={() => void handleSignOut()} disabled={signingOut}>
                  {strings.auth.signOut}
                </button>
                {signOutFailed && <p className="auth-panel__error" role="alert">{strings.auth.failure}</p>}
              </section>
            ) : (
              <AuthPanel onAuthenticated={closeToTrigger} onCancel={closeToTrigger} />
            )}
          </div>
        )}
      </div>
    )
  }

  if (user) {
    return (
      <div className="account-control account-control--signed-in">
        <span className="account-control__identity">{user.email ?? strings.auth.account}</span>
        <button className="btn btn--ghost" type="button" onClick={() => void handleSignOut()} disabled={signingOut}>
          {strings.auth.signOut}
        </button>
        {signOutFailed && <p className="auth-panel__error" role="alert">{strings.auth.failure}</p>}
      </div>
    )
  }

  return (
    <div className="account-control">
      <button
        className="btn btn--ghost"
        type="button"
        aria-expanded={open}
        aria-controls={open ? panelId : undefined}
        onClick={() => setOpen(!open)}
        disabled={loading}
      >
        {strings.auth.signIn}
      </button>
      {open && (
        <div className="account-control__panel" id={panelId} ref={panelRef}>
          <AuthPanel onAuthenticated={() => setOpen(false)} onCancel={() => setOpen(false)} />
        </div>
      )}
    </div>
  )
}

import { useEffect, useId, useRef } from 'react'
import { Link, NavLink, useLocation } from 'react-router-dom'
import { useLocale, useStrings } from '../i18n/strings'
import { legalContentLocaleFor, listLegalDocuments } from '../legal-content'
import { productModeForPath } from '../app/productModes'
import { AppearanceControl } from './AppearanceControl'
import { LanguageControl } from './LanguageControl'

const FOCUSABLE_SELECTOR =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'

/**
 * その他: a bottom sheet below 64rem and a side drawer up to 80rem
 * (docs/design-system.md §5.3, §6 Dialog). Header owns the open state and
 * where focus lands on close; links close it through the route change.
 */
export function ShellMenu({ id, onClose }: { id: string; onClose: () => void }) {
  const strings = useStrings()
  const legalLocale = legalContentLocaleFor(useLocale())
  const currentMode = productModeForPath(useLocation().pathname)
  const titleId = useId()
  const appearanceTitleId = useId()
  const legalTitleId = useId()
  const panelRef = useRef<HTMLDivElement>(null)
  const closeRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    closeRef.current?.focus()

    const backgroundElements = Array.from(
      document.querySelectorAll<HTMLElement>('.skip-link, .app-main, .site-footer'),
    )
    const previousBackgroundState = backgroundElements.map((element) => ({
      element,
      inert: Boolean(element.inert),
      ariaHidden: element.getAttribute('aria-hidden'),
    }))
    for (const element of backgroundElements) {
      element.inert = true
      element.setAttribute('aria-hidden', 'true')
    }
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'

    return () => {
      for (const { element, inert, ariaHidden } of previousBackgroundState) {
        element.inert = inert
        if (ariaHidden === null) element.removeAttribute('aria-hidden')
        else element.setAttribute('aria-hidden', ariaHidden)
      }
      document.body.style.overflow = previousOverflow
    }
  }, [])

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        event.preventDefault()
        onClose()
        return
      }
      const panel = panelRef.current
      if (event.key !== 'Tab' || !panel) return

      // A radio group is one Tab stop: its checked option.
      const focusable = Array.from(panel.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)).filter(
        (element) =>
          !element.matches('input[type="radio"]') || (element as HTMLInputElement).checked,
      )
      const first = focusable[0]
      const last = focusable[focusable.length - 1]
      const activeElement = document.activeElement
      if (!panel.contains(activeElement) || (!event.shiftKey && activeElement === last)) {
        event.preventDefault()
        first?.focus()
      } else if (event.shiftKey && activeElement === first) {
        event.preventDefault()
        last?.focus()
      }
    }

    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [onClose])

  return (
    <div className="shell-menu">
      <div className="shell-menu__scrim" aria-hidden="true" onClick={onClose} />
      <div
        ref={panelRef}
        className="shell-menu__panel"
        id={id}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
      >
        <div className="shell-menu__top">
          <h2 className="shell-menu__title" id={titleId}>{strings.nav.more}</h2>
          <button
            ref={closeRef}
            className="shell-menu__close"
            type="button"
            aria-label={strings.nav.closeMenu}
            onClick={onClose}
          >
            <span aria-hidden="true">×</span>
          </button>
        </div>
        <div className="shell-menu__body">
          <ul className="shell-menu__rows">
            <li>
              <Link to="/experience" aria-current={currentMode === 'experience' ? 'page' : undefined}>
                <span>{strings.learningModes.modes.experience.title}</span>
                <span className="shell-menu__hint">{strings.nav.experienceSiteHint}</span>
              </Link>
            </li>
            <li>
              <NavLink to="/plus" end aria-label={strings.nav.plusName}>{strings.nav.plus}</NavLink>
            </li>
            <li>
              <NavLink to="/about" end>{strings.nav.about}</NavLink>
            </li>
          </ul>
          <LanguageControl variant="mobile" />
          <section aria-labelledby={appearanceTitleId}>
            <h3 className="shell-menu__label" id={appearanceTitleId}>{strings.appearance.label}</h3>
            <AppearanceControl />
          </section>
          <section aria-labelledby={legalTitleId}>
            <h3 className="shell-menu__label" id={legalTitleId}>{strings.legal.title}</h3>
            <ul className="shell-menu__rows">
              {listLegalDocuments().map((doc) => (
                <li key={doc.id}>
                  <NavLink lang={legalLocale} to={`/legal/${doc.slug}`} end>
                    {doc.titles[legalLocale]}
                  </NavLink>
                </li>
              ))}
            </ul>
          </section>
        </div>
      </div>
    </div>
  )
}

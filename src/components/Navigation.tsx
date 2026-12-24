import type { ReactNode, Ref } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { useStrings } from '../i18n/strings'
import { PRODUCT_MODES, productModeForPath, type ProductModeId } from '../app/productModes'

/**
 * Primary site navigation: the five learning modes (≥64rem). The mode that
 * owns the current route stays current on its nested routes.
 */
export function Navigation() {
  const strings = useStrings()
  const currentMode = productModeForPath(useLocation().pathname)

  return (
    <nav aria-label={strings.nav.main} className="site-nav">
      <ul className="site-nav__list">
        {PRODUCT_MODES.map((mode) => (
          <li key={mode.id}>
            <Link
              to={mode.href}
              className="site-nav__link"
              aria-current={mode.id === currentMode ? 'page' : undefined}
            >
              {strings.learningModes.modes[mode.id].title}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  )
}

const TAB_ICONS: Record<Exclude<ProductModeId, 'experience'>, ReactNode> = {
  learn: (
    <>
      <path d="M4 5.5h7a2 2 0 0 1 2 2V19a1.5 1.5 0 0 0-1.5-1.5H4z" />
      <path d="M20 5.5h-5a2 2 0 0 0-2 2V19a1.5 1.5 0 0 1 1.5-1.5H20z" />
    </>
  ),
  read: (
    <>
      <path d="M6 3.5h8l4 4V20.5H6z" />
      <path d="M9 11h6M9 14h6M9 17h4" />
    </>
  ),
  practice: (
    <>
      <circle cx="12" cy="12" r="8" />
      <path d="m8.5 12 2.5 2.5 4.5-5" />
    </>
  ),
  'my-learning': <path d="M6.5 3.5h11v17l-5.5-3.5-5.5 3.5z" />,
}

export interface TabBarProps {
  ref?: Ref<HTMLElement>
  moreRef: Ref<HTMLButtonElement>
  menuId: string
  menuOpen: boolean
  onOpenMenu: () => void
}

/**
 * Bottom tab bar (<64rem): four modes plus その他. Experience lives behind
 * その他, so that button carries the location cue on Experience routes.
 */
export function TabBar({ ref, moreRef, menuId, menuOpen, onOpenMenu }: TabBarProps) {
  const strings = useStrings()
  const currentMode = productModeForPath(useLocation().pathname)

  return (
    <nav
      ref={ref}
      aria-label={strings.nav.main}
      className="site-tabbar"
      aria-hidden={menuOpen}
      inert={menuOpen}
    >
      {PRODUCT_MODES.map((mode) =>
        mode.id === 'experience' ? null : (
          <Link
            key={mode.id}
            to={mode.href}
            className="site-tabbar__item"
            aria-current={mode.id === currentMode ? 'page' : undefined}
          >
            <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">{TAB_ICONS[mode.id]}</svg>
            {strings.learningModes.modes[mode.id].title}
          </Link>
        ),
      )}
      <button
        ref={moreRef}
        type="button"
        className="site-tabbar__item"
        aria-current={currentMode === 'experience' ? 'true' : undefined}
        aria-haspopup="dialog"
        aria-expanded={menuOpen}
        aria-controls={menuOpen ? menuId : undefined}
        disabled={menuOpen}
        onClick={onOpenMenu}
      >
        <svg className="site-tabbar__more-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
          <circle cx="6" cy="12" r="1.6" />
          <circle cx="12" cy="12" r="1.6" />
          <circle cx="18" cy="12" r="1.6" />
        </svg>
        {strings.nav.more}
      </button>
    </nav>
  )
}

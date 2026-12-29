import { useCallback, useEffect, useId, useRef, useState } from 'react'
import { NavLink, useLocation } from 'react-router-dom'
import { useStrings } from '../i18n/strings'
import { AccountControl } from './AccountControl'
import { AppearanceControl } from './AppearanceControl'
import { Brand } from './Brand'
import { LanguageControl } from './LanguageControl'
import { Navigation, TabBar } from './Navigation'
import { ShellMenu } from './ShellMenu'

const BREAKPOINT_FOCUS_PROVENANCE_WINDOW_MS = 500
/** Header navigation replaces the bottom tab bar (docs/design-system.md §5). */
const DESKTOP_QUERY = '(min-width: 64rem)'
/** Appearance moves from the その他 menu into the header (§5.5, #208). */
const WIDE_QUERY = '(min-width: 80rem)'

type CloseFocusTarget = 'trigger' | 'brand' | 'main'

/**
 * Site chrome: header, bottom tab bar and their shared その他 menu. CSS shows
 * either the header navigation or the tab bar; the language switcher and
 * account entry stay in the header at every width.
 */
export function Header() {
  const strings = useStrings()
  const location = useLocation()
  const [menuState, setMenuState] = useState({
    open: false,
    locationKey: location.key,
    closeFocusTarget: 'trigger' as CloseFocusTarget,
  })
  const [accountOpen, setAccountOpen] = useState(false)
  if (menuState.locationKey !== location.key) {
    setMenuState({
      open: false,
      locationKey: location.key,
      closeFocusTarget: menuState.open ? 'main' : menuState.closeFocusTarget,
    })
    setAccountOpen(false)
  }
  const menuOpen = menuState.open
  const menuId = useId()
  const brandRef = useRef<HTMLAnchorElement>(null)
  const toolsRef = useRef<HTMLDivElement>(null)
  const headerTriggerRef = useRef<HTMLButtonElement>(null)
  const tabBarRef = useRef<HTMLElement>(null)
  const tabTriggerRef = useRef<HTMLButtonElement>(null)
  const lastFocusRef = useRef<{ element: HTMLElement; blurredAt: number | null } | null>(null)
  const menuWasOpen = useRef(false)

  const focusVisibleTrigger = () => {
    const desktop = window.matchMedia?.(DESKTOP_QUERY).matches
    ;(desktop ? headerTriggerRef : tabTriggerRef).current?.focus()
  }

  const openMenu = () => {
    setMenuState({ open: true, locationKey: location.key, closeFocusTarget: 'trigger' })
  }

  const closeMenuTo = useCallback((focusTarget: CloseFocusTarget) => {
    setMenuState((current) => ({ ...current, open: false, closeFocusTarget: focusTarget }))
  }, [])
  const closeMenu = useCallback(() => closeMenuTo('trigger'), [closeMenuTo])

  useEffect(() => {
    if (menuOpen) {
      menuWasOpen.current = true
      return
    }
    if (!menuWasOpen.current) return
    menuWasOpen.current = false
    if (menuState.closeFocusTarget === 'main') {
      document.getElementById('main-content')?.focus({ preventScroll: true })
    } else if (menuState.closeFocusTarget === 'brand') {
      brandRef.current?.focus()
    } else {
      focusVisibleTrigger()
    }
  }, [menuOpen, menuState.closeFocusTarget])

  useEffect(() => {
    const handleFocusIn = (event: FocusEvent) => {
      if (event.target instanceof HTMLElement) {
        lastFocusRef.current = { element: event.target, blurredAt: null }
      }
    }

    const handleBlur = (event: FocusEvent) => {
      // A responsive display:none transition can blur the focused control
      // before the matching media-query listener runs. Retain that provenance
      // so the listener can hand focus to a control that is still visible.
      const blurredToBody = event.relatedTarget === null || event.relatedTarget === document.body
      if (event.target instanceof HTMLElement && blurredToBody) {
        lastFocusRef.current = { element: event.target, blurredAt: Date.now() }
      }
    }

    document.addEventListener('focusin', handleFocusIn)
    document.addEventListener('blur', handleBlur, true)
    return () => {
      document.removeEventListener('focusin', handleFocusIn)
      document.removeEventListener('blur', handleBlur, true)
    }
  }, [])

  useEffect(() => {
    if (typeof window.matchMedia !== 'function') return

    const desktopQuery = window.matchMedia(DESKTOP_QUERY)
    const wideQuery = window.matchMedia(WIDE_QUERY)

    const focusedElement = () => {
      if (document.activeElement !== document.body) return document.activeElement
      const last = lastFocusRef.current
      return last?.blurredAt != null &&
        Date.now() - last.blurredAt <= BREAKPOINT_FOCUS_PROVENANCE_WINDOW_MS
        ? last.element
        : null
    }

    const handleBreakpointChange = () => {
      if (menuOpen) {
        // Appearance is inline from here up, so the menu has no trigger left.
        if (wideQuery.matches) closeMenuTo('brand')
        return
      }

      const focused = focusedElement()
      if (!focused) return
      if (tabBarRef.current?.contains(focused)) {
        if (desktopQuery.matches) brandRef.current?.focus()
      } else if (focused === headerTriggerRef.current) {
        if (wideQuery.matches) brandRef.current?.focus()
        else if (!desktopQuery.matches) focusVisibleTrigger()
      } else if (
        toolsRef.current?.contains(focused) &&
        !focused.closest('.account-control') &&
        !focused.closest('.language-control')
      ) {
        const visibleFrom = focused.closest('.appearance-preference') ? wideQuery : desktopQuery
        if (!visibleFrom.matches) focusVisibleTrigger()
      }
    }

    desktopQuery.addEventListener('change', handleBreakpointChange)
    wideQuery.addEventListener('change', handleBreakpointChange)
    return () => {
      desktopQuery.removeEventListener('change', handleBreakpointChange)
      wideQuery.removeEventListener('change', handleBreakpointChange)
    }
  }, [closeMenuTo, menuOpen])

  return (
    <>
      <header className="site-header">
        <div className="site-header__inner" aria-hidden={menuOpen} inert={menuOpen}>
          <Brand ref={brandRef} className="site-header__brand" current={location.pathname === '/'} />
          <div ref={toolsRef} className="site-header__tools">
            <Navigation />
            <NavLink
              to="/plus"
              end
              className="site-nav__link--membership"
              aria-label={strings.nav.plusName}
            >
              {strings.nav.plus}
            </NavLink>
            <LanguageControl variant="desktop" />
            {!menuOpen && <AppearanceControl />}
            <button
              ref={headerTriggerRef}
              className="site-menu-toggle"
              type="button"
              aria-haspopup="dialog"
              aria-expanded={menuOpen}
              aria-controls={menuOpen ? menuId : undefined}
              disabled={menuOpen}
              onClick={openMenu}
            >
              {strings.nav.more}
            </button>
            <AccountControl compact open={accountOpen} onOpenChange={setAccountOpen} />
          </div>
        </div>
      </header>
      <TabBar
        ref={tabBarRef}
        moreRef={tabTriggerRef}
        menuId={menuId}
        menuOpen={menuOpen}
        onOpenMenu={openMenu}
      />
      {menuOpen && <ShellMenu id={menuId} onClose={closeMenu} />}
    </>
  )
}

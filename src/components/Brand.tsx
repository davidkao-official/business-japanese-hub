import type { Ref } from 'react'
import { NavLink } from 'react-router-dom'
import { useStrings } from '../i18n/strings'

/**
 * Family glyph + wordmark (docs/design-system.md §4.7). The link keeps its
 * accessible name at widths where only the glyph is visible, and is current
 * only on the exact home route.
 */
export function Brand({ className, ref }: { className: string; ref?: Ref<HTMLAnchorElement> }) {
  const strings = useStrings()

  return (
    <NavLink ref={ref} className={`brand ${className}`} to="/" end aria-label={strings.nav.brandHome}>
      <span className="brand__glyph" aria-hidden="true">
        <svg viewBox="0 0 32 32" focusable="false">
          <rect className="brand__marker" x="10" y="14" width="12" height="5" />
          <path className="brand__bracket" d="M8 7h7v2.6h-4.4V16H8z" />
          <path className="brand__bracket" d="M24 25h-7v-2.6h4.4V16H24z" />
        </svg>
      </span>
      <span className="brand__word" lang="en">Business Japanese Hub</span>
    </NavLink>
  )
}

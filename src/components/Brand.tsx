import type { Ref } from 'react'
import { Link } from 'react-router-dom'
import { useStrings } from '../i18n/strings'

export interface BrandProps {
  className: string
  /** The header brand is the home destination; it is current only on `/`. */
  current?: boolean
  ref?: Ref<HTMLAnchorElement>
}

/**
 * Family glyph + wordmark (docs/design-system.md §4.7). The link keeps its
 * accessible name at widths where only the glyph is visible.
 */
export function Brand({ className, current = false, ref }: BrandProps) {
  const strings = useStrings()

  return (
    <Link
      ref={ref}
      className={`brand ${className}`}
      to="/"
      aria-label={strings.nav.brandHome}
      aria-current={current ? 'page' : undefined}
    >
      <span className="brand__glyph" aria-hidden="true">
        <svg viewBox="0 0 32 32" focusable="false">
          <rect className="brand__marker" x="10" y="14" width="12" height="5" />
          <path className="brand__bracket" d="M8 7h7v2.6h-4.4V16H8z" />
          <path className="brand__bracket" d="M24 25h-7v-2.6h4.4V16H24z" />
        </svg>
      </span>
      <span className="brand__word" lang="en">Business Japanese Hub</span>
    </Link>
  )
}

import type { Ref } from 'react'
import { Link } from 'react-router-dom'
import { useStrings } from '../i18n/strings'
import { BrandGlyph } from './BrandGlyph'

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
      <BrandGlyph />
      <span className="brand__word" lang="en">Business Japanese Hub</span>
    </Link>
  )
}

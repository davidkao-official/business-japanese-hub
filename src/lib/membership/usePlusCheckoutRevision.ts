import { useEffect, useState } from 'react'
import { fetchPlusCheckoutOpen } from './checkout'

/**
 * The consent revision the server admits Plus checkout under, or null while
 * the answer is pending or checkout is closed. The homepage and the Plus page
 * read the same gate, so both state the same availability.
 */
export function usePlusCheckoutRevision(): string | null {
  const [consentRevision, setConsentRevision] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false
    void fetchPlusCheckoutOpen().then((value) => {
      if (!cancelled) setConsentRevision(value)
    })
    return () => {
      cancelled = true
    }
  }, [])

  return consentRevision
}

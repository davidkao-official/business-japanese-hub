import { useEffect } from 'react'
import {
  createBrowserValidationAnalytics,
  type LibraryFunnelStep,
  type ValidationAnalytics,
} from '@business-japanese-hub/validation-analytics'

/**
 * Counts each acquisition step at most once per page load, so moving back and
 * forth inside the site does not inflate the funnel. Nothing is stored in the
 * browser and no visitor identity is sent.
 */
export function createFunnelTracker(analytics: ValidationAnalytics) {
  const tracked = new Set<LibraryFunnelStep>()
  return (step: LibraryFunnelStep): void => {
    if (tracked.has(step)) return
    tracked.add(step)
    analytics.track({ event: 'library_funnel_step', step })
  }
}

export const trackFunnelStep = createFunnelTracker(createBrowserValidationAnalytics({
  functionsBaseUrl: import.meta.env.VITE_EDGE_FUNCTIONS_BASE_URL,
  supabaseUrl: import.meta.env.VITE_SUPABASE_URL,
}))

/** Tracks a step once `reached` is true. */
export function useFunnelStep(step: LibraryFunnelStep, reached = true): void {
  useEffect(() => {
    if (reached) trackFunnelStep(step)
  }, [step, reached])
}

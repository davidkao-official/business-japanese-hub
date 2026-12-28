import { describe, expect, it, vi } from 'vitest'
import { createFunnelTracker } from './funnel'

describe('funnel tracker', () => {
  it('counts each step once per page load', () => {
    const track = vi.fn()
    const trackStep = createFunnelTracker({ track })

    trackStep('home_viewed')
    trackStep('plus_viewed')
    trackStep('home_viewed')

    expect(track.mock.calls).toEqual([
      [{ event: 'library_funnel_step', step: 'home_viewed' }],
      [{ event: 'library_funnel_step', step: 'plus_viewed' }],
    ])
  })
})

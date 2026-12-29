import { useEffect, useState } from 'react'
import { fetchPaddleCheckoutConfig, type PaddleCheckoutConfig } from './paddleCheckout'

/**
 * Server-admitted Paddle one-time Pass checkout configuration, or null while
 * pending or closed. Fails closed whenever Paddle is not admitted.
 */
export function usePaddleCheckoutConfig(): PaddleCheckoutConfig | null {
  const [config, setConfig] = useState<PaddleCheckoutConfig | null>(null)

  useEffect(() => {
    let cancelled = false
    void fetchPaddleCheckoutConfig().then((value) => {
      if (!cancelled) setConfig(value)
    })
    return () => {
      cancelled = true
    }
  }, [])

  return config
}

/** Paddle Billing v2 API and client-script origins, separated by environment. */

export type PaddleEnv = 'sandbox' | 'live'

export const PADDLE_URLS: Readonly<Record<PaddleEnv, { readonly api: string; readonly script: string }>> = {
  sandbox: {
    api: 'https://sandbox-api.paddle.com',
    script: 'https://cdn.paddle.com/paddle/v2/paddle.js',
  },
  live: {
    api: 'https://api.paddle.com',
    script: 'https://cdn.paddle.com/paddle/v2/paddle.js',
  },
}

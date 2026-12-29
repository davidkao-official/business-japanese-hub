/**
 * Official Paddle Billing v2 webhook signature verification (`Paddle-Signature`).
 *
 * Format: `ts=<unix-seconds>;h1=<hex-hmac-sha256>` (multiple `h1` entries are
 * allowed during secret rotation). The signed payload is `${ts}:${rawBody}`.
 * Uses Web Crypto so the same verifier runs in Deno Edge Functions and Node tests.
 */

const DEFAULT_MAX_AGE_SECONDS = 300

export interface ParsedPaddleSignature {
  ts: number
  tsRaw: string
  signatures: string[]
}

export function parsePaddleSignatureHeader(header: string | undefined): ParsedPaddleSignature | null {
  if (!header) return null
  let tsRaw: string | undefined
  const signatures: string[] = []
  for (const part of header.split(';')) {
    const [rawKey, ...rest] = part.trim().split('=')
    if (!rawKey || rest.length === 0) continue
    const key = rawKey.trim()
    const value = rest.join('=').trim()
    if (key === 'ts' && /^\d+$/.test(value)) {
      tsRaw = value
    } else if (key === 'h1' && /^[0-9a-f]{64}$/i.test(value)) {
      signatures.push(value.toLowerCase())
    }
  }
  if (!tsRaw || signatures.length === 0) return null
  const ts = Number.parseInt(tsRaw, 10)
  if (!Number.isSafeInteger(ts) || ts <= 0) return null
  return { ts, tsRaw, signatures }
}

async function hmacSha256Hex(secret: string, message: string): Promise<string> {
  const encoder = new TextEncoder()
  const key = await crypto.subtle.importKey(
    'raw',
    encoder.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign'],
  )
  const digest = await crypto.subtle.sign('HMAC', key, encoder.encode(message))
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, '0')).join('')
}

function timingSafeEqualHex(a: string, b: string): boolean {
  if (a.length !== b.length) return false
  let diff = 0
  for (let i = 0; i < a.length; i += 1) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i)
  }
  return diff === 0
}

export async function signPaddlePayload(
  rawBody: string,
  secret: string,
  tsSeconds: number,
): Promise<string> {
  const tsRaw = String(Math.floor(tsSeconds))
  const hex = await hmacSha256Hex(secret, `${tsRaw}:${rawBody}`)
  return `ts=${tsRaw};h1=${hex}`
}

export async function verifyPaddleSignature(params: {
  header: string | undefined
  rawBody: string
  secret: string
  nowSeconds: number
  maxAgeSeconds?: number
}): Promise<boolean> {
  if (!params.secret) return false
  const parsed = parsePaddleSignatureHeader(params.header)
  if (!parsed) return false

  const maxAge = params.maxAgeSeconds ?? DEFAULT_MAX_AGE_SECONDS
  if (Math.abs(params.nowSeconds - parsed.ts) > maxAge) return false

  const expected = await hmacSha256Hex(params.secret, `${parsed.tsRaw}:${params.rawBody}`)
  return parsed.signatures.some((candidate) => timingSafeEqualHex(candidate, expected))
}
